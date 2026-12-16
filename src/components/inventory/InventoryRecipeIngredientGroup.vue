<script setup>
import { RecipeIngredient } from '@/models/recipeIngredient'
import { computed, ref } from 'vue'
import ItemLabel from '../common/ItemLabel.vue'
import { searchIngredientItems } from '@/data/catalogData.js'
import InventoryIngredientPicker from './InventoryIngredientPicker.vue'

const ingredient = defineModel({
    type: RecipeIngredient,
    required: true,
})

const props = defineProps({
    inventoryList: {
        type: Array,
        required: true,
    },
    allowItemChanges: {
        type: Boolean,
        default: true,
    },
    allowGroupRemoval: {
        type: Boolean,
        default: false,
    },
})

const emit = defineEmits(['remove-group'])

/** Appends the selected substitute to this ingredient group’s draft. */
function addIngredient(item) {
    const group = ingredient.value
    if (group.item.some((existing) => existing.id === item.id)) return

    group.item = [...group.item, item]
}

function removeIngredient(index) {
    const group = ingredient.value
    if (index === 0 || group.item.length <= 1) return

    group.item = group.item.filter((_, itemIndex) => itemIndex !== index)

    if (index < group.selectedItemIndex) {
        group.selectedItemIndex -= 1
    }
    group.selectedItemIndex = Math.min(group.selectedItemIndex, group.item.length - 1)
}

/**
 * Stores the edited quantity for one item in the local ingredient group.
 * @param {string} itemId - Inventory item UUID.
 * @param {HTMLInputElement} input - Quantity input for this item.
 */
function updateItemQuantity(itemId, input) {
    if (!input.validity.valid) return

    ingredient.value.countByItemId[itemId] = input.valueAsNumber
}
</script>

<template>
    <div class="d-flex flex-column flex-grow-1">
        <div class="mb-3">
            <label
                v-for="(item, index) in ingredient.item"
                :key="item.id"
                class="d-flex align-items-center gap-2 mb-2"
            >
                <button
                    v-if="allowItemChanges"
                    type="button"
                    class="btn-close"
                    :disabled="index === 0 || ingredient.item.length <= 1"
                    :aria-label="`Remove ${item.name}`"
                    @click="removeIngredient(index)"
                ></button>
                <span class="ingredient-name flex-grow-1">
                    <ItemLabel :item="item" />
                </span>
                <input
                    type="number"
                    class="form-control form-control-sm ingredient-qty text-end"
                    :value="ingredient.getRequiredCount(item.id)"
                    min="1"
                    max="2147483647"
                    step="1"
                    required
                    @change="updateItemQuantity(item.id, $event.currentTarget)"
                />
            </label>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2 mt-auto pt-2">
            <button
                v-if="allowGroupRemoval"
                type="button"
                class="btn btn-sm btn-link text-danger text-decoration-underline p-0 ms-auto"
                @click="emit('remove-group')"
            >
                Remove group
            </button>
            <InventoryIngredientPicker
                v-if="allowItemChanges"
                :excluded-ids="ingredient.item.map((item) => item.id)"
                @select="addIngredient"
            />
        </div>
    </div>
</template>

<style lang="scss" scoped>
.ingredient-name {
    min-width: 0;
}

.ingredient-qty {
    flex: 0 0 5rem;
    width: 5rem;
}
</style>
