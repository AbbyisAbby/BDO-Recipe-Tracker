<script setup>
const props = defineProps({
    editable: {
        type: Boolean,
    },
    interactable: {
        type: Boolean,
    },
    truncate: {
        type: Boolean,
    },
    hideCount: { type: Boolean, default: true },
    text: {
        type: String,
    },
    count: {
        type: Number,
        default: 0,
    },
})

const emit = defineEmits(['click', 'submit'])

/**
 * Submits a valid inventoryStore count and restores the saved value while it saves.
 *
 * @param {KeyboardEvent} event - Enter key event from the count input.
 */
function submitCount(event) {
    const input = event.currentTarget
    const nextCount = input.valueAsNumber

    input.value = String(props.count)

    if (!Number.isSafeInteger(nextCount) || nextCount < 0 || nextCount === props.count) {
        return
    }

    emit('submit', nextCount)
}
</script>

<template>
    <div class="d-flex rounded-2 border bg-body">
        <div class="input-group">
            <!-- Text -->
            <button
                v-if="interactable"
                class="input-group-text btn text-start p-2 d-flex align-items-center gap-1 item-button"
                @click="emit('click')"
            >
                <span v-if="!$slots.default" :class="truncate ? 'text-truncate' : ''">
                    {{ text }}
                </span>

                <slot></slot>
            </button>
            <span v-else class="text-start p-2 d-flex align-items-center gap-1 item-button">
                {{ text }}
            </span>

            <!-- count -->
            <input
                v-if="editable && !hideCount"
                data-catalog-count
                type="number"
                class="input-group-text w-25 text-center"
                min="0"
                :value="count"
                @blur="submitCount"
                @keydown.enter.prevent="$event.currentTarget.blur()"
            />
            <span
                v-else-if="!hideCount"
                class="w-25 input-group-text px-2 justify-content-center border-end"
            >
                {{ count }}
            </span>
        </div>
    </div>
</template>

<style scoped>
.item-button {
    flex: 1;
    min-width: 0;
}
</style>
