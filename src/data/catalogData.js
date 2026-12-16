import { InventoryItem } from '@/models/inventoryItem.js'
import { supabase } from '../api/supabase.js'
import { mapCatalogItem } from '../mappers/catalogItemMapper.js'

export const CATALOG_PAGE_SIZE = 20

/**
 * Fetches one page of crafting items from Supabase and stores new items
 * in the shared inventoryStore collection.
 *
 * @param {string|null} [options.userId=null] - Signed-in user ID for stock reads.
 * @param {string} [search] - Item name to match, ignoring case.
 * @param {object} [options] - Pagination and filter settings.
 * @param {number} [options.page=0] - Zero-based page number.
 * @param {AbortSignal} [options.signal] - Cancels an outdated request.
 * @param {string} [options.recipeFilter='All'] - Filter by recipe availability.
 * @returns {Promise<string[]>} UUIDs from this page, including items already cached.
 */
export async function fetchCatalogRows(
    search = '',
    {
        userId = null,
        page = 0,
        signal,
        recipeFilter = 'All',
        stockFilter = 'All',
        allItems = false,
    } = {},
) {
    const term = search.trim()
    const start = page * CATALOG_PAGE_SIZE

    // Sort by name and UUID so items with the same name have a stable order across pages
    const itemFields = 'id, name, grade, description, output_unit, tag'
    const table = allItems
        ? 'inventory_item'
        : userId
          ? 'crafting_catalog_with_stock'
          : 'crafting_catalog'

    const fields = allItems
        ? itemFields
        : userId
          ? `${itemFields}, has_recipe, stock_count`
          : `${itemFields}, has_recipe`

    let query = supabase
        .from(table)
        .select(fields)
        .order('name')
        .order('id')
        .range(start, start + CATALOG_PAGE_SIZE - 1)

    if (term) query = query.ilike('name', `%${term}%`)
    if (signal) query = query.abortSignal(signal)

    // Filters
    if (!allItems) {
        if (recipeFilter === 'Has Recipe') query = query.eq('has_recipe', true)
        if (recipeFilter === 'No Recipe') query = query.eq('has_recipe', false)

        if (stockFilter === 'In Stock') query = query.gt('stock_count', 0)
        if (stockFilter === 'Out of Stock') query = query.eq('stock_count', 0)
    }

    const { data, error } = await query
    if (error) throw error
    return signal?.aborted ? [] : data
}

/**
 * Fetches an item's recipes from Supabase and attaches them to its recipe list.
 * Marks which direct ingredients can be crafted so the canvas can load their
 * recipes when the user expands them.
 *
 * @param {InventoryItem} item - The item whose recipes should be loaded.
 * @returns {Promise<void>} Resolves after the recipes are attached or the fetch is skipped.
 */
export async function fetchItemRecipeRows(itemId) {
    const { data, error } = await supabase
        .from('recipes')
        .select(
            `
            id, recipe_group_id, method, station, output_min, output_max,
        recipe_ingredient (
            id, item_id, recipe_group_slot_id, count, position,
            item:inventory_item!item_id(id, name, grade, description, output_unit, tag),
                recipe_ingredient_option (
                    required_count,
                    item:inventory_item!item_id(id, name, grade, description, output_unit, tag)
                )
            ),
            recipe_byproduct (
                output_min, output_max, chance,
                item:inventory_item!item_id(id, name, grade, description, output_unit, tag)
            )
        `,
        )
        .eq('output_item_id', itemId)
        .order('id')

    if (error) throw error

    // recipe dependency
    const ingredientIds = [
        ...new Set(
            data
                .flatMap((recipe) => recipe.recipe_ingredient)
                .flatMap(({ item, recipe_ingredient_option: options }) => [
                    item?.id,
                    ...(options ?? []).map((option) => option.item?.id),
                ])
                .filter(Boolean),
        ),
    ]

    const craftableIds = new Set()

    if (ingredientIds.length) {
        const { data: matches, error: lookupError } = await supabase
            .from('crafting_catalog')
            .select('id')
            .in('id', ingredientIds)
            .eq('has_recipe', true)

        if (lookupError) throw lookupError

        for (const { id } of matches) craftableIds.add(id)
    }

    return { rows: data, craftableIds }
}

/**
 * Fetches raw Catalog rows for the given item UUIDs.
 * @param {string[]} itemIds - Catalog item UUIDs.
 * @returns {Promise<object[]>}
 */
export async function fetchCatalogRowsByIds(itemIds) {
    if (!itemIds.length) return []

    const { data, error } = await supabase
        .from('crafting_catalog')
        .select('id, name, grade, description, output_unit, tag, has_recipe')
        .in('id', [...new Set(itemIds)])

    if (error) throw error
    return data
}

/** Loads recipe group headers for one catalog item. */
export async function loadRecipeGroups(itemId) {
    const { data, error } = await supabase
        .from('recipe_group')
        .select('id')
        .eq('output_item_id', itemId)
        .order('id')

    if (error) throw error
    return data
}

/** Loads the ordered ingredient slots for an opened recipe group. */
export async function loadRecipeGroupSlots(groupId) {
    const { data, error } = await supabase
        .from('recipe_group_slot')
        .select('id, position')
        .eq('recipe_group_id', groupId)
        .order('position', { nullsFirst: false })
        .order('id')

    if (error) throw error
    return data
}

/** Loads one page of source ingredient choices for an opened slot. */
export async function loadRecipeSlotChoices(slotId, offset = 0) {
    const pageSize = 25
    const { data, error } = await supabase
        .from('recipe_ingredient')
        .select(
            `
                id, recipe_id, count,
                item:inventory_item!item_id(id, name, grade),
                recipe_ingredient_option (
                    required_count,
                    item:inventory_item!item_id(id, name, grade)
                )
            `,
        )
        .eq('recipe_group_slot_id', slotId)
        .order('id')
        .range(offset, offset + pageSize)

    if (error) throw error

    return {
        choices: data.slice(0, pageSize),
        hasMore: data.length > pageSize,
    }
}

/**
 * Loads one page of catalog matches for the ingredient picker.
 * @param {string} search - Item name or partial name.
 * @param {number} [offset=0] - Number of database rows already loaded.
 * @returns {Promise<{ items: InventoryItem[], hasMore: boolean }>}
 */
export async function searchIngredientItems(search, offset = 0) {
    const term = search.trim()
    const pageSize = 20
    if (term.length < 2) return { items: [], hasMore: false }

    const { data, error } = await supabase
        .from('inventory_item')
        .select('id, name, grade')
        .ilike('name', `%${term}%`)
        .order('name')
        .order('id')
        .range(offset, offset + pageSize)

    if (error) throw error

    return {
        items: data.slice(0, pageSize).map(mapCatalogItem),
        hasMore: data.length > pageSize,
    }
}

/**
 * Loads by-products for the source recipes in an opened catalog group.
 * @param {string} groupId - Recipe group UUID.
 */
export async function loadRecipeGroupByproducts(groupId) {
    const { data, error } = await supabase
        .from('recipes')
        .select(
            `
            id, bdo_recipe_key,
            recipe_byproduct (
                item_id, output_min, output_max, chance,
                item:inventory_item!item_id(name)
            )
        `,
        )
        .eq('recipe_group_id', groupId)
        .order('id')

    if (error) throw error

    return data.filter((recipe) => recipe.recipe_byproduct.length > 0)
}

export async function fetchCatalogItemOwner(itemId) {
    const { data, error } = await supabase
        .from('inventory_item')
        .select('created_by')
        .eq('id', itemId)
        .single()

    if (error) throw error
    return data.created_by
}
