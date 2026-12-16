import { Recipe } from '@/models/recipe.js'
import { mapIngredientSlot } from './ingredientSlotMapper.js'
import { mapCatalogItem } from './catalogItemMapper.js'

/** Maps a saved recipe to its editable draft while retaining the source slot IDs. */
function mapSourceRecipe(row) {
    const slots = [...row.recipe_ingredient]
        .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity))
        .map((slot) => ({
            ...slot,
            group: mapIngredientSlot(slot, mapCatalogItem),
        }))

    return {
        ...row,
        recipe_ingredient: slots,
        editorRecipe: new Recipe({
            id: row.id,
            outputMin: row.output_min ?? 0,
            outputMax: row.output_max ?? 0,
            hasKnownOutput: row.output_min != null && row.output_max != null,
            recipe: slots.map(({ group }) => group),
            byproducts: (row.recipe_byproduct ?? [])
                .filter(({ item }) => item)
                .map((product) => ({
                    item: mapCatalogItem({
                        ...product.item,
                        id: product.item_id,
                    }),
                    outputMin: product.output_min,
                    outputMax: product.output_max,
                    chance: product.chance,
                })),
        }),
    }
}

/**
 * Builds editor drafts for single-source recipes.
 * @param {object[]} rows - Rows returned by loadCatalogRecipeRows().
 */
export function mapRecipeEditorDraft(rows) {
    const sourcesByGroup = new Map()

    for (const row of rows) {
        const groupId = row.recipe_group_id ?? row.id
        if (!sourcesByGroup.has(groupId)) sourcesByGroup.set(groupId, [])
        sourcesByGroup.get(groupId).push(row)
    }

    const sourceRecipes = []
    const deferredGroupIds = []

    for (const [groupId, sources] of sourcesByGroup) {
        if (sources.length === 1) {
            sourceRecipes.push(mapSourceRecipe(sources[0]))
        } else {
            deferredGroupIds.push(groupId)
        }
    }

    return { sourceRecipes, deferredGroupIds }
}
