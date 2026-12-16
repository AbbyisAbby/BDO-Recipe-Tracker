<script setup>
import Search from '../common/Search.vue'
import { ref, computed, watch } from 'vue'

const props = defineProps({
    items: {
        type: Array,
        required: true,
    },
})

const emit = defineEmits(['update:filtered-list'])

const searchText = ref('')

const filteredTagList = computed(() => {
    const search = searchText.value.trim().toLowerCase()

    return props.items.filter((item) => {
        const matchesSearch =
            !search ||
            item.name.toLowerCase().includes(search)

        return matchesSearch
    })
})

watch(
    filteredTagList,
    (list) => {
        emit('update:filtered-list', list)
    },
    {
        immediate: true,
    },
)
</script>

<template>
    <Search v-model="searchText" placeholder="Search Tags">
    </Search>
</template>
