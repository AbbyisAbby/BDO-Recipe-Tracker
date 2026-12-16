<script setup>
defineProps({
    legend: { type: String, required: true },
    options: { type: Array, required: true },
    name: { type: String, required: true },
})

const selected = defineModel({ type: String, required: true })
</script>

<template>
    <fieldset class="form-control bg-body-tertiary w-auto">
        <legend class="float-none w-auto fs-6 mb-1">{{ legend }}</legend>

        <div class="d-flex flex-wrap gap-3">
            <label
                v-for="option in options"
                :key="option"
                class="d-inline-flex align-items-center gap-1"
            >
                <input v-model="selected" type="radio" :name="name" :value="option" />
                {{ option }}
            </label>
        </div>
    </fieldset>
</template>

<style lang="scss" scoped>

</style>