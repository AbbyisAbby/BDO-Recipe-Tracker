import { toggleDependency } from '@/graph/toggleDependency.js'
import { useCatalogStore } from '@/stores/inventory-store'

const catalogStore = useCatalogStore()

export function useCraftDependencies(getCanvas) {
    function openHandles(nodeId) {
        return getCanvas()
            .edges.filter((edge) => edge.source === nodeId)
            .map((edge) => edge.sourceHandle)
    }

    function closeDependency(nodeId, index) {
        if (openHandles(nodeId).includes(`ingredient-${index}`)) {
            toggleDependency(getCanvas(), nodeId, index)
        }
    }

    // list of opened nodes
    function getAncestorItemIds(startId) {
        const visited = new Set()
        const itemIds = new Set()
        const pending = [startId]

        while (pending.length) {
            const nodeId = pending.pop()

            if (visited.has(nodeId)) continue
            visited.add(nodeId)

            const node = getCanvas().nodes.find((node) => node.id === nodeId)

            const item = node?.data.task.item
            if (item) itemIds.add(item.id)

            // Walk backward toward the main node.
            for (const edge of getCanvas().edges) {
                if (edge.target === nodeId) {
                    pending.push(edge.source)
                }
            }
        }

        return [...itemIds]
    }

    //

    const pendingDependencies = new Set()

    async function openOrCloseDependency(nodeId, index) {
        const canvas = getCanvas()
        const handle = `ingredient-${index}`

        if (openHandles(nodeId).includes(handle)) {
            toggleDependency(canvas, nodeId, index)
            return
        }

        const key = `${nodeId}:${handle}`
        if (pendingDependencies.has(key)) return

        const node = canvas.nodes.find((node) => node.id === nodeId)
        const task = node?.data.task
        const recipe = task?.selectedRecipe
        const ingredient = recipe?.recipe[index]
        const item = ingredient?.getItem(task.getIngredientChoice(index))

        if (!item) return

        pendingDependencies.add(key)
        try {
            await catalogStore.loadItemRecipes(item)

            // The user may have changed the recipe or ingredient while loading.
            if (
                getCanvas() === canvas &&
                canvas.nodes.includes(node) &&
                task.selectedRecipe === recipe &&
                ingredient.getItem(task.getIngredientChoice(index)) === item
            ) {
                toggleDependency(canvas, nodeId, index)
            }
        } catch (error) {
            console.error(`Could not load the recipe for ${item.name}`, error)
        } finally {
            pendingDependencies.delete(key)
        }
    }

    return {
        openHandles,
        closeDependency,
        getAncestorItemIds,
        openOrCloseDependency,
    }
}
