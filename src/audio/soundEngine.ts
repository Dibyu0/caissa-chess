/**
 * Procedural tactile wooden chess sound synthesizer using Web Audio API.
 * Zero external MP3 dependencies — works offline and across LAN instantly.
 */

class TactileSoundEngine {
  private ctx: AudioContext | null = null
  private enabled = true

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
  }

  isEnabled(): boolean {
    return this.enabled
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private woodKnock(delay = 0, pitch = 190, gainAmt = 0.24, crispness = 1200): void {
    const ctx = this.getContext()
    if (!ctx) return
    const t = ctx.currentTime + delay

    // Low resonant wood body
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(pitch * 1.45, t)
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, t + 0.055)
    oscGain.gain.setValueAtTime(0.001, t)
    oscGain.gain.linearRampToValueAtTime(gainAmt, t + 0.004)
    oscGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.075)
    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.085)

    // Short filtered noise impact transient (wooden click)
    const bufferSize = Math.floor(ctx.sampleRate * 0.028)
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22))
    }
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(crispness, t)
    filter.Q.setValueAtTime(2.2, t)

    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(gainAmt * 0.9, t)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.028)

    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noise.start(t)
  }

  playMove(): void {
    this.woodKnock(0, 185, 0.22, 1150)
  }

  playCapture(): void {
    this.woodKnock(0, 145, 0.3, 1650)
    this.woodKnock(0.024, 240, 0.16, 2100)
  }

  playCastle(): void {
    this.woodKnock(0, 180, 0.22, 1100)
    this.woodKnock(0.085, 215, 0.2, 1300)
  }

  playCheck(): void {
    this.woodKnock(0, 165, 0.25, 1400)
    const ctx = this.getContext()
    if (!ctx) return
    const t = ctx.currentTime + 0.015
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, t)
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.16)
    g.gain.setValueAtTime(0.001, t)
    g.gain.linearRampToValueAtTime(0.11, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.18)
    osc.connect(g)
    g.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.2)
  }

  playBrilliant(): void {
    const ctx = this.getContext()
    if (!ctx) return
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, idx) => {
      const t = ctx.currentTime + idx * 0.055
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(0.085, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.36)
      osc.connect(g)
      g.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.38)
    })
  }

  playError(): void {
    const ctx = this.getContext()
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(160, t)
    osc.frequency.linearRampToValueAtTime(122, t + 0.13)
    g.gain.setValueAtTime(0.12, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
    osc.connect(g)
    g.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.16)
  }

  playGameEnd(victory: boolean): void {
    const ctx = this.getContext()
    if (!ctx) return
    const chord = victory ? [392, 493.88, 587.33, 783.99] : [349.23, 311.13, 261.63]
    chord.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.09
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(0.09, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55)
      osc.connect(g)
      g.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.58)
    })
  }
}

export const soundEngine = new TactileSoundEngine()
