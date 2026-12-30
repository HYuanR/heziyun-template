<script setup>
import { safeSiteUrl } from '@/site-content/useSiteSection.js'
import { useHomeMap } from '@/site-content/marketing/useHomeMap.js'
import MapConnections from '@/site-content/marketing/MapConnections.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { IconMinus, IconPause, IconPlayArrowFill, IconPlus, IconRefresh } from '@arco-design/web-vue/es/icon'
import terrainUrl from '@/static/img/index/buildTwo-terrain.webp'
import mark1 from '@/static/img/index/itemMark1.png'
import mark2 from '@/static/img/index/itemMark2.png'
import mark3 from '@/static/img/index/itemMark3.png'
import mark4 from '@/static/img/index/itemMark4.png'
import mark5 from '@/static/img/index/itemMark5.png'
import mark6 from '@/static/img/index/itemMark6.png'

const props = defineProps({
  maps: { type: Array, default: () => [] },
  common: { type: Object, default: () => ({}) },
})

const { locale } = useI18n()
const { page, mapped, certificates: publicCertificates } = useHomeMap(props)
const statNames = ['index.build6', 'index.build7', 'index.build8', 'index.build9']
const controls = {
  'en-US': { plus: 'Zoom in', minus: 'Zoom out', reset: 'Reset view', play: 'Rotate globe', pause: 'Pause rotation' },
  'zh-HK': { plus: '放大', minus: '縮小', reset: '重設視角', play: '開啟自轉', pause: '暫停自轉' },
  'zh-CN': { plus: '放大', minus: '缩小', reset: '重置视角', play: '开启自转', pause: '暂停自转' },
}
const controlText = computed(() => controls[locale.value] || controls['zh-CN'])

const certificates = [
  { image: mark1, label: 'ISO 27001' },
  { image: mark2, label: 'SOC 1 Type II' },
  { image: mark3, key: 'index.certificationMlps' },
  { image: mark4, key: 'index.certificationTrustedCloud' },
  { image: mark5, label: 'ISO 27001' },
  { image: mark6, key: 'index.certificationKisms' },
]

const nodeColors = ['#166bff', '#8052e9', '#00a984', '#ed5966', '#ef8b17']
const TAU = Math.PI * 2
const DEG = Math.PI / 180
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
// 后台平面地图从西经约 32.25° 起，每度 24 像素，8736 像素横跨 364°。
const nodes = computed(() => mapped.value.filter(item =>
  [item?.x, item?.y].every(v => v != null && String(v).trim() && +v >= 0 && +v <= 100)
).map((item, i) => ({
  ...item,
  color: nodeColors[i % nodeColors.length],
  id: item.id ?? i,
  longitude: (item.x / 100 * 364 - 32.25) * DEG,
  latitude: (0.5 - item.y / 100) * Math.PI,
})))

const canvas = ref(null)
const ready = ref(false)
const home = { yaw: 88 * DEG, tilt: 0.6 }
const yaw = ref(home.yaw)
const tilt = ref(home.tilt)
const zoom = ref(1)
const scale = ref(1)
const diameter = ref(512)
const selected = ref(null)
const hovered = ref(null)
const active = computed(() => hovered.value ?? selected.value)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const paused = ref(reducedMotion.matches)
const dragging = ref(false)
const playing = computed(() => !paused.value && selected.value == null)

// 与渲染器使用同一相机。正交投影中 z <= 0 的点位于地球背面。
const visibleNodes = computed(() => {
  const sin = Math.sin(tilt.value)
  const cos = Math.cos(tilt.value)
  return nodes.value.flatMap(node => {
    const a = node.longitude - yaw.value
    const r = Math.cos(node.latitude)
    const h = Math.sin(node.latitude)
    const z = r * Math.cos(a)
    const depth = z * cos + h * sin
    if (depth <= 0) return []
    const x = r * Math.sin(a) * scale.value
    const y = (h * cos - z * sin) * scale.value
    if (x*x + y*y > 1) return []
    const left = 50 + 50 * x
    const top = 50 - 50 * y
    return [{
      ...node, left, top, depth,
      alignLeft: left > 63 || (left > 37 && [1, 3].includes(+node.position)),
      below: top < 25 || (top < 75 && +node.position >= 3),
    }]
  })
})

