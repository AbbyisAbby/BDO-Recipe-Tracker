import { computed, ref, watch } from 'vue'
import { CATALOG_PAGE_SIZE } from '@/data/catalogData.js'
import { useCatalogStore } from '@/stores/inventory-store'
import { useOwnedInventoryStore } from '@/stores/owned-inventory-store'

/**
 * Loads paginated Catalog results for the current search and recipe filter.
 * Tracks matching IDs so the view can reuse items from the shared inventoryStore.
 *
 * @param {import('vue').Ref<string>} searchText - Item name entered in the search box.
 * @param {import('vue').Ref<string>} recipeFilter - All, Has Recipe, or No Recipe.
 * @param {() => (string|null)} getUserId - Returns the current signed-in user ID.
 * @returns {{
 *   matchingIds: import('vue').Ref<Set<string>>,
 *   searchError: import('vue').Ref<string>,
 *   initialLoading: import('vue').ComputedRef<boolean>,
 *   loadingMore: import('vue').ComputedRef<boolean>,
 *   hasMore: import('vue').Ref<boolean>,
 *   loadNextPage: () => Promise<void>
 * }} Search results, loading state, and the next-page action.
 */
export function useCatalogSearch(searchText, recipeFilter, stockFilter, getUserId, showAllItems) {
    const matchingIds = ref(new Set())
    const searchError = ref('')
    const loading = ref(false)
    const refreshing = ref(false)
    const hasMore = ref(true)
    let page = 0
    let searchRequest

    const catalogStore = useCatalogStore()
    const ownedInventory = useOwnedInventoryStore()

    /**
     * Appends the next page of matching item IDs.
     * Skips duplicate scroll requests while a page is loading.
     * Leaves the page number unchanged on failure so the request can be retried.
     *
     * @returns {Promise<void>}
     */
    async function loadNextPage() {
        const request = searchRequest
        if (!request || loading.value || refreshing.value || !hasMore.value) return

        loading.value = true
        searchError.value = ''

        try {
            const ids = await fetchPage(request, page)

            // Ignore the result if the search or filter changed during the request.
            if (request.controller.signal.aborted) return

            matchingIds.value = new Set([...matchingIds.value, ...ids])
            page += 1

            // Stop requesting more pages when the current page returns fewer than 20 items.
            hasMore.value = ids.length === CATALOG_PAGE_SIZE
        } catch {
            if (!request.controller.signal.aborted) {
                searchError.value = 'Could not load catalog items.'
            }
        } finally {
            if (!request.controller.signal.aborted) loading.value = false
        }
    }

    /** Refreshes the loaded pages and swaps them in only after the fetch succeeds. */
    async function refreshLoadedPages(request, pageCount) {
        refreshing.value = true

        const nextIds = new Set()
        let nextPage = 0
        let moreAvailable = true

        try {
            while (nextPage < pageCount && moreAvailable) {
                const ids = await fetchPage(request, nextPage)
                if (request.controller.signal.aborted) return

                for (const id of ids) nextIds.add(id)
                nextPage += 1
                moreAvailable = ids.length === CATALOG_PAGE_SIZE
            }

            matchingIds.value = nextIds
            page = nextPage
            hasMore.value = moreAvailable
        } catch {
            if (!request.controller.signal.aborted) {
                searchError.value = 'Could not refresh catalog items.'
            }
        } finally {
            if (!request.controller.signal.aborted) refreshing.value = false
        }
    }

    function fetchPage(request, pageNumber) {
        return catalogStore.searchCatalog(request.term, {
            userId: request.userId,
            page: pageNumber,
            signal: request.controller.signal,
            recipeFilter: request.recipeFilter,
            stockFilter: request.stockFilter,
            allItems: request.allItems,
        })
    }

    watch(
        [
            searchText,
            recipeFilter,
            stockFilter,
            getUserId,
            showAllItems,
            () => catalogStore.catalogRevision,
            () =>
                getUserId() && !showAllItems.value && stockFilter.value !== 'All'
                    ? ownedInventory.stockRevision
                    : 0,
        ],
        // Load the first page on mount and restart from page zero when a filter changes.
        (values, previous, onCleanup) => {
            const [value, recipe, stock, userId, allItems, revision, stockRevision] = values
            const sameQuery =
                previous?.length === values.length &&
                values.slice(0, 5).every((entry, index) => entry === previous[index])

            const background =
                sameQuery && (revision !== previous[5] || stockRevision !== previous[6]) && page > 0
            const pageCount = page
            const controller = new AbortController()

            const request = {
                term: value.trim(),
                controller,
                recipeFilter: recipe,
                stockFilter: userId ? stock : 'All',
                userId,
                allItems,
            }

            searchRequest = undefined
            searchError.value = ''
            loading.value = false
            refreshing.value = false

            if (!background) {
                page = 0
                matchingIds.value = new Set()
                hasMore.value = true
            }

            const timer = setTimeout(
                () => {
                    searchRequest = request

                    if (background) {
                        void refreshLoadedPages(request, pageCount)
                    } else {
                        void loadNextPage()
                    }
                },
                background || !request.term ? 0 : 300,
            )

            onCleanup(() => {
                clearTimeout(timer)
                controller.abort()
            })
        },
        { immediate: true },
    )

    // First-page loading shows skeletons. Pagination keeps existing rows visible.
    const initialLoading = computed(() => loading.value && matchingIds.value.size === 0)
    const loadingMore = computed(() => loading.value && matchingIds.value.size > 0)

    return {
        matchingIds,
        searchError,
        initialLoading,
        loadingMore,
        hasMore,
        loadNextPage,
    }
}
