<script setup>
defineProps({
    rows: { type: Number, default: 4 },
    label: { type: String, default: 'Loading…' },
})
</script>

<template>
    <div>
        <span class="visually-hidden" role="status">{{ label }}</span>

        <div class="list-group placeholder-glow" aria-hidden="true">
            <div
                v-for="row in rows"
                :key="row"
                class="list-group-item d-flex align-items-center gap-2"
            >
                <span class="placeholder rounded col-1"></span>
                <span class="placeholder rounded" :class="row % 2 ? 'col-7' : 'col-5'"></span>
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>

</style>