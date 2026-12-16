<script setup>
import { CraftItem } from '@/models/craftItem.js'
import SkeletonRows from '../common/SkeletonRows.vue';
import ItemLabel from '../common/ItemLabel.vue';

const newCraft = defineModel({
    type: CraftItem,
})

defineProps({
    craftables: {
        type: Array,
    },
    loading: Boolean,
    searchError: String,
})

const search = defineModel('search', { type: String, default: '' })
</script>

<template>
    <input
        v-model="search"
        type="search"
        class="form-control mb-2"
        aria-label="Search craftable items"
        placeholder="Search craftable items"
    />
    <SkeletonRows v-if="loading" :rows="3" label="Searching craftable items…" />

    <!-- result list -->
    <div v-else-if="!searchError" class="list-group">
        <label
            v-for="item in craftables"
            :key="item.id"
            class="list-group-item d-flex align-items-center gap-2"
        >
            <input
                v-model="newCraft.item"
                :value="item"
                type="radio"
                name="craft-item"
                class="form-check-input m-0"
            />
            <ItemLabel :item="item" />
        </label>
    </div>
    <p v-if="searchError" role="alert">{{ searchError }}</p>
</template>
