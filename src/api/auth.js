import { supabase } from './supabase.js'

/**
 * sign in to supabase
 * @param {string} email
 * @param {string} password
 * @returns 
 */
export async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) throw error
    return data.session
}

/** Resumes the current guest session or starts one when signed out. */
export async function signInAsGuest() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error

    const session = data.session
    if (session?.user.is_anonymous) return session

    if (session) {
        throw new Error('Sign out of your current account before starting a guest session.')
    }

    const { data: guest, error: guestError } = await supabase.auth.signInAnonymously()
    if (guestError) throw guestError

    return guest.session
}

/**
 * Creates an email account using the provided password.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<import('@supabase/supabase-js').Session|null>}
 */
export async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    return data.session
}
