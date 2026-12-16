<script setup>
import Modal from 'bootstrap/js/dist/modal'
import { onMounted, ref } from 'vue'

defineProps({
    // receives ordinary read-only values from the parent.
    title: {
        type: String,
        default: '',
    },
    staticBackdrop: {
        type: Boolean,
        default: false,
    },
    fullscreen: {
        type: Boolean,
    },
})

const emit = defineEmits(['shown', 'submit', 'closed'])

const modalElement = ref(null)
let bsModal = null

onMounted(() => {
    bsModal = new Modal(modalElement.value)
    modalElement.value.addEventListener('shown.bs.modal', () => {
        emit('shown')
    })

    // un-focus before hidden
    modalElement.value.addEventListener('hide.bs.modal', () => {
        const activeElement = document.activeElement

        if (modalElement.value.contains(activeElement)) {
            activeElement.blur()
        }
    })

    modalElement.value.addEventListener('hidden.bs.modal', () => {
        emit('closed')
    })
})

function open() {
    bsModal.show()
}

function close() {
    bsModal.hide()
}

defineExpose({
    open,
    close,
})
</script>

<template>
    <slot name="on-page"></slot>
    <Teleport to="body">
        <div
            ref="modalElement"
            class="modal fade"
            tabindex="-1"
            :data-bs-backdrop="staticBackdrop ? 'static' : null"
        >
            <div
                class="modal-dialog modal-dialog-scrollable"
                :class="{ 'modal-fullscreen': fullscreen }"
            >
                <form class="modal-content" @submit.prevent="$emit('submit')">
                    <div class="modal-header">
                        <h5 class="modal-title">{{ title }}</h5>
                        <button
                            type="button"
                            class="btn-close"
                            @click="close()"
                            aria-label="Close"
                        ></button>
                    </div>

                    <div class="modal-body" v-if="$slots.default">
                        <slot></slot>
                    </div>

                    <div class="modal-footer" v-if="$slots.footer">
                        <slot name="footer"></slot>
                    </div>
                </form>
            </div>
        </div>
    </Teleport>
</template>
