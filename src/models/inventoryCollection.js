import { InventoryItem } from './inventoryItem.js'

export class InventoryCollection extends Array {
    /**
     * Creates an instance of InventoryCollection.
     * @param {InventoryItem[]} arr
     */
    constructor(arr = []) {
        super()
        arr = arr ?? []

        if (!Array.isArray(arr)) {
            throw new TypeError('Expected an array')
        }

        for (const item of arr) {
            if (!(item instanceof InventoryItem)) {
                throw new TypeError('Expected every element to be an InventoryItem', item)
            }
        }

        this.push(...arr)
    }

    push(...items) {
        for (const item of items) {
            if (!(item instanceof InventoryItem)) {
                throw new TypeError(
                    'Expected every element to be an InventoryItem',
                )
            }
        }

        return super.push(...items)
    }

    /**
     * 
     * @param {InventoryItem} item 
     * @returns {InventoryItem[]}
     */
    remove(item) {
        const index = this.indexOf(item)

        if (index !== -1) {
            super.splice(index, 1)
        }

        return this
    }

    /**
     * 
     * @param {String} name 
     * @returns {InventoryItem[]}
     */
    findByName(name) {
        const searchName = name.trim().toLowerCase()

        return this.find((item) => item.name.trim().toLowerCase() === searchName)
    }

    static get [Symbol.species]() {
        return Array
    }

}
