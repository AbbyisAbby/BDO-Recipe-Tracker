import toolsIcon from 'bootstrap-icons/icons/tools.svg?no-inline'
import backpackIcon from 'bootstrap-icons/icons/backpack-fill.svg?no-inline'
import tagsIcon from 'bootstrap-icons/icons/tags-fill.svg?no-inline'
import Tags from './components/tag/Tags.vue';
import { defineAsyncComponent } from 'vue';

const UtilityView = defineAsyncComponent(() => import('@/views/UtilityView.vue'))
const CatalogView = defineAsyncComponent(() => import('@/views/CatalogView.vue'))
const InventoryEditView = defineAsyncComponent(() => import('@/views/InventoryEditView.vue'))

export const nav = [
    {
        id: 'utility',
        icon: toolsIcon,
        title: 'Utility',
        component: UtilityView,
    },
    {
        id: 'inventory',
        icon: backpackIcon,
        title: 'Catalog',
        component: CatalogView,
    },
    {
        id: 'tags',
        icon: tagsIcon,
        title: 'Tags',
        component: Tags,
    },
];

export const inventoryEditorView = {
    id: 'inventory-editor',
    title: 'Edit Catalog Item',
    component: InventoryEditView,
}




    // {
    //     id: '',
    //     icon: 'bi bi-tags-fill',
    //     title: '',
    //     component: ,
    // },