<script setup>
import { ref, useId } from 'vue'
import { InventoryItem } from '@/models/inventoryItem.js'
import { catalogGrades } from '@/mappers/catalogItemMapper';

const item = defineModel({
    // creates the two-way v-model connection with the parent.
    type: InventoryItem,
    required: true,
})

defineProps({
    inventoryList: Array,
    tagList: Array,
})

// Manage tags ai
const newTag = ref('')
const tagListId = useId()

function addTag() {
    const tag = newTag.value.trim()

    if (!tag) {
        return
    }

    if (!Array.isArray(item.value.tag)) {
        item.value.tag = []
    }

    const duplicate = item.value.tag.some((existingTag) => existingTag === tag)

    if (duplicate) {
        newTag.value = ''
        return
    }

    item.value.tag.push(tag)
    newTag.value = ''
}

function removeTag(index) {
    item.value.tag.splice(index, 1)
}
</script>

<template>
    <div>
        <label class="w-100 mb-3">
            Name:
            <input type="text" class="form-control" v-model="item.name" required />
        </label>

        <label class="w-100 mb-3">
            Grade
            <select v-model="item.grade" class="form-select text-capitalize">
                <option :value="null">No grade</option>
                <option v-for="grade in catalogGrades" :key="grade" :value="grade">
                    {{ grade }}
                </option>
            </select>
        </label>

        <label class="w-100 mb-3">
            Description:
            <textarea type="text" class="form-control" v-model="item.description"></textarea>
        </label>

        <!-- ai gen tag editor -->
        <div class="mb-3">
            <label class="form-label"> Tags </label>

            <div class="d-flex flex-wrap gap-2 mb-2">
                <span
                    v-for="(tag, index) in item.tag"
                    :key="tag"
                    class="badge d-inline-flex align-items-center gap-2 text-bg-secondary"
                >
                    {{ tag }}

                    <button
                        type="button"
                        class="btn-close btn-close-white"
                        aria-label="Remove tag"
                        @click="removeTag(index)"
                    ></button>
                </span>
            </div>

            <div class="d-flex gap-2">
                <input
                    v-model="newTag"
                    type="text"
                    class="form-control"
                    :list="tagListId"
                    placeholder="Select or create a tag"
                    @keydown.enter.prevent="addTag"
                />

                <datalist :id="tagListId">
                    <option v-for="tag in tagList" :key="tag.name" :value="tag.name"></option>
                </datalist>

                <button
                    type="button"
                    class="btn btn-primary"
                    :disabled="!newTag.trim()"
                    @click="addTag"
                >
                    Add
                </button>
            </div>
        </div>
        <hr />
    </div>
</template>
