<script setup>
import trashIcon from 'bootstrap-icons/icons/trash.svg?no-inline'
import { ref } from 'vue'
import { useCraftStore } from '@/stores/craft-store.js'
import { useCatalogStore } from '@/stores/inventory-store.js'
import CraftSearch from './CraftSearch.vue'
import CraftCanvasAddButton from './CraftCanvasAddButton.vue'
import SkeletonRows from '../common/SkeletonRows.vue'
import ItemLabel from '../common/ItemLabel.vue'

defineProps({
    loading: Boolean,
    deleting: Boolean,
})

const catalogStore = useCatalogStore()
const craftStore = useCraftStore()

const emit = defineEmits(['delete-task'])

const activeTaskId = defineModel('activeTaskId', { type: String, default: null })
const sidebarOpen = ref(true)
const filteredCraftList = ref([])

const sidebarCollapsed = ref(false)

function toggleSidebar() {
    if (!sidebarOpen.value) sidebarCollapsed.value = false
    sidebarOpen.value = !sidebarOpen.value
}

function finishSidebarClose() {
    if (!sidebarOpen.value) sidebarCollapsed.value = true
}
</script>

<template>
    <aside
        class="task-sidebar"
        :class="{ collapsed: sidebarCollapsed }"
        aria-label="Crafting tasks"
    >
        <div class="sidebar-header">
            <span v-if="sidebarOpen" class="fw-semibold">Tasks</span>

            <button
                type="button"
                class="sidebar-toggle"
                :aria-expanded="sidebarOpen"
                :aria-label="sidebarOpen ? 'Hide tasks' : undefined"
                @click="toggleSidebar"
            >
                <span aria-hidden="true">{{ sidebarOpen ? '‹' : '☷' }}</span>
                <span v-if="!sidebarOpen">Tasks</span>
            </button>
        </div>

        <Transition name="task-panel" @after-leave="finishSidebarClose">
            <div v-show="sidebarOpen" class="sidebar-content" ref="taskPanel" :inert="!sidebarOpen">
                <div class="sidebar-search">
                    <CraftSearch
                        :items="craftStore.craftList"
                        :inventory-list="catalogStore.inventoryList"
                        @update:filtered-list="filteredCraftList = $event"
                    />
                </div>

                <div class="task-list" role="group" aria-label="Choose crafting task">
                    <SkeletonRows v-if="loading" :rows="4" label="Loading crafting tasks…" />

                    <!-- task list -->
                    <template v-else>
                        <div
                            v-for="(task, index) in filteredCraftList"
                            :key="task.id"
                            class="d-flex align-items-center gap-1"
                        >
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-danger flex-shrink-0"
                                :disabled="deleting"
                                :aria-label="`Delete ${task.item?.name ?? 'crafting'} task ${index + 1}`"
                                @click="emit('delete-task', task)"
                            >
                                <span
                                    class="app-icon"
                                    :style="{ maskImage: `url('${trashIcon}')` }"
                                    aria-hidden="true"
                                ></span>
                            </button>

                            <button
                                type="button"
                                class="task-button flex-grow-1"
                                :class="{ active: activeTaskId === task.id }"
                                :aria-pressed="activeTaskId === task.id"
                                @click="activeTaskId = task.id"
                            >
                                <ItemLabel :item="task.item" />
                                <small class="text-body-secondary">Task {{ index + 1 }}</small>
                            </button>
                        </div>
                        <p v-if="!filteredCraftList.length" class="empty-list">
                            No matching tasks.
                        </p>
                    </template>
                </div>

                <!-- add task -->
                <CraftCanvasAddButton v-if="!loading" @added="activeTaskId = $event" />
            </div>
        </Transition>
    </aside>
</template>

<style lang="scss" scoped>
@use '../../scss/variables' as theme;

.task-sidebar {
    position: absolute;
    inset: 12px auto 12px 12px;
    z-index: 10;
    display: flex;
    flex-direction: column;
    width: 320px;
    max-width: calc(100% - 68px);
    background-color: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: 0.75rem;
    box-shadow: theme.$craft-shadow;

    &.collapsed {
        width: 6rem;
        background-color: transparent;
        border-color: transparent;
        box-shadow: none;
        pointer-events: none;
    }
}

.collapsed .sidebar-toggle {
    pointer-events: auto;
}

.sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.5rem 0;
}

.collapsed .sidebar-header {
    padding: 0;
}

.sidebar-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-width: 44px;
    min-height: 44px;
    padding-inline: 0.75rem;
    color: var(--bs-body-color);
    background-color: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: 0.5rem;
}

.sidebar-toggle:hover {
    background-color: var(--bs-tertiary-bg);
}

.sidebar-toggle:focus-visible {
    outline: 2px solid var(--app-accent);
    outline-offset: 2px;
}

.sidebar-content {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 8px;
    gap: 8px;
}

.sidebar-search {
    flex-shrink: 0;
}

.task-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
}

.task-button {
    display: block;
    min-width: 0;
    padding: 8px;
    text-align: left;
    background-color: transparent;
    border: 0;
    border-inline-start: 3px solid transparent;
    border-radius: 0.375rem;

    &:hover {
        background-color: rgba(theme.$primary, 0.04);
    }

    &.active {
        background-color: rgba(theme.$accent, 0.16);
        border-inline-start-color: theme.$accent;
    }
}

.empty-list {
    margin: 0;
    padding: 8px;
    font-size: 0.875rem;
}

@media (prefers-reduced-motion: no-preference) {
    .task-panel-enter-active,
    .task-panel-leave-active {
        transition:
            opacity 160ms ease-out,
            transform 160ms ease-out;
    }

    .task-panel-enter-active {
        transition-delay: 140ms;
    }

    .task-panel-enter-from,
    .task-panel-leave-to {
        opacity: 0;
        transform: translateX(-8px);
    }
    .task-sidebar {
        transition:
            width 180ms ease-in-out,
            background-color 180ms ease-in-out,
            border-color 180ms ease-in-out,
            box-shadow 180ms ease-in-out;
    }
}
</style>
