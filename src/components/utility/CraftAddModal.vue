<script setup>
import { computed, ref, watch } from 'vue'
import ModalForm from '../common/ModalForm.vue'
import CraftForm from '@/components/utility/CraftForm.vue'

defineProps({
    // receives ordinary read-only values from the parent.
    title: {
        type: String,
        default: 'Item',
    },
    staticBackdrop: {
        type: Boolean,
        default: false,
    },
    saving: Boolean,
})

defineEmits(['submit'])

// form functions ------------------------------
const newCraftItem = defineModel({
    type: Object,
    required: true,
})

// ----------------------

const modal = ref(null)
function open() {
    searchText.value = ''
    modal.value.open()
}

function close() {
    modal.value.close()
}

defineExpose({ open, close })

// hook up to database search
import { useCatalogStore } from '@/stores/inventory-store.js'

const catalogStore = useCatalogStore()
const searchResults = computed(() =>
    resultIds.value.map((id) => catalogStore.findItemById(id)).filter(Boolean),
)

const searchText = ref('')
const resultIds = ref([])
const searchLoading = ref(false)
const searchError = ref('')

watch(searchText, (value, _previous, onCleanup) => {
    const term = value.trim()
    resultIds.value = []
    searchError.value = ''
    searchLoading.value = Boolean(term)
    if (!term) return

    const controller = new AbortController()
    const { signal } = controller

    const timer = setTimeout(async () => {
        try {
            const ids = await catalogStore.searchCatalog(term, { signal, recipeFilter: 'Has Recipe' })
            if (!signal.aborted) resultIds.value = ids
        } catch {
            if (!signal.aborted) searchError.value = 'Could not search craftable items.'
        } finally {
            if (!signal.aborted) searchLoading.value = false
        }
    }, 300)

    onCleanup(() => {
        clearTimeout(timer)
        controller.abort()
    })
})
</script>

<template>
    <ModalForm ref="modal" :title="title" @submit="$emit('submit')" :staticBackdrop>
        <template #on-page>
            <slot></slot>
        </template>
        <CraftForm
            v-model="newCraftItem"
            v-model:search="searchText"
            :craftables="searchResults"
            :loading="searchLoading"
            :search-error="searchError"
        />
        <template #footer>
            <button
                type="button"
                class="btn btn-secondary"
                data-bs-dismiss="modal"
                @click="$refs.modal.close()"
            >
                Cancel
            </button>
            <button type="submit" class="btn btn-primary" :disabled="saving || !newCraftItem.item">
                {{ saving ? 'Saving…' : 'Add Craft' }}
            </button>
        </template>
    </ModalForm>
</template>
