import { supabase } from './supabase.js'

/** Listens for Catalog item changes and returns a cleanup function. */
export function subscribeToCatalogChanges({
    onInsert,
    onUpdate,
    onDelete,
    onRecipeChange,
    onIngredientChange,
}) {
    const channel = supabase
        .channel('catalog-item-changes')
        .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'inventory_item' },
            () => onInsert(),
        )
        .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'inventory_item' },
            ({ new: row }) => onUpdate(row),
        )
        .on(
            'postgres_changes',
            { event: 'DELETE', schema: 'public', table: 'inventory_item' },
            ({ old: row }) => onDelete(row.id),
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'recipes' }, (payload) =>
            onRecipeChange(payload),
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'recipe_ingredient' }, () =>
            onIngredientChange(),
        )
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'recipe_ingredient_option' },
            () => onIngredientChange(),
        )
        .subscribe()

    return () => supabase.removeChannel(channel)
}
