import { supabase } from '../api/supabase.js'

/**
 * Loads recipes that can produce the item as an extra output.
 *
 * @param {import('../models/inventoryItem.js').InventoryItem} item
 * @returns {Promise<void>}
 */
export async function fetchItemByproductSources(itemId) {
    const { data, error } = await supabase
        .from('recipe_byproduct')
        .select(
            `
            recipe_id, chance,
            recipe:recipes!recipe_id (
                mainOutput:inventory_item!recipes_output_item_id_fkey (id, name),
                recipe_ingredient (
                    count, position,
                    item:inventory_item!item_id (id, name)
                )
            )
        `,
        )
        .eq('item_id', itemId)
        .order('recipe_id')

    if (error) throw error

    return data
        .filter(({ recipe }) => recipe?.mainOutput)
        .map(({ recipe_id, chance, recipe }) => ({
            recipeId: recipe_id,
            outputName: recipe.mainOutput.name,
            chance,
            ingredients: [...recipe.recipe_ingredient].sort((a, b) => a.position - b.position),
        }))
}
