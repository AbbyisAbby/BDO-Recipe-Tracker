<script setup>
import { Recipe } from '@/models/recipe.js'
import ItemLabel from '../common/ItemLabel.vue'
import InventoryIngredientPicker from './InventoryIngredientPicker.vue'

defineProps({
    recipe: { type: Recipe, required: true },
})
</script>

<template>
    <section class="mt-3">
        <h6>By-products</h6>

        <div
            v-for="product in recipe.byproducts"
            :key="product.item.id"
            class="border rounded p-2 mb-2"
        >
            <ItemLabel :item="product.item" />

            <div class="row g-2 mt-1">
                <label class="col-4">
                    Min
                    <input
                        type="number"
                        class="form-control form-control-sm"
                        min="1"
                        step="1"
                        :value="product.outputMin ?? ''"
                        @change="product.outputMin = $event.currentTarget.valueAsNumber || null"
                    />
                </label>

                <label class="col-4">
                    Max
                    <input
                        type="number"
                        class="form-control form-control-sm"
                        min="1"
                        step="1"
                        :value="product.outputMax ?? ''"
                        @change="product.outputMax = $event.currentTarget.valueAsNumber || null"
                    />
                </label>

                <label class="col-4">
                    Chance (%)
                    <input
                        type="number"
                        class="form-control form-control-sm"
                        min="0"
                        max="100"
                        step="any"
                        :value="product.chance == null ? '' : product.chance * 100"
                        @change="
                            product.chance =
                                $event.currentTarget.value === ''
                                    ? null
                                    : $event.currentTarget.valueAsNumber / 100
                        "
                    />
                </label>
            </div>

            <button
                type="button"
                class="btn btn-sm btn-link text-danger text-decoration-underline p-0 mt-2"
                @click="recipe.removeByproduct(product.item.id)"
            >
                Remove by-product
            </button>
        </div>

        <InventoryIngredientPicker
            title="Add by-product"
            trigger-label="+ Add by-product"
            confirm-label="Add by-product"
            :excluded-ids="recipe.byproducts.map(({ item }) => item.id)"
            @select="recipe.addByproduct($event)"
        />
    </section>
</template>

<style lang="scss" scoped></style>
