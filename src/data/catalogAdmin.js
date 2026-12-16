import { toCatalogGradeCode } from '@/mappers/catalogItemMapper.js'
import { supabase } from '../api/supabase.js'

/**
 * Saves editable catalog fields for an item and returns its ID.
 * Does NOT save the recipe yet
 * @param {import('../models/inventoryItem.js').InventoryItem} item
 */
export async function saveCatalogItem(item) {
    const { data, error } = await supabase
        .from('inventory_item')
        .upsert(
            {
                id: item.id,
                name: item.name,
                description: item.description,
                output_unit: item.outputUnit,
                tag: item.tag,
                grade: toCatalogGradeCode(item.grade),
            },
            { onConflict: 'id' },
        )
        .select('id')
        .single()

    if (error) throw error
    return data.id
}

/** Returns the recipe impact of deleting an item. */
export async function previewCatalogItemDelete(itemId) {
    const { data, error } = await supabase.rpc('preview_catalog_item_delete', {
        target_item_id: itemId,
    })

    if (error) throw error
    return data
}

/** Deletes an item using the recipe impact the admin confirmed. */
export async function deleteCatalogItem(itemId, fingerprint) {
    const { error } = await supabase.rpc('delete_catalog_item_with_recipe_cleanup', {
        target_item_id: itemId,
        expected_fingerprint: fingerprint,
    })

    if (error) throw error
}

/**
 * Loads the original recipe rows for an item, including ingredients and by-products.
 * @param {string} itemId - UUID of the crafted inventoryStore item.
 */
export async function loadCatalogRecipeRows(itemId) {
    const { data, error } = await supabase
        .from('recipes')
        .select(
            `
            id, bdo_recipe_key, method, station, output_min, output_max, recipe_group_id,
            recipe_ingredient (
                id, item_id, position, count, recipe_group_slot_id,
                item:inventory_item!item_id(id, name, grade),
                recipe_ingredient_option (
                    item_id, required_count,
                    item:inventory_item!item_id(id, name, grade)
                )
            ),
            recipe_byproduct (
                item_id, output_min, output_max, chance,
                item:inventory_item!item_id(name)
            )
        `,
        )
        .eq('output_item_id', itemId)
        .order('bdo_recipe_key')
        .order('id')

    if (error) throw error
    return data
}

/**
 * Finds new and removed ingredient cards on a single-source recipe draft.
 * @param {object} source - Loaded recipe row and its editor draft.
 */
function getIngredientGroupChanges(source) {
    const savedSlots = source.recipe_ingredient
    const currentGroups = source.editorRecipe.recipe
    const savedByGroup = new Map(savedSlots.map((slot) => [slot.group, slot]))
    const currentGroupSet = new Set(currentGroups)

    let nextPosition = Math.max(0, ...savedSlots.map((slot) => slot.position ?? 0))

    return {
        added: currentGroups
            .filter((group) => !savedByGroup.has(group))
            .map((group) => {
                const item = group.item[0]
                return {
                    recipe_id: source.id,
                    item_id: item.id,
                    position: ++nextPosition,
                    count: group.getRequiredCount(item.id),
                    options: group.item.slice(1).map((option) => ({
                        item_id: option.id,
                        required_count: group.getRequiredCount(option.id),
                    })),
                }
            }),
        removed: savedSlots
            .filter((slot) => !currentGroupSet.has(slot.group))
            .map((slot) => slot.id),
    }
}

export async function saveCatalogItemDraft(
    item,
    sourceRecipes,
    removedRecipeIds = [],
    { createItem = false } = {},
) {
    const groupChanges = sourceRecipes.map(getIngredientGroupChanges)
    const draft = {
        id: item.id,
        name: item.name,
        description: item.description,
        output_unit: item.outputUnit,
        tag: item.tag,
        ingredients: sourceRecipes.flatMap((recipe) =>
            recipe.recipe_ingredient.map((slot) => ({
                id: slot.id,
                count: slot.group.getRequiredCount(slot.item_id),
            })),
        ),
        ingredient_options: sourceRecipes.flatMap((recipe) =>
            recipe.recipe_ingredient.flatMap((slot) =>
                slot.group.item
                    .filter((item) => item.id !== slot.item_id)
                    .map((item) => ({
                        recipe_ingredient_id: slot.id,
                        item_id: item.id,
                        required_count: slot.group.getRequiredCount(item.id),
                    })),
            ),
        ),
        removed_ingredient_options: sourceRecipes.flatMap((recipe) =>
            recipe.recipe_ingredient.flatMap((slot) => {
                const currentIds = new Set(slot.group.item.map((item) => item.id))

                return (slot.recipe_ingredient_option ?? [])
                    .filter((option) => option.item && !currentIds.has(option.item_id))
                    .map((option) => ({
                        recipe_ingredient_id: slot.id,
                        item_id: option.item_id,
                    }))
            }),
        ),
        added_ingredient_groups: groupChanges.flatMap(({ added }) => added),
        removed_ingredient_ids: groupChanges.flatMap(({ removed }) => removed),
        recipe_yields: sourceRecipes
            .filter((source) => !source.isNew)
            .flatMap((source) => {
                const { outputMin, outputMax } = source.editorRecipe

                if (
                    outputMin === (source.output_min ?? 0) &&
                    outputMax === (source.output_max ?? 0)
                ) {
                    return []
                }

                return [
                    {
                        id: source.id,
                        output_min: outputMin === 0 ? null : outputMin,
                        output_max: outputMax === 0 ? null : outputMax,
                    },
                ]
            }),
        byproducts: sourceRecipes.flatMap((source) =>
            source.editorRecipe.byproducts.map((product) => ({
                recipe_id: source.id,
                item_id: product.item.id,
                output_min: product.outputMin,
                output_max: product.outputMax,
                chance: product.chance,
            })),
        ),
        removed_byproducts: sourceRecipes.flatMap((source) => {
            const currentIds = new Set(
                source.editorRecipe.byproducts.map((product) => product.item.id),
            )

            return (source.recipe_byproduct ?? [])
                .filter((saved) => !currentIds.has(saved.item_id))
                .map((saved) => ({
                    recipe_id: source.id,
                    item_id: saved.item_id,
                }))
        }),
        new_recipes: sourceRecipes
            .filter((source) => source.isNew)
            .map((source) => ({
                id: source.id,
                output_min: source.editorRecipe.outputMin || null,
                output_max: source.editorRecipe.outputMax || null,
            })),
        removed_recipe_ids: removedRecipeIds,
        grade: toCatalogGradeCode(item.grade),
        create_item: createItem,
    }

    const { data: ingredientsChanged, error } = await supabase.rpc('save_catalog_item_draft', {
        draft,
    })

    if (error) throw error
    return ingredientsChanged === true
}
