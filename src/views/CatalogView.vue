<script setup>
import addIcon from 'bootstrap-icons/icons/plus-circle-dotted.svg?no-inline'
import { useCatalogStore } from '@/stores/inventory-store.js'
import { computed, inject, ref } from 'vue'
import InventorySearch from '../components/inventory/InventorySearch.vue'
import InventoryDetailModal from '../components/inventory/InventoryDetailModal.vue'
import ButtonNumber from '../components/common/ButtonNumber.vue'
import Scrollable from '../components/common/Scrollable.vue'
import { useLoadMoreAtEnd } from '@/composables/useLoadMoreAtEnd.js'
import { useCatalogSearch } from '@/composables/useCatalogSearch.js'
import ItemLabel from '../components/common/ItemLabel.vue'
import { CATALOG_PAGE_SIZE, fetchCatalogItemOwner } from '@/data/catalogData.js'
import { useToastStore } from '@/stores/toast-store.js'

const props = defineProps({
    userId: { type: String, default: null },
    canManageCatalog: Boolean,
    canCreateCatalogItem: Boolean,
    canManageCatalogItem: {
        type: Function,
        required: true,
    },
})

const catalogStore = useCatalogStore()
const toastStore = useToastStore()

// Inventory List ------------------------------
const searchText = ref('')
const recipeFilter = ref('All')
const stockFilter = ref('All')
const catalogScope = ref('Crafting items')
const showAllItems = computed(
    () => props.canCreateCatalogItem && catalogScope.value === 'All items',
)

const { matchingIds, searchError, initialLoading, loadingMore, hasMore, loadNextPage } =
    useCatalogSearch(searchText, recipeFilter, stockFilter, () => props.userId, showAllItems)

// Show only the items returned for this search. Reuse the shared objects so
// owned counts and recipes stay attached as items appear in different results.
const filteredInventoryList = computed(() =>
    catalogStore.inventoryList.filter((item) => matchingIds.value.has(item.id)),
)

// remove item ------------------------------
const viewItemModal = ref(null)
const deletingItem = ref(false)

/** Deletes the item from Supabase, then removes it from the Catalog list. */
async function removeItem(item) {
    if (!props.canManageCatalogItem(item) || deletingItem.value) return

    deletingItem.value = true

    try {
        const impact = await catalogStore.previewCatalogItemDelete(item.id)
        const lines = [`Delete "${item.name}"? This action cannot be undone.`]

        if (impact.total > 0) {
            lines.push(
                '',
                `${impact.total} recipe(s) affected. ${impact.recipes_deleted} will be deleted.`,
            )

            for (const recipe of impact.examples) {
                const action = recipe.action === 'update_recipe' ? 'Update' : 'Delete'
                lines.push(`• ${action}: ${recipe.recipe_name}`)
            }

            const remaining = impact.total - impact.examples.length
            if (remaining > 0) lines.push(`• And ${remaining} more`)
        }

        if (!window.confirm(lines.join('\n'))) return

        await catalogStore.deleteItem(item.id, impact.fingerprint)
        viewItemModal.value.close()
    } catch (error) {
        toastStore.showError(error?.message || 'Could not delete the catalog item.')
    } finally {
        deletingItem.value = false
    }
}
// new edit page ------------------------------
const emit = defineEmits(['open-editor'])
const pendingEditItem = ref(null)

function editItem(item) {
    pendingEditItem.value = item
    viewItemModal.value.close()
}

function onDetailsClosed() {
    const item = pendingEditItem.value
    pendingEditItem.value = null

    if (item) {
        emit('open-editor', item)
    }
}

// on bottom load ------------------------------

const catalogEnd = ref(null)

useLoadMoreAtEnd(
    catalogEnd,
    () => hasMore.value && !initialLoading.value && !loadingMore.value && !searchError.value,
    loadNextPage,
)

// update recipe on detail click ------------------------------

async function openItemDetails(item) {
    viewItemModal.value.open(item)

    if (props.canCreateCatalogItem && !props.canManageCatalog) {
        try {
            item.createdBy = await fetchCatalogItemOwner(item.id)
        } catch {
            toastStore.showError('Could not check who owns this item.')
        }
    }

    try {
        await catalogStore.loadItemByproductSources(item)
    } catch (error) {
        console.error('Could not load by-product sources for', item.name, error)
    }
}

const commitOwnedCount = inject('commitOwnedCount')
const getOwnedCount = inject('getOwnedCount')
</script>

<template>
    <div
        class="col-12 col-md-9 col-xxl-9 px-1 mx-auto d-flex flex-column flex-grow-1 overflow-hidden"
        style="min-height: 0"
    >
        <!-- Search bar -->
        <InventorySearch
            v-model:search="searchText"
            v-model:recipe-filter="recipeFilter"
            v-model:stock-filter="stockFilter"
            :show-stock-filter="!!userId"
            v-model:catalog-scope="catalogScope"
            :can-use-all-items="canCreateCatalogItem"
        />

        <!-- Inventory content -->
        <p v-if="searchError" role="alert">{{ searchError }}</p>

        <Scrollable>
            <!-- skeleton loader -->
            <!-- Use the same grid as the item rows to keep the layout steady during loading. -->
            <template v-if="initialLoading">
                <span class="visually-hidden" role="status">Loading catalog items…</span>

                <div v-for="index in 8" :key="index" class="col-12 col-md-6" aria-hidden="true">
                    <div
                        class="placeholder-glow d-flex align-items-center gap-2 rounded-2 border bg-body p-2"
                    >
                        <span class="placeholder col-8 rounded"></span>
                        <span class="placeholder col-2 rounded ms-auto"></span>
                    </div>
                </div>
            </template>

            <div
                v-for="(item, index) in filteredInventoryList"
                :key="item.id"
                class="col-12 col-md-6"
                :class="{ 'catalog-result-enter': index < CATALOG_PAGE_SIZE }"
            >
                <ButtonNumber
                    :count="getOwnedCount(item.id)"
                    :text="item.name"
                    editable
                    interactable
                    @click="openItemDetails(item)"
                    @submit="commitOwnedCount({ item, count: $event })"
                    :hide-count="!userId"
                >
                    <ItemLabel :item="item" />
                </ButtonNumber>
            </div>

            <!-- next page loader -->
            <div
                v-if="hasMore && matchingIds.size"
                ref="catalogEnd"
                class="col-12"
                style="min-height: 1px"
                aria-hidden="true"
            ></div>
        </Scrollable>

        <!-- View item -->
        <InventoryDetailModal
            ref="viewItemModal"
            :can-manage-catalog-item="canManageCatalogItem"
            :deleting="deletingItem"
            @remove="removeItem($event)"
            @submit="editItem"
            @closed="onDetailsClosed"
        ></InventoryDetailModal>

        <button
            v-if="canCreateCatalogItem"
            type="button"
            class="addItem btn btn-primary d-inline-flex align-items-center justify-content-center rounded-circle p-0"
            aria-label="Add item"
            @click="emit('open-editor')"
        >
            <span
                class="app-icon"
                :style="{ maskImage: `url('${addIcon}')` }"
                aria-hidden="true"
            ></span>
        </button>
    </div>
</template>

<style scoped>
.addItem {
    position: fixed;
    right: 3rem;
    bottom: 5rem;
    z-index: 1050;
    width: 2.625rem;
    height: 2.625rem;
}

@media (prefers-reduced-motion: no-preference) {
    .catalog-result-enter {
        animation: catalog-result-enter 150ms ease-out;
    }

    @keyframes catalog-result-enter {
        from {
            opacity: 0;
            transform: translateY(4px);
        }

        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
}
</style>
