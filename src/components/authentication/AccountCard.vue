<script setup>
import { useId } from 'vue'

defineProps({
    title: { type: String, required: true },
})

const headingId = useId()
</script>

<template>
    <div class="d-flex flex-column px-3 py-4">
        <section
            class="account-card card w-100 m-auto border-0 shadow-sm rounded-4"
            :aria-labelledby="headingId"
        >
            <div class="card-body p-4 p-sm-5">
                <h2 :id="headingId" class="h3 mb-4">{{ title }}</h2>
                <slot />
            </div>
        </section>
    </div>
</template>

<style lang="scss" scoped>
.account-card {
    max-width: 28rem;
}
</style>
