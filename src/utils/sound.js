// 8-bit sound synthesis using Web Audio API

export function playTypewriterSound(audioCtx) {
  if (!audioCtx) return
  try {
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.type = 'square'
    osc.frequency.value = 800 + Math.random() * 400
    gain.gain.value = 0.05
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05)
    osc.start(audioCtx.currentTime)
    osc.stop(audioCtx.currentTime + 0.05)
  } catch (e) { /* ignore audio errors */ }
}

export function playReincarnateSound(audioCtx) {
  if (!audioCtx) return
  try {
    // Rising arpeggio
    const notes = [262, 330, 392, 523, 659, 784]
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.type = 'square'
      osc.frequency.value = freq
      gain.gain.value = 0.08
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.1 + 0.15)
      osc.start(audioCtx.currentTime + i * 0.1)
      osc.stop(audioCtx.currentTime + i * 0.1 + 0.15)
    })
  } catch (e) { /* ignore */ }
}

export function playSSRSound(audioCtx) {
  if (!audioCtx) return
  try {
    // Fanfare
    const notes = [523, 659, 784, 1047, 784, 1047, 1319]
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.type = 'square'
      osc.frequency.value = freq
      gain.gain.value = 0.1
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.12 + 0.2)
      osc.start(audioCtx.currentTime + i * 0.12)
      osc.stop(audioCtx.currentTime + i * 0.12 + 0.2)
    })
    // Add shimmer
    const noise = audioCtx.createOscillator()
    const noiseGain = audioCtx.createGain()
    noise.connect(noiseGain)
    noiseGain.connect(audioCtx.destination)
    noise.type = 'sawtooth'
    noise.frequency.value = 2000
    noiseGain.gain.value = 0.03
    noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.2)
    noise.start(audioCtx.currentTime + 0.5)
    noise.stop(audioCtx.currentTime + 1.2)
  } catch (e) { /* ignore */ }
}

export function playRevealSound(audioCtx) {
  if (!audioCtx) return
  try {
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.type = 'triangle'
    osc.frequency.value = 440
    osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.2)
    gain.gain.value = 0.08
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3)
    osc.start(audioCtx.currentTime)
    osc.stop(audioCtx.currentTime + 0.3)
  } catch (e) { /* ignore */ }
}

export function playDeathSound(audioCtx) {
  if (!audioCtx) return
  try {
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.type = 'square'
    osc.frequency.value = 200
    osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.8)
    gain.gain.value = 0.1
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8)
    osc.start(audioCtx.currentTime)
    osc.stop(audioCtx.currentTime + 0.8)
  } catch (e) { /* ignore */ }
}
