<template>
    <div class="row g-2 align-content-start flex-grow-1 overflow-auto scroll-area">
        <slot></slot>
    </div>
</template>

<style scoped>
/* https://stackoverflow.com/questions/41650863/how-to-hide-scrollbar-in-a-div */
.scroll-area {
    height: 150px;
    scrollbar-width: thin;
    scrollbar-color: var(--bs-secondary-color) transparent;
    scrollbar-gutter: stable;
}

.scroll-area::-webkit-scrollbar {
    display: none;
    /* for Chrome, Safari, and Opera */
}
</style>
