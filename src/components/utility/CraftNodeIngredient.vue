<script setup>
import { computed } from 'vue'
import { Handle, Position } from '@xyflow/vue'
import { RecipeIngredient } from '@/models/recipeIngredient.js'
import CraftIngredientsDisplay from './CraftIngredientsDisplay.vue'

/**
 * Renders one ingredient slot on a crafting node.
 * `handleId` identifies the slot's Vue Flow edge. `expanded` reflects whether
 * that edge is open. The parent handles dependency loading and graph changes.
 */
const props = defineProps({
    handleId: { type: String, required: true },
    requiredCount: { type: Number, required: true },
    expanded: { type: Boolean, default: false },
    ancestorItemIds: { type: Array, default: () => [] },
})

const selectedItem = computed(() => ingredient.value.getItem(selectedItemId.value))

const ingredient = defineModel({ type: RecipeIngredient, required: true })
const emit = defineEmits(['toggle-ingredient'])

const canExpand = computed(() => {
    const item = selectedItem.value
    return Boolean(
        item && (item.hasRecipe || item.isCraftable) && !props.ancestorItemIds.includes(item.id),
    )
})

const selectedItemId = defineModel('selectedItemId', { type: String, default: null })
</script>

<template>
    <div class="position-relative border-bottom">
        <CraftIngredientsDisplay
            v-model="ingredient"
            v-model:selected-item-id="selectedItemId"
            :selected-item="selectedItem"
            :required-count="requiredCount"
            class="px-3 py-2 small"
        />

        <Handle
            v-if="canExpand"
            :id="handleId"
            type="source"
            :position="Position.Right"
            class="ingredient-handle"
        />

        <button
            v-if="canExpand"
            type="button"
            class="dependency-toggle nodrag nopan"
            :aria-expanded="expanded"
            :aria-label="`Toggle ${selectedItem.name} recipe`"
            @click.stop="emit('toggle-ingredient')"
        >
            <!-- expand the click-able area for easy access -->
            <span
                class="dependency-toggle-icon rounded-circle bg-primary text-white shadow-sm"
                aria-hidden="true"
            >
                {{ expanded ? '−' : '+' }}
            </span>
        </button>
    </div>
</template>

<style lang="scss" scoped>
@use '../../scss/variables' as theme;

.dependency-toggle {
    position: absolute;
    top: 50%;
    right: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    transform: translate(50%, -50%);

    &:focus-visible {
        outline: 2px solid var(--bs-primary);
        outline-offset: 2px;
        border-radius: 50%;
    }
}

.dependency-toggle-icon {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    line-height: 1;
}

@media (prefers-reduced-motion: no-preference) {
    .dependency-toggle-icon {
        transition: transform theme.$press-duration theme.$press-easing;
    }

    .dependency-toggle:active .dependency-toggle-icon {
        transform: scale(0.92);
    }
}
</style>
