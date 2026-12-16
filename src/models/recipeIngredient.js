import { InventoryItem } from './inventoryItem.js'

export class RecipeIngredient {
    /**
     * Creates an instance of RecipeIngredient.
     * @param {InventoryItem[]} item
     * @param {Number} count
     */
    constructor({ item = [], count = 1, countByGrade = {}, countByItemId = {} } = {}) {
        this.item = item
        this.count = count
        this.selectedItemIndex = 0
        this.countByGrade = { ...countByGrade }
        this.countByItemId = { ...countByItemId }
    }

    getItem(itemId = null) {
        return this.item.find((item) => item.id === itemId) ?? this.item[0] ?? null
    }

    /** @returns {InventoryItem[]} The allowed items for this slot. */
    get item() {
        return this._item
    }

    set item(value) {
        if (!Array.isArray(value) || !value.every((item) => item instanceof InventoryItem)) {
            throw new TypeError('Expected an array of InventoryItem')
        }

        this._item = value
    }

    get selectedItem() {
        return this.item[this.selectedItemIndex] ?? null
    }

    /**
     * Returns the quantity needed per batch for the resolved item.
     *
     * @param {string|null} [itemId] - The chosen inventoryStore item UUID.
     * @returns {number} Units required per batch.
     */
    getRequiredCount(itemId = null) {
        const item = this.getItem(itemId)
        return this.countByItemId[item?.id] ?? this.countByGrade[item?.grade] ?? this.count
    }

    
}