// 只避让标签，保留每一个点的真实投影和点击位置。
const labels = computed(() => {
  if (active.value != null) return new Set([active.value])
  const visible = new Set()
  const occupied = visibleNodes.value.map(node => {
    const x = node.left * diameter.value / 100
    const y = node.top * diameter.value / 100
    return { left: x - 10, right: x + 10, top: y - 10, bottom: y + 10 }
  })
  for (const node of visibleNodes.value) {
    const width = Math.min(175, 24 + (node.title || '').length * 14)
    const left = node.left * diameter.value / 100 + (node.alignLeft ? -width - 16 : 16)
    const top = node.top * diameter.value / 100 + (node.below ? 9 : -44)
    const right = left + width, bottom = top + 35
    if (occupied.some(b => b.left < right && b.right > left && b.top < bottom && b.bottom > top)) continue
    visible.add(node.id)
    occupied.push({ left, right, top, bottom })
  }
  return visible
})

// Natural Earth 全球等距圆柱纹理。RGB 分别存储山地阴影、陆地覆盖率和河流，冰雪亮度不影响海陆边界。
function createRenderer(el, image) {
  const gl = el.getContext('webgl', { alpha: true, antialias: false, depth: false })
  if (!gl) return createSoftwareRenderer(el, image)
  const program = gl.createProgram()
  function shader(type, code) {
    const part = gl.createShader(type)
    gl.shaderSource(part, code)
    gl.compileShader(part)
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part))
    gl.attachShader(program, part)
    gl.deleteShader(part)
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 xy;
    void main() {
      xy = position;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `)
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 xy;
    uniform vec4 camera;
    uniform sampler2D terrain;
    void main() {
      vec2 p = xy * camera.w;
      vec3 n = vec3(p, sqrt(max(0.0, 1.0 - dot(p, p))));
      float y = n.y * camera.z + n.z * camera.y;
      float z = n.z * camera.z - n.y * camera.y;
      vec2 uv = vec2(.5 + atan(n.x, z) / 6.2831853 + camera.x,
                     .5 - asin(clamp(y, -1., 1.)) / 3.14159265);
      vec3 surface = texture2D(terrain, uv, -.4).rgb;
      float detail = surface.r - texture2D(terrain, uv, 1.1).r;
      float mask = min(1., surface.g * 1.3);
      float coast = texture2D(terrain, uv - vec2(.0008, .0024) * camera.w, -.4).g;
      float light = smoothstep(-.75, .93, dot(n, vec3(-.19, .86, .47)));
      vec3 water = mix(vec3(.795, .8, .814), vec3(.918, .922, .932), light);
      vec3 ground = mix(vec3(.895, .9, .914), vec3(.984, .987, .993), light);
      ground += clamp((surface.r - 206. / 255.) * 1.23 + detail * 1.08, -.36, .08);
      ground -= surface.b * vec3(.22, .17, .095);
      vec3 color = mix(water - coast * .079, ground, mask);
      color += .024 * pow(1.0 - n.z, 3.0);
      gl_FragColor = vec4(color, 1.0);
    }
  `)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const position = gl.getAttribLocation(program, 'position')
  const camera = gl.getUniformLocation(program, 'camera')
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const filter = gl.getExtension('EXT_texture_filter_anisotropic')
  if (filter) {
    const max = gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)
    gl.texParameterf(gl.TEXTURE_2D, filter.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, max))
  }
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE)
  if (image.width > limit) {
    const scaled = document.createElement('canvas')
    scaled.width = limit
    scaled.height = limit / 2
    scaled.getContext('2d').drawImage(image, 0, 0, limit, limit / 2)
    image = scaled
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
  gl.generateMipmap(gl.TEXTURE_2D)
  return {
    draw() {
      const size = Math.min(1280, Math.round(el.clientWidth * clamp(window.devicePixelRatio, 1.5, 2)))
      if (!size) return
      if (el.width !== size) {
        el.width = el.height = size
        gl.viewport(0, 0, size, size)
      }
      gl.uniform4f(camera, yaw.value / TAU, Math.sin(tilt.value), Math.cos(tilt.value), 1 / scale.value)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destroy() {
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

// 未开启 WebGL 的设备仍用球面投影。缓存每个像素的经纬度，自转时只平移经度。
function createSoftwareRenderer(el, image) {
  // 全景预滤波，避免高频山纹在转动时闪烁。仅在放大时读取完整 4K 纹理。
  function readMap(width) {
    const source = document.createElement('canvas')
    source.width = width
    source.height = width / 2
    const ctx = source.getContext('2d')
    ctx.imageSmoothingQuality = 'medium'
    ctx.drawImage(image, 0, 0, width, width / 2)
    const pixels = ctx.getImageData(0, 0, width, width / 2).data
    source.width = 0
    return pixels
  }
  const overview = readMap(image.naturalWidth / 2)
  let detail
  const size = 576
  el.width = el.height = size
  const screen = el.getContext('2d')
  const output = screen.createImageData(size, size)
  const uv = new Int32Array(size * size)
  const light = new Uint8Array(size * size)
  let lastTilt, lastScale
  return {
    draw() {
      const zoomed = scale.value >= 1.75
      const width = zoomed ? image.naturalWidth : image.naturalWidth / 2
      const height = width / 2, rowMask = width - 1
      if (zoomed && !detail) detail = readMap(width)
      const map = zoomed ? detail : overview
      if (lastTilt !== tilt.value || lastScale !== scale.value) {
        lastTilt = tilt.value
        lastScale = scale.value
        const c = Math.cos(lastTilt), s = Math.sin(lastTilt)
        for (let i = 0; i < uv.length; i++) {
          const x = ((i % size + .5) * 2 / size - 1) / lastScale
          const y = (1 - (Math.floor(i / size) + .5) * 2 / size) / lastScale
          const z = Math.sqrt(1 - x*x - y*y)
          if (!Number.isFinite(z)) continue
          const u = Math.atan2(x, z*c - y*s) / TAU
          const v = .5 - Math.asin(clamp(y*c + z*s, -1, 1)) / Math.PI
          uv[i] = Math.min(height - 1, Math.floor(height*v)) * width + (Math.floor(u*width) & rowMask)
          light[i] = clamp(187 + 55 * (-.19*x + .86*y + .47*z), 149, 235)
        }
      }
      const shift = Math.round((.5 + yaw.value / TAU) * width)
      const pixels = output.data
      for (let i = 0; i < uv.length; i++) {
        if (!light[i]) continue
        const index = ((uv[i] & ~rowMask) | ((uv[i] + shift) & rowMask)) * 4
        const mask = Math.min(1, map[index + 1] * 1.3 / 255)
        const sunlight = (light[i] - 149) / 86
        const ground = 228 + 23 * sunlight + clamp((map[index] - 206) * 1.36, -92, 22) - map[index + 2] * .17
        const tone = (203 + 31 * sunlight) * (1 - mask) + ground * mask
        pixels[4*i] = tone
        pixels[4*i+1] = tone + 1
        pixels[4*i+2] = tone + 4 - mask
        pixels[4*i+3] = 255
      }
      screen.putImageData(output, 0, 0)
    },
  }
}

let renderer, visibilityObserver, resizeObserver, drag, flight, frame, lastTime
let visible = true
function invalidate() {
  if (renderer && visible && !document.hidden && !frame) frame = requestAnimationFrame(render)
}

function render(time) {
  frame = null
  if (!visible || document.hidden) return
  const spin = playing.value && !drag && hovered.value == null
  if (flight) {
    const progress = clamp((time - flight.start) / flight.duration, 0, 1)
    const t = progress * progress * (3 - 2 * progress)
    yaw.value = flight.yaw + flight.dx * t
    tilt.value = flight.tilt + flight.dy * t
    scale.value = flight.scale + (zoom.value - flight.scale) * t
    if (progress === 1) flight = null
  } else if (spin && lastTime) {
    yaw.value = (yaw.value + Math.min(time - lastTime, 60) * TAU / 95000) % TAU
  }
  lastTime = time
  renderer.draw()
  if (spin || flight) invalidate()
}

function clearNode() {
  selected.value = hovered.value = flight = null
  scale.value = zoom.value
  invalidate()
}

function leaveNode() {
  hovered.value = null
  invalidate()
}

function showNode(node, center = false) {
  if (selected.value === node.id) return clearNode()
  selected.value = node.id
  if (!center) {
    flight = null
    scale.value = zoom.value
    invalidate()
    return
  }
  const bounds = canvas.value.getBoundingClientRect()
  if (bounds.top < 64 || bounds.bottom > window.innerHeight) {
    canvas.value.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
  }
  moveCamera(node.longitude, node.latitude, 780)
}

function moveCamera(longitude, latitude, duration) {
  const delta = longitude - yaw.value
  if (reducedMotion.matches) {
    flight = null
    yaw.value = longitude
    tilt.value = latitude
    scale.value = zoom.value
  } else {
    flight = {
      start: performance.now(), duration, yaw: yaw.value, tilt: tilt.value, scale: scale.value,
      dx: Math.atan2(Math.sin(delta), Math.cos(delta)), dy: latitude - tilt.value,
    }
  }
  invalidate()
}

function zoomBy(step) {
  const next = clamp(zoom.value + step, 1, 3)
  if (zoom.value === next) return
  zoom.value = next
  paused.value = true
  const node = nodes.value.find(item => item.id === selected.value)
  moveCamera(node?.longitude ?? yaw.value, node?.latitude ?? tilt.value, 320)
}

function resetView() {
  selected.value = hovered.value = null
  zoom.value = 1
  paused.value = reducedMotion.matches
  moveCamera(home.yaw, home.tilt, 520)
}

function toggleSpin() {
  const wasPlaying = playing.value
  clearNode()
  paused.value = wasPlaying
}

function startDrag(event) {
  if (!event.isPrimary || event.button !== 0) return
  clearNode()
  event.currentTarget.setPointerCapture(event.pointerId)
  dragging.value = true
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: yaw.value, tilt: tilt.value }
}

function rotate(event) {
  if (drag?.id !== event.pointerId) return
  const step = Math.PI / (canvas.value.clientWidth * scale.value)
  yaw.value = drag.yaw - (event.clientX - drag.x) * step
  tilt.value = clamp(drag.tilt + (event.clientY - drag.y) * step, -Math.PI / 2, Math.PI / 2)
  invalidate()
}

function stopDrag(event) {
  if (drag?.id !== event.pointerId) return
  drag = null
  dragging.value = false
  invalidate()
}

function rotateByKey(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (['+', '=', '-', '0', 'Home'].includes(event.key)) {
    event.preventDefault()
    if (event.key === '0' || event.key === 'Home') return resetView()
    return zoomBy(event.key === '-' ? -.5 : .5)
  }
  const step = Math.PI / (12 * zoom.value)
  const directions = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
  const direction = directions[event.key]
  if (!direction) return
  event.preventDefault()
  clearNode()
  yaw.value += direction[0]
  tilt.value = clamp(tilt.value + direction[1], -Math.PI / 2, Math.PI / 2)
}

const texture = new Image()
function initialize() {
  renderer = createRenderer(canvas.value, texture)
  ready.value = true
  invalidate()
}

onMounted(() => {
  // 仅有其他半球的节点时，首屏也应能看到标记。
  if (nodes.value.length && !visibleNodes.value.some(node => node.depth > .2)) {
    home.yaw = yaw.value = nodes.value[0].longitude
    home.tilt = tilt.value = nodes.value[0].latitude
  }
  if ('IntersectionObserver' in window) {
    visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      invalidate()
    })
    visibilityObserver.observe(canvas.value)
  }
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(([entry]) => {
      diameter.value = entry.contentRect.width
      invalidate()
    })
    resizeObserver.observe(canvas.value)
  }
  document.addEventListener('visibilitychange', invalidate)
  texture.onload = initialize
  texture.src = terrainUrl
})

