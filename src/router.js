import { createRouter, createWebHistory } from 'vue-router'
import AccountPanel from '@/components/authentication/AccountPanel.vue'
import { accountMode, switchAccountMode } from './api/supabase'
import LoginSelection from './components/authentication/LoginSelection.vue'
import ForgotPassword from './components/authentication/ForgotPassword.vue'
import ResetPassword from './components/authentication/ResetPassword.vue'

// App.vue already renders Utility, Catalog, and Tags on the home route.
const HomeRoute = { render: () => null }

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        { path: '/', name: 'home', component: HomeRoute },
        {
            path: '/login',
            name: 'login',
            component: LoginSelection,
            meta: { account: true },
        },
        {
            path: '/email-login',
            name: 'email-login',
            component: AccountPanel,
            props: { mode: 'sign-in' },
            meta: { account: true, registeredOnly: true },
        },
        {
            path: '/signup',
            name: 'signup',
            component: AccountPanel,
            props: { mode: 'sign-up' },
            meta: { account: true, registeredOnly: true },
        },
        {
            path: '/forgot-password',
            name: 'forgot-password',
            component: ForgotPassword,
            meta: { account: true, registeredOnly: true },
        },
        {
            path: '/reset-password',
            name: 'reset-password',
            component: ResetPassword,
            meta: { account: true, registeredOnly: true },
        },
    ],
})

router.beforeEach((to) => {
    if (to.meta.registeredOnly && accountMode === 'guest') {
        switchAccountMode('registered', to.href)
        return false
    }
})

export default router
