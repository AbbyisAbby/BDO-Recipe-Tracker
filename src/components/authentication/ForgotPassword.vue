<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/api/supabase.js'
import { useToastStore } from '@/stores/toast-store.js'
import AccountCard from './AccountCard.vue'

const router = useRouter()
const toastStore = useToastStore()
const email = ref('')
const sending = ref(false)
const sent = ref(false)

async function sendResetLink() {
    if (sending.value) return
    sending.value = true
    sent.value = false

    try {
        const href = router.resolve({ name: 'reset-password' }).href
        const redirectTo = new URL(href, window.location.origin).href
        const { error } = await supabase.auth.resetPasswordForEmail(email.value.trim(), {
            redirectTo,
        })
        if (error) throw error
        sent.value = true
    } catch {
        toastStore.showError('Could not send a reset link. Please try again.')
    } finally {
        sending.value = false
    }
}
</script>

<template>
    <AccountCard title="Forgot password?">
        <form class="d-grid gap-3" @submit.prevent="sendResetLink">
            <label>
                Email
                <input
                    v-model="email"
                    type="email"
                    name="email"
                    autocomplete="email"
                    class="form-control"
                    required
                />
            </label>

            <button type="submit" class="btn btn-primary" :disabled="sending">
                {{ sending ? 'Sending…' : 'Send reset link' }}
            </button>

            <p v-if="sent" role="status" class="mb-0">
                If an account exists for that email, you’ll receive a reset link.
            </p>

            <RouterLink :to="{ name: 'email-login' }">Back to sign in</RouterLink>
        </form>
    </AccountCard>
</template>

<style lang="scss" scoped></style>
