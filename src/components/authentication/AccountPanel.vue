<script setup>
import { ref } from 'vue'
import { signIn, signUp } from '@/api/auth.js'
import { useToastStore } from '@/stores/toast-store.js'
import AccountCard from './AccountCard.vue'

const props = defineProps({
    mode: { type: String, default: 'sign-in' },
})

const toastStore = useToastStore()

const email = ref('')
const password = ref('')
const authMessage = ref('')

/** Submits the form and prompts for email confirmation when signup returns no session. */
async function submitAccount() {
    authMessage.value = ''

    const creatingAccount = props.mode === 'sign-up'

    try {
        const authenticate = creatingAccount ? signUp : signIn
        const session = await authenticate(email.value, password.value)

        if (creatingAccount && !session) {
            authMessage.value = 'Check your email for a confirmation link.'
        }
    } catch (error) {
        console.error('Could not complete the account request', error)
        toastStore.showError(error?.message || 'Could not complete the account request.')
    } finally {
        password.value = ''
    }
}
</script>

<template>
    <AccountCard :title="mode === 'sign-up' ? 'Create account' : 'Sign in'">
        <form class="d-grid gap-3" @submit.prevent="submitAccount">
            <div>
                <label for="account-email" class="form-label">Email</label>
                <input
                    id="account-email"
                    v-model="email"
                    type="email"
                    class="form-control"
                    autocomplete="username"
                    required
                />
            </div>

            <div>
                <label for="account-password" class="form-label">Password</label>
                <input
                    id="account-password"
                    v-model="password"
                    type="password"
                    class="form-control"
                    :autocomplete="mode === 'sign-up' ? 'new-password' : 'current-password'"
                    required
                />
            </div>

            <p v-if="authMessage" class="alert alert-success mb-0" role="status">
                {{ authMessage }}
            </p>

            <button type="submit" class="btn btn-primary">
                {{ mode === 'sign-up' ? 'Create account' : 'Sign in' }}
            </button>
        </form>
        <div class="d-flex mt-3">
            <RouterLink :to="{ name: 'login' }" class="btn btn-link">
                Back to sign-in options
            </RouterLink>
            <RouterLink
                v-if="mode === 'sign-in'"
                :to="{ name: 'forgot-password' }"
                class="btn btn-link"
            >
                Forgot password?
            </RouterLink>
        </div>
    </AccountCard>
</template>

<style scoped>
</style>
