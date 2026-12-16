<script setup>
import { VueFlow, Background, Controls } from '@xyflow/vue'
import CraftNode from './CraftNode.vue'
import '@xyflow/vue/style.css'
import { computed, nextTick } from 'vue'
import { useCraftDependencies } from '@/composables/useCraftDependencies.js'
import { restoreCraftGraph } from '@/graph/restoreCraftGraph.js'
import { useCatalogStore } from '@/stores/inventory-store.js'
import { snapshotCraftGraph } from '@/graph/snapshotCraftGraph.js'
import { summarizeMaterials } from '@/graph/summarize-materials.js'
import CraftMaterialsPanel from './CraftMaterialsPanel.vue'

const catalogStore = useCatalogStore()

const props = defineProps({
    canvas: { type: Object, required: true },
})

const materials = computed(() => summarizeMaterials(props.canvas))

const emit = defineEmits([
    'update:nodes',
    'update:viewport',
    'centered',
    'graph-change',
    'update-task-quantity',
])

// center nodes
let flowInstance = null

/**
 * centers canvas
 */
async function centerGraph() {
    await nextTick()

    if (!flowInstance) return

    const centered = await flowInstance.fitView({
        maxZoom: 1,
        padding: '10%',
        duration: 250,
    })

    if (centered) {
        emit('update:viewport', flowInstance.getViewport())
        emit('centered')
    }
}

/**
 * calls centerGraph on initialization (every time the set of canvas is shown)
 */
async function onInit(flow) {
    flowInstance = flow
    const canvas = props.canvas

    if (!canvas.graphRestored) {
        canvas.graphRestored = true

        const rootTask = canvas.nodes.find((node) => node.id === canvas.id)?.data.task

        try {
            await restoreCraftGraph(canvas, rootTask?.graphState, catalogStore.loadItemRecipes)
        } catch (error) {
            console.error('Could not restore crafting dependencies', error)
        }
    }

    if (props.canvas.hasCentered) {
        await flow.setViewport({
            ...props.canvas.viewport,
        })

        return
    }

    // New canvas: center it for the first time.
    await centerGraph()
}


const { openHandles, closeDependency, getAncestorItemIds, openOrCloseDependency } =
    useCraftDependencies(() => props.canvas)

/**
 * Switches a node's recipe, closes its old dependencies, and saves the graph.
 * @param {string} nodeId - Vue Flow node ID.
 * @param {import('@/models/craftItem.js').CraftItem} task
 * @param {number} index - Index in the item's recipe list.
 */
function changeTaskRecipe(nodeId, task, index) {
    const canvas = props.canvas

    for (const handleId of openHandles(nodeId)) {
        const slot = Number(handleId.slice('ingredient-'.length))
        closeDependency(nodeId, slot)
    }

    task.selectedRecipeIndex = index

    emit('graph-change', {
        taskId: canvas.id,
        graphState: snapshotCraftGraph(canvas),
    })
}

/** Closes the replaced ingredient's branch and saves the new choice. */
function saveIngredientChange(nodeId, slot) {
    const canvas = props.canvas
    closeDependency(nodeId, slot)
    emit('graph-change', { taskId: canvas.id, graphState: snapshotCraftGraph(canvas) })
}

/** Toggles a dependency and emits a snapshot when the edge list changes. */
async function toggleAndSave(nodeId, index) {
    const canvas = props.canvas
    const previousEdges = canvas.edges

    await openOrCloseDependency(nodeId, index)

    if (canvas.edges !== previousEdges) {
        emit('graph-change', { taskId: canvas.id, graphState: snapshotCraftGraph(canvas) })
    }
}

/**
 * Requests a save for a root task or updates a dependency's local batches.
 * @param {import('@/models/craftItem.js').CraftItem} task
 * @param {number} quantity
 */
function setTaskQuantity(task, quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return
    if (quantity === task.qty) return

    if (task.id === props.canvas.id) {
        emit('update-task-quantity', { task, quantity })
        return
    }

    task.qty = quantity
    emit('graph-change', {
        taskId: props.canvas.id,
        graphState: snapshotCraftGraph(props.canvas),
    })
}
</script>

<template>
    <div class="crafting-canvas">
        <VueFlow
            :nodes="canvas.nodes"
            :edges="canvas.edges"
            @update:nodes="emit('update:nodes', $event)"
            :default-viewport="canvas.viewport"
            :nodes-connectable="false"
            :edges-reconnectable="false"
            :delete-key-code="null"
            @init="onInit"
            @viewport-change-end="emit('update:viewport', $event)"
        >
            <template #node-craft="{ id, data }">
                <CraftNode
                    :task="data.task"
                    :is-dependency="id !== canvas.id"
                    :ancestor-item-ids="getAncestorItemIds(id)"
                    :open-handles="openHandles(id)"
                    @toggle-ingredient="toggleAndSave(id, $event)"
                    @replacement-change="saveIngredientChange(id, $event)"
                    @update-qty="setTaskQuantity(data.task, $event)"
                    @update-recipe="changeTaskRecipe(id, data.task, $event)"
                />
            </template>
            <Background />
            <Controls position="bottom-right" />
        </VueFlow>
        <CraftMaterialsPanel :materials="materials" />
    </div>
</template>

<style lang="scss" scoped>
@use '../../scss/variables' as theme;

.crafting-canvas {
    position: absolute;
    inset: 0;

    --xy-edge-stroke: var(--app-connector);
    --xy-edge-stroke-width: 1.5;
    --xy-background-color: var(--app-page);
}
</style>
