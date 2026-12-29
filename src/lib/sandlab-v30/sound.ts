/**
 * Sandlab 3.0 — Procedural Physical Foley WebAudio Soundscape (0KB external assets).
 */

import type { SoundVoice } from './elements'

export class SoundEngine {
  ctx: AudioContext | null = null
  muted = false
  private lastPlay: Record<string, number> = {}
  private noiseBuf: AudioBuffer | null = null

  unlock(): void {
    if (typeof window === 'undefined') return
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      this.ctx = new AC()
      const len = Math.floor(this.ctx.sampleRate * 0.7)
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
      const data = this.noiseBuf.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
  }

  private canPlay(key: string, minMs: number): boolean {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false
    const now = performance.now()
    if (this.lastPlay[key] && now - this.lastPlay[key] < minMs) return false
    this.lastPlay[key] = now
    return true
  }

  play(voice: SoundVoice, intensity = 1): void {
    const minGap = voice === 'boom' ? 120 : voice === 'discovery' ? 160 : 62
    if (!this.canPlay(voice, minGap) || !this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const vol = Math.min(1, Math.max(0.15, intensity))

    if (voice === 'sand' && this.noiseBuf) {
      for (let g = 0; g < 2; g++) {
        const src = ctx.createBufferSource()
        src.buffer = this.noiseBuf
        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.value = 1750 + Math.random() * 900
        bp.Q.value = 3.0
        const gn = ctx.createGain()
        const st = t + g * 0.022
        gn.gain.setValueAtTime(0.032 * vol, st)
        gn.gain.exponentialRampToValueAtTime(0.001, st + 0.048)
        src.connect(bp).connect(gn).connect(ctx.destination)
        src.start(st)
        src.stop(st + 0.055)
      }
      return
    }

    if ((voice === 'fire' || voice === 'steam' || voice === 'acid') && this.noiseBuf) {
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuf
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      if (voice === 'fire') {
        filter.type = 'bandpass'
        filter.frequency.value = 480 + Math.random() * 440
        filter.Q.value = 1.2
        gain.gain.setValueAtTime(0.048 * vol, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095)
      } else if (voice === 'steam') {
        filter.type = 'highpass'
        filter.frequency.value = 2300
        gain.gain.setValueAtTime(0.028 * vol, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13)
      } else {
        filter.type = 'highpass'
        filter.frequency.value = 3900 + Math.random() * 1100
        gain.gain.setValueAtTime(0.042 * vol, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085)
      }
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start(t)
      src.stop(t + 0.14)
      return
    }

    if (voice === 'water' || voice === 'bio') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      const base = voice === 'water' ? 310 + Math.random() * 260 : 510 + Math.random() * 240
      osc.frequency.setValueAtTime(base, t)
      osc.frequency.exponentialRampToValueAtTime(base * 1.55, t + 0.068)
      gain.gain.setValueAtTime(0.038 * vol, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.085)
      return
    }

    if (voice === 'glass' || voice === 'chime') {
      const base = voice === 'glass' ? 1240 + Math.random() * 280 : 880 + Math.random() * 360
      ;[1, 1.5].forEach((mult, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(base * mult, t)
        gain.gain.setValueAtTime((idx === 0 ? 0.036 : 0.018) * vol, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19)
        osc.connect(gain).connect(ctx.destination)
        osc.start(t)
        osc.stop(t + 0.21)
      })
      return
    }

    if (voice === 'solid' || voice === 'lava') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      const f0 = voice === 'solid' ? 145 + Math.random() * 40 : 72 + Math.random() * 22
      osc.frequency.setValueAtTime(f0, t)
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.52, t + (voice === 'solid' ? 0.055 : 0.16))
      gain.gain.setValueAtTime(0.055 * vol, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + (voice === 'solid' ? 0.065 : 0.18))
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.19)
      return
    }

    if (voice === 'electric' || voice === 'laser') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = voice === 'electric' ? 'sawtooth' : 'sine'
      const f = voice === 'electric' ? 210 + Math.random() * 440 : 680 + Math.random() * 50
      osc.frequency.setValueAtTime(f, t)
      osc.frequency.linearRampToValueAtTime(f * (voice === 'electric' ? 0.62 : 1.06), t + 0.085)
      gain.gain.setValueAtTime(0.03 * vol, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.1)
      return
    }

    if (voice === 'boom') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(112, t)
      osc.frequency.exponentialRampToValueAtTime(24, t + 0.3)
      gain.gain.setValueAtTime(0.18 * vol, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.35)

      if (this.noiseBuf) {
        const src = ctx.createBufferSource()
        src.buffer = this.noiseBuf
        const lp = ctx.createBiquadFilter()
        lp.type = 'lowpass'
        lp.frequency.value = 540
        const ng = ctx.createGain()
        ng.gain.setValueAtTime(0.13 * vol, t)
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.25)
        src.connect(lp).connect(ng).connect(ctx.destination)
        src.start(t)
        src.stop(t + 0.26)
      }
      return
    }

    if (voice === 'discovery' || voice === 'victory') {
      const notes =
        voice === 'victory'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
          : [587.33, 739.99, 880.0, 1174.66]
      notes.forEach((n, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine'
        const st = t + idx * 0.068
        osc.frequency.setValueAtTime(n, st)
        gain.gain.setValueAtTime(0.06, st)
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.34)
        osc.connect(gain).connect(ctx.destination)
        osc.start(st)
        osc.stop(st + 0.36)
      })
    }
  }
}