onBeforeUnmount(() => {
  texture.onload = null
  cancelAnimationFrame(frame)
  visibilityObserver?.disconnect()
  resizeObserver?.disconnect()
  document.removeEventListener('visibilitychange', invalidate)
  renderer?.destroy?.()
})
</script>

<template>
  <section class="Heziyun-build Heziyun-build-two Heziyun-padding" @keydown.esc="clearNode">
    <div class="Heziyun-defaultWidth">
      <div class="Heziyun-commodity-title">
        <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ page.title || $t('index.build1') }}</span>
        <p v-intersect="{ class: 'bottom-top', delay: 100 }">{{ page.subtitle || $t('index.build2') }}</p>
      </div>
      <div class="Heziyun-differentiation">
        <div class="Heziyun-titleDescription">
          <span>{{ page.heading || $t('index.build3') }}</span>
          <p>{{ page.intro || $t('index.build4') }}</p>
          <a v-if="!page.buttonHidden" :href="safeSiteUrl(page.buttonUrl) || '/clientarea.html?view=home'" class="Heziyun-lightSpeed">
            {{ page.buttonLabel || $t('index.build5') }}
            <img src="@/static/img/index/right.svg" alt="">
          </a>
          <div class="Heziyun-words">
            <div v-for="n in 4" :key="n" class="Heziyun-item">
              <span>{{ page['stat' + n] || $t(statNames[n - 1]) }}</span>
              <p>{{ common?.['map_param' + n] }}</p>
            </div>
          </div>
          <MapConnections :nodes="nodes" :selected="selected" @select="node => showNode(node, true)" v-slot="{ visible: choices }">
            <div class="node-list" :class="{ 'hx-nodes': page.customNodes }">
              <button v-for="node in choices" :key="node.id" type="button"
                :style="{ '--pin': node.color }" :aria-pressed="selected === node.id" @click="showNode(node, true)">
                {{ node.title }}
              </button>
            </div>
          </MapConnections>
        </div>
        <div class="Heziyun-map">
          <div class="globe" :class="{ dragging }">
            <canvas ref="canvas" width="512" height="512" tabindex="0"
              :aria-label="page.heading || $t('index.build3')" @keydown="rotateByKey"
              aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown + - Home"
              @pointerdown="startDrag" @pointermove="rotate" @lostpointercapture="stopDrag"
              @webglcontextlost.prevent @webglcontextrestored="initialize" />
            <template v-if="ready">
              <button v-for="node in visibleNodes" :key="node.id" type="button"
                class="marker" :class="{ active: active === node.id }"
                :aria-label="node.title" :aria-description="node.tips" :aria-pressed="selected === node.id"
                :style="{ left: node.left + '%', top: node.top + '%', '--pin': node.color,
                  opacity: Math.min(1, node.depth * 6), zIndex: Math.round(100 * node.depth) }"
                @click="showNode(node)" @mouseenter="hovered = node.id"
                @mouseleave="leaveNode" @focus="hovered = node.id" @blur="leaveNode">
                <span class="node-dot" aria-hidden="true"></span>
                <span v-show="labels.has(node.id)" class="node-detail" :class="{ left: node.alignLeft, below: node.below }">
                  <strong>{{ node.title }}</strong>
                  <span v-if="node.tips" class="node-tips"><span>{{ node.tips }}</span></span>
                </span>
              </button>
            </template>
          </div>
          <div class="globe-tools" role="group" :aria-label="page.heading || $t('index.build3')">
            <button class="zoom-out" type="button" :disabled="zoom <= 1" @click="zoomBy(-.5)"
              :title="controlText.minus" :aria-label="controlText.minus"><IconMinus /></button>
            <span aria-live="polite">{{ zoom }}×</span>
            <button class="zoom-in" type="button" :disabled="zoom >= 3" @click="zoomBy(.5)"
              :title="controlText.plus" :aria-label="controlText.plus"><IconPlus /></button>
            <button class="reset-view" type="button" @click="resetView"
              :title="controlText.reset" :aria-label="controlText.reset"><IconRefresh /></button>
            <button class="spin" type="button" @click="toggleSpin"
              :title="playing ? controlText.pause : controlText.play"
              :aria-label="playing ? controlText.pause : controlText.play">
              <IconPause v-if="playing" /><IconPlayArrowFill v-else />
            </button>
          </div>
        </div>
      </div>
      <div v-if="page.customCertificates ? publicCertificates.length : common?.animation_status == 1"
        class="Heziyun-mark" :class="{ 'hx-marks': page.customCertificates }">
        <div v-for="cert in page.customCertificates ? publicCertificates : certificates" :key="cert.id || cert.image" class="Heziyun-itemMark">
          <img v-if="cert.image" :src="page.customCertificates ? safeSiteUrl(cert.image) : cert.image" alt="">
          <span><a v-if="safeSiteUrl(cert.url)" :href="safeSiteUrl(cert.url)" target="_blank" rel="noopener">{{ cert.title }}</a><template v-else>{{ cert.key ? $t(cert.key) : cert.title || cert.label }}</template></span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.Heziyun-build-two {
  overflow: hidden;
  font-family: "思源黑", sans-serif;
  color: var(--hz-text);
}
.Heziyun-differentiation {
  display: grid;
  grid-template-columns: 34% 1fr;
  align-items: center;
  gap: 2rem;
}
.Heziyun-titleDescription {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
  z-index: 1;
}
.Heziyun-titleDescription > span { font-size: 1.88rem; font-weight: bold; }
.Heziyun-titleDescription > p {
  font-size: clamp(14px, 1rem, 18px);
  line-height: 1.7;
  color: var(--hz-muted);
  max-width: 24em;
}
.Heziyun-titleDescription a {
  display: inline-flex;
  align-items: center;
  gap: .5em;
  padding: .6em 1.2em;
  background: #06f;
  color: white;
  font-size: 14px;
  position: relative;
  overflow: hidden;
}
.Heziyun-titleDescription a:hover { background: #0052d9; }
.Heziyun-titleDescription a img { width: .8em; height: .8em; }
.Heziyun-words {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(2, 1fr);
  gap: 2rem 1rem;
  margin: 1rem 0;
}
.Heziyun-words span { color: var(--hz-muted); font-size: clamp(13px, .88rem, 16px); }
.Heziyun-words p { font-size: clamp(25px, 2.45rem, 44px); font-weight: 600; line-height: 1.35; }
.Heziyun-build-two button {
  cursor: pointer;
  font-family: inherit;
  color: var(--hz-text);
  background: var(--hz-surface);
}
.Heziyun-build-two :focus-visible { outline: 2px solid var(--hz-primary); outline-offset: 3px; }
.node-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 124px;
  overflow-y: auto;
  padding: 5px;
  margin: -5px;
}
.node-list button {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid var(--hz-border);
  font-size: 14px;
}
.node-list button::before {
  content: "";
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--pin);
}
.node-list button:hover, .node-list button[aria-pressed=true] {
  border-color: var(--hz-primary);
  color: var(--hz-primary);
}
.Heziyun-map { padding: 1.5rem 0 0; }
.globe {
  position: relative;
  width: 32rem;
  max-width: 100%;
  margin: auto;
  border-radius: 50%;
  box-shadow: 0 1.25rem 2rem -.8rem rgb(36 40 52 / 16%);
}
.globe canvas {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 50%;
  cursor: grab;
  touch-action: pinch-zoom;
  transition: none;
}
.globe.dragging canvas { cursor: grabbing; }
.globe-tools {
  display: flex;
  align-items: center;
  width: max-content;
  margin: 20px auto 0;
  padding: 2px;
  background: var(--hz-surface);
  border: 1px solid var(--hz-border);
  border-radius: 24px;
  box-shadow: 0 4px 14px rgb(55 69 100 / 10%);
}
.globe-tools button {
  display: grid;
  place-items: center;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  font-size: 17px;
  padding: 0;
  border: 0;
}
.globe-tools button:disabled { opacity: .35; cursor: default; }
.globe-tools button:not(:disabled):hover { background: var(--hz-soft); color: var(--hz-primary); }
.globe-tools span {
  min-width: 3em;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}
