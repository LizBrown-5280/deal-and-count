<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{
  winnerName: string
  winnerScore: number
  durationMs?: number
}>()

const emit = defineEmits<{
  (event: 'finished'): void
}>()

const remainingSeconds = ref(Math.ceil((props.durationMs ?? 10000) / 1000))
const canvasRef = ref<HTMLCanvasElement | null>(null)
let countdownTimer: number | undefined
let closeTimer: number | undefined
let animationFrameId: number | undefined
let hasFinished = false

const colors = ['#fbbf24', '#f59e0b', '#d97706', '#fef3c7', '#fffbeb']

class ConfettiParticle {
  x: number
  y: number
  size: number
  color: string
  speedX: number
  speedY: number
  rotation: number
  rotationSpeed: number

  constructor(canvasWidth: number) {
    this.x = Math.random() * canvasWidth
    this.y = Math.random() * -50 - 20
    this.size = Math.random() * 8 + 6
    this.color = colors[Math.floor(Math.random() * colors.length)] || '#fbbf24'
    this.speedX = Math.random() * 4 - 2
    this.speedY = Math.random() * 3 + 4
    this.rotation = Math.random() * 360
    this.rotationSpeed = Math.random() * 4 - 2
  }

  update(canvasWidth: number, canvasHeight: number) {
    this.x += this.speedX
    this.y += this.speedY
    this.rotation += this.rotationSpeed

    if (this.y > canvasHeight) {
      this.y = -20
      this.x = Math.random() * canvasWidth
    }
  }

  draw(context: CanvasRenderingContext2D) {
    context.save()
    context.translate(this.x, this.y)
    context.rotate((this.rotation * Math.PI) / 180)
    context.fillStyle = this.color

    if (this.size % 2 === 0) {
      context.beginPath()
      context.moveTo(0, -this.size)
      context.lineTo(this.size, 0)
      context.lineTo(0, this.size)
      context.lineTo(-this.size, 0)
      context.closePath()
      context.fill()
    } else {
      context.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * 1.5)
    }

    context.restore()
  }
}

const resizeCanvas = () => {
  if (!canvasRef.value) return
  canvasRef.value.width = window.innerWidth
  canvasRef.value.height = window.innerHeight
}

const initConfetti = () => {
  if (!canvasRef.value) return
  const context = canvasRef.value.getContext('2d')
  if (!context) return

  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  const particles = Array.from({ length: 120 }, () => new ConfettiParticle(canvasRef.value?.width ?? window.innerWidth))

  const loop = () => {
    if (!canvasRef.value) return
    context.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
    particles.forEach(particle => {
      particle.update(canvasRef.value?.width ?? window.innerWidth, canvasRef.value?.height ?? window.innerHeight)
      particle.draw(context)
    })
    animationFrameId = requestAnimationFrame(loop)
  }

  loop()
}

const finish = () => {
  if (hasFinished) return
  hasFinished = true
  if (closeTimer !== undefined) window.clearTimeout(closeTimer)
  if (countdownTimer !== undefined) window.clearInterval(countdownTimer)
  emit('finished')
}

onMounted(() => {
  initConfetti()
  const duration = props.durationMs ?? 10000
  countdownTimer = window.setInterval(() => {
    remainingSeconds.value = Math.max(0, remainingSeconds.value - 1)
  }, 1000)
  closeTimer = window.setTimeout(finish, duration)
})

onUnmounted(() => {
  if (closeTimer !== undefined) window.clearTimeout(closeTimer)
  if (countdownTimer !== undefined) window.clearInterval(countdownTimer)
  if (animationFrameId !== undefined) cancelAnimationFrame(animationFrameId)
  window.removeEventListener('resize', resizeCanvas)
})
</script>

<template>
  <Teleport to="body">
    <section
      class="bg-radial-spotlight animate-fade-in fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden px-6 text-center select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Game winner"
      @click="finish"
    >
      <canvas ref="canvasRef" class="pointer-events-none absolute inset-0 z-0" />

      <div class="relative z-10 w-full max-w-lg space-y-8 text-center pointer-events-none">
        <div class="animate-scale-up-bounce space-y-2">
          <div class="inline-flex items-center space-x-2 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20 px-4 py-1.5 shadow-lg shadow-amber-950/40 backdrop-blur-sm">
            <span class="animate-pulse text-base">👑</span>
            <span class="text-app-caption font-black uppercase tracking-[0.3em] text-amber-300">Match Champion</span>
            <span class="animate-pulse text-base">👑</span>
          </div>
        </div>

        <h1 class="animate-tracking-wide text-5xl font-black uppercase text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text md:text-6xl">
          {{ winnerName }}
        </h1>

        <div class="animate-jackpot-glow inline-block">
          <div class="min-w-[200px] rounded-2xl border-2 border-amber-400 bg-slate-950/80 px-8 py-4 shadow-[0_0_30px_rgba(251,191,36,0.3)]">
            <p class="mb-0.5 text-app-caption font-black uppercase tracking-widest text-amber-400/70">Grand Total Tally</p>
            <p class="font-mono text-4xl font-black tracking-wide text-amber-300">
              {{ winnerScore }}<span class="ml-1 text-lg font-bold text-amber-400">PTS</span>
            </p>
          </div>
        </div>

        <div class="animate-fade-in-delayed mx-auto w-48 pt-6">
          <div class="h-1 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-900 p-px">
            <div class="animate-loader-countdown h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400" />
          </div>
          <p class="mt-2.5 text-app-caption font-bold uppercase tracking-widest text-slate-500">Tap screen to skip</p>
          <p class="sr-only">Final leaderboard in {{ remainingSeconds }} seconds</p>
        </div>
      </div>
    </section>
  </Teleport>
</template>

<style scoped>
.bg-radial-spotlight {
  background: radial-gradient(circle at center, #1e1b4b 0%, #0f172a 60%, #020617 100%);
}

.animate-fade-in { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
.animate-fade-in-delayed { opacity: 0; animation: fadeIn 0.5s ease-out 0.6s forwards; }
.animate-scale-up-bounce { transform: scale(0.6); animation: scaleUpBounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
.animate-tracking-wide { animation: trackingWide 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
.animate-jackpot-glow { transform: scale(0.9); opacity: 0; animation: jackpotGlow 0.5s cubic-bezier(0.34, 1.3, 0.64, 1) 0.3s forwards; }
.animate-loader-countdown { width: 100%; animation: countdown 10s linear forwards; }

@keyframes fadeIn { to { opacity: 1; } }
@keyframes scaleUpBounce { to { transform: scale(1); } }
@keyframes trackingWide { from { letter-spacing: -0.05em; opacity: 0; } to { letter-spacing: 0.05em; opacity: 1; } }
@keyframes jackpotGlow { to { transform: scale(1); opacity: 1; box-shadow: 0 0 50px rgba(245, 158, 11, 0.2); } }
@keyframes countdown { from { width: 100%; } to { width: 0%; } }
</style>
