<script setup>
import 'bootstrap/js/dist/dropdown'
import lightbulbIcon from 'bootstrap-icons/icons/lightbulb.svg?no-inline'
import lightbulbFillIcon from 'bootstrap-icons/icons/lightbulb-fill.svg?no-inline'
import 'bootstrap/js/dist/offcanvas'
defineProps({
    session: { type: Object, default: null },
    hideSignIn: Boolean,
    showGuestShortcut: Boolean,
    theme: { type: String, default: 'light' },
})

const emit = defineEmits(['go-home', 'open-account', 'sign-out', 'switch-account', 'open-guest'])
</script>

<template>
    <header>
        <div
            class="col-10 col-md-9 mx-auto d-flex align-items-center justify-content-between gap-3 py-2"
        >
            <h1 class="mb-0">
                <button
                    type="button"
                    class="btn btn-link p-0 text-reset text-decoration-none"
                    style="font: inherit"
                    @click="emit('go-home')"
                >
                    BDO Recipe Tracker
                </button>
            </h1>

            <div class="d-none d-md-flex gap-3 align-items-center">
                <div
                    v-if="!session"
                    class="ms-auto d-flex align-items-center justify-content-end gap-2"
                >
                    <button
                        v-if="showGuestShortcut"
                        type="button"
                        class="btn btn-link btn-sm text-light text-decoration-underline border-0"
                        @click="emit('open-guest')"
                    >
                        Switch to existing guest account
                    </button>

                    <button
                        v-if="!session && !hideSignIn"
                        type="button"
                        class="btn btn-sm btn-outline-light flex-shrink-0"
                        @click="emit('open-account')"
                    >
                        Sign in
                    </button>
                </div>

                <div v-else-if="session" class="dropdown flex-shrink-0">
                    <button
                        type="button"
                        class="btn btn-sm btn-outline-light dropdown-toggle"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                    >
                        <span
                            class="d-inline-block text-truncate align-middle"
                            style="max-width: 14rem"
                            :title="
                                session.user.is_anonymous
                                    ? `Guest: ${session.user.id}`
                                    : session.user.email
                            "
                        >
                            {{
                                session.user.is_anonymous
                                    ? `Guest: ${session.user.id}`
                                    : (session.user.email ?? 'Account')
                            }}
                        </span>
                    </button>

                    <ul class="dropdown-menu dropdown-menu-end">
                        <li>
                            <button type="button" class="dropdown-item" @click="emit('sign-out')">
                                Sign out
                            </button>
                        </li>

                        <li>
                            <button
                                type="button"
                                class="dropdown-item"
                                @click="emit('switch-account')"
                            >
                                {{
                                    session.user.is_anonymous
                                        ? 'Switch to email account'
                                        : 'Switch to guest'
                                }}
                            </button>
                        </li>
                    </ul>
                </div>

                <!-- dark mode switch -->
                <button
                    type="button"
                    class="theme-toggle btn btn-link btn-sm border-0 p-1 text-reset d-inline-flex flex-shrink-0"
                    aria-label="Dark mode"
                    :aria-pressed="theme === 'dark'"
                    @click="emit('toggle-theme')"
                >
                    <span
                        class="app-icon"
                        :style="{
                            maskImage: `url('${theme === 'dark' ? lightbulbFillIcon : lightbulbIcon}')`,
                        }"
                        aria-hidden="true"
                    ></span>
                </button>
            </div>

            <!-- burger menu -->
            <button
                type="button"
                class="btn btn-sm btn-outline-light d-md-none ms-auto flex-shrink-0"
                data-bs-toggle="offcanvas"
                data-bs-target="#mobile-account-menu"
                aria-controls="mobile-account-menu"
            >
                Menu
            </button>
        </div>

        <!-- mobile menu -->
        <div
            id="mobile-account-menu"
            class="offcanvas offcanvas-end d-md-none"
            tabindex="-1"
            aria-labelledby="mobile-account-title"
        >
            <div class="offcanvas-header">
                <h2 id="mobile-account-title" class="offcanvas-title h5">Account</h2>
                <button
                    type="button"
                    class="btn-close"
                    data-bs-dismiss="offcanvas"
                    aria-label="Close menu"
                ></button>
            </div>

            <div class="offcanvas-body d-flex flex-column">
                <template v-if="session">
                    <span class="d-block w-100 text-truncate">
                        {{
                            session.user.is_anonymous
                                ? `Guest: ${session.user.id}`
                                : session.user.email
                        }}
                    </span>
                    <hr />

                    <button
                        type="button"
                        class="btn account-action w-100 text-start px-2"
                        data-bs-dismiss="offcanvas"
                        @click="emit('sign-out')"
                    >
                        Sign out
                    </button>

                    <button
                        type="button"
                        class="btn account-action w-100 text-start px-2"
                        data-bs-dismiss="offcanvas"
                        @click="emit('switch-account')"
                    >
                        {{
                            session.user.is_anonymous
                                ? 'Switch to email account'
                                : 'Switch to guest'
                        }}
                    </button>
                </template>

                <template v-else>
                    <button
                        v-if="!hideSignIn"
                        type="button"
                        class="btn account-action w-100 text-start px-2"
                        data-bs-dismiss="offcanvas"
                        @click="emit('open-account')"
                    >
                        Sign in
                    </button>

                    <button
                        v-if="showGuestShortcut"
                        type="button"
                        class="btn account-action w-100 text-start px-2"
                        data-bs-dismiss="offcanvas"
                        @click="emit('open-guest')"
                    >
                        Switch to existing guest account
                    </button>
                </template>

                <label
                    class="form-switch d-flex align-items-center justify-content-between gap-3 mt-auto py-3 ps-0 theme-switch-row"
                >
                    <span>Dark mode</span>
                    <input
                        id="mobile-dark-mode"
                        class="form-check-input theme-switch-row float-none m-0 flex-shrink-0"
                        type="checkbox"
                        role="switch"
                        :checked="theme === 'dark'"
                        @change="emit('toggle-theme')"
                    />
                </label>
            </div>
        </div>
    </header>
</template>

<style scoped>
header {
    color: white;
    background-color: var(--bs-primary);
    height: auto;
}

.account-action {
    color: var(--bs-body-color);
}

.account-action:hover,
.account-action:focus-visible {
    color: var(--bs-body-bg);
    background-color: var(--bs-body-color);
}

.theme-switch-row {
    cursor: pointer;
}

.theme-switch-row:checked {
    background-color: #966a27;
    border-color: #e1bb75;
}

.theme-switch-row:focus-visible {
    outline: 2px solid var(--bs-body-color);
    outline-offset: 3px;
}
</style>
