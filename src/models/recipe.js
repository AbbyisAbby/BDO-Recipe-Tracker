import { RecipeIngredient } from './recipeIngredient.js'

/**
 * @typedef {object} RecipeByproduct
 * @property {import('./inventoryItem.js').InventoryItem} item - Extra output item.
 * @property {?number} outputMin - Minimum quantity when produced, if known.
 * @property {?number} outputMax - Maximum quantity when produced, if known.
 * @property {?number} chance - Probability from 0 to 1, if known.
 */
export class Recipe {
    /**
     * Creates an instance of Recipe.
     * @param {Number} outputMin
     * @param {Number} outputMax
     * @param {RecipeIngredient[]} recipe
     * @param {RecipeByproduct[]} [options.byproducts]
     */
    constructor({
        id = crypto.randomUUID(),
        outputMin = 0,
        outputMax = outputMin,
        hasKnownOutput = outputMin > 0 && outputMax > 0,
        variants = [],
        recipe = [],
        byproducts = [],
    } = {}) {
        this.id = id
        this.outputMin = outputMin > 0 ? outputMin : 0
        this.outputMax = outputMax
        this.hasKnownOutput = hasKnownOutput
        this.variants = variants
        this.recipe = []
        this.byproducts = [...byproducts]

        if (!Array.isArray(recipe)) {
            throw new TypeError('Expected an array')
        }

        for (const item of recipe) {
            if (!(item instanceof RecipeIngredient)) {
                throw new TypeError('Expected every element to be an RecipeIngredient', item)
            }
        }

        this.recipe.push(...recipe)
    }

    /** Finds a stored recipe UUID, including source rows grouped into this recipe. */
    matchesSourceId(id) {
        return this.id === id || this.variants.some((variant) => variant.id === id)
    }

    // getter
    get outputMin() {
        return this._outputMin
    }

    set outputMin(value) {
        if (!Number.isInteger(value) || value < 0) {
            throw new Error('Min must be a non-negative integer')
        }

        this._outputMin = value
    }

    /**
     * Updates one yield bound and keeps the recipe's range consistent.
     * @param {'min'|'max'} bound - The field the user changed.
     * @param {number} value - The edited bound. Zero clears the range.
     */
    setOutputBound(bound, value) {
        if (!Number.isInteger(value) || value < 0) return

        if (value === 0) {
            this.outputMin = 0
            this.outputMax = 0
            this.hasKnownOutput = false
            return
        }

        if (bound === 'min') {
            this.outputMin = value
            this.outputMax = Math.max(this.outputMax, value)
        } else {
            this.outputMax = value
            this.outputMin = this.outputMin === 0 ? value : Math.min(this.outputMin, value)
        }

        this.hasKnownOutput = true
    }

    /** Adds an output item to this recipe's by-product draft. */
    addByproduct(item) {
        if (this.byproducts.some((product) => product.item.id === item.id)) return

        this.byproducts.push({
            item,
            outputMin: null,
            outputMax: null,
            chance: null,
        })
    }

    /** Removes the by-product for the given catalog item UUID. */
    removeByproduct(itemId) {
        this.byproducts = this.byproducts.filter((product) => product.item.id !== itemId)
    }
}
