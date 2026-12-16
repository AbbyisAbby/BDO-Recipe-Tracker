<script setup>
import Search from '../common/Search.vue'
import { ref, computed, watch, inject } from 'vue'

const props = defineProps({
    items: {
        type: Array,
        required: true,
    },
    inventoryList: {
        type: Array,
        required: true,
    },
})

const emit = defineEmits(['update:filtered-list'])

const searchText = ref('')
const filteredInventoryList = computed(() => {
    const search = searchText.value.trim().toLowerCase()

    return props.items.filter((task) => {
        const item = task.item
        const matchesSearch = !search || (item?.name ?? '').toLowerCase().includes(search)

        return matchesSearch && readyToCraft(task)
    })
})

const selectedFilters = ref({
    Recipe: false,
})

const filterOptions = ref({
    Recipe: ['Ready to Craft'],
})

const getOwnedCount = inject('getOwnedCount')

/**
 * Checks whether the user owns enough of each selected ingredient.
 * @param {import('@/models/craftItem.js').CraftItem} task
 * @returns {boolean}
 */
function readyToCraft(task) {
    if (!selectedFilters.value.Recipe) return true

    const recipe = task.selectedRecipe
    if (!recipe) return false

    return recipe.recipe.every((ingredient, index) => {
        const selectedId = task.getIngredientChoice(index)
        const material = ingredient.getItem(selectedId)
        if (!material) return false

        const required = ingredient.getRequiredCount(selectedId) * task.qty
        return getOwnedCount(material.id) >= required
    })
}

watch(
    filteredInventoryList,
    (list) => {
        emit('update:filtered-list', list)
    },
    {
        immediate: true,
    },
)
</script>

<template>
    <Search v-model="searchText" placeholder="Search Task Items"> </Search>
    <!-- <div
        v-for="(options, key) in filterOptions"
        :key="key"
        class="form-control bg-body-tertiary w-auto"
    >
        {{ key }}:

        <label v-for="option in options" :key="option" class="ps-3">
            <input v-model="selectedFilters[key]" type="checkbox" :name="key" :value="option" />

            {{ option }}
        </label>
    </div> -->
</template>
