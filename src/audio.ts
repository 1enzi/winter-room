// Audio starts only from a gesture and shares one context with the UI cues.
let context: AudioContext | undefined
function unlock() {
  const ctx = (context ??= new AudioContext())
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  return ctx
}

let recording: Promise<AudioBuffer> | undefined
let fire: { source: AudioBufferSourceNode; volume: GainNode } | undefined
let wanted = false

// Crossfade overlapping sections of the supplied mono recording on a ring.
// Only three passes include the loud crack at 0.55 s, at irregular intervals.
function makeLoop(ctx: AudioContext, clip: AudioBuffer) {
  const samples = clip.getChannelData(0)
  const rate = clip.sampleRate
  const overlap = Math.round(rate * 0.14)
  const parts = [
    [0, 1.95],
    [0.74, 1.85],
    [0.82, 1.99],
    [0.16, 1.68],
    [0.77, 1.97],
    [0.89, 1.66],
    [0.72, 1.95],
    [0.06, 1.86],
    [0.8, 1.76],
    [0.73, 1.99],
    [0.92, 1.93],
    [0.76, 1.64],
  ].map(([start, end]) =>
    samples.subarray(Math.round(start * rate), Math.round(end * rate)),
  )
  const length = parts.reduce((n, part) => n + part.length - overlap, 0)
  const loop = ctx.createBuffer(1, length, rate)
  const data = loop.getChannelData(0)
  let offset = 0
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      const edge = Math.min(i, part.length - i)
      const weight =
        edge < overlap ? Math.sin((Math.PI * 0.5 * edge) / overlap) : 1
      const v = part[i]
      data[(offset + i) % length] += (weight * v) / (1 + 4 * Math.abs(v))
    }
    offset += part.length - overlap
  }
  return loop
}

export async function fireplace(enabled: boolean) {
  wanted = enabled && !document.hidden
  if (!wanted) {
    if (fire) {
      const { source, volume } = fire
      const now = source.context.currentTime
      volume.gain.cancelScheduledValues(now)
      volume.gain.setTargetAtTime(0, now, 0.012)
      source.stop(now + 0.08)
      fire = undefined
    }
    return
  }
  if (!window.AudioContext) return
  try {
    const ctx = unlock()
    if (fire) return
    recording ??= fetch('./audio/fire.mp3')
      .then((r) => {
        if (!r.ok) throw new Error()
        return r.arrayBuffer()
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((clip) => makeLoop(ctx, clip))
    const buffer = await recording
    if (!wanted || fire || document.hidden) return
    const source = ctx.createBufferSource(),
      volume = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    volume.gain.setValueAtTime(0, ctx.currentTime)
    volume.gain.linearRampToValueAtTime(0.74, ctx.currentTime + 0.45)
    source.connect(volume).connect(ctx.destination)
    source.start()
    fire = { source, volume }
  } catch {
    // Allow another attempt on the next gesture if this load failed.
    recording = undefined
  }
}

export function cue(kind: 'tap' | 'tick' | 'bell', enabled: boolean) {
  if (!enabled || !window.AudioContext || document.hidden) return
  try {
    const ctx = unlock()
    const bell = kind === 'bell',
      tick = kind === 'tick',
      duration = bell ? 3.2 : tick ? 0.07 : 0.58
    for (const ratio of bell ? [1, 2.01, 2.78, 4.1] : [1, 2.7]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        now = ctx.currentTime
      osc.frequency.value = (bell ? 392 : tick ? 1160 : 760) * ratio
      gain.gain.setValueAtTime(0.00001, now)
      gain.gain.exponentialRampToValueAtTime(
        (bell ? 0.085 : 0.032) / ratio,
        now + 0.008,
      )
      gain.gain.exponentialRampToValueAtTime(0.00001, now + duration)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + duration)
    }
  } catch {
    /* The room also works on devices with audio disabled. */
  }
}
