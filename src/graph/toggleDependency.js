import { CraftItem } from '@/models/craftItem.js'
import { reactive } from 'vue'

const CARD_WIDTH = 320
const COLUMN_GAP = 96
const ROW_GAP = 32

/**
 * Places a new dependency to the right of its parent, clear of existing cards.
 */
function findDependencyPosition(nodes, parent, dependencyTask) {
    const x = parent.position.x + CARD_WIDTH + COLUMN_GAP
    let y = parent.position.y

    const estimateHeight = (task) => 200 + (task?.selectedRecipe?.recipe.length ?? 0) * 90

    const newHeight = estimateHeight(dependencyTask)

    const obstacles = nodes
        .filter((node) => node.position.x < x + CARD_WIDTH && node.position.x + CARD_WIDTH > x)
        .sort((a, b) => a.position.y - b.position.y)

    for (const node of obstacles) {
        const top = node.position.y
        const bottom = top + (node.measured?.height ?? estimateHeight(node.data.task))

        if (y + newHeight + ROW_GAP <= top) break
        if (y < bottom + ROW_GAP) y = bottom + ROW_GAP
    }

    return { x, y }
}

export function toggleDependency(canvas, parentId, ingredientIndex) {
    const handleId = `ingredient-${ingredientIndex}`

    const existingEdge = canvas.edges.find(
        (edge) => edge.source === parentId && edge.sourceHandle === handleId,
    )

    // Already open: remove this dependency and all its descendants.
    if (existingEdge) {
        const removing = new Set([existingEdge.target])

        const closedNode = canvas.nodes.find((node) => node.id === existingEdge.target)

        if (closedNode) {
            const siblingsBelow = canvas.edges
                .filter((edge) => edge.source === parentId && !removing.has(edge.target))
                .map((edge) => canvas.nodes.find((node) => node.id === edge.target))
                .filter(
                    (node) =>
                        node &&
                        Math.abs(node.position.x - closedNode.position.x) < 1 &&
                        node.position.y > closedNode.position.y,
                )
                .sort((a, b) => a.position.y - b.position.y)

            if (siblingsBelow.length) {
                const shift = siblingsBelow[0].position.y - closedNode.position.y
                const moving = new Set(siblingsBelow.map((node) => node.id))

                for (const nodeId of moving) {
                    for (const edge of canvas.edges) {
                        if (edge.source === nodeId && !removing.has(edge.target)) {
                            moving.add(edge.target)
                        }
                    }
                }

                canvas.nodes = canvas.nodes.map((node) =>
                    moving.has(node.id)
                        ? { ...node, position: { ...node.position, y: node.position.y - shift } }
                        : node,
                )
            }
        }

        // Newly added IDs are also visited by this loop.
        for (const nodeId of removing) {
            for (const edge of canvas.edges) {
                if (edge.source === nodeId) {
                    removing.add(edge.target)
                }
            }
        }

        canvas.edges = canvas.edges.filter(
            (edge) => !removing.has(edge.source) && !removing.has(edge.target),
        )

        canvas.nodes = canvas.nodes.filter((node) => !removing.has(node.id))

        return
    }

    const parent = canvas.nodes.find((node) => node.id === parentId)
    if (!parent) return

    const parentTask = parent.data.task
    const recipe = parentTask.item?.recipeList[parentTask.selectedRecipeIndex]

    const ingredient = recipe?.recipe[ingredientIndex]
    const item = ingredient?.getItem(parentTask.getIngredientChoice(ingredientIndex))
    if (!item?.isCraftable) return

    // Prevent circular recipes from expanding indefinitely.
    const ancestors = new Set([parentId])

    for (const nodeId of ancestors) {
        for (const edge of canvas.edges) {
            if (edge.target === nodeId) {
                ancestors.add(edge.source)
            }
        }
    }

    const createsCycle = canvas.nodes.some(
        (node) => ancestors.has(node.id) && node.data.task.item?.id === item.id,
    )

    if (createsCycle) return

    //
    const dependencyTask = reactive(
        new CraftItem({
            item,
            qty: 1,
        }),
    )

    canvas.nodes = [
        ...canvas.nodes,
        {
            id: dependencyTask.id,
            type: 'craft',
            position: findDependencyPosition(canvas.nodes, parent, dependencyTask),
            data: {
                task: dependencyTask,
            },
        },
    ]

    canvas.edges = [
        ...canvas.edges,
        {
            id: crypto.randomUUID(),
            source: parentId,
            type: 'smoothstep',
            sourceHandle: handleId,
            target: dependencyTask.id,
            targetHandle: 'recipe-input',
            selectable: false,
            deletable: false,
        },
    ]
}