.globe .marker {
  position: absolute;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  transform: translate(-50%, -50%);
  background: transparent;
  border-radius: 50%;
  /* 位置由球面投影逐帧更新，禁止全局过渡使标记滞后。 */
  transition: none;
}
.globe .marker.active { z-index: 101 !important; }
.node-dot {
  position: relative;
  width: 12px;
  height: 12px;
  color: var(--pin);
  background: currentColor;
  border: 2px solid white;
  border-radius: 50%;
  box-shadow: 0 0 10px currentColor, 0 2px 4px rgb(24 45 100 / 25%);
  transition: transform .25s ease;
}
.node-dot::before, .node-dot::after {
  content: "";
  position: absolute;
  inset: -5px;
  border: 1px solid currentColor;
  border-radius: 50%;
  box-shadow: inset 0 0 7px currentColor;
  pointer-events: none;
  animation: node-wave 2.4s cubic-bezier(.16,.45,.36,1) infinite;
}
.node-dot::after { animation-delay: -1.2s; }
.marker.active .node-dot { transform: scale(1.2); }
@keyframes node-wave {
  0% { transform: scale(.55); opacity: 0; }
  12% { opacity: .75; }
  65% { opacity: .24; }
  100% { transform: scale(3.1); opacity: 0; }
}
.node-detail {
  --tips-width: 153px;
  position: absolute;
  left: 86%;
  bottom: 72%;
  width: max-content;
  max-width: 175px;
  text-align: left;
  padding: 6px 11px;
  font-size: 13px;
  line-height: 1.55;
  border-radius: 7px;
  background: var(--hz-surface);
  color: var(--hz-text);
  box-shadow: 0 5px 18px rgb(46 55 101 / 16%);
  overflow-wrap: anywhere;
  pointer-events: none;
  transition: box-shadow .25s ease, transform .25s ease;
  animation: node-enter .35s ease-out;
}
@keyframes node-enter {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}
.node-detail.left { left: auto; right: 86%; }
.node-detail.below { top: 72%; bottom: auto; }
.node-detail strong { display: block; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; font-weight: 600; }
.marker.active .node-detail strong { white-space: normal; }
.node-tips {
  display: grid;
  grid-template-rows: 0fr;
  max-width: 0;
  overflow: hidden;
  color: var(--hz-muted);
  font-size: 12px;
  opacity: 0;
  visibility: hidden;
  transition: grid-template-rows .24s ease, max-width .24s ease, opacity .2s ease, visibility .24s;
}
.node-tips > span { width: max-content; max-width: var(--tips-width); overflow: hidden; }
.marker.active .node-detail {
  transform: translateY(-3px);
  box-shadow: 0 7px 24px rgb(46 55 101 / 23%);
}
.marker.active .node-detail.below { transform: translateY(3px); }
.marker.active .node-tips { grid-template-rows: 1fr; max-width: var(--tips-width); visibility: visible; opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .node-dot::before, .node-dot::after { animation: none; opacity: .24; }
  .node-dot::after { display: none; }
  .node-dot, .node-detail, .node-tips { transition: none; animation: none; }
}
.Heziyun-mark {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 1rem;
  position: relative;
  margin-top: 3rem;
  padding: 1rem;
  border-radius: .5rem;
  background: linear-gradient(0deg, var(--hz-surface), var(--hz-bg));
  border: 2px solid var(--hz-surface);
  box-shadow: 8px 8px 20px rgb(55 99 170 / 10%);
}
.Heziyun-itemMark {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .5rem;
  text-align: center;
  font-size: clamp(12px, .8rem, 15px);
  color: var(--hz-muted);
}
.Heziyun-itemMark img {
  width: 4rem;
  height: 4rem;
  padding: .5rem;
  object-fit: contain;
  background: linear-gradient(180deg, #f3f5f8, #fff);
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 4px 4px 14px rgb(55 99 170 / 10%);
}
@media (max-width: 768px) {
  .Heziyun-differentiation { display: flex; flex-direction: column-reverse; gap: 6vw; }
  .Heziyun-map { width: 100%; padding: 4vw 0; }
  .globe { width: min(78vw, 400px); }
  .node-detail { --tips-width: calc(27vw - 16px); max-width: 27vw; font-size: 12px; padding: 5px 8px; }
  .Heziyun-titleDescription { width: 100%; gap: 12px; }
  .Heziyun-titleDescription > span { font-size: 20px; }
  .Heziyun-titleDescription > p { max-width: none; }
  .Heziyun-words { gap: 16px; }
  .Heziyun-mark { grid-template-columns: repeat(2, 1fr); padding: 4vw; gap: 4vw 2vw; margin-top: 6vw; }
  .Heziyun-itemMark img { width: 48px; height: 48px; }
}
</style>
