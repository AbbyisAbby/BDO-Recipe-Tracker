<script setup>
import linkIcon from 'bootstrap-icons/icons/link.svg?no-inline'
import InventoryRecipeIngredientList from './InventoryRecipeIngredientList.vue'
import { Recipe } from '@/models/recipe.js'
import RecipeByproductEditor from './RecipeByproductEditor.vue'

const recipeList = defineModel('recipe', {
    type: Recipe,
})

defineProps({
    inventoryList: Array,
    allowGroupChanges: {
        type: Boolean,
        default: true,
    },
    showOutput: {
        type: Boolean,
        default: true,
    },
})
</script>

<template>
    <div>
        <!-- Recipe number -->
        <div v-if="showOutput" class="d-flex justify-content-between mb-3">
            <label class="col-5">
                Recipe Output Min:
                <input
                    type="number"
                    min="0"
                    class="form-control"
                    :value="recipeList.outputMin"
                    @change="recipeList.setOutputBound('min', $event.currentTarget.valueAsNumber)"
                />
            </label>
            <button
                type="button"
                class="btn btn-outline-secondary"
                @click="recipeList.outputMax = recipeList.outputMin"
            >
                <span
                    class="app-icon"
                    :style="{ maskImage: `url('${linkIcon}')` }"
                    aria-hidden="true"
                ></span>
            </button>
            <label class="col-5">
                Recipe Output Max:
                <input
                    type="number"
                    min="0"
                    class="form-control"
                    :value="recipeList.outputMax"
                    @change="recipeList.setOutputBound('max', $event.currentTarget.valueAsNumber)"
                />
            </label>
        </div>

        <InventoryRecipeIngredientList
            v-model="recipeList.recipe"
            :inventoryList
            :allow-group-changes="allowGroupChanges"
        ></InventoryRecipeIngredientList>

        <RecipeByproductEditor :recipe="recipeList" />
    </div>
</template>
