/**
 * Sandlab Blitz — Procedural WebAudio synth SFX (zero external audio files).
 * Gracefully no-ops in headless/muted/restricted audio environments.
 */

export class BlitzAudio {
  private ctx: AudioContext | null = null
  muted = false
  private lastBoomAt = 0
  private lastHissAt = 0
  private lastIgniteAt = 0

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    try {
      if (!this.ctx) this.ctx = new AudioCtx()
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {})
        return null
      }
      if (this.ctx.state !== 'running') return null
      return this.ctx
    } catch {
      return null
    }
  }

  playPlace(): void {
    const ctx = this.ensure()
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520, t)
    osc.frequency.exponentialRampToValueAtTime(780, t + 0.06)
    gain.gain.setValueAtTime(0.08, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.08)
  }

  playBoom(intensity = 1): void {
    const ctx = this.ensure()
    if (!ctx) return
    const now = performance.now()
    if (now - this.lastBoomAt < 55) return
    this.lastBoomAt = now

    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(125 * Math.min(1.4, Math.max(0.7, intensity)), t)
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.18)
    gain.gain.setValueAtTime(0.11, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.21)
  }

  playIgnite(): void {
    const ctx = this.ensure()
    if (!ctx) return
    const now = performance.now()
    if (now - this.lastIgniteAt < 75) return
    this.lastIgniteAt = now

    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(340, t)
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.08)
    gain.gain.setValueAtTime(0.04, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.1)
  }

  playAcidHiss(): void {
    const ctx = this.ensure()
    if (!ctx) return
    const now = performance.now()
    if (now - this.lastHissAt < 110) return
    this.lastHissAt = now

    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(1400, t)
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.05)
    gain.gain.setValueAtTime(0.025, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.07)
  }

  playCombo(combo: number): void {
    const ctx = this.ensure()
    if (!ctx) return
    const t = ctx.currentTime
    const scale = [330, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66]
    const freq = scale[Math.max(0, Math.min(scale.length - 1, combo - 1))]
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.11)
    gain.gain.setValueAtTime(0.07, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.14)
  }

  playFinish(stars: number): void {
    const ctx = this.ensure()
    if (!ctx) return
    const notes = stars >= 3 ? [523.25, 659.25, 783.99, 1046.5] : stars >= 1 ? [440, 554.37, 659.25] : [330, 293.66]
    notes.forEach((freq, idx) => {
      const t = ctx.currentTime + idx * 0.09
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.08, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.24)
    })
  }
}
