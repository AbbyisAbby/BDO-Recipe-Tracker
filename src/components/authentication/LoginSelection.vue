<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { signInAsGuest } from '@/api/auth.js'
import { accountMode, hasSavedGuestSession, switchAccountMode } from '@/api/supabase.js'
import { useToastStore } from '@/stores/toast-store.js'
import AccountCard from './AccountCard.vue'

const router = useRouter()
const toastStore = useToastStore()
const signingInAsGuest = ref(false)

const guestButtonLabel = hasSavedGuestSession()
    ? 'Switch to existing guest account'
    : 'Continue as guest'

/** Resumes or starts a guest session using the guest account slot. */
async function continueAsGuest() {
    if (signingInAsGuest.value) return

    if (accountMode !== 'guest') {
        sessionStorage.setItem('bdo-start-guest', '1')
        switchAccountMode('guest', router.resolve({ name: 'login' }).href)
        return
    }

    signingInAsGuest.value = true

    try {
        await signInAsGuest()
    } catch (error) {
        toastStore.showError(error?.message || 'Could not start the guest session.')
    } finally {
        signingInAsGuest.value = false
    }
}

onMounted(() => {
    if (accountMode !== 'guest' || sessionStorage.getItem('bdo-start-guest') !== '1') return

    sessionStorage.removeItem('bdo-start-guest')
    void continueAsGuest()
})
</script>

<template>
    <AccountCard title="Sign in">
        <div class="d-grid gap-2">
            <RouterLink :to="{ name: 'email-login' }" class="btn btn-primary">
                Sign in with email
            </RouterLink>

            <RouterLink :to="{ name: 'signup' }" class="btn btn-outline-primary">
                Create account
            </RouterLink>

            <button
                type="button"
                class="btn btn-link"
                :disabled="signingInAsGuest"
                @click="continueAsGuest"
            >
                {{ signingInAsGuest ? 'Signing in…' : guestButtonLabel }}
            </button>
        </div>
    </AccountCard>
</template>

<style lang="scss" scoped></style>
