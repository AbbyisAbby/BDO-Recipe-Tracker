<script setup>
import searchIcon from 'bootstrap-icons/icons/search.svg?no-inline'
import filterIcon from 'bootstrap-icons/icons/sliders2.svg?no-inline'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Collapse from 'bootstrap/js/dist/collapse'

const searchText = defineModel({
    // creates the two-way v-model connection with the parent.
    type: String,
})

defineProps({
    placeholder: { type: String },
})

const filterPanel = ref(null)
let filterCollapse = null
onMounted(() => {
    filterCollapse = Collapse.getOrCreateInstance(filterPanel.value, {
        toggle: false,
    })
})

onBeforeUnmount(() => {
    filterCollapse?.dispose()
})

function toggleFilters() {
    filterCollapse.toggle()
}
</script>

<template>
    <div class="d-flex gap-2 my-2">
        <div class="input-group">
            <div class="input-group-text bg-body border-end-0">
                <span
                    class="app-icon"
                    :style="{ maskImage: `url('${searchIcon}')` }"
                    aria-hidden="true"
                ></span>
            </div>
            <input
                type="text"
                class="form-control border-start-0 shadow-none"
                :placeholder="placeholder"
                :aria-label="placeholder || 'Search'"
                v-model="searchText"
            />
        </div>
        <button
            v-if="$slots.default"
            type="button"
            class="d-flex align-items-center gap-2 btn btn-secondary"
            @click="toggleFilters"
        >
            Filter<span
                    class="app-icon"
                    :style="{ maskImage: `url('${filterIcon}')` }"
                    aria-hidden="true"
                ></span>
        </button>
    </div>

    <form class="">
        <div class="collapse" ref="filterPanel">
            <div
                class="d-flex flex-wrap gap-1 bg-body border-tertiary rounded-1 p-3 user-select-none"
            >
                <slot></slot>
            </div>
        </div>
    </form>
</template>
