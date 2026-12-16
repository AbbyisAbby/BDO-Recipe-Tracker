<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import Toast from 'bootstrap/js/dist/toast'
import { useToastStore } from '@/stores/toast-store.js'

const toastStore = useToastStore()
const toastElement = ref(null)
let toast

watch(
    () => toastStore.notice,
    () => {
        if (!toastElement.value) return

        toast ??= Toast.getOrCreateInstance(toastElement.value, {
            delay: 8000,
        })
        toast.show()
    },
    { flush: 'post' },
)

onBeforeUnmount(() => toast?.dispose())
</script>

<template>
    <div class="toast-anchor" aria-live="assertive" aria-atomic="true">
        <div ref="toastElement" class="toast app-error-toast">
            <div class="d-flex align-items-center">
                <div class="toast-body">
                    {{ toastStore.notice?.message }}
                </div>
                <button
                    type="button"
                    class="btn-close me-3 flex-shrink-0"
                    data-bs-dismiss="toast"
                    aria-label="Dismiss error"
                ></button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.toast-anchor {
    position: relative;
    flex: 0 0 0;
    z-index: 1090;
}

.app-error-toast {
    --bs-toast-bg: var(--bs-danger-bg-subtle);
    --bs-toast-color: var(--bs-danger-text-emphasis);
    --bs-toast-border-color: var(--bs-danger-border-subtle);
    position: absolute;
    bottom: 0.75rem;
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    max-width: min(28rem, calc(100vw - 2rem));
}
</style>
