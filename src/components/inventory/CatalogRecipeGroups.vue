<script setup>
import { onMounted, reactive, ref } from 'vue'
import { RecipeIngredient } from '@/models/recipeIngredient.js'
import RecipeIngredientRow from '../recipe/RecipeIngredientRow.vue'
import { mapCatalogItem } from '@/mappers/catalogItemMapper.js'
import { useCatalogStore } from '@/stores/inventory-store.js'

const props = defineProps({
    itemId: { type: String, required: true },
})

const catalogStore = useCatalogStore()

const groups = ref([])
const loadingGroups = ref(true)
const groupsError = ref('')
const slotsByGroup = reactive({})
const pagesBySlot = reactive({})

onMounted(async () => {
    try {
        groups.value = await catalogStore.loadRecipeGroups(props.itemId)
    } catch {
        groupsError.value = 'Could not load recipes.'
    } finally {
        loadingGroups.value = false
    }
})

/** Loads an opened recipe group's slots, by-products, and first choice pages. */
async function openGroup(groupId) {
    const existing = slotsByGroup[groupId]
    if (existing?.loading || existing?.slots) return

    slotsByGroup[groupId] = {
        loading: true,
        slots: null,
        byproductSources: [],
        error: '',
    }

    const state = slotsByGroup[groupId]

    try {
        const { slots, byproductSources } = await catalogStore.loadRecipeGroupDetails(groupId)

        state.slots = slots
        state.byproductSources = byproductSources
        await Promise.all(slots.map((slot) => loadChoices(slot.id)))
    } catch (error) {
        console.error('Could not load recipe group', error)
        state.error = 'Could not load ingredients.'
    } finally {
        state.loading = false
    }
}

/** Appends one page of choices to the existing ingredient row. */
async function loadChoices(slotId) {
    pagesBySlot[slotId] ??= {
        ingredient: new RecipeIngredient(),
        selectedItemId: null,
        offset: 0,
        hasMore: true,
        loading: false,
        error: '',
    }

    const page = pagesBySlot[slotId]
    if (page.loading || !page.hasMore) return

    page.loading = true
    page.error = ''

    try {
        const { choices, hasMore } = await catalogStore.loadRecipeSlotChoices(slotId, page.offset)
        const items = new Map(page.ingredient.item.map((item) => [item.id, item]))

        for (const choice of choices) {
            addChoice(items, page.ingredient, choice.item, choice.count)

            for (const option of choice.recipe_ingredient_option ?? []) {
                addChoice(items, page.ingredient, option.item, option.required_count)
            }
        }

        page.ingredient.item = [...items.values()]
        page.offset += choices.length
        page.hasMore = hasMore
    } catch {
        page.error = 'Could not load choices.'
    } finally {
        page.loading = false
    }
}

/** Adds an item and its per-batch quantity to the row model. */
function addChoice(items, ingredient, row, count) {
    if (!row || items.has(row.id)) return

    items.set(row.id, mapCatalogItem(row))
    ingredient.countByItemId[row.id] = count
}
</script>

<template>
    <p v-if="loadingGroups" role="status">Loading recipes…</p>
    <p v-else-if="groupsError" role="alert">{{ groupsError }}</p>

    <details
        v-for="(group, index) in groups"
        :key="group.id"
        :open="index === 0"
        class="border rounded p-2 mb-2"
        @toggle="$event.currentTarget.open && openGroup(group.id)"
    >
        <summary>Recipe {{ index + 1 }}</summary>

        <p v-if="slotsByGroup[group.id]?.loading" class="mt-2" role="status">
            Loading ingredients…
        </p>
        <p v-if="slotsByGroup[group.id]?.error" class="mt-2" role="alert">
            {{ slotsByGroup[group.id].error }}
            <button type="button" class="btn btn-link btn-sm" @click="openGroup(group.id)">
                Retry
            </button>
        </p>

        <div v-for="slot in slotsByGroup[group.id]?.slots ?? []" :key="slot.id" class="mt-2">
            <template v-if="pagesBySlot[slot.id]">
                <RecipeIngredientRow
                    v-if="pagesBySlot[slot.id].ingredient.item.length"
                    v-model:selected-item-id="pagesBySlot[slot.id].selectedItemId"
                    :ingredient="pagesBySlot[slot.id].ingredient"
                    :count="
                        pagesBySlot[slot.id].ingredient.getRequiredCount(
                            pagesBySlot[slot.id].selectedItemId,
                        )
                    "
                />

                <p v-if="pagesBySlot[slot.id].error" class="mb-1" role="alert">
                    {{ pagesBySlot[slot.id].error }}
                </p>

                <button
                    v-if="pagesBySlot[slot.id].hasMore && !slotsByGroup[group.id].loading"
                    type="button"
                    class="btn btn-link btn-sm"
                    :disabled="pagesBySlot[slot.id].loading"
                    @click="loadChoices(slot.id)"
                >
                    {{
                        pagesBySlot[slot.id].loading
                            ? 'Loading…'
                            : pagesBySlot[slot.id].error
                              ? 'Retry'
                              : 'Load more choices'
                    }}
                </button>
            </template>
        </div>

        <!-- get as byproducts -->
        <section v-if="slotsByGroup[group.id]?.byproductSources.length" class="mt-3">
            <h6>By-products</h6>
            <div v-for="source in slotsByGroup[group.id].byproductSources" :key="source.id">
                <small v-if="slotsByGroup[group.id].byproductSources.length > 1">
                    {{ source.bdo_recipe_key ?? source.id }}
                </small>
                <ul class="mb-2">
                    <li v-for="product in source.recipe_byproduct" :key="product.item_id">
                        {{ product.item?.name ?? 'Unknown item' }}
                        <small v-if="product.chance != null">
                            · {{ product.chance * 100 }}% chance
                        </small>
                    </li>
                </ul>
            </div>
        </section>
    </details>
</template>

<style lang="scss" scoped></style>
