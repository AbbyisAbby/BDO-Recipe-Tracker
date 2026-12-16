<script setup>
import { InventoryItem } from '@/models/inventoryItem.js'
import { nav } from '../navigation.js'

defineProps({
    view: {
        type: Object,
        default: () => nav[1],
    },
    editorItem: {
        type: InventoryItem,
        default: null,
    },
    userId: { type: String, default: null },
    canManageCatalog: Boolean,
    canCreateCatalogItem: Boolean,
    canManageCatalogItem: {
        type: Function,
        required: true,
    },
})

defineEmits(['open-editor', 'done'])

function blurCatalogCount(event) {
    if (event.button !== 0) return

    const input = document.activeElement
    if (!input?.matches('input[data-catalog-count]')) return

    event.preventDefault()
    input.blur()
}
</script>

<template>
    <main @mousedown.self="blurCatalogCount">
        <slot v-if="view.id === 'account'" name="account" />
        <component
            v-else-if="view.id === 'inventory-editor'"
            :is="view.component"
            :item="editorItem"
            @done="$emit('done')"
            class="p-3"
        />
        <KeepAlive include="CatalogView,UtilityView" :max="2">
            <component
                v-if="view.id === 'inventory'"
                :is="view.component"
                :key="`catalog-${userId ?? 'signed-out'}`"
                :user-id="userId"
                :can-create-catalog-item="canCreateCatalogItem"
                :can-manage-catalog-item="canManageCatalogItem"
                :can-manage-catalog="canManageCatalog"
                @open-editor="$emit('open-editor', $event)"
            />
            <component
                v-else-if="view.id !== 'account' && view.id !== 'inventory-editor'"
                :is="view.component"
                :key="`${view.id}-${userId ?? 'signed-out'}`"
                :user-id="userId"
            />
        </KeepAlive>
    </main>
</template>

<style scoped>
main {
    min-height: 0;
    min-width: 0;
}
</style>
