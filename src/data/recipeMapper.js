import { Recipe } from '@/models/recipe.js'
import { RecipeIngredient } from '@/models/recipeIngredient.js'
import { mapIngredientSlot } from '../mappers/ingredientSlotMapper.js'

function hasKnownOutput(row) {
    return row.output_min != null && row.output_max != null
}

/**
 * Groups recipes for one output when only one ingredient slot varies.
 * Each group keeps its original row and the available items for each slot.
 *
 * @param {object[]} rows - Supabase recipe rows for the same output item.
 * @param {Record<string, number>} [options.countByItemId] - Required quantities keyed by substitute item UUID.
 * @returns {object[]} Groups with a base recipe and its ingredient options.
 */
function groupIngredientVariants(rows) {
    const groups = []

    for (const row of [...rows].sort(
        (a, b) => Number(hasKnownOutput(b)) - Number(hasKnownOutput(a)),
    )) {
        const ingredients = [...row.recipe_ingredient].sort((a, b) => a.position - b.position)

        let merged = false

        for (const group of groups) {
            const base = group.row

            if (
                row.method !== base.method ||
                row.station !== base.station ||
                ingredients.length !== group.ingredients.length ||
                byproductKey(row.recipe_byproduct) !== byproductKey(base.recipe_byproduct)
            )
                continue

            const sameSlots = ingredients.every((entry, index) => {
                const original = group.ingredients[index]
                return (
                    entry.item &&
                    original.item &&
                    entry.position != null &&
                    entry.position === original.position &&
                    entry.count === original.count
                )
            })

            if (!sameSlots) continue

            const differences = ingredients
                .map((entry, index) =>
                    entry.item.id === group.ingredients[index].item.id ? -1 : index,
                )
                .filter((index) => index !== -1)

            if (differences.length !== 1) continue

            const [slot] = differences
            if (group.variantSlot !== null && group.variantSlot !== slot) continue
            const differentGrade =
                ingredients[slot].item.grade !== group.ingredients[slot].item.grade
            const compatibleOutput = group.variants.every(({ row: variant }) => {
                if (
                    row.output_min === variant.output_min &&
                    row.output_max === variant.output_max
                ) {
                    return true
                }

                return differentGrade && (!hasKnownOutput(row) || !hasKnownOutput(variant))
            })
            if (!compatibleOutput) continue

            group.variantSlot = slot
            const option = ingredients[slot].item
            group.variants.push({ row, ingredients })

            if (!group.options[slot].some((item) => item.id === option.id)) {
                group.options[slot].push(option)
            }

            merged = true
            break
        }

        if (!merged) {
            groups.push({
                row,
                ingredients,
                variantSlot: null,
                options: ingredients.map(({ item }) => [item]),
                variants: [{ row, ingredients }],
            })
        }
    }

    return groups
}

/**
 * Groups recipes into independent pickers when every combination exists.
 * Falls back to the existing one-slot grouping for the remaining rows.
 * @param {object[]} rows - Supabase recipe rows for one output item.
 */
function groupRecipeOptions(rows) {
    const buckets = new Map()

    for (const row of rows) {
        const ingredients = [...row.recipe_ingredient].sort((a, b) => a.position - b.position)
        if (ingredients.some((entry) => !entry.item || entry.position == null)) continue

        const key = JSON.stringify([
            row.method,
            row.station,
            byproductKey(row.recipe_byproduct),
            ingredients.map(({ position, count }) => [position, count]),
        ])

        if (!buckets.has(key)) buckets.set(key, [])
        buckets.get(key).push({ row, ingredients })
    }

    const groups = []
    const groupedIds = new Set()

    for (const variants of buckets.values()) {
        const [base] = variants
        const options = base.ingredients.map((_, slot) => [
            ...new Map(
                variants.map(({ ingredients }) => [
                    ingredients[slot].item.id,
                    ingredients[slot].item,
                ]),
            ).values(),
        ])

        if (options.filter((items) => items.length > 1).length < 2) continue

        const expected = options.reduce((total, items) => total * items.length, 1)
        const combinations = new Set(
            variants.map(({ ingredients }) =>
                JSON.stringify(ingredients.map(({ item }) => item.id)),
            ),
        )

        if (combinations.size !== expected || variants.length !== expected) continue

        groups.push({ ...base, options, variants })
        for (const { row } of variants) groupedIds.add(row.id)
    }

    return [...groups, ...groupIngredientVariants(rows.filter((row) => !groupedIds.has(row.id)))]
}

/** Limits variant grouping to recipes that share a saved group. */
function groupSavedRecipes(rows) {
    const byGroup = new Map()

    for (const row of rows) {
        const key = row.recipe_group_id ?? row.id
        if (!byGroup.has(key)) byGroup.set(key, [])
        byGroup.get(key).push(row)
    }

    return [...byGroup.values()].flatMap(groupRecipeOptions)
}

/**
 * Converts recipe rows into models with ingredient choices and by-products.
 *
 * @param {object[]} rows - Supabase recipe rows for one output item.
 * @param {Set<string>} craftableIds - Ingredient UUIDs that have recipes.
 * @param {function(object): import('../models/inventoryItem.js').InventoryItem} getOrCreateCatalogItem
 *     Resolves each catalog row to its shared inventoryStore item.
 * @returns {Recipe[]} Recipes ready to attach to the output item.
 */
export function mapRecipes(rows, craftableIds, getOrCreateCatalogItem) {
    return groupSavedRecipes(rows).map(({ row, ingredients, options, variants }) => {
        const resolveIngredient = (item) => {
            if (!item?.id) throw new Error('An ingredient is unavailable.')

            return getOrCreateCatalogItem({
                ...item,
                has_recipe: craftableIds.has(item.id),
            })
        }

        const recipeIngredients = ingredients.map((entry, index) => {
            if (variants.length === 1) {
                return mapIngredientSlot(entry, resolveIngredient)
            }

            return new RecipeIngredient({
                item: options[index].map(resolveIngredient),
                count: entry.count,
            })
        })

        const outputMin = row.output_min ?? 1

        return new Recipe({
            id: row.id,
            outputMin,
            outputMax: row.output_max ?? outputMin,
            hasKnownOutput: hasKnownOutput(row),
            variants:
                variants.length > 1
                    ? variants.map(({ row: source, ingredients }) => ({
                          id: source.id,
                          itemIds: ingredients.map(({ item }) => item.id),
                          outputMin: source.output_min ?? 1,
                          outputMax: source.output_max ?? source.output_min ?? 1,
                          hasKnownOutput: hasKnownOutput(source),
                      }))
                    : [],
            recipe: recipeIngredients,
            byproducts: row.recipe_byproduct.map((entry) => ({
                item: getOrCreateCatalogItem(entry.item),
                outputMin: entry.output_min,
                outputMax: entry.output_max,
                chance: entry.chance,
            })),
        })
    })
}

/**
 * Compares by-product contents regardless of the order Supabase returns them.
 *
 * @param {object[]} entries - Nested Supabase by-product rows.
 * @returns {string} A key for comparing by-products across recipe variants.
 */
function byproductKey(entries = []) {
    return JSON.stringify(
        entries
            .map(({ item, output_min, output_max, chance }) =>
                JSON.stringify([item?.id, output_min, output_max, chance]),
            )
            .sort(),
    )
}
