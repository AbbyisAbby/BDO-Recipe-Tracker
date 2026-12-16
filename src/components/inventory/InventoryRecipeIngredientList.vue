<script setup>
import { RecipeIngredient } from '@/models/recipeIngredient.js'
import { computed, ref } from 'vue'
import InventoryRecipeIngredientGroup from './InventoryRecipeIngredientGroup.vue'
import { InventoryItem } from '@/models/inventoryItem.js'
import InventoryIngredientPicker from './InventoryIngredientPicker.vue'

const recipe = defineModel({
    type: Array,
    required: true,
    validator: (groups) => groups.every((group) => group instanceof RecipeIngredient),
})

const { inventoryList } = defineProps({
    inventoryList: {
        type: Array,
        required: true,
        validator: (items) => items.every((item) => item instanceof InventoryItem),
    },
    allowGroupChanges: {
        type: Boolean,
        default: true,
    },
})

// ingredient selection
function isItemInRecipe(itemId) {
    return recipe.value.some((group) => group.item.some((item) => item.id === itemId))
}

function availableItems() {
    return inventoryList.filter((item) => !isItemInRecipe(item.id))
}

// ------------------------------

const usedItemIds = computed(() =>
    recipe.value.flatMap((group) => group.item.map((item) => item.id)),
)

/** Creates a draft ingredient group with the selected item as its default. */
function addRecipeItem(item) {
    if (usedItemIds.value.includes(item.id)) return

    recipe.value.push(
        new RecipeIngredient({
            item: [item],
            count: 1,
        }),
    )
}

// Temporary ingredient selection
const modalRecipeItem = ref(new RecipeIngredient({ item: [], count: 1 }))

const selectedNewItem = computed({
    get: () => modalRecipeItem.value.selectedItem,
    set(item) {
        modalRecipeItem.value.item = item ? [item] : []
        modalRecipeItem.value.selectedItemIndex = 0
    },
})

const recipeMessage = ref('')
let messageTimer
function showRecipeMessage(message) {
    recipeMessage.value = message

    clearTimeout(messageTimer)

    messageTimer = setTimeout(() => {
        recipeMessage.value = ''
    }, 2500)
}

function removeRecipeItem(ingredientIndex) {
    recipe.value.splice(ingredientIndex, 1)
}
</script>

<template>
    <div>
        <!-- Add/Remove Ingredients -->
        <label>Ingredients</label>
        <div class="">
            <div class="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
                <div
                    v-for="(ingredient, ingredientIndex) in recipe"
                    :key="ingredientIndex"
                    class="col d-flex"
                >
                    <div class="card w-100 p-3">
                        <!-- Keep your existing InventoryRecipeIngredientGroup here. -->
                        <InventoryRecipeIngredientGroup
                            v-model="recipe[ingredientIndex]"
                            :inventory-list="availableItems()"
                            :allow-item-changes="allowGroupChanges"
                            :allow-group-removal="allowGroupChanges && recipe.length > 1"
                            @remove-group="removeRecipeItem(ingredientIndex)"
                        >
                        </InventoryRecipeIngredientGroup>
                    </div>
                </div>
            </div>
        </div>
        <br />
        <div v-if="allowGroupChanges" class="d-flex gap-3 mb-3 mt-3">
            <InventoryIngredientPicker
                title="Add ingredient group"
                trigger-label="+ Add group"
                confirm-label="Add group"
                :excluded-ids="usedItemIds"
                @select="addRecipeItem"
            />
        </div>
    </div>
</template>
