import { RecipeIngredient } from '@/models/recipeIngredient.js'

/**
 * Builds an ingredient model from its default item and explicit substitutes.
 * @param {object} slot - Saved ingredient row with its item and options.
 * @param {function(object): import('../models/inventoryItem.js').InventoryItem} mapItem
 *     Converts a catalog row to the item model used by the caller.
 * @returns {RecipeIngredient} One ingredient card's model.
 */
export function mapIngredientSlot(slot, mapItem) {
    const defaultItem = { ...slot.item, id: slot.item_id ?? slot.item?.id }
    const items = new Map([[defaultItem.id, mapItem(defaultItem)]])
    const counts = new Map()

    for (const option of slot.recipe_ingredient_option ?? []) {
        if (!option.item || items.has(option.item.id)) continue

        items.set(option.item.id, mapItem(option.item))
        counts.set(option.item.id, option.required_count)
    }

    return new RecipeIngredient({
        item: [...items.values()],
        count: slot.count,
        countByItemId: Object.fromEntries(counts),
    })
}