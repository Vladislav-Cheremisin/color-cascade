export type SoundName = 'clear' | 'bomb' | 'over'

const KEY = 'color-cascade:muted'

type AudioContextCtor = new () => AudioContext

let ctx: AudioContext | null = null
let muted = readMuted()

function readMuted(): boolean {
  if (typeof localStorage === 'undefined') return false
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const ctor = (window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext) as AudioContextCtor | undefined
  if (!ctor) return null
  if (ctx === null) {
    try {
      ctx = new ctor()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

const NOTES: Record<SoundName, { freq: number; end: number; dur: number }> = {
  clear: { freq: 440, end: 880, dur: 0.12 },
  bomb: { freq: 220, end: 80, dur: 0.28 },
  over: { freq: 330, end: 110, dur: 0.4 },
}

export function isMuted(): boolean {
  return muted
}

export function setMuted(value: boolean): void {
  muted = value
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(KEY, value ? '1' : '0')
  } catch {
    /* storage unavailable — mute stays in memory */
  }
}

export function playSound(name: SoundName): void {
  if (muted) return
  const audio = context()
  if (audio === null) return
  try {
    const { freq, end, dur } = NOTES[name]
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = name === 'bomb' ? 'sawtooth' : 'sine'
    osc.frequency.setValueAtTime(freq, audio.currentTime)
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(1, end),
      audio.currentTime + dur,
    )
    gain.gain.setValueAtTime(0.0001, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.2, audio.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime + dur)
  } catch {
    /* audio unavailable — stay silent */
  }
}
