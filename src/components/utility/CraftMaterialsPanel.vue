<script setup>
import { computed, inject } from 'vue'
import Scrollable from '../common/Scrollable.vue'

// this component is ai generated

const props = defineProps({
    materials: {
        type: Object,
        required: true,
    },
})

const getOwnedCount = inject('getOwnedCount')

const cards = computed(() => {
    const { raw, levels = [], unexpanded } = props.materials
    const shortages = unexpanded.filter(({ item, count }) => getOwnedCount(item.id) < count)

    return [
        { id: 'raw', title: 'Raw materials', items: raw },
        ...levels.map(({ level, items }) => ({
            id: level,
            title: `T${level}`,
            items,
        })),
        ...(shortages.length
            ? [{ id: 'unexpanded', title: 'Unexpanded ingredients', items: shortages }]
            : []),
    ]
})
</script>

<template>
    <Scrollable>
        <aside class="materials-panel" aria-label="Crafting materials">
            <section v-for="card in cards" :key="card.id" class="materials-card">
                <h3 class="h6">{{ card.title }}</h3>
                <div v-if="card.items.length" class="small text-body-secondary text-end mb-1">
                    Stock / Required
                </div>
                <ul v-if="card.items.length" class="list-unstyled mb-0">
                    <li
                        v-for="{ item, count } in card.items"
                        :key="item.id"
                        class="d-flex justify-content-between gap-2"
                    >
                        <span>{{ item.name }}</span>
                        <span>{{ getOwnedCount(item.id) }} / {{ count }}</span>
                    </li>
                </ul>
                <p v-else class="small text-body-secondary mb-0">No raw materials in this plan.</p>
            </section>
        </aside>
    </Scrollable>
</template>

<style lang="scss" scoped>
.materials-panel {
    position: absolute;
    z-index: 6;
    inset: 12px 12px auto auto;
    width: min(17rem, calc(100% - 7.5rem));
    max-height: min(36rem, 75%);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    overflow: auto;
}

.materials-card {
    flex-shrink: 0;
    padding: 0.75rem;
    color: var(--bs-body-color);
    background: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: 0.75rem;
    box-shadow: var(--bs-box-shadow-sm);
}

.materials-panel li span:first-child {
    min-width: 0;
    overflow-wrap: anywhere;
}

.materials-panel li span:last-child {
    flex-shrink: 0;
}
</style>
