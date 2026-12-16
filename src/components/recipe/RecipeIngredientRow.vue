<script setup>
import { RecipeIngredient } from '@/models/recipeIngredient.js'
import SelectionNumber from '../common/SelectionNumber.vue'
import { computed } from 'vue'

const props = defineProps({
    ingredient: { type: RecipeIngredient, required: true },
    editable: Boolean,
})

const count = defineModel('count', { type: Number, required: true })

const emit = defineEmits(['submit'])

const grades = computed(() => [...new Set(props.ingredient.item.map((item) => item.grade))])

const itemsAtSelectedGrade = computed(() =>
    props.ingredient.item.filter((item) => item.grade === selectedItem.value?.grade),
)

const selectedItemId = defineModel('selectedItemId', {
    type: String,
    default: null,
})

const selectedItem = computed(() => props.ingredient.getItem(selectedItemId.value))

/**
 * Selects an allowed ingredient and sends its UUID to the parent.
 *
 * @param {import('@/models/inventoryItem.js').InventoryItem} item
 */
function selectItem(item) {
    if (
        item &&
        item.id !== selectedItem.value?.id &&
        props.ingredient.item.some((option) => option.id === item.id)
    ) {
        selectedItemId.value = item.id
    }
}

function selectGrade(grade) {
    const group = props.ingredient
    const items = group.item.filter((item) => item.grade === grade)
    const sameName = items.find((item) => item.name === selectedItem.value?.name)
    if (items.length) selectItem(sameName ?? items[0])
}
</script>

<template>
    <div class="d-flex align-items-center gap-1">
        <select
            v-if="grades.length > 1"
            :value="selectedItem?.grade"
            class="form-select form-select-sm w-auto text-capitalize"
            aria-label="Ingredient grade"
            @change="selectGrade($event.target.value)"
        >
            <option v-for="grade in grades" :key="grade" :value="grade">
                {{ grade }}
            </option>
        </select>

        <SelectionNumber
            :count="count"
            :editable="editable"
            :interactable="itemsAtSelectedGrade.length > 1"
            :selected-item="selectedItem"
            :text="selectedItem?.name ?? 'Missing ingredient'"
            class="flex-grow-1 ingredient-selection"
            truncate
            @update:selected-item="selectItem"
            @submit="emit('submit', $event)"
        >
            <option v-for="item in itemsAtSelectedGrade" :key="item.id" :value="item">
                {{ item.name }}
            </option>
        </SelectionNumber>
    </div>
</template>

<style lang="scss" scoped>
.ingredient-selection {
    min-width: 0;
}
</style>
