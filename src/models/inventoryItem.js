import { Recipe } from './recipe.js'

export const ITEM_GRADES = ['white', 'green', 'blue', 'yellow', 'orange']

export class InventoryItem {
    /**
     * Creates an instance of InventoryItem.
     * @param {String} name
     * @param {Number} count
     * @param {String} description
     * @param {String} outputUnit
     * @param {String[]} tag
     * @param {Recipe[]} recipeList
     */
    constructor({
        id = crypto.randomUUID(),
        name = '',
        count = 0,
        description = '',
        outputUnit = '',
        tag = [],
        recipeList = [],
        grade = ITEM_GRADES[0],
    } = {}) {
        this.id = id
        this.name = name
        this.count = count
        this.description = description
        this.outputUnit = outputUnit
        this.tag = [...tag]
        this.recipeList = []
        this.grade = grade

        for (const recipe of recipeList) {
            if (!(recipe instanceof Recipe)) {
                throw new TypeError('Expected a Recipe', recipe)
            }

            this.recipeList.push(recipe)
        }
    }

    get id() {
        return this._id
    }

    set id(value) {
        this._id = value
    }

    /**
     * _name
     */
    get name() {
        return this._name
    }

    get displayName() {
        if (!this.grade) return this.name

        const gradeLabel = this.grade[0].toUpperCase() + this.grade.slice(1)
        return `${this.name} (${gradeLabel})`
    }

    /**
     * @param {String} value
     */
    set name(value) {
        this._name = value
    }

    // _count
    get count() {
        return this._count
    }

    /**
     * @param {Number} value
     */
    set count(value) {
        if (!Number.isInteger(value) || value < 0) {
            throw new Error('Count must be a non-negative integer')
        }

        this._count = value
    }

    // _description
    get description() {
        return this._description
    }

    /**
     * @param {String} value
     */
    set description(value) {
        this._description = value
    }

    // _outputUnit
    get outputUnit() {
        return this._outputUnit
    }

    /**
     * @param {String} value
     */
    set outputUnit(value) {
        this._outputUnit = value
    }

    // _tag
    get tag() {
        return this._tag
    }

    /**
     * @param {String[]} listOfTags
     */
    set tag(listOfTags) {
        this._tag = listOfTags
    }

    /**
     * add new tag
     * @param {String} tagName
     */
    addTag(tagName) {
        this._tag.push(tagName)
    }

    /**
     * remove existing tag by name
     * @param {String} tagName
     */
    removeTag(tagName) {
        const index = this._tag.indexOf(tagName)

        if (index !== -1) {
            this._tag.splice(index, 1)
        }
    }

    // _recipeList
    get recipeList() {
        return this._recipeList
    }

    set recipeList(recipeList) {
        this._recipeList = recipeList
    }

    /**
     * add new recipe
     * @param {Recipe} recipe
     */
    addRecipe(recipe) {
        if (!(recipe instanceof Recipe)) {
            throw new TypeError('Expected a Recipe object')
        }
        this._recipeList.push(recipe)
    }

    /**
     * remove existing recipe
     * @param {Recipe} recipe
     */
    removeRecipe(recipe) {
        if (!(recipe instanceof Recipe)) {
            throw new TypeError('Expected a Recipe object')
        }

        const index = this._recipeList.indexOf(recipe)

        if (index !== -1) {
            this._recipeList.splice(index, 1)
        }
    }

    // Computed getter
    get isCraftable() {
        return this._recipeList.length > 0
    }

    // Methods
    /**
     * increase count by value
     * @param {Number} value
     */
    addCount(value) {
        this._count += value
    }

    /**
     * decrease count by value
     * @param {Number} value
     */
    removeCount(value) {
        if (value > this.count) {
            this._count = 0
        }

        this._count -= value
    }
}
