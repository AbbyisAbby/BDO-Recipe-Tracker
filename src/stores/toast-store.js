import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useToastStore = defineStore('toast', () => {
    const notice = ref(null)

    /** Shows an error notification. A new object lets identical errors show again. */
    function showError(message) {
        notice.value = { message }
    }

    return { notice, showError }
})