import { InventoryItem } from '@/models/inventoryItem.js'

export const catalogGrades = ['white', 'green', 'blue', 'yellow', 'red', 'purple']

/** Converts a grade label to its catalog code, or null for no grade. */
export function toCatalogGradeCode(grade) {
    if (grade == null) return null

    const code = catalogGrades.indexOf(grade)
    if (code === -1) throw new Error('Select a valid catalog grade.')
    return code
}

/**
 * Creates an item model from a full or partial Supabase catalog row.
 * @param {object} row - Catalog item or nested ingredient row.
 * @returns {InventoryItem} A fresh item model.
 */
export function mapCatalogItem(row) {
    return new InventoryItem({
        id: row.id,
        name: row.name ?? 'Unknown item',
        grade: row.grade == null ? null : catalogGrades[row.grade],
        description: row.description ?? '',
        outputUnit: row.output_unit ?? '',
        tag: row.tag ?? [],
    })
}
