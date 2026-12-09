import type { PlannedSound, SoundCue } from './timer'

export type Sound = SoundCue

type Sample = 'bell' | 'beep' | 'longbeep'

/** Each cue is one sample struck one or more times: [sample, offset in seconds]. */
const PATTERNS: Record<Sound, [Sample, number][]> = {
  round: [['bell', 0]],
  rest: [['bell', 0]],
  warning: [['longbeep', 0]],
  countdown: [['beep', 0]],
  done: [['bell', 0], ['bell', 0.35], ['bell', 0.7], ['bell', 1.05]],
}

const VIBRATION: Record<Sound, number[]> = {
  round: [300, 100, 300, 100, 500],
  rest: [700],
  warning: [120, 80, 120, 80, 120],
  countdown: [120],
  done: [300, 100, 300, 100, 800],
}

const SAMPLES: Sample[] = ['bell', 'beep', 'longbeep']

/**
 * iOS audio session category. 'transient' is meant for short sounds over other audio and may duck
 * music while a signal plays; 'playback' ignores the silent switch. Needs testing on a real iPhone.
 */
const IOS_AUDIO_SESSION: AudioSessionType = 'transient'

type AudioContextCtor = typeof AudioContext

interface Scheduled {
  src: AudioBufferSourceNode
  /** AudioContext time the source starts. */
  start: number
}

/** Master volume steps, 0.1–1. 0 would duplicate mute. */
export const VOLUME = { min: 0.1, max: 1, step: 0.1, default: 1 } as const

/** Slider position → gain. Squared so each step sounds like an even change in loudness. */
export function volumeGain(volume: number): number {
  return volume * volume
}

/**
 * Plays the signal samples through Web Audio. Workout sounds are scheduled ahead on the
 * AudioContext clock from a wall-clock plan, so they don't depend on the JS timer firing on time.
 * The plan is re-applied whenever the context resumes, because a suspended context's clock stops.
 *
 * After the phone locks, iOS leaves the context `interrupted` (not `suspended`) and sometimes
 * reports `running` while staying silent. So once the page has been hidden, the next tap anywhere
 * replaces the context with a fresh one, decoded from the cached sample bytes.
 */
export class Beeper {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private bytes: Partial<Record<Sample, ArrayBuffer>> = {}
  private buffers: Partial<Record<Sample, AudioBuffer>> = {}
  private loading: Promise<void> | null = null
  private plan: PlannedSound[] = []
  private scheduled: Scheduled[] = []
  private _muted = false
  private _volume: number = VOLUME.default
  /** The page was hidden since the context was made: it may be dead, replace it on the next tap. */
  private stale = false
  private listening = false

  get muted(): boolean {
    return this._muted
  }

  set muted(value: boolean) {
    this._muted = value
    this.apply()
  }

  get volume(): number {
    return this._volume
  }

  set volume(value: number) {
    this._volume = value
    if (this.master) this.master.gain.value = volumeGain(value)
  }

  /** Must be called from a user gesture (Start tap): browsers keep audio locked until then. */
  unlock(): void {
    if (navigator.audioSession) navigator.audioSession.type = IOS_AUDIO_SESSION
    this.listen()
    const ctx = this.ctx
    if (ctx && (this.stale || ctx.state === 'closed' || (ctx.state as string) === 'interrupted')) {
      this.discard(ctx)
    }
    if (!this.ctx) this.create()
    if (this.ctx?.state === 'suspended') void this.ctx.resume()
  }

  private create(): void {
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    const master = ctx.createGain()
    master.gain.value = volumeGain(this._volume)
    master.connect(ctx.destination)
    ctx.addEventListener('statechange', () => {
      if (ctx === this.ctx && ctx.state === 'running') this.apply()
    })
    this.ctx = ctx
    this.master = master
    this.stale = false
    this.buffers = {}
    this.loading = this.load(ctx)
  }

  private discard(ctx: AudioContext): void {
    this.ctx = null
    this.master = null
    this.scheduled = []
    void ctx.close().catch(() => {})
  }

  private listen(): void {
    if (this.listening) return
    this.listening = true
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.stale = true
        return
      }
      // Without a tap this only helps where resume() needs no gesture (Android, desktop).
      const ctx = this.ctx
      if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {})
      this.apply()
    })
    // Any tap after coming back revives audio, not only Start / Resume.
    const revive = () => {
      if (this.ctx && (this.stale || this.ctx.state !== 'running')) this.unlock()
    }
    document.addEventListener('touchend', revive, { capture: true, passive: true })
    document.addEventListener('click', revive, { capture: true })
  }

  private async load(ctx: AudioContext): Promise<void> {
    await Promise.all(
      SAMPLES.map(async (name) => {
        try {
          if (!this.bytes[name]) {
            const res = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`)
            this.bytes[name] = await res.arrayBuffer()
          }
          // decodeAudioData detaches its input, so decode a copy and keep the bytes for the next context.
          const buffer = await ctx.decodeAudioData(this.bytes[name].slice(0))
          if (ctx === this.ctx) this.buffers[name] = buffer
        } catch {
          // A missing sample just stays silent; vibration still works.
        }
      }),
    )
    if (ctx === this.ctx) this.apply()
  }

  /** Replaces the workout's sound plan. An empty plan cancels everything not yet playing. */
  schedule(plan: PlannedSound[]): void {
    this.plan = plan
    this.apply()
  }

  /** Forgets the plan without cutting sounds already scheduled (lets the final bell ring out). */
  release(): void {
    this.plan = []
    this.scheduled = []
  }

  /** Plays a cue right now (sound test). Ignores mute. */
  play(sound: Sound): void {
    const ctx = this.ctx
    if (!ctx) return
    const go = () => {
      if (ctx === this.ctx) this.strike(ctx, sound, ctx.currentTime + 0.02)
    }
    if (this.buffers[PATTERNS[sound][0][0]]) go()
    else void this.loading?.then(go)
  }

  /** Vibrates for a cue (Android only; a no-op on iOS). Driven by timer events, not the plan. */
  vibrate(sound: Sound): void {
    if (!this._muted) navigator.vibrate?.(VIBRATION[sound])
  }

  /** Cancels sounds that haven't started and schedules the rest of the plan on the audio clock. */
  private apply(): void {
    const ctx = this.ctx
    if (!ctx) return
    const nowCtx = ctx.currentTime
    for (const s of this.scheduled) if (s.start > nowCtx) s.src.stop()
    this.scheduled = []
    if (this._muted || ctx.state !== 'running') return
    const now = Date.now()
    for (const p of this.plan) {
      if (p.at < now) continue
      this.scheduled.push(...this.strike(ctx, p.sound, nowCtx + (p.at - now) / 1000))
    }
  }

  private strike(ctx: AudioContext, sound: Sound, when: number): Scheduled[] {
    const out: Scheduled[] = []
    const master = this.master
    if (!master) return out
    for (const [sample, offset] of PATTERNS[sound]) {
      const buffer = this.buffers[sample]
      if (!buffer) continue
      const src = ctx.createBufferSource()
      src.buffer = buffer
      // A touch of pitch variation so repeated strikes don't sound machine-identical.
      if (sample === 'bell') src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.04
      src.connect(master)
      const start = Math.max(when + offset, ctx.currentTime)
      src.start(start)
      out.push({ src, start })
    }
    return out
  }
}
