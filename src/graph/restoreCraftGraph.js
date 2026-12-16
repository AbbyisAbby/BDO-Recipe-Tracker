import { toggleDependency } from './toggleDependency.js'

/**
 * Reopens saved dependency branches, starting with their parent cards.
 * @param {object} canvas - Canvas containing the root crafting task.
 * @param {object|null} graphState - Saved dependency snapshot.
 * @param {(item: import('@/models/inventoryItem.js').InventoryItem) => Promise<void>} loadItemRecipes - Loads recipes for a branch's ingredient.
 */
export async function restoreCraftGraph(canvas, graphState, loadItemRecipes) {
    const root = canvas.nodes.find((node) => node.id === canvas.id)
    if (!root || graphState?.version !== 1) return
    if (root.data.task.selectedRecipeSource?.id !== graphState.rootRecipeId) return

    Object.assign(root.data.task.ingredientChoices, graphState.ingredientChoices ?? {})

    async function restoreBranches(parent, branches) {
        const task = parent.data.task

        for (const branch of branches ?? []) {
            const ingredient = task.selectedRecipe?.recipe[branch.slot]
            const item = ingredient?.item.find((option) => option.id === branch.itemId)
            if (!item) continue

            await loadItemRecipes(item)

            if (!item.recipeList.some((recipe) => recipe.matchesSourceId(branch.recipeId))) continue

            const handle = `ingredient-${branch.slot}`
            if (
                canvas.edges.some(
                    (edge) => edge.source === parent.id && edge.sourceHandle === handle,
                )
            ) {
                continue
            }

            task.setIngredientChoice(branch.slot, item.id)
            toggleDependency(canvas, parent.id, branch.slot)

            const edge = canvas.edges.find(
                (entry) => entry.source === parent.id && entry.sourceHandle === handle,
            )
            const child = canvas.nodes.find((node) => node.id === edge?.target)
            if (!child) continue

            child.data.task.selectRecipeById(branch.recipeId)
            Object.assign(child.data.task.ingredientChoices, branch.ingredientChoices ?? {})
            if (Number.isSafeInteger(branch.qty) && branch.qty > 0) {
                child.data.task.qty = branch.qty
            }
            await restoreBranches(child, branch.children)
        }
    }

    await restoreBranches(root, graphState.branches)
}
