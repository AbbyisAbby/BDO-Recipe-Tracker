<script setup>
import ButtonNumber from '../common/ButtonNumber.vue'

defineProps({
    editable: {
        type: Boolean,
        default: false,
    },
    interactable: {
        type: Boolean,
        default: false,
    },
    filteredInventoryList: {
        type: Array,
        required: true,
    },
})

const emit = defineEmits(['openItem'])
</script>

<template>
    <div class="d-flex flex-wrap">
        <ButtonNumber
            v-for="item in filteredInventoryList"
            :key="item.id"
            v-model="item.count"
            :text="item.name"
            :editable
            :interactable
            truncate
            @click="emit('openItem', item)"
        >
            <ItemLabel :item="item" />
        </ButtonNumber>
    </div>
</template>