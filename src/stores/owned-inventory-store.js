import { reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { loadOwnedCounts, saveOwnedCount, subscribeToOwnedCounts } from '@/api/userInventory.js'

export const useOwnedInventoryStore = defineStore('owned-inventory', () => {
    const counts = reactive(new Map())
    let activeUserId = null
    let loadVersion = 0

    /** Loads stock for the active account and ignores superseded responses. */
    async function loadForUser(userId) {
        const version = ++loadVersion
        activeUserId = userId
        counts.clear()

        if (!userId) return

        const rows = await loadOwnedCounts(userId)
        if (version !== loadVersion) return

        for (const row of rows) {
            if (!counts.has(row.item_id)) {
                counts.set(row.item_id, Number(row.count))
            }
        }
    }

    function getOwnedCount(itemId) {
        return counts.get(itemId) ?? 0
    }

    /** Saves a count and updates the cache if the account session is still current. */
    async function commitOwnedCount({ item, count }) {
        const userId = activeUserId
        const version = loadVersion

        if (!userId || !Number.isSafeInteger(count) || count < 0) return

        await saveOwnedCount(userId, item.id, count)
        if (version === loadVersion) applyCount(item.id, count)
    }

    const stockRevision = ref(0)

    /** Updates a count and signals when stock-filter membership can change. */
    function applyCount(itemId, count) {
        const previous = getOwnedCount(itemId)
        counts.set(itemId, count)

        if (previous > 0 !== count > 0) {
            stockRevision.value += 1
        }
    }

    /** Applies incoming stock events for the current account load. */
    function startRealtime(userId) {
        const version = loadVersion

        return subscribeToOwnedCounts(userId, (row) => {
            console.debug('Owned stock event received')
            if (version !== loadVersion || row.user_id !== activeUserId) return

            applyCount(row.item_id, Number(row.count))
        })
    }

    return { counts, loadForUser, getOwnedCount, commitOwnedCount, stockRevision, startRealtime }
})
