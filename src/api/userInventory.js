import { supabase } from './supabase.js'

export async function saveOwnedCount(userId, itemId, count) {
    if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error('Enter a non-negative whole number.')
    }

    const { error } = await supabase
        .from('user_inventory')
        .upsert({ user_id: userId, item_id: itemId, count }, { onConflict: 'user_id,item_id' })

    if (error) throw error
}

/**
 * Loads the saved stock counts for one user.
 * @param {string} userId - Supabase Auth user UUID.
 */
export async function loadOwnedCounts(userId) {
    const { data, error } = await supabase
        .from('user_inventory')
        .select('item_id, count')
        .eq('user_id', userId)

    if (error) throw error
    return data
}

/** Subscribes to stock upserts for one account and returns a cleanup function. */
export function subscribeToOwnedCounts(userId, onChange) {
    const options = {
        schema: 'public',
        table: 'user_inventory',
        filter: `user_id=eq.${userId}`,
    }

    const channel = supabase
        .channel(`owned-inventory:${userId}`)
        .on('postgres_changes', { ...options, event: 'INSERT' }, ({ new: row }) => {
            onChange(row)
        })
        .on('postgres_changes', { ...options, event: 'UPDATE' }, ({ new: row }) => {
            onChange(row)
        })
        .subscribe()

    return () => supabase.removeChannel(channel)
}
