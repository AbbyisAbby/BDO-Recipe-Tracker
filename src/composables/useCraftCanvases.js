import { computed, reactive, ref, watch } from 'vue'

// View state belongs to the task; inventoryStore references remain on the CraftItem.
/**
 * Maps task id to canvas id and return selected task/canvas
 * @param {Function} getTasks craftStore.tasks
 * @returns activeTaskId, activeCanvas
 */
export function useCraftCanvases(getTasks) {
    // map task to canvas
    const canvases = reactive({})
    const activeTaskId = ref(null)

    watch(
        () => [...getTasks()],
        (tasks) => {
            for (const task of tasks) {
                if (!canvases[task.id]) {
                    canvases[task.id] = {
                        id: task.id,
                        hasCentered: false,
                        graphRestored: false,
                        nodes: [
                            {
                                id: task.id,
                                type: 'craft',
                                position: { x: 200, y: 200 },
                                data: { task },
                            },
                        ],
                        edges: [],
                        viewport: { x: 0, y: 0, zoom: 1 },
                    }
                } else {
                    const root = canvases[task.id].nodes.find((node) => node.id === task.id)
                    if (root) root.data = { task }
                }
            }

            const taskIds = new Set(tasks.map((task) => task.id))
            for (const id of Object.keys(canvases)) {
                if (!taskIds.has(id)) delete canvases[id]
            }
            if (!taskIds.has(activeTaskId.value)) {
                activeTaskId.value = tasks[0]?.id ?? null
            }
        },
        { immediate: true },
    )

    const activeCanvas = computed(() => canvases[activeTaskId.value])
    return { activeTaskId, activeCanvas }
}
