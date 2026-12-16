<script setup>
const selectedItem = defineModel({ type: Object, default: null })
</script>

<template>
    <select v-model="selectedItem" class="form-select" aria-label="Ingredient">
        <slot />
    </select>
</template>

<style lang="scss" scoped>

</style>