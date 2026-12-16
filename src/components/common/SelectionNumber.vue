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
    text: {
        type: String,
    },
    count: {
        type: Number,
        default: 0,
    },
})

const selectedItem = defineModel('selectedItem', {
    type: Object,
    default: null,
})

const emit = defineEmits(['submit'])

/**
 * Submits a valid owned count and restores the saved value while it saves.
 * @param {KeyboardEvent} event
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
            <select
                v-if="interactable"
                v-model="selectedItem"
                :class="{ 'text-truncate': truncate }"
                class="form-select input-group-text text-start py-2 ps-2 item-button"
                :title="truncate ? text : undefined"
            >
                <slot></slot>
            </select>
            <span v-else class="text-start p-2 d-flex align-items-center item-button">
                <span :class="{ 'text-truncate': truncate }" :title="truncate ? text : undefined">
                    {{ text }}
                </span>
            </span>

            <!-- count -->
            <input
                v-if="editable"
                type="number"
                class="input-group-text quantity-box text-center"
                min="0"
                :value="count"
                @blur="submitCount"
                @keydown.enter.prevent="$event.currentTarget.blur()"
            />
            <span
                v-else
                class="quantity-box input-group-text px-2 justify-content-center border-end"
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

select.item-button {
    padding-inline-end: 2.25rem;
}

.quantity-box {
    flex: 0 0 var(--quantity-width, 4rem);
    width: var(--quantity-width, 4rem);
}
</style>
