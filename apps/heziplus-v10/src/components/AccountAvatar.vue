<script setup>
import { computed, ref, watch } from 'vue'
import { imageUrl } from '@/utils/imageUrl.js'
import { getAccountAvatar } from '/api/account-avatar.js'

const props = defineProps({ account: { type: Object, required: true }, alt: { type: String, default: '' } })
const custom = computed(() => imageUrl(props.account.avatar))
const qq = computed(() => {
    const match = /^(\d+)@qq\.com$/i.exec(String(props.account.email || '').trim())
    return match ? `https://q1.qlogo.cn/g?b=qq&nk=${match[1]}&s=100` : ''
})
const candidates = computed(() => [...new Set([custom.value, qq.value].filter(Boolean))])
const attempt = ref(0)
const src = computed(() => candidates.value[attempt.value])
watch([custom, qq, () => props.account.id], () => { attempt.value = 0 }, { flush: 'sync' })
function nextImage(event) {
    if (attempt.value < candidates.value.length && event.currentTarget.getAttribute('src') === src.value) attempt.value++
}

const holder = ref(null)
const avatarId = ref('')
watch([holder, () => props.account.id], async ([container, accountId], _, onCleanup) => {
    avatarId.value = ''
    if (!container || !accountId) return

    let active = true
    let player
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function syncMotion() {
        if (motion.matches) player?.goToAndStop(0, true)
        else player?.play()
    }
    onCleanup(() => {
        active = false
        motion.removeListener(syncMotion)
        player?.destroy()
    })
    try {
        const [{ default: lottie }, data] = await Promise.all([
            import('lottie-web/build/player/lottie_light.min.js'), getAccountAvatar(accountId),
        ])
        if (!active) return
        player = lottie.loadAnimation({
            container, renderer: 'svg', loop: true, autoplay: !motion.matches, animationData: JSON.parse(data.json),
        })
        avatarId.value = data.id
        motion.addListener(syncMotion)
    } catch { /* Keep the initial visible if the avatar cannot load. */ }
}, { flush: 'post' })
</script>

<template>
    <img v-if="src" :key="src" :src="src" :alt="alt" referrerpolicy="no-referrer" @error="nextImage">
    <span v-else class="account-avatar-animation" :data-avatar="avatarId || undefined"
        :role="alt ? 'img' : undefined" :aria-label="alt || undefined" :aria-hidden="alt ? undefined : 'true'">
        <span ref="holder" v-show="avatarId" class="account-avatar-art"></span>
        <span v-if="!avatarId">{{ (account.username || account.email || 'U').slice(0, 1) }}</span>
    </span>
</template>

<style scoped>
.account-avatar-animation { display: inline-flex; width: 100%; height: 100%; align-items: center; justify-content: center; overflow: hidden; }
.account-avatar-art { display: block; width: 100%; height: 100%; }
.account-avatar-art :deep(svg) { display: block; }
</style>

<style>
.arco-avatar.account-avatar-frame { background: transparent; color: inherit; }
.account-avatar-frame > .arco-avatar-text { position: static; width: 100%; height: 100%; transform: none; }
</style>
