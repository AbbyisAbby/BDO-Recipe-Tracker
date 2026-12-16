<script setup>
import { computed, inject } from 'vue'
import { RecipeIngredient } from '@/models/recipeIngredient.js'
import RecipeIngredientRow from '../recipe/RecipeIngredientRow.vue'

const props = defineProps({
    requiredCount: { type: Number, required: true },
    selectedItem: { type: Object, default: null },
})

const ingredient = defineModel({
    type: RecipeIngredient,
    required: true,
})

const selectedItemId = defineModel('selectedItemId', {
    type: String,
    default: null,
})

const getOwnedCount = inject('getOwnedCount')
const commitOwnedCount = inject('commitOwnedCount')

const ownedCount = computed(() => (props.selectedItem ? getOwnedCount(props.selectedItem.id) : 0))
const shortage = computed(() => Math.max(0, props.requiredCount - ownedCount.value))
</script>

<template>
    <div>
        <div class="ingredient-row">
            <!-- Name or replacement selection -->
            <div class="ingredient-name">
                <RecipeIngredientRow
                    v-if="selectedItem"
                    :ingredient="ingredient"
                    :count="ownedCount"
                    v-model:selected-item-id="selectedItemId"
                    editable
                    class="nodrag nopan"
                    @submit="commitOwnedCount({ item: selectedItem, count: $event })"
                />

                <span v-else class="d-block px-2 text-truncate">
                    {{ selectedItem?.displayName ?? 'Missing ingredient' }}
                </span>
            </div>

            <!-- Stock / required -->
            <div class="ingredient-needed">
                <span class="text-body-secondary">/</span>
                <small class="fw-semibold">
                    {{ requiredCount }}
                </small>
            </div>
        </div>

        <small v-if="selectedItem && shortage > 0" class="d-block text-danger text-end mt-1">
            Short {{ shortage }}
        </small>
    </div>
</template>

<style scoped>
.ingredient-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    align-items: center;
    gap: 0.375rem;
}

.ingredient-name {
    min-width: 0;
}

.ingredient-needed {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.25rem;
    font-variant-numeric: tabular-nums;
}
</style>
