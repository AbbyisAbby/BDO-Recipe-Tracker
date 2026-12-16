<script setup>
import { ref } from 'vue'
import ModalForm from '../common/ModalForm.vue'
import { InventoryItem } from '@/models/inventoryItem.js'
import CatalogRecipeGroups from './CatalogRecipeGroups.vue'
import SelectionNumber from '../common/SelectionNumber.vue'

defineProps({
    deleting: Boolean,
    canManageCatalogItem: {
        type: Function,
        required: true,
    },
})

const emit = defineEmits(['submit', 'remove', 'closed'])

const modalItem = ref(new InventoryItem())

// ----------------------

const detailsOpen = ref(false)

// ----------------------

const modal = ref(null)

function open(item) {
    if (item !== undefined) {
        modalItem.value = item
    }

    detailsOpen.value = true
    modal.value.open()
}

function onClosed() {
    detailsOpen.value = false
    emit('closed')
}

function close() {
    modal.value.close()
}

defineExpose({
    open,
    close,
})
</script>

<template>
    <ModalForm
        ref="modal"
        :title="modalItem.name"
        @submit="emit('submit', modalItem)"
        @closed="onClosed"
    >
        <div class="w-100 mb-3">
            <div style="white-space: pre-wrap">{{ modalItem.description }}</div>

            <div class="mt-3">
                <span v-for="tag in modalItem.tag" :key="tag" class="badge text-bg-primary m-1">
                    {{ tag }}
                </span>
            </div>

            <CatalogRecipeGroups v-if="detailsOpen" :key="modalItem.id" :item-id="modalItem.id" />

            <!-- Obtained as byproduct -->
            <section v-if="modalItem.byproductSources?.length" class="mt-3">
                <h6>Obtained as a by-product</h6>

                <details
                    v-for="source in modalItem.byproductSources"
                    :key="source.recipeId"
                    class="border rounded p-2 mb-2"
                >
                    <summary>
                        From crafting {{ source.outputName }}
                        <small class="text-body-secondary">
                            ·
                            {{
                                source.chance == null
                                    ? 'Chance unknown'
                                    : `${source.chance * 100}% chance`
                            }}
                        </small>
                    </summary>

                    <div class="d-grid gap-1 mt-2">
                        <SelectionNumber
                            v-for="ingredient in source.ingredients"
                            :key="`${source.recipeId}:${ingredient.position}`"
                            :text="ingredient.item?.name ?? 'Unknown ingredient'"
                            :count="ingredient.count"
                            truncate
                        />
                    </div>
                </details>
            </section>
        </div>

        <template #footer v-if="canManageCatalogItem(modalItem)">
            <button
                type="button"
                class="btn btn-outline-danger"
                @click="$emit('remove', modalItem)"
                :disabled="deleting"
            >
                {{ deleting ? 'Deleting…' : 'Delete Item' }}
            </button>

            <button type="submit" class="btn btn-primary">Edit Item</button>
        </template>
    </ModalForm>
</template>
