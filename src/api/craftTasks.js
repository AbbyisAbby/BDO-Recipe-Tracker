import { supabase } from './supabase.js'

/**
 * Loads the saved crafting tasks for one user.
 * @param {string} userId - Supabase Auth user UUID.
 */
export async function loadCraftTaskRows(userId) {
    const { data, error } = await supabase
        .from('craft_task')
        .select('id, item_id, qty, selected_recipe_id, graph_state')
        .eq('user_id', userId)
        .order('created_at')
        .order('id')

    if (error) throw error
    return data
}

/**
 * Saves a new crafting task to Supabase.
 *
 * @param {string} userId - The signed-in user's Supabase Auth UUID.
 * @param {import('../models/craftItem.js').CraftItem} task - The task to save.
 * @returns {Promise<void>}
 */
export async function insertCraftTask(userId, task) {
    const { error } = await supabase.from('craft_task').insert({
        id: task.id,
        user_id: userId,
        item_id: task.item.id,
        qty: task.qty,
        selected_recipe_id: task.selectedRecipeSource?.id ?? null,
    })

    if (error) throw error
}

/**
 * Deletes one task belonging to the current user.
 * @param {string} userId - Supabase Auth user UUID.
 * @param {string} taskId - Saved crafting task UUID.
 */
export async function deleteCraftTask(userId, taskId) {
    const { data, error } = await supabase
        .from('craft_task')
        .delete()
        .eq('user_id', userId)
        .eq('id', taskId)
        .select('id')
        .maybeSingle()

    if (error) throw error
    if (!data) throw new Error('The task could not be deleted.')
}

/**
 * Saves the open dependency branches for one owned task.
 * @param {string} userId - Supabase Auth user UUID.
 * @param {string} taskId - Root crafting task UUID.
 * @param {object} graphState - Serializable snapshot of the open branches.
 */
export async function saveCraftGraph(userId, taskId, graphState) {
    const { data, error } = await supabase
        .from('craft_task')
        .update({
            selected_recipe_id: graphState.rootRecipeId,
            graph_state: graphState,
        })
        .eq('user_id', userId)
        .eq('id', taskId)
        .select('id')
        .maybeSingle()

    if (error) throw error
    if (!data) throw new Error('The task graph could not be saved.')
}

/**
 * Saves the batch quantity for one owned crafting task.
 * @param {string} userId - Supabase Auth user UUID.
 * @param {string} taskId - Saved task UUID.
 * @param {number} quantity - Number of batches.
 */
export async function saveCraftQuantity(userId, taskId, quantity) {
    const { data, error } = await supabase
        .from('craft_task')
        .update({ qty: quantity })
        .eq('user_id', userId)
        .eq('id', taskId)
        .select('id')
        .maybeSingle()

    if (error) throw error
    if (!data) throw new Error('The task quantity could not be saved.')
}

/** Watches task-list changes for one owner and returns a cleanup function. */
export function subscribeToCraftTasks(userId, onChange) {
    const channel = supabase
        .channel(`craft-tasks:${userId}`, { config: { private: true } })
        .on('broadcast', { event: 'tasks-changed' }, onChange)
        .subscribe((status) => {
            if (status === 'SUBSCRIBED') onChange()
        })

    return () => supabase.removeChannel(channel)
}
