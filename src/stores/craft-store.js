import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { CraftItem } from '@/models/craftItem.js'
import { useCatalogStore } from '@/stores/inventory-store.js'
import {
    deleteCraftTask,
    insertCraftTask,
    loadCraftTaskRows,
    saveCraftGraph,
    saveCraftQuantity,
    subscribeToCraftTasks,
} from '@/api/craftTasks.js'

export const useCraftStore = defineStore('craft', () => {
    const tasks = ref([])

    const craftList = computed(() =>
        [...tasks.value].sort((a, b) =>
            (a.item?.name ?? '').localeCompare(b.item?.name ?? '', undefined, {
                sensitivity: 'base',
            }),
        ),
    )

    /** Adds a task once, preserving any existing model for the same UUID. */
    function addCraft(task) {
        if (tasks.value.some((existing) => existing.id === task.id)) return

        tasks.value.push(task)
    }

    function removeCraft(task) {
        const index = tasks.value.findIndex((entry) => entry.id === task.id)
        if (index !== -1) tasks.value.splice(index, 1)
    }

    const catalogStore = useCatalogStore()
    /** Loads and reconstructs saved tasks for one account. */
    async function loadTasks(userId) {
        const rows = await loadCraftTaskRows(userId)
        const items = await catalogStore.loadCatalogItemsByIds(rows.map((row) => row.item_id))
        await Promise.all([...items.values()].map((item) => catalogStore.loadItemRecipes(item)))

        const loadedTasks = rows.flatMap((row) => {
            const item = items.get(row.item_id)
            if (!item) return []

            const task = new CraftItem({
                id: row.id,
                item,
                qty: row.qty,
                graphState: row.graph_state ?? null,
            })
            task.selectRecipeById(row.selected_recipe_id)
            return [task]
        })

        return { tasks: loadedTasks, missingCount: rows.length - loadedTasks.length }
    }

    /** Creates a task and adds it to the active account's list after confirmation. */
    async function createTask(userId, task, isCurrent) {
        await catalogStore.loadItemRecipes(task.item)
        if (!isCurrent()) return false

        await insertCraftTask(userId, task)
        if (!isCurrent()) return false

        addCraft(task)
        return true
    }

    /** Deletes a saved task and removes it from the active list. */
    async function deleteTask(userId, task, isCurrent) {
        await deleteCraftTask(userId, task.id)
        if (isCurrent()) removeCraft(task)
    }

    /** Persists the root task's batch count before updating the model. */
    async function saveQuantity(userId, task, quantity, isCurrent) {
        await saveCraftQuantity(userId, task.id, quantity)
        if (isCurrent()) task.qty = quantity
    }

    const graphSaves = new Map()
    /** Saves snapshots in order for each task, even if an earlier write failed. */
    function saveGraph(userId, taskId, graphState, isCurrent) {
        const previous = graphSaves.get(taskId) ?? Promise.resolve()

        const pending = previous
            .catch(() => {
                // The previous caller handles its own error.
            })
            .then(() => {
                if (isCurrent()) return saveCraftGraph(userId, taskId, graphState)
            })
            .finally(() => {
                if (graphSaves.get(taskId) === pending) graphSaves.delete(taskId)
            })

        graphSaves.set(taskId, pending)
        return pending
    }

    /** Updates list membership while preserving models for tasks already open. */
    function reconcileTasks(loadedTasks) {
        const existingById = new Map(tasks.value.map((task) => [task.id, task]))

        tasks.value = loadedTasks.map((task) => existingById.get(task.id) ?? task)
    }

    return {
        tasks,
        craftList,
        addCraft,
        removeCraft,
        loadTasks,
        createTask,
        deleteTask,
        saveQuantity,
        saveGraph,
        subscribeToCraftTasks,
        reconcileTasks,
    }
})
