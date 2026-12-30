// Short interactive sounds. No autoplay or audio requests.
let context: AudioContext | undefined
export function cue(kind: 'tap' | 'tick' | 'bell', enabled: boolean) {
  if (!enabled || !window.AudioContext || document.hidden) return
  try {
    const ctx = (context ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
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
