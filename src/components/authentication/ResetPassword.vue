<script setup>
import { inject, ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/api/supabase.js'
import { useToastStore } from '@/stores/toast-store.js'
import AccountCard from './AccountCard.vue'

const recoveryReady = inject('passwordRecoveryReady')
const router = useRouter()
const toastStore = useToastStore()
const password = ref('')
const saving = ref(false)

async function savePassword() {
    if (!recoveryReady.value || saving.value) return
    saving.value = true

    try {
        const { error } = await supabase.auth.updateUser({ password: password.value })
        if (error) throw error

        password.value = ''
        recoveryReady.value = false
        await router.replace({ name: 'home' })
    } catch (error) {
        toastStore.showError(error.message || 'Could not update your password.')
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <AccountCard title="Reset password">
        <form v-if="recoveryReady" class="d-grid gap-3" @submit.prevent="savePassword">
            <label>
                New password
                <input
                    v-model="password"
                    type="password"
                    name="new-password"
                    autocomplete="new-password"
                    class="form-control"
                    required
                />
            </label>

            <button type="submit" class="btn btn-primary" :disabled="saving">
                {{ saving ? 'Saving…' : 'Set new password' }}
            </button>
        </form>

        <p v-else class="mb-0">
            Open the link from your reset email. If it expired,
            <RouterLink :to="{ name: 'forgot-password' }">request a new link</RouterLink>.
        </p>
    </AccountCard>
</template>

<style lang="scss" scoped></style>
