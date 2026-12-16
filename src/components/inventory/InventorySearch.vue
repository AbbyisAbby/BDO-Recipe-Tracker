<script setup>
import { catalogFilters } from '@/catalogFilters.js'
import RadioFilter from '../common/RadioFilter.vue'
import Search from '../common/Search.vue'
import { computed, reactive } from 'vue'
const props = defineProps({
    showStockFilter: Boolean,
    canUseAllItems: Boolean,
})
const search = defineModel('search', { type: String, default: '' })
const recipeFilter = defineModel('recipeFilter', { type: String, default: 'All' })
const stockFilter = defineModel('stockFilter', { type: String, default: 'All' })
const catalogScope = defineModel('catalogScope', {
    type: String,
    default: 'Crafting items',
})

const selections = reactive({
    recipe: recipeFilter,
    stock: stockFilter,
    scope: catalogScope,
})

const visibleFilters = computed(() => {
    const allItems = props.canUseAllItems && catalogScope.value === 'All items'

    return catalogFilters.filter((filter) => {
        if (filter.id === 'scope') return props.canUseAllItems
        if (allItems) return false

        return !filter.requiresUser || props.showStockFilter
    })
})

// Send search and filter changes to the Catalog view, which owns the requests.
</script>

<template>
    <Search v-model="search" placeholder="Search Catalog Item/Recipe">
        <RadioFilter
            v-for="filter in visibleFilters"
            :key="filter.id"
            v-model="selections[filter.id]"
            :legend="filter.legend"
            :name="`catalog-${filter.id}-filter`"
            :options="filter.options"
        />
    </Search>
</template>
