<script setup>
import { useCraftCanvases } from '@/composables/useCraftCanvases.js'
import CraftCanvas from '../components/utility/CraftCanvas.vue'
import CraftCanvasTaskSidebar from '../components/utility/CraftCanvasTaskSidebar.vue'
import { inject, ref, watch } from 'vue'
import { CraftItem } from '@/models/craftItem.js'
import { loadCraftTaskRows } from '@/api/craftTasks.js'
import { useCatalogStore } from '@/stores/inventory-store.js'
import { useToastStore } from '@/stores/toast-store.js'
import { useCraftStore } from '@/stores/craft-store.js'

const catalogStore = useCatalogStore()
const craftStore = useCraftStore()
const toastStore = useToastStore()

const { activeTaskId, activeCanvas } = useCraftCanvases(() => craftStore.tasks)

const currentUserId = inject('currentUserId')
const loadingTasks = ref(false)
const taskLoadError = ref('')

watch(
    currentUserId,
    async (userId, _previousUserId, onCleanup) => {
        let stale = false
        let stopRealtime
        let refreshQueue = Promise.resolve()

        onCleanup(() => {
            stale = true
            void stopRealtime?.()
        })

        craftStore.tasks = []
        taskLoadError.value = ''
        loadingTasks.value = Boolean(userId)
        if (!userId) return

        try {
            const result = await craftStore.loadTasks(userId)
            if (stale || currentUserId.value !== userId) return

            craftStore.tasks = result.tasks
            if (result.missingCount > 0) {
                taskLoadError.value = 'Some saved tasks refer to unavailable catalog items.'
            }
        } catch (error) {
            if (!stale) taskLoadError.value = error.message
        } finally {
            if (!stale) loadingTasks.value = false
        }

        if (stale || currentUserId.value !== userId) return

        stopRealtime = craftStore.subscribeToCraftTasks(userId, () => {
            refreshQueue = refreshQueue
                .then(async () => {
                    if (stale || currentUserId.value !== userId) return

                    const result = await craftStore.loadTasks(userId)
                    if (stale || currentUserId.value !== userId) return

                    craftStore.reconcileTasks(result.tasks)
                    taskLoadError.value =
                        result.missingCount > 0
                            ? 'Some saved tasks refer to unavailable catalog items.'
                            : ''
                })
                .catch((error) => {
                    if (!stale) console.error('Could not refresh crafting tasks', error)
                })
        })
    },
    { immediate: true },
)

const deletingTask = ref(false)
const deleteTaskError = ref('')

/** Confirms task deletion and shows an error if the save fails. */
async function removeTask(task) {
    const userId = currentUserId.value
    if (!userId || !task || deletingTask.value) return

    if (!window.confirm(`Delete the crafting task for ${task.item.name}?`)) return

    deletingTask.value = true
    const isCurrent = () => currentUserId.value === userId

    try {
        await craftStore.deleteTask(userId, task, isCurrent)
    } catch (error) {
        if (isCurrent()) {
            toastStore.showError(error?.message || 'Could not delete the crafting task.')
        }
    } finally {
        deletingTask.value = false
    }
}

/** Saves graph snapshots for each task in the order they were emitted. */
async function onGraphChange({ taskId, graphState }) {
    const userId = currentUserId.value
    if (!userId) return

    const isCurrent = () => currentUserId.value === userId

    try {
        await craftStore.saveGraph(userId, taskId, graphState, isCurrent)
    } catch (error) {
        console.error('Could not save task dependencies', error)

        if (isCurrent()) {
            toastStore.showError('Could not save your crafting task changes.')
        }
    }
}

const savingQuantities = new Set()

/** Saves a root task's batch quantity before updating its display. */
async function onTaskQuantityChange({ task, quantity }) {
    const userId = currentUserId.value
    if (!userId || savingQuantities.has(task.id)) return

    savingQuantities.add(task.id)
    const isCurrent = () => currentUserId.value === userId

    try {
        await craftStore.saveQuantity(userId, task, quantity, isCurrent)
    } catch (error) {
        console.error('Could not save the batch quantity', error)

        if (isCurrent()) {
            toastStore.showError('Could not save the batch quantity.')
        }
    } finally {
        savingQuantities.delete(task.id)
    }
}
</script>

<template>
    <div class="utility-view d-flex flex-column flex-grow-1 overflow-hidden">
        <p v-if="taskLoadError" class="alert alert-danger m-3 mb-0 flex-shrink-0" role="alert">
            {{ taskLoadError }}
        </p>
        <div class="canvas-workspace">
            <CraftCanvas
                v-if="activeCanvas"
                :key="activeTaskId"
                :canvas="activeCanvas"
                @update:nodes="activeCanvas.nodes = $event"
                @update:viewport="activeCanvas.viewport = $event"
                @centered="activeCanvas.hasCentered = true"
                @graph-change="onGraphChange"
                @update-task-quantity="onTaskQuantityChange"
            />
            <p v-else-if="!loadingTasks && !taskLoadError" class="empty-canvas">
                No crafting tasks yet. Add one from the sidebar.
            </p>
            <CraftCanvasTaskSidebar
                v-model:active-task-id="activeTaskId"
                :loading="loadingTasks"
                :deleting="deletingTask"
                @delete-task="removeTask"
            />
        </div>
    </div>
</template>

<style scoped>
.canvas-workspace {
    position: relative;
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
}
.empty-canvas {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    padding: 1rem;
    text-align: center;
    pointer-events: none;
}
</style>
