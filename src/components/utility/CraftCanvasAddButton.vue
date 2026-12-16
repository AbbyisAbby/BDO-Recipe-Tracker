<script setup>
import addIcon from 'bootstrap-icons/icons/plus-circle-dotted.svg?no-inline'
import { inject, ref } from 'vue'
import { CraftItem } from '@/models/craftItem.js'
import CraftAddModal from './CraftAddModal.vue'
import router from '@/router.js'
import { useCraftStore } from '@/stores/craft-store.js'
import { useToastStore } from '@/stores/toast-store.js'

const emit = defineEmits(['added'])
const addItemModal = ref(null)
const newCraftItem = ref(new CraftItem())
const craftStore = useCraftStore()
const toastStore = useToastStore()

function open() {
    if (!currentUserId.value) {
        void router.push({ name: 'login' })
        return
    }

    newCraftItem.value = new CraftItem()
    addItemModal.value.open()
}
const currentUserId = inject('currentUserId')
const saving = ref(false)

/** Saves the new task and selects it after Supabase confirms the insert. */
async function addCraft() {
    const userId = currentUserId.value
    const task = new CraftItem(newCraftItem.value)
    if (!userId || !task.item || saving.value) return

    saving.value = true

    try {
        const added = await craftStore.createTask(
            userId,
            task,
            () => currentUserId.value === userId,
        )
        if (!added) return

        newCraftItem.value = new CraftItem()
        emit('added', task.id)
        addItemModal.value.close()
    } catch (error) {
        console.error('Could not add the crafting task', error)

        if (currentUserId.value === userId) {
            toastStore.showError('Could not add the crafting task.')
        }
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <CraftAddModal
        ref="addItemModal"
        title="New crafting task"
        v-model="newCraftItem"
        :saving="saving"
        @submit="addCraft"
    >
        <button
            type="button"
            class="add-task-button btn btn-primary d-flex align-items-center justify-content-center gap-1"
            @click="open"
        >
            <span
                class="app-icon"
                :style="{ maskImage: `url('${addIcon}')` }"
                aria-hidden="true"
            ></span>
            <span>Add task</span>
        </button>
    </CraftAddModal>
</template>

<style scoped>
.add-task-button {
    width: 100%;
    flex-shrink: 0;
}
</style>
