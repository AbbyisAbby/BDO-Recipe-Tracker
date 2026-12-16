<script setup>
import { computed, ref, useId } from 'vue'
import ModalForm from '../common/ModalForm.vue'
import ItemLabel from '../common/ItemLabel.vue'
import { useLoadMoreAtEnd } from '@/composables/useLoadMoreAtEnd.js'
import { useCatalogStore } from '@/stores/inventory-store.js'

const catalogStore = useCatalogStore()

const props = defineProps({
    excludedIds: { type: Array, default: () => [] },
    title: { type: String, default: 'Add substitute' },
    triggerLabel: { type: String, default: '+ Add substitute' },
    confirmLabel: { type: String, default: 'Add to group' },
})

const emit = defineEmits(['select'])
const modal = ref(null)
const query = ref('')
const results = ref([])
const selectedId = ref(null)
const searching = ref(false)
const message = ref('')
const radioName = useId()

const resultsEnd = ref(null)
const hasMore = ref(false)
const searchError = ref('')
let activeTerm = ''
let searchVersion = 0

const availableItems = computed(() =>
    results.value.filter((item) => !props.excludedIds.includes(item.id)),
)

const selectedItem = computed(() =>
    availableItems.value.find((item) => item.id === selectedId.value),
)

/** Opens a fresh picker for the ingredient group. */
function open() {
    query.value = ''
    results.value = []
    selectedId.value = null
    message.value = ''
    modal.value.open()

    searchVersion += 1
    activeTerm = ''
    hasMore.value = false
    searching.value = false
    searchError.value = ''
}

/** Starts a fresh search at the first page. */
function search() {
    const term = query.value.trim()
    if (searching.value || term.length < 2) return

    searchVersion += 1
    activeTerm = term
    results.value = []
    selectedId.value = null
    message.value = ''
    hasMore.value = true
    void loadNextPage()
}

/** Appends matches for the last submitted search. */
async function loadNextPage() {
    if (searching.value || !hasMore.value || !activeTerm) return

    const version = searchVersion
    searching.value = true
    searchError.value = ''

    try {
        const page = await catalogStore.searchIngredientItems(activeTerm, results.value.length)
        if (version !== searchVersion) return

        results.value.push(...page.items)
        hasMore.value = page.hasMore

        if (!hasMore.value && !availableItems.value.length) {
            message.value = 'No available matches.'
        }
    } catch (error) {
        if (version === searchVersion) {
            console.error('Ingredient lookup failed', { term: activeTerm, error })
            searchError.value = 'Could not load items.'
        }
    } finally {
        if (version === searchVersion) searching.value = false
    }
}

useLoadMoreAtEnd(
    resultsEnd,
    () => hasMore.value && !searching.value && !searchError.value,
    loadNextPage,
)

/** Adds the chosen item to the parent’s draft and closes the picker. */
function confirm() {
    if (!selectedItem.value) return

    emit('select', selectedItem.value)
    modal.value.close()
}
</script>

<template>
    <ModalForm ref="modal" :title="title" @submit="confirm">
        <template #on-page>
            <button type="button" class="btn btn-outline-primary btn-sm" @click="open">
                {{ triggerLabel }}
            </button>
        </template>

        <div class="input-group mb-3">
            <input
                v-model="query"
                type="search"
                class="form-control"
                aria-label="Search catalog items"
                placeholder="Search catalog items"
                :disabled="searching"
                @keydown.enter.prevent="search"
            />
            <button
                type="button"
                class="btn btn-outline-secondary"
                :disabled="searching || query.trim().length < 2"
                @click="search"
            >
                {{ searching ? 'Searching…' : 'Search' }}
            </button>
        </div>

        <p v-if="message" role="status">{{ message }}</p>

        <div class="list-group">
            <label
                v-for="item in availableItems"
                :key="item.id"
                class="list-group-item d-flex align-items-center gap-2"
            >
                <input
                    v-model="selectedId"
                    type="radio"
                    class="form-check-input m-0"
                    :name="radioName"
                    :value="item.id"
                />
                <span class="flex-grow-1"><ItemLabel :item="item" /></span>
            </label>

            <p v-if="searching" class="mt-2 mb-0" role="status">Loading items…</p>
        </div>

        <!-- next page loader -->
        <div v-if="searchError" class="mt-2">
            <p class="mb-1" role="alert">{{ searchError }}</p>
            <button type="button" class="btn btn-sm btn-outline-secondary" @click="loadNextPage">
                Retry
            </button>
        </div>

        <div v-if="hasMore" ref="resultsEnd" style="min-height: 1px" aria-hidden="true"></div>

        <template #footer>
            <button type="button" class="btn btn-secondary" @click="modal.close()">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="!selectedItem">
                {{ confirmLabel }}
            </button>
        </template>
    </ModalForm>
</template>

<style lang="scss" scoped></style>
