import { onScopeDispose, ref } from 'vue'

const mobile = ref(false)
let media
let readers = 0
const update = () => { mobile.value = media.matches }

export function useScreen() {
    if (typeof window === 'undefined') return ref(false)
    if (++readers === 1) {
        media = window.matchMedia('(max-width: 768px)')
        update()
        media.addListener(update)
    }
    onScopeDispose(() => {
        if (!--readers) media.removeListener(update)
    })
    return mobile
}
