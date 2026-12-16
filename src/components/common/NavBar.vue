<script setup>
defineProps({
    activeView: {
        type: Object,
        required: true,
    },
    nav: {
        type: Array,
    },
})

defineEmits(['change-view'])
</script>

<template>
    <div>
        <nav class="col-10 col-md-11 col-xxl-12 mx-auto p-0">
            <ul class="nav">
                <li v-for="item in nav" :key="item.id" class="nav-item flex-fill">
                    <button
                        class="d-flex flex-column align-items-center justify-content-center gap-1 btn rounded-3"
                        :class="{ active: activeView.id === item.id }"
                        :aria-current="activeView.id === item.id ? 'page' : undefined"
                        @click="$emit('change-view', item)"
                    >
                        <span
                            class="app-icon"
                            :style="{ maskImage: `url('${item.icon}')` }"
                            aria-hidden="true"
                        ></span>
                        {{ item.title }}
                    </button>
                </li>
            </ul>
        </nav>
    </div>
</template>

<style scoped>
nav {
    padding-top: 1em;
}

ul {
    display: flex;
    flex-direction: row;
}

button {
    color: white;
    width: 100%;
    justify-content: start;
    min-height: 3.75rem;
}

button:not(.active):hover {
    color: white;
    background-color: rgb(255 255 255 / 8%);
}

button.active,
button.active:hover {
    color: white;
    background-color: rgb(255 255 255 / 12%);
}

button:focus-visible {
    outline: 2px solid white;
    outline-offset: -4px;
}

@media (prefers-reduced-motion: no-preference) {
    button {
        transition:
            border-color 180ms ease-out,
            background-color 180ms ease-out,
            color 120ms ease-out;
    }
}
</style>
