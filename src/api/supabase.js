import { createClient } from '@supabase/supabase-js'

const accountModeKey = 'bdo-active-account'

if (window.location.pathname.replace(/\/$/, '').endsWith('/reset-password')) {
    localStorage.setItem(accountModeKey, 'registered')
}

export const accountMode = localStorage.getItem(accountModeKey) === 'guest' ? 'guest' : 'registered'

export const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    accountMode === 'guest' ? { auth: { storageKey: 'bdo-guest-auth' } } : undefined,
)

/**
 * Selects the account slot and reloads the app using that slot.
 * @param {'guest' | 'registered'} mode
 * @param {string} loginHref - URL for the app's sign-in route.
 */
export function switchAccountMode(mode, loginHref) {
    localStorage.setItem(accountModeKey, mode)
    window.location.assign(loginHref)
}

const guestStorageKey = 'bdo-guest-auth'

/** Checks whether this browser has a stored guest session. */
export function hasSavedGuestSession() {
    return localStorage.getItem(guestStorageKey) !== null
}
