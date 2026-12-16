<script setup>
import hammerIcon from 'bootstrap-icons/icons/hammer.svg?no-inline'

defineProps({
    item: { type: Object, default: null },
    fallback: { type: String, default: 'Missing item' },
})
</script>

<template>
    <span class="item-label d-inline-flex align-items-center gap-2 w-100">
        <span class="text-truncate">
            {{ item.name }}
        </span>
        <span class="ms-auto d-inline-flex align-items-center gap-1 flex-shrink-0">
            <span
                v-if="item.hasRecipe || item.recipeList.length > 0"
                class="app-icon"
                :style="{ maskImage: `url('${hammerIcon}')` }"
                role="img"
                aria-label="Has recipe"
            ></span>
            <span
                v-if="item.grade"
                class="badge text-capitalize flex-shrink-0"
                :class="`grade-${item.grade}`"
            >
                {{ item.grade }}
            </span>
        </span>
    </span>
</template>

<style scoped>
.item-label {
    min-width: 0;
}
</style>
