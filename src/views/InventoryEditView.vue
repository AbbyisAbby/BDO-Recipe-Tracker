<script setup>
import { computed, ref, watch } from 'vue'
import InventoryForm from '../components/inventory/InventoryForm.vue'
import { useCatalogStore} from '@/stores/inventory-store.js'
import { InventoryItem } from '@/models/inventoryItem.js'
import Scrollable from '../components/common/Scrollable.vue'
import InventoryRecipe from '../components/inventory/InventoryRecipe.vue'
import { mapRecipeEditorDraft } from '@/mappers/recipeEditorMapper.js'
import { Recipe } from '@/models/recipe.js'
import { useToastStore } from '@/stores/toast-store.js'

const props = defineProps({
    item: { type: InventoryItem, default: null },
})

const emit = defineEmits(['done'])
const editItem = ref(createDraft(props.item))

const catalogStore = useCatalogStore()
const toastStore = useToastStore()

// admin recipe edit
const sourceRecipes = ref([])
const deferredGroupIds = ref([])
const loadingRecipes = ref(false)
const recipeLoadError = ref('')
const removedRecipeIds = ref([])

// In the item watcher:
removedRecipeIds.value = []

watch(
    () => props.item?.id,
    async (itemId, _previousId, onCleanup) => {
        let stale = false
        onCleanup(() => {
            stale = true
        })

        sourceRecipes.value = []
        deferredGroupIds.value = []
        recipeLoadError.value = ''
        loadingRecipes.value = Boolean(itemId)
        if (!itemId) return

        try {
            const rows = await catalogStore.loadCatalogRecipeRows(itemId)

            if (!stale) {
                const draft = mapRecipeEditorDraft(rows)
                sourceRecipes.value = draft.sourceRecipes
                deferredGroupIds.value = draft.deferredGroupIds
            }
        } catch (error) {
            if (!stale) recipeLoadError.value = error.message
        } finally {
            if (!stale) loadingRecipes.value = false
        }
    },
    { immediate: true },
)

/**
 * Creates an editable copy of the item's fields, or a blank item for creation.
 * @param {InventoryItem|null} item - Existing catalog item, if provided.
 * @returns {InventoryItem} The item form draft.
 */
function createDraft(item) {
    if (!item) return new InventoryItem()

    return new InventoryItem({
        id: item.id,
        name: item.name,
        description: item.description,
        outputUnit: item.outputUnit,
        tag: item.tag,
        grade: item.grade,
    })
}

const saving = ref(false)
const saveError = ref('')

/** Saves editable catalog fields and updates the display after confirmation. */
async function saveItem() {
    if (saving.value || loadingRecipes.value || recipeLoadError.value) return

    saving.value = true
    saveError.value = ''

    try {
        await catalogStore.saveDraft(editItem.value, {
            isExisting: Boolean(props.item),
            sourceRecipes: sourceRecipes.value,
            removedRecipeIds: removedRecipeIds.value,
        })

        emit('done')
    } catch (error) {
        console.error('Could not save the catalog item', error)
        toastStore.showError(error?.message || 'Could not save the catalog item.')
    } finally {
        saving.value = false
    }
}

// recipe nav bar

const activeRecipeId = ref(null)

/** Builds the visible editor tabs while retaining each saved ingredient slot. */
const activeRecipeIndex = computed(() => {
    const index = sourceRecipes.value.findIndex((tab) => tab.id === activeRecipeId.value)
    return index < 0 && sourceRecipes.value.length ? 0 : index
})

const activeRecipeTab = computed(() => sourceRecipes.value[activeRecipeIndex.value] ?? null)

/** Removes a draft tab and queues deletion if the recipe was already saved. */
function removeRecipe(recipe) {
    if (!recipe.isNew) removedRecipeIds.value.push(recipe.id)

    sourceRecipes.value = sourceRecipes.value.filter(({ id }) => id !== recipe.id)
    activeRecipeId.value = null

    if (!sourceRecipes.value.length) activeTab.value = 'item'
}

// tabs
const activeTab = ref('item')

/** Opens the editor for the selected recipe. */
function selectRecipe(recipeId) {
    activeRecipeId.value = recipeId
    activeTab.value = 'recipes'
}

/** Adds a blank recipe to the editor draft and opens its tab. */
function addRecipeField() {
    const editorRecipe = new Recipe()

    sourceRecipes.value.push({
        id: editorRecipe.id,
        isNew: true,
        editorRecipe,
        recipe_ingredient: [],
        recipe_byproduct: [],
    })

    selectRecipe(editorRecipe.id)
}
</script>

<template>
    <div class="d-flex flex-grow-1 editor-layout">
        <form
            @submit.prevent="saveItem"
            class="d-flex flex-column flex-grow-1"
            @invalid.capture="
                activeTab = $event.target.closest('[data-panel]')?.dataset.panel ?? activeTab
            "
        >
            <nav class="nav nav-tabs mb-2" aria-label="Item editor sections">
                <button
                    type="button"
                    class="nav-link text-truncate w-25"
                    :class="{ active: activeTab === 'item' }"
                    :aria-pressed="activeTab === 'item'"
                    @click="activeTab = 'item'"
                >
                    {{ item ? `Edit ${item.name}` : 'New Item' }}
                </button>
                <!-- Recipe Tabs -->
                <button
                    v-for="(recipe, index) in sourceRecipes"
                    :key="recipe.id"
                    type="button"
                    class="nav-link"
                    :class="{ active: activeTab === 'recipes' && index === activeRecipeIndex }"
                    :aria-pressed="activeTab === 'recipes' && index === activeRecipeIndex"
                    @click="selectRecipe(recipe.id)"
                >
                    Recipe {{ index + 1 }}
                </button>

                <button type="button" class="nav-link" @click="addRecipeField">+ Add recipe</button>
            </nav>

            <p v-if="deferredGroupIds.length" class="text-body-secondary" role="status">
                Some recipe groups are still available in Catalog Details and aren’t editable here
                yet.
            </p>

            <h2>{{ item ? 'Edit Item' : 'New Item' }}</h2>
            <Scrollable class="my-2">
                <section v-show="activeTab === 'item'" data-panel="item">
                    <InventoryForm v-model="editItem" :tag-list="catalogStore.tagList" />
                </section>

                <!-- Recipe Fields -->
                <section v-show="activeTab === 'recipes'" data-panel="recipes">
                    <template v-if="activeRecipeIndex >= 0">
                        <div class="d-flex justify-content-end mb-2">
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-danger"
                                @click="removeRecipe(activeRecipeTab)"
                            >
                                Remove recipe {{ activeRecipeIndex + 1 }}
                            </button>
                        </div>

                        <InventoryRecipe
                            v-if="activeRecipeTab"
                            :key="activeRecipeTab.id"
                            :recipe="activeRecipeTab.editorRecipe"
                            :inventory-list="catalogStore.inventoryList"
                            class="card card-body mb-3"
                        />
                    </template>
                </section>
            </Scrollable>

            <div class="d-flex justify-content-end">
                <p v-if="saveError" class="alert alert-danger" role="alert">{{ saveError }}</p>
                <button type="button" class="btn btn-secondary" @click="emit('done')">
                    Cancel
                </button>
                <button
                    type="submit"
                    class="btn btn-primary"
                    :disabled="saving || loadingRecipes || !!recipeLoadError"
                >
                    {{ saving ? 'Saving…' : 'Save changes' }}
                </button>
            </div>
        </form>
    </div>
</template>

<style scoped>

.editor-layout,
form {
    min-width: 0;
}

</style>