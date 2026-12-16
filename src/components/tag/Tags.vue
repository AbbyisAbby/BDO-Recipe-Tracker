<script setup>
import { useCatalogStore } from '@/stores/inventory-store.js'
import TagSearch from '@/components/tag/TagSearch.vue'
import { ref } from 'vue'
import ButtonNumber from '@/components/common/ButtonNumber.vue'
import ModalForm from '../common/ModalForm.vue'

const catalogStore = useCatalogStore()

const filteredTagList = ref([])
const tagModal = ref(null)

const renameInput = ref(null)
const existingTagName = ref('')
const newTagName = ref('')
function saveTag() {
    // Prevent empty tag names
    if (!newTagName.value.trim()) {
        return
    }

    catalogStore.inventoryList.forEach((item) => {
        item.tag = (item.tag ?? []).map((tag) =>
            tag === existingTagName.value ? newTagName.value.trim() : tag,
        )
    })

    tagModal.value.close()
    newTagName.value = ''
}
</script>

<template>
    <div
        class="col-12 col-md-9 col-xxl-9 px-1 mx-auto d-flex flex-column flex-grow-1 overflow-hidden"
        style="min-height: 0"
    >
        <TagSearch :items="catalogStore.tagList" @update:filtered-list="filteredTagList = $event"></TagSearch>

        <!-- Display list of tags -->
        <div class="d-flex flex-wrap gap-2">
            <ButtonNumber
                v-for="tag in filteredTagList"
                v-bind:key="tag.name"
                :text="tag.name"
                :count="tag.count"
                interactable
                @click="((existingTagName = tag.name), $refs.tagModal.open())"
            ></ButtonNumber>
        </div>

        <!-- Edit modal -->
        <ModalForm
            ref="tagModal"
            @shown="renameInput?.focus()"
            @submit="saveTag"
            @closed="newTagName = ''"
        >
            <label class="d-flex flex-wrap">
                Mass Rename:
                <input
                    ref="renameInput"
                    v-model="newTagName"
                    type="text"
                    class="form-control"
                    :placeholder="existingTagName"
                    required
                />
            </label>
            <template #footer>
                <button
                    type="button"
                    class="btn btn-secondary"
                    data-bs-dismiss="modal"
                    @click="$refs.tagModal.close()"
                >
                    Cancel
                </button>
                <button type="submit" class="btn btn-primary">Save</button>
            </template>
        </ModalForm>
    </div>
</template>
