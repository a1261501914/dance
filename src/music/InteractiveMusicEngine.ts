import * as Tone from 'tone'
import type { GenreMode, MotionMetrics } from '@/types/session'
import { createSeededRandom } from '@/utils/prng'
import { mapMetricsToMusicState } from '@/utils/interactionMapper'

const SCALES: Record<GenreMode, string[]> = {
  classical: ['C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4'],
  jazz: ['A2', 'C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'G4'],
  pop: ['C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'A4'],
}

export class InteractiveMusicEngine {
  private genre: GenreMode = 'pop'
  private seed = 'DEFAULT'
  private random = createSeededRandom(this.seed)
  private metrics: MotionMetrics | null = null
  private started = false
  private currentLayers: string[] = ['Ambient']
  private progression = [0, 3, 4, 1]
  private pad!: Tone.PolySynth
  private lead!: Tone.Synth
  private bass!: Tone.MonoSynth
  private snare!: Tone.NoiseSynth
  private kick!: Tone.MembraneSynth
  private hat!: Tone.MetalSynth
  private reverb!: Tone.Reverb
  private delay!: Tone.FeedbackDelay
  private filter!: Tone.Filter
  private analyser!: Tone.Analyser
  private master!: Tone.Gain
  private loops: Tone.Loop[] = []

  constructor() {
    this.setupNodes()
    this.buildLoops()
  }

  private setupNodes() {
    this.master = new Tone.Gain(0.45)
    this.filter = new Tone.Filter(1800, 'lowpass')
    this.reverb = new Tone.Reverb({ decay: 4.2, wet: 0.12 })
    this.delay = new Tone.FeedbackDelay('8n', 0.2)
    this.analyser = new Tone.Analyser('fft', 32)

    this.pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.18, decay: 0.6, sustain: 0.65, release: 1.2 },
    })
    this.lead = new Tone.Synth({
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.05, decay: 0.18, sustain: 0.18, release: 0.6 },
    })
    this.bass = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      filterEnvelope: { attack: 0.02, decay: 0.2, sustain: 0.2, release: 0.8, baseFrequency: 120, octaves: 2 },
      envelope: { attack: 0.03, decay: 0.18, sustain: 0.35, release: 0.6 },
    })
    this.snare = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.02, decay: 0.14, sustain: 0 } })
    this.kick = new Tone.MembraneSynth({ envelope: { attack: 0.02, decay: 0.22, sustain: 0, release: 0.4 } })
    this.hat = new Tone.MetalSynth({ envelope: { attack: 0.02, decay: 0.08, release: 0.2 }, harmonicity: 5.1, resonance: 1800 })

    this.pad.chain(this.filter, this.reverb, this.master)
    this.lead.chain(this.delay, this.reverb, this.master)
    this.bass.chain(this.filter, this.master)
    this.snare.chain(this.reverb, this.master)
    this.kick.connect(this.master)
    this.hat.connect(this.master)
    this.master.connect(this.analyser)
    this.analyser.toDestination()
  }

  private buildLoops() {
    const padLoop = new Tone.Loop((time) => {
      if (!this.currentLayers.length) return
      const notes = this.pickChord()
      this.pad.triggerAttackRelease(notes, '2n', time, 0.25)
    }, '1m')

    const grooveLoop = new Tone.Loop((time) => {
      if (!this.currentLayers.some((layer) => layer.includes('Kick') || layer.includes('Brush') || layer.includes('Percussion'))) {
        return
      }
      this.kick.triggerAttackRelease('C1', '8n', time, 0.7)
      this.snare.triggerAttackRelease('16n', time + Tone.Time('2n').toSeconds(), 0.25)
      this.hat.triggerAttackRelease('32n', time + Tone.Time('8n').toSeconds(), 0.15)
      this.hat.triggerAttackRelease('32n', time + Tone.Time('2n').toSeconds() + Tone.Time('8n').toSeconds(), 0.18)
    }, '1m')

    const bassLoop = new Tone.Loop((time) => {
      if (!this.currentLayers.some((layer) => layer.includes('Bass'))) return
      this.bass.triggerAttackRelease(this.pickBass(), '8n', time, 0.4)
    }, '4n')

    const leadLoop = new Tone.Loop((time) => {
      if (!this.currentLayers.some((layer) => layer.includes('Lead') || layer.includes('Sax') || layer.includes('High'))) return
      this.lead.triggerAttackRelease(this.pickLead(), '8n', time, 0.2)
    }, '8n')

    this.loops = [padLoop, grooveLoop, bassLoop, leadLoop]
  }

  private pickScale() {
    return SCALES[this.genre]
  }

  private pickChord() {
    const scale = this.pickScale()
    const root = this.progression[Math.floor(Tone.Transport.ticks / Tone.Time('1m').toTicks()) % this.progression.length]
    return [scale[root % scale.length], scale[(root + 2) % scale.length], scale[(root + 4) % scale.length]]
  }

  private pickBass() {
    const scale = this.pickScale()
    return scale[this.progression[Math.floor(this.random() * this.progression.length)] % scale.length]
  }

  private pickLead() {
    const scale = this.pickScale()
    return scale[Math.floor(this.random() * scale.length)]
  }

  setGenre(genre: GenreMode) {
    this.genre = genre
    this.applyVoiceCharacter()
  }

  setSeed(seed: string) {
    this.seed = seed
    this.random = createSeededRandom(seed)
    this.progression = Array.from({ length: 4 }, () => Math.floor(this.random() * 5))
  }

  private applyVoiceCharacter() {
    if (this.genre === 'classical') {
      this.filter.frequency.value = 1500
      this.reverb.wet.value = 0.2
      this.lead.oscillator.type = 'triangle'
    } else if (this.genre === 'jazz') {
      this.filter.frequency.value = 1900
      this.reverb.wet.value = 0.14
      this.lead.oscillator.type = 'sine'
    } else {
      this.filter.frequency.value = 2400
      this.reverb.wet.value = 0.1
      this.lead.oscillator.type = 'sawtooth'
    }
  }

  async start() {
    await Tone.start()
    this.applyVoiceCharacter()
    if (!this.started) {
      this.loops.forEach((loop) => loop.start(0))
      Tone.Transport.start('+0.05')
      this.started = true
    }
  }

  stop() {
    Tone.Transport.stop()
    this.started = false
  }

  update(metrics: MotionMetrics) {
    this.metrics = metrics
    const mapped = mapMetricsToMusicState(this.genre, metrics)
    this.currentLayers = mapped.layers
    Tone.Transport.bpm.rampTo(mapped.bpm, 0.2)
    this.master.gain.rampTo(mapped.volume, 0.25)
    this.filter.frequency.rampTo(mapped.filterCutoff, 0.25)
    this.reverb.wet.rampTo(mapped.reverbMix, 0.3)
    this.delay.wet.rampTo(metrics.movementChaos * 0.25, 0.2)
  }

  getSpectrum() {
    return Array.from(this.analyser.getValue() as Float32Array).map((value) => Math.max(0, (value + 140) / 140))
  }

  getActiveLayers() {
    return this.currentLayers
  }

  async preview(genre: GenreMode) {
    await Tone.start()
    const synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: genre === 'jazz' ? 'sine' : genre === 'classical' ? 'triangle' : 'sawtooth' },
      envelope: { attack: 0.05, decay: 0.2, sustain: 0.15, release: 0.5 },
    }).toDestination()
    const now = Tone.now() + 0.05
    const notes = SCALES[genre]
    synth.triggerAttackRelease([notes[0], notes[2], notes[4]], '8n', now, 0.15)
    synth.triggerAttackRelease([notes[1], notes[3], notes[5]], '8n', now + 0.45, 0.15)
    synth.triggerAttackRelease([notes[2], notes[4], notes[6]], '4n', now + 0.9, 0.18)
    window.setTimeout(() => synth.dispose(), 2400)
  }

  dispose() {
    this.stop()
    this.loops.forEach((loop) => loop.dispose())
    this.pad.dispose()
    this.lead.dispose()
    this.bass.dispose()
    this.snare.dispose()
    this.kick.dispose()
    this.hat.dispose()
    this.filter.dispose()
    this.reverb.dispose()
    this.delay.dispose()
    this.master.dispose()
    this.analyser.dispose()
  }
}
