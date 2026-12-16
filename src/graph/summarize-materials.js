// this file is ai generated

function addTotal(totals, item, count) {
    const previous = totals.get(item.id)
    totals.set(item.id, { item, count: (previous?.count ?? 0) + count })
}

export function summarizeMaterials(canvas) {
    const nodesById = new Map(canvas.nodes.map((node) => [node.id, node]))
    const childrenBySource = new Map()
    const raw = new Map()
    const unexpanded = new Map()
    const visited = new Set()
    const levels = new Map()

    for (const edge of canvas.edges) {
        if (!childrenBySource.has(edge.source)) {
            childrenBySource.set(edge.source, new Map())
        }
        childrenBySource.get(edge.source).set(edge.sourceHandle, edge.target)
    }

    function visit(nodeId) {
        if (visited.has(nodeId)) return null
        visited.add(nodeId)

        const task = nodesById.get(nodeId)?.data?.task
        const recipe = task?.item?.recipeList[task.selectedRecipeIndex]
        if (!recipe) return null

        let deepestChildTier = 0

        for (const [index, ingredient] of recipe.recipe.entries()) {
            const choice = task.getIngredientChoice(index)
            const item = ingredient.getItem(choice)
            if (!item) continue

            const count = ingredient.getRequiredCount(choice) * task.qty
            const childId = childrenBySource.get(nodeId)?.get(`ingredient-${index}`)
            const child = nodesById.get(childId)

            if (child?.data?.task?.item?.id === item.id) {
                const childTier = visit(childId)

                if (childTier !== null) {
                    deepestChildTier = Math.max(deepestChildTier, childTier)

                    if (!levels.has(childTier)) levels.set(childTier, new Map())
                    addTotal(levels.get(childTier), item, count)
                    continue
                }
            }

            addTotal(item.hasRecipe || item.isCraftable ? unexpanded : raw, item, count)
        }

        return deepestChildTier + 1
    }

    visit(canvas.id, 1)

    return {
        raw: [...raw.values()],
        unexpanded: [...unexpanded.values()],
        levels: [...levels.entries()]
            .sort(([a], [b]) => a - b)
            .map(([level, totals]) => ({
                level,
                items: [...totals.values()],
            })),
    }
}
