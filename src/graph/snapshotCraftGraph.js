/**
 * Captures open branches by ingredient slot, item UUID, and recipe UUID.
 */
export function snapshotCraftGraph(canvas) {
    const tasksByNodeId = new Map(canvas.nodes.map(({ id, data }) => [id, data.task]))

    /** Copies a task's ingredient choices by recipe UUID and ingredient slot. */
    function copyChoices(task) {
        return Object.fromEntries(
            Object.entries(task?.ingredientChoices ?? {}).map(([recipeId, slots]) => [
                recipeId,
                { ...slots },
            ]),
        )
    }

    function readBranches(parentId) {
        return canvas.edges
            .filter((edge) => edge.source === parentId)
            .flatMap((edge) => {
                const task = tasksByNodeId.get(edge.target)
                if (!task?.item) return []

                return [
                    {
                        slot: Number(edge.sourceHandle.slice('ingredient-'.length)),
                        itemId: task.item.id,
                        recipeId: task.selectedRecipeSource?.id ?? null,
                        ingredientChoices: copyChoices(task),
                        children: readBranches(edge.target),
                        recipeId: task.selectedRecipeSource?.id ?? null,
                        qty: task.qty,
                        ingredientChoices: copyChoices(task),
                    },
                ]
            })
    }

    return {
        version: 1,
        rootRecipeId: tasksByNodeId.get(canvas.id)?.selectedRecipeSource?.id ?? null,
        ingredientChoices: copyChoices(tasksByNodeId.get(canvas.id)),
        branches: readBranches(canvas.id),
    }
}
