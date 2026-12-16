import { watch } from 'vue'

/**
 * Requests another page when the end of a results list becomes visible.
 * @param {import('vue').Ref<HTMLElement|null>} sentinel - Marker after the results.
 * @param {() => boolean} canLoad - Whether another page can be requested.
 * @param {() => Promise<void>} loadNextPage - Fetches and appends one page.
 */
export function useLoadMoreAtEnd(sentinel, canLoad, loadNextPage) {
    watch(
        [sentinel, canLoad],
        ([end, ready], _previous, onCleanup) => {
            if (!end || !ready) return

            const observer = new IntersectionObserver(
                ([entry]) => {
                    if (entry.isIntersecting && canLoad()) void loadNextPage()
                },
                { root: end.parentElement },
            )

            observer.observe(end)
            onCleanup(() => observer.disconnect())
        },
        { flush: 'post' },
    )
}