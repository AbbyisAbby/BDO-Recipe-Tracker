import { useCatalogStore } from '@/stores/inventory-store.js'
import { InventoryItem } from './inventoryItem.js'
import { Recipe } from './recipe.js'

export class CraftItem {
    /**
     * Creates an instance of CraftItem.
     * @param {InventoryItem} item
     * @param {Number} qty
     */
    constructor({ id = crypto.randomUUID(), item = null, qty = 1, graphState = null } = {}) {
        this.id = id
        this.item = item
        this.qty = qty
        this.graphState = graphState
        this.selectedRecipeIndex = 0
        this.ingredientChoices = {}
    }

    /** @returns {Recipe|null} The recipe selected for this task. */
    get selectedRecipe() {
        return this.item?.recipeList[this.selectedRecipeIndex] ?? null
    }

    /** Resolves the original recipe row for the selected ingredient combination. */
    get selectedRecipeSource() {
        const recipe = this.selectedRecipe
        if (!recipe?.variants.length) return recipe

        const selectedIds = recipe.recipe.map(
            (ingredient, slot) => ingredient.getItem(this.getIngredientChoice(slot))?.id,
        )

        return (
            recipe.variants.find((variant) =>
                variant.itemIds.every((itemId, slot) => itemId === selectedIds[slot]),
            ) ?? recipe
        )
    }

    /** Restores the recipe and its ingredient variant from a stored source UUID. */
    selectRecipeById(id) {
        const index = this.item?.recipeList.findIndex((recipe) => recipe.matchesSourceId(id)) ?? -1
        if (index < 0) return false

        this.selectedRecipeIndex = index
        const recipe = this.selectedRecipe
        const variant = recipe.variants.find((entry) => entry.id === id)
        if (variant) {
            variant.itemIds.forEach((itemId, slot) => {
                if (recipe.recipe[slot].item.length > 1) {
                    this.setIngredientChoice(slot, itemId)
                }
            })
        }
        return true
    }

    /**
     * Gets the stored choice for a recipe slot.
     *
     * @param {number} slot - Zero-based ingredient slot.
     * @param {Recipe|null} [recipe] - Recipe to read, defaulting to the active recipe.
     * @returns {string|null} The stored item UUID, or null for the default choice.
     */
    getIngredientChoice(slot, recipe = this.selectedRecipe) {
        return recipe ? (this.ingredientChoices[recipe.id]?.[slot] ?? null) : null
    }

    /**
     * Saves an allowed item UUID for a slot in the active recipe.
     *
     * @param {number} slot - Zero-based ingredient slot.
     * @param {string} itemId - Inventory item UUID to select.
     * @returns {boolean} Whether the choice was accepted.
     */
    setIngredientChoice(slot, itemId) {
        const recipe = this.selectedRecipe
        const ingredient = recipe?.recipe[slot]

        if (!ingredient?.item.some((item) => item.id === itemId)) return false

        this.ingredientChoices[recipe.id] ??= {}
        this.ingredientChoices[recipe.id][slot] = itemId
        return true
    }

    /**
     * Serialize, replace item reference with corresponding IDs
     * @returns
     */
    toJSON() {
        return {
            id: this.id,
            itemId: this.item?.id ?? null,
            qty: this.qty,
            selectedRecipeIndex: this.selectedRecipeIndex,
        }
    }

    /**
     * Deserialize, parse JSON data to task object
     * @param {JSON} data
     * @returns {task}
     */
    static fromJSON(data) {
        const item = data.itemId === null ? null : useCatalogStore().findItemById(data.itemId)

        if (data.itemId !== null && !item) {
            throw new Error(`Inventory item not found: ${data.itemId}`)
        }

        const task = new CraftItem({
            id: data.id,
            item,
            qty: data.qty,
        })

        task.selectedRecipeIndex = data.selectedRecipeIndex ?? 0

        return task
    }
}
