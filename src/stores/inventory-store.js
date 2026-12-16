import { reactive, computed, ref } from 'vue'
import { InventoryItem } from '../models/inventoryItem.js'
import { InventoryCollection } from '../models/inventoryCollection.js'
import {
    deleteCatalogItem,
    saveCatalogItemDraft,
    loadCatalogRecipeRows,
    previewCatalogItemDelete,
} from '@/data/catalogAdmin.js'
import { defineStore } from 'pinia'
import {
    fetchCatalogRows,
    fetchItemRecipeRows,
    fetchCatalogRowsByIds,
    loadRecipeGroups,
    loadRecipeGroupSlots,
    loadRecipeGroupByproducts,
    loadRecipeSlotChoices,
    searchIngredientItems,
} from '@/data/catalogData.js'
import { mapRecipes } from '@/data/recipeMapper.js'
import { fetchItemByproductSources } from '@/data/itemByproducts.js'
import { mapCatalogItem } from '@/mappers/catalogItemMapper.js'
import { subscribeToCatalogChanges } from '@/api/catalogRealtime.js'

// pinia

export const useCatalogStore = defineStore('catalog', () => {
    const items = reactive(new InventoryCollection())
    const catalogRevision = ref(0)

    // computed ------------------------------
    /**
     * @returns {InventoryItem[]}
     */
    const inventoryList = computed(() => {
        return [...items].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, {
                sensitivity: 'base',
            }),
        )
    })

    /**
     * returns lists of craftable item
     * @returns {InventoryItem[]}
     */
    const craftables = computed(() => {
        return items
            .filter((item) => (item.recipeList?.length ?? 0) > 0)
            .sort((a, b) =>
                a.name.localeCompare(b.name, undefined, {
                    sensitivity: 'base',
                }),
            )
    })

    /**
     * return list of tags
     * @returns {String[]}
     */
    const tagList = computed(() => {
        const tagCounts = new Map()

        for (const item of items) {
            for (const rawTag of item.tag ?? []) {
                const tag = rawTag.trim()

                if (!tag) continue

                tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
            }
        }

        return [...tagCounts.entries()]
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => a.name.localeCompare(b.name))
    })

    // Functions ------------------------------
    /**
     *
     * @param {String} id
     * @returns {InventoryItem}
     */
    function findItemById(id) {
        return items.find((item) => item.id === id)
    }

    // draft -----------------------------------

    /**
     * Saves a catalog draft and updates the shared item after Supabase confirms.
     *
     * @param {InventoryItem} draft - Item fields edited in the form.
     * @param {object} options - Whether the item exists and its recipe changes.
     * @param {boolean} options.isExisting - Whether the item already exists in Supabase.
     * @param {object[]} options.sourceRecipes - Recipe drafts for the existing item.
     * @param {string[]} options.removedRecipeIds - IDs of saved recipes to remove.
     * @returns {Promise<void>}
     */
    async function saveDraft(draft, { isExisting, sourceRecipes, removedRecipeIds }) {
        const ingredientsChanged = await saveCatalogItemDraft(
            draft,
            sourceRecipes,
            removedRecipeIds,
            { createItem: !isExisting },
        )

        const existingItem = findItemById(draft.id)

        if (
            !isExisting ||
            !existingItem ||
            existingItem.name !== draft.name ||
            ingredientsChanged
        ) {
            catalogRevision.value += 1
        }

        if (!existingItem) return

        existingItem.name = draft.name
        existingItem.description = draft.description
        existingItem.outputUnit = draft.outputUnit
        existingItem.tag = [...draft.tag]
        existingItem.grade = draft.grade

        if (ingredientsChanged) {
            existingItem.recipesLoaded = false
        }
    }

    /**
     * Fetches one Catalog page, updates the shared collection, and returns matching IDs.
     * @param {string} term - Item name to search for.
     * @param {Parameters<typeof fetchCatalogRows>[1]} [options] - Query settings.
     * @returns {Promise<string[]>}
     */
    async function searchCatalog(term, options) {
        const rows = await fetchCatalogRows(term, options)
        if (options?.signal?.aborted) return []

        const visibleIds = new Set(items.map((item) => item.id))

        for (const row of rows) {
            const item = getOrCreateCatalogItem(row)

            if (!visibleIds.has(item.id)) {
                items.push(item)
                visibleIds.add(item.id)
            }
        }

        return rows.map((row) => row.id)
    }

    /**
     * Loads recipes into the shared item used by the crafting canvas.
     * @param {InventoryItem} item - Item whose recipes should be loaded.
     * @param {{ checkAvailability?: boolean, refresh?: boolean }} [options]
     * @returns {Promise<void>}
     */
    async function loadItemRecipes(item, { checkAvailability = false, refresh = false } = {}) {
        if (!refresh && item.recipesLoaded) return
        if (!checkAvailability && item.hasRecipe !== true && item.recipeList.length === 0) return

        const { rows, craftableIds } = await fetchItemRecipeRows(item.id)
        const recipes = mapRecipes(rows, craftableIds, getOrCreateCatalogItem)

        item.recipeList.splice(0)

        for (const recipe of recipes) {
            if (!item.recipeList.some((existing) => existing.id === recipe.id)) {
                item.addRecipe(recipe)
            }
        }

        item.recipesLoaded = true
    }

    /**
     * Loads shared item models for restoring saved crafting tasks.
     * @param {string[]} itemIds - Catalog item UUIDs.
     * @returns {Promise<Map<string, InventoryItem>>}
     */
    async function loadCatalogItemsByIds(itemIds) {
        const rows = await fetchCatalogRowsByIds(itemIds)
        return new Map(rows.map((row) => [row.id, getOrCreateCatalogItem(row)]))
    }

    /**
     * Loads ingredient slots and by-products for an opened recipe group.
     * @param {string} groupId - Recipe group UUID.
     */
    async function loadRecipeGroupDetails(groupId) {
        const [slots, byproductSources] = await Promise.all([
            loadRecipeGroupSlots(groupId),
            loadRecipeGroupByproducts(groupId),
        ])

        return { slots, byproductSources }
    }

    /** Loads the recipes that produce this item as a by-product. */
    async function loadItemByproductSources(item) {
        item.byproductSources = await fetchItemByproductSources(item.id)
    }

    const itemsById = new Map()
    /**
     * Returns the shared reactive inventoryStore item for a Supabase item UUID.
     * Reuses the item so owned counts and loaded recipes survive subsequent lookups.
     *
     * @param {object} row - A Supabase catalog or ingredient row.
     * @param {string} row.id - The item's Supabase UUID.
     * @param {boolean} [row.has_recipe] - Whether a recipe is available for this item.
     * @returns {InventoryItem} The shared item instance.
     */
    function getOrCreateCatalogItem(row) {
        let item = itemsById.get(row.id)

        if (!item) {
            item = reactive(mapCatalogItem(row))
            itemsById.set(row.id, item)
        }

        if (typeof row.has_recipe === 'boolean') {
            item.hasRecipe = row.has_recipe
        }

        return item
    }

    /** Removes an item from the shared cache and refreshes the current search. */
    function removeCachedItem(itemId) {
        itemsById.delete(itemId)

        const index = items.findIndex((item) => item.id === itemId)
        if (index !== -1) items.splice(index, 1)

        catalogRevision.value += 1
    }

    async function deleteItem(itemId, fingerprint) {
        await deleteCatalogItem(itemId, fingerprint)
        removeCachedItem(itemId)
    }

    /** Keeps shared item models in sync with edits from other sessions. */
    function startRealtime() {
        return subscribeToCatalogChanges({
            onInsert() {
                catalogRevision.value += 1
            },
            onUpdate(row) {
                // Keep your existing cached-item update logic here.
                const cachedItem = itemsById.get(row.id)

                // An item outside the loaded pages may now match the current search.
                if (!cachedItem) {
                    catalogRevision.value += 1
                    return
                }

                const updated = mapCatalogItem(row)
                const nameChanged = cachedItem.name !== updated.name

                cachedItem.name = updated.name
                cachedItem.description = updated.description
                cachedItem.outputUnit = updated.outputUnit
                cachedItem.grade = updated.grade
                cachedItem.tag = [...updated.tag]

                if (nameChanged) catalogRevision.value += 1
            },
            onDelete(itemId) {
                if (itemId) removeCachedItem(itemId)
            },
            onRecipeChange({ new: newRow, old: oldRow }) {
                const outputItemId = newRow?.output_item_id ?? oldRow?.output_item_id

                if (outputItemId) {
                    const item = itemsById.get(outputItemId)
                    if (item) item.recipesLoaded = false
                } else {
                    // A delete event may only include the recipe's primary key.
                    invalidateCachedRecipes()
                }

                catalogRevision.value += 1
            },
            onIngredientChange() {
                invalidateCachedRecipes()
                catalogRevision.value += 1
            },
        })
    }

    /** Marks shared recipe data for reload on its next use. */
    function invalidateCachedRecipes() {
        for (const item of itemsById.values()) {
            item.recipesLoaded = false
        }
    }

    return {
        items,
        catalogRevision,
        inventoryList,
        craftables,
        tagList,
        findItemById,
        saveDraft,
        searchCatalog,
        loadItemRecipes,
        loadCatalogItemsByIds,
        loadRecipeGroups,
        loadRecipeGroupDetails,
        loadRecipeSlotChoices,
        loadItemByproductSources,
        searchIngredientItems,
        getOrCreateCatalogItem,
        deleteItem,
        loadCatalogRecipeRows,
        previewCatalogItemDelete,
        startRealtime,
    }
})
