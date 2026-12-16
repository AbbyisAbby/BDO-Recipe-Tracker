<script setup>
import { computed, ref } from 'vue'
import { Handle, Position } from '@xyflow/vue'
import { CraftItem } from '@/models/craftItem.js'
import CraftNodeIngredient from './CraftNodeIngredient.vue'

const emit = defineEmits(['toggle-ingredient', 'replacement-change', 'update-qty', 'update-recipe'])

const props = defineProps({
    task: { type: CraftItem, required: true },
    isDependency: { type: Boolean, default: false },
    openHandles: { type: Array, default: () => [] },
    ancestorItemIds: { type: Array, default: () => [] },
})

const message = ref('')

const recipe = computed(() => props.task.item?.recipeList[props.task.selectedRecipeIndex])
const outputLabel = computed(() => {
    const source = props.task.selectedRecipeSource
    if (!source) return ''
    if (!source.hasKnownOutput) return 'Unknown'

    const min = source.outputMin * props.task.qty
    const max = source.outputMax * props.task.qty

    return min === max ? String(min) : `${min}–${max}`
})

/**
 * Requests a different recipe for this node.
 * @param {number} index - Index in the item's recipe list.
 */
function selectRecipe(index) {
    if (index === props.task.selectedRecipeIndex || !props.task.item?.recipeList[index]) {
        return
    }

    emit('update-recipe', index)
}

/**
 * Stores the chosen ingredient UUID and closes the previous dependency.
 *
 * @param {number} index - Zero-based ingredient slot.
 * @param {string} itemId - The chosen inventoryStore item UUID.
 */
function chooseIngredient(index, itemId) {
    if (props.task.setIngredientChoice(index, itemId)) {
        emit('replacement-change', index)
    }
}

/**
 * Submits a valid batch quantity and restores the current value on invalid input.
 * @param {KeyboardEvent} event
 */
function submitQuantity(event) {
    const input = event.currentTarget
    const quantity = input.valueAsNumber
    input.blur()

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
        input.value = String(props.task.qty)
        return
    }

    emit('update-qty', quantity)
}
</script>

<template>
    <article
        class="craft-node card rounded-3 p-3"
        :class="{ 'is-active': !isDependency, 'is-dependency': isDependency }"
    >
        <div
            class="card-accent"
            :class="{ 'bg-accent': !isDependency, 'bg-tertiary': isDependency }"
        >
            <header class="pb-2 mb-1">
                <div class="position-relative">
                    <Handle
                        v-if="isDependency"
                        id="recipe-input"
                        type="target"
                        :position="Position.Left"
                        class="recipe-input"
                    />

                    <h3 class="fs-2 fs-4 fw-semibold mb-0">
                        {{ task.item?.name ?? 'Missing item' }}
                    </h3>
                </div>
            </header>
        </div>

        <!-- recipe selector -->
        <label v-if="(task.item?.recipeList.length ?? 0) > 1" class="d-block my-2">
            <!-- <span class="small text-body-secondary">Recipe</span> -->
            <select
                class="form-select form-select-sm nodrag nopan"
                :value="task.selectedRecipeIndex"
                @change="selectRecipe(Number($event.target.value))"
                aria-label="Recipe variant"
            >
                <option
                    v-for="(option, index) in task.item.recipeList"
                    :key="option.id"
                    :value="index"
                >
                    Recipe {{ index + 1 }}
                </option>
            </select>
        </label>

        <!-- Label -->
        <div class="ingredient-heading small text-body-secondary px-3 py-2">
            <span>Ingredient</span>
            <span class="text-center">Stock/Needed</span>
        </div>
        <!-- Ingredients List -->
        <div v-if="recipe" class="ingredient-list border-top">
            <!-- ingredient wrapper -->
            <CraftNodeIngredient
                v-for="(ingredient, index) in recipe.recipe"
                :key="index"
                v-model="recipe.recipe[index]"
                :handle-id="`ingredient-${index}`"
                :selected-item-id="task.getIngredientChoice(index)"
                :required-count="
                    ingredient.getRequiredCount(task.getIngredientChoice(index)) * task.qty
                "
                :expanded="openHandles.includes(`ingredient-${index}`)"
                :ancestor-item-ids="ancestorItemIds"
                @update:selected-item-id="chooseIngredient(index, $event)"
                @toggle-ingredient="emit('toggle-ingredient', index)"
            />
        </div>

        <p v-else>No recipe selected.</p>

        <footer class="d-flex align-items-start justify-content-between gap-3 mt-2">
            <div class="batch-controls">
                <label :for="`batch-${task.id}`" class="d-block small text-body-secondary mb-1">
                    Batches
                </label>

                <div class="input-group input-group-sm nodrag nopan">
                    <button
                        type="button"
                        class="btn btn-outline-secondary"
                        aria-label="Decrease batches"
                        :disabled="task.qty <= 1"
                        @click="emit('update-qty', task.qty - 1)"
                    >
                        −
                    </button>

                    <input
                        :id="`batch-${task.id}`"
                        :value="task.qty"
                        @keydown.enter.prevent="submitQuantity"
                        type="number"
                        min="1"
                        step="1"
                        class="form-control text-center px-1"
                    />

                    <button
                        type="button"
                        class="btn btn-outline-secondary"
                        aria-label="Increase batches"
                        @click="emit('update-qty', task.qty + 1)"
                    >
                        +
                    </button>
                </div>
            </div>

            <div v-if="recipe" class="text-end">
                <small class="d-block text-body-secondary mb-1"> Output </small>

                <strong class="craft-output d-block">{{ outputLabel }}</strong>
            </div>
        </footer>

        <p v-if="message" class="small mt-2 mb-0" role="status">
            {{ message }}
        </p>
    </article>
</template>

<style lang="scss" scoped>
@use '../../scss/variables' as theme;

.craft-node.card {
    width: 320px;
    background-color: var(--app-surface);
    border: 1px solid theme.$craft-border;
    box-shadow: theme.$craft-shadow;

    &.is-active {
        border-color: theme.$accent;
    }
}

.card-accent {
    margin: -1rem -1rem 0;
    padding: 1rem 1rem 0;
    border-radius: inherit;
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
}

.recipe-input {
    top: 50%;
    left: calc(-1rem - var(--bs-card-border-width, 1px));
    transform: translate(-50%, -50%);
}

.ingredient-list {
    margin-inline: -1rem;
}

.ingredient-heading {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 5.5rem;
    align-items: center;
    gap: 0.5rem;
}

.batch-controls {
    width: 135px;

    .btn,
    .form-control {
        border-color: theme.$craft-border;
    }

    .btn:hover:not(:disabled) {
        color: theme.$primary;
        background-color: rgba(theme.$accent, 0.14);
        border-color: theme.$accent;
    }

    .form-control {
        font-variant-numeric: tabular-nums;
    }
}

.craft-output {
    font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: no-preference) {
    .craft-node.is-dependency {
        animation: dependency-appear 160ms ease-out both;
    }
}

@keyframes dependency-appear {
    from {
        opacity: 0;
        box-shadow: none;
    }

    to {
        opacity: 1;
        box-shadow: theme.$craft-shadow;
    }
}
</style>
