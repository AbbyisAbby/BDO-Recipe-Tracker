<script setup>
import { computed, onMounted, onUnmounted, provide, ref, shallowRef, watch } from 'vue'
import NavBar from '@/components/common/NavBar.vue'
import Main from '@/components/Main.vue'
import Header from './components/common/Header.vue'
import { inventoryEditorView, nav } from './navigation.js'
import { accountMode, hasSavedGuestSession, supabase, switchAccountMode } from '@/api/supabase.js'
import { useRoute, useRouter } from 'vue-router'
import ErrorToast from './components/common/ErrorToast.vue'
import { useOwnedInventoryStore } from './stores/owned-inventory-store.js'
import { useCatalogStore } from './stores/inventory-store.js'
import { useToastStore } from './stores/toast-store.js'

// import './css/style.css'

const currentView = shallowRef(nav[0])
const catalogStore = useCatalogStore()
const toastStore = useToastStore()

// edit page
const catalogView = nav.find((view) => view.id === 'inventory')
const editorItem = ref(null)

function openEditor(item = null) {
    if (item ? !canManageCatalogItem(item) : !canCreateCatalogItem.value) return
    editorItem.value = item
    currentView.value = inventoryEditorView
}

function closeEditor() {
    currentView.value = catalogView
    editorItem.value = null
}

// confirmation for leaving edit page through navigation
function changeView(nextView) {
    if (nextView.id === 'tags' && !canManageCatalog.value) return false

    if (currentView.value.id === inventoryEditorView.id) {
        const confirmed = window.confirm('Leave this page? Any unsaved changes will be discarded.')
        if (!confirmed) return false

        editorItem.value = null
    }

    currentView.value = nextView
    return true
}

/** Returns to the default app view after any unsaved-changes confirmation. */
function goHome() {
    if (changeView(nav[0])) {
        void router.push({ name: 'home' })
    }
}

// ------------------------------

const session = shallowRef(null)

const passwordRecoveryReady = ref(false)
provide('passwordRecoveryReady', passwordRecoveryReady)

// login view
const accountView = { id: 'account' }
const accountError = ref('')

/** Ends the active session and displays any sign-out error. */
async function signOutFromHeader() {
    const { error } = await supabase.auth.signOut({ scope: 'local' })

    if (error) {
        toastStore.showError(error.message || 'Could not sign out.')
    }
}

let stopCatalogRealtime

onMounted(() => {
    stopCatalogRealtime = catalogStore.startRealtime()
})

onUnmounted(() => {
    void stopCatalogRealtime?.()
})

// router for new user

const route = useRoute()
const router = useRouter()

/** Opens the guest slot directly. Supabase can then restore its saved session. */
function openGuestAccount() {
    const destination = { name: 'login' }

    if (accountMode !== 'guest') {
        switchAccountMode('guest', router.resolve(destination).href)
        return
    }

    void router.push(destination)
}

/** Opens the other account slot while preserving the current session. */
function switchAccountFromHeader() {
    if (accountMode === 'guest') {
        void router.push({ name: 'email-login' })
        return
    }

    openGuestAccount()
}

watch([session, () => route.meta.account], ([nextSession, isAccountPage]) => {
    if (route.name === 'reset-password') return
    if (!nextSession || !isAccountPage) return

    currentView.value = catalogView
    void router.replace({ name: 'home' })
})

// permissions
const canManageCatalog = computed(() => session.value?.user.app_metadata?.catalog_admin === true)
const isCatalogEditor = computed(() => session.value?.user.app_metadata?.catalog_editor === true)

const canCreateCatalogItem = computed(() => canManageCatalog.value || isCatalogEditor.value)

function canManageCatalogItem(item) {
    const userId = session.value?.user.id

    return (
        canManageCatalog.value ||
        (isCatalogEditor.value && Boolean(userId) && item?.createdBy === userId)
    )
}

const visibleNav = computed(() =>
    nav.filter((view) => view.id !== 'tags' || canManageCatalog.value),
)

watch(canManageCatalog, (allowed) => {
    const viewId = currentView.value.id

    if (!allowed && (viewId === 'tags' || viewId === inventoryEditorView.id)) {
        closeEditor()
    }
})

// ------------------------------
let authSubscription

onMounted(() => {
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
        if (event === 'PASSWORD_RECOVERY') {
            passwordRecoveryReady.value = Boolean(nextSession)
        } else if (!nextSession) {
            passwordRecoveryReady.value = false
        }

        session.value = nextSession
    })
    authSubscription = data.subscription
})

onUnmounted(() => authSubscription?.unsubscribe())

// data manipulation ------------------------------

const userId = computed(() => session.value?.user.id ?? null)
provide('currentUserId', userId)

// counts

const ownedInventory = useOwnedInventoryStore()

watch(
    userId,
    async (id, _previousId, onCleanup) => {
        let stale = false
        const load = ownedInventory.loadForUser(id)
        const stopRealtime = id ? ownedInventory.startRealtime(id) : null

        onCleanup(() => {
            stale = true
            void stopRealtime?.()
        })

        try {
            await load
        } catch (error) {
            if (!stale) console.error('Could not load inventory counts', error)
        }
    },
    { immediate: true },
)

provide('getOwnedCount', ownedInventory.getOwnedCount)
provide('commitOwnedCount', async (change) => {
    try {
        await ownedInventory.commitOwnedCount(change)
    } catch (error) {
        console.error('Could not save inventory count', error)
    }
})

// theme
const theme = ref(document.documentElement.dataset.bsTheme || 'light')

function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.bsTheme = theme.value
    localStorage.setItem('bdo-theme', theme.value)
}
</script>

<template>
    <div class="m-0 vh-100 d-flex flex-column overflow-hidden">
        <Header
            :session="session"
            :hide-sign-in="Boolean(route.meta.account)"
            :show-guest-shortcut="accountMode !== 'guest' && hasSavedGuestSession()"
            class="flex-shrink-0"
            @go-home="goHome"
            @sign-out="signOutFromHeader"
            @switch-account="switchAccountFromHeader"
            @toggle-theme="toggleTheme"
            @open-account="router.push({ name: 'login' })"
            @open-guest="openGuestAccount"
            :theme="theme"
        />
        <p v-if="accountError" class="container text-danger" role="alert">
            {{ accountError }}
        </p>

        <Main
            :view="route.meta.account ? accountView : currentView"
            :editor-item="editorItem"
            :user-id="session?.user.id ?? null"
            :can-create-catalog-item="canCreateCatalogItem"
            :can-manage-catalog-item="canManageCatalogItem"
            :can-manage-catalog="canManageCatalog"
            @open-editor="openEditor"
            @done="closeEditor"
            class="col-12 mx-auto d-flex flex-column flex-grow-1 overflow-hidden"
        >
            <template #account>
                <RouterView :key="route.name" class="flex-grow-1 overflow-auto" />
            </template>
        </Main>
        <ErrorToast />
        <NavBar
            v-if="!route.meta.account"
            :nav="visibleNav"
            :active-view="currentView"
            @change-view="changeView"
            style="z-index: 999"
            class="col-12 p-0 NavBar flex-shrink-0"
        />
    </div>
</template>

<style scoped>
header,
.NavBar {
    color: white;
    background-color: var(--bs-primary);
    height: auto;
}
</style>
