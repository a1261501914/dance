import * as Tone from 'tone'
import type { GenreMode, MotionMetrics } from '@/types/session'
import { mapMetricsToMusicState, type MusicSeedProfile } from '@/utils/interactionMapper'
import { createSeededRandom } from '@/utils/prng'

const SCALES: Record<GenreMode, string[]> = {
  classical: ['C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4', 'A4'],
  jazz: ['A2', 'C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4'],
  pop: ['C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4', 'A4'],
}

type EngineMode = 'idle' | 'experience'

export class InteractiveMusicEngine {
  private genre: GenreMode = 'pop'
  private seed = 'DEFAULT'
  private random = createSeededRandom(this.seed)
  private started = false
  private mode: EngineMode = 'idle'
  private currentLayers: string[] = ['Ambient Pad']
  private seedProfile: MusicSeedProfile = { density: 0.5, complexity: 0.5, swing: 0.1, openness: 0.5, sparkle: 0.5, noise: 0.25, glitch: 0.2 }
  private progression = [0, 3, 4, 1]
  private bassPattern = [0, 4, 0, 6, 0, 4, 0, 7]
  private melodyPattern = [4, 6, 7, 9, 7, 6, 4, 2]
  private sparkPattern = [0, 3, 5, 2, 6, 1, 7, 4]
  private loops: Tone.Loop[] = []

  private idleBus!: Tone.Gain
  private experienceBus!: Tone.Gain
  private master!: Tone.Gain
  private masterFilter!: Tone.Filter
  private reverb!: Tone.Reverb
  private idleReverb!: Tone.Reverb
  private delay!: Tone.FeedbackDelay
  private widener!: Tone.StereoWidener
  private compressor!: Tone.Compressor
  private saturation!: Tone.Distortion
  private analyser!: Tone.Analyser

  private idlePad!: Tone.PolySynth
  private idleBass!: Tone.MonoSynth
  private idlePulse!: Tone.FMSynth
  private idleNoise!: Tone.NoiseSynth

  private pad!: Tone.PolySynth
  private choir!: Tone.PolySynth
  private arp!: Tone.Synth
  private lead!: Tone.PolySynth
  private bass!: Tone.MonoSynth
  private texture!: Tone.AMSynth
  private reverseFx!: Tone.NoiseSynth
  private kick!: Tone.MembraneSynth
  private snare!: Tone.NoiseSynth
  private hat!: Tone.MetalSynth
  private perc!: Tone.MetalSynth
  private lastKickTriggerAt = 0
  private lastSnareTriggerAt = 0
  private lastHatTriggerAt = 0
  private lastPercTriggerAt = 0
  private disposed = false

  constructor() {
    this.setupNodes()
    this.buildLoops()
    this.setSeed(this.seed)
    this.applyVoiceCharacter()
    this.setMode('idle', 0.01)
  }

  private setupNodes() {
    this.idleBus = new Tone.Gain(0)
    this.experienceBus = new Tone.Gain(0)
    this.master = new Tone.Gain(0.9)
    this.masterFilter = new Tone.Filter(2200, 'lowpass')
    this.reverb = new Tone.Reverb({ decay: 6.5, wet: 0.24, preDelay: 0.02 })
    this.idleReverb = new Tone.Reverb({ decay: 7.5, wet: 0.34, preDelay: 0.04 })
    this.delay = new Tone.FeedbackDelay('8n', 0.22)
    this.widener = new Tone.StereoWidener(0.52)
    this.compressor = new Tone.Compressor({ threshold: -24, ratio: 3, attack: 0.01, release: 0.24 })
    this.saturation = new Tone.Distortion(0.06)
    this.analyser = new Tone.Analyser('fft', 32)

    this.idleBus.connect(this.masterFilter)
    this.experienceBus.connect(this.masterFilter)
    this.masterFilter.chain(this.widener, this.compressor, this.saturation, this.master)
    this.master.fan(this.analyser, Tone.Destination)

    this.idlePad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle8' },
      envelope: { attack: 1.2, decay: 0.8, sustain: 0.8, release: 2.4 },
    }).connect(this.idleReverb)
    this.idleBass = new Tone.MonoSynth({
      oscillator: { type: 'sine' },
      filterEnvelope: { attack: 0.2, decay: 0.8, sustain: 0.3, release: 1.2, baseFrequency: 70, octaves: 1.4 },
      envelope: { attack: 0.08, decay: 0.6, sustain: 0.45, release: 1.4 },
    }).connect(this.idleReverb)
    this.idlePulse = new Tone.FMSynth({
      harmonicity: 1.2,
      modulationIndex: 3,
      envelope: { attack: 0.04, decay: 0.3, sustain: 0.1, release: 0.8 },
      modulationEnvelope: { attack: 0.02, decay: 0.22, sustain: 0.1, release: 0.6 },
    }).connect(this.idleReverb)
    this.idleNoise = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.1, decay: 0.9, sustain: 0.1, release: 1.2 },
    }).connect(this.idleReverb)
    this.idleReverb.connect(this.idleBus)

    this.pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.24, decay: 0.6, sustain: 0.72, release: 1.6 },
    }).connect(this.reverb)
    this.choir = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1.6,
      envelope: { attack: 0.18, decay: 0.4, sustain: 0.45, release: 1.8 },
    }).connect(this.reverb)
    this.arp = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.12, sustain: 0.08, release: 0.5 },
    }).connect(this.delay)
    this.lead = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.04, decay: 0.18, sustain: 0.16, release: 0.7 },
    }).connect(this.delay)
    this.bass = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      filterEnvelope: { attack: 0.01, decay: 0.18, sustain: 0.25, release: 0.6, baseFrequency: 90, octaves: 2.1 },
      envelope: { attack: 0.02, decay: 0.16, sustain: 0.34, release: 0.5 },
    }).connect(this.experienceBus)
    this.texture = new Tone.AMSynth({
      harmonicity: 1.4,
      envelope: { attack: 0.06, decay: 0.4, sustain: 0.15, release: 1.1 },
    }).connect(this.reverb)
    this.reverseFx = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.05, decay: 0.35, sustain: 0.02, release: 0.8 },
    }).connect(this.delay)
    this.kick = new Tone.MembraneSynth({ pitchDecay: 0.035, octaves: 4.5, envelope: { attack: 0.001, decay: 0.24, sustain: 0, release: 0.45 } }).connect(this.experienceBus)
    this.snare = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.16 } }).connect(this.reverb)
    this.hat = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.06, release: 0.08 }, harmonicity: 5.8, resonance: 1800 }).connect(this.experienceBus)
    this.perc = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.1, release: 0.12 }, harmonicity: 3.4, resonance: 1200 }).connect(this.delay)
    this.hat.frequency.value = 240
    this.perc.frequency.value = 170

    this.reverb.connect(this.experienceBus)
    this.delay.connect(this.experienceBus)
  }

  private buildLoops() {
    let idleStep = 0
    let drumStep = 0
    let eighthStep = 0
    let measureIndex = 0

    const idleLoop = new Tone.Loop((time) => {
      if (this.mode !== 'idle') return
      const chord = this.pickIdleChord()
      if (idleStep % 4 === 0) this.idlePad.triggerAttackRelease(chord, '1m', time, 0.16)
      if (idleStep % 2 === 0) this.idleBass.triggerAttackRelease(chord[0], '2n', time, 0.11)
      if (idleStep % 4 === 2) this.idlePulse.triggerAttackRelease(chord[1], '8n', time, 0.06)
      if (idleStep % 8 === 7) this.idleNoise.triggerAttackRelease('2n', time, 0.04)
      idleStep = (idleStep + 1) % 16
    }, '2n')

    const measureLoop = new Tone.Loop((time) => {
      if (this.mode !== 'experience') return
      const chord = this.pickChord(measureIndex)
      this.pad.triggerAttackRelease(chord, '1m', time, 0.16)
      if (this.hasLayer('Choir') || this.hasLayer('Vocal Texture') || this.hasLayer('Atmosphere')) {
        this.choir.triggerAttackRelease([chord[1], chord[2]], '2m', time, 0.09)
      }
      if (this.hasLayer('Reverse Texture') || this.hasLayer('Reverse FX')) {
        this.reverseFx.triggerAttackRelease('2n', time + Tone.Time('2n').toSeconds(), 0.06)
      }
      measureIndex = (measureIndex + 1) % 8
    }, '1m')

    const beatLoop = new Tone.Loop((time) => {
      if (this.mode !== 'experience') return
      const beat = drumStep % 4
      if (this.hasLayer('Kick') || this.hasLayer('Brush Drum') || this.hasLayer('Percussion')) {
        if (beat === 0 || beat === 2 || (beat === 3 && this.seedProfile.density > 0.62)) {
          this.kick.triggerAttackRelease('C1', '8n', time, 0.68)
        }
      }
      if (this.hasLayer('Snare') || this.hasLayer('Brush Drum') || this.hasLayer('Chord Stabs')) {
        if (beat === 1 || beat === 3) this.snare.triggerAttackRelease('16n', time, 0.18)
      }
      if (this.hasLayer('Upright Bass') || this.hasLayer('Bass')) {
        this.bass.triggerAttackRelease(this.pickBass(drumStep), '8n', time, 0.24 + this.seedProfile.density * 0.08)
      }
      if (this.hasLayer('Percussion') || this.hasLayer('Ride Cymbal')) {
        if (beat === 3 || (beat === 1 && this.seedProfile.complexity > 0.55)) this.perc.triggerAttackRelease('32n', time, 0.08)
      }
      drumStep += 1
    }, '4n')

    const eighthLoop = new Tone.Loop((time) => {
      if (this.mode !== 'experience') return
      if (this.hasLayer('HiHat') || this.hasLayer('Ride Cymbal')) this.hat.triggerAttackRelease('32n', time, 0.12)
      if (this.hasLayer('Arp') || this.hasLayer('Piano Arpeggio') || this.hasLayer('Jazz Piano')) {
        this.arp.triggerAttackRelease(this.pickArp(eighthStep), '16n', time, 0.1 + this.seedProfile.sparkle * 0.04)
      }
      if (this.hasLayer('Lead') || this.hasLayer('Sax Texture') || this.hasLayer('High Strings') || this.hasLayer('Cinematic Brass')) {
        if (eighthStep % 2 === 1 || this.seedProfile.density > 0.7) {
          this.lead.triggerAttackRelease(this.pickLead(eighthStep), '8n', time, 0.08 + this.seedProfile.openness * 0.04)
        }
      }
      if (this.hasLayer('Sparkles') || this.hasLayer('Delay FX') || this.hasLayer('Noise FX') || this.hasLayer('Sub Boom')) {
        if (eighthStep % 4 === 3) this.texture.triggerAttackRelease(this.pickTexture(eighthStep), '8n', time, 0.06)
      }
      eighthStep += 1
    }, '8n')

    this.loops = [idleLoop, measureLoop, beatLoop, eighthLoop]
  }

  private hasLayer(name: string) {
    return this.currentLayers.some((layer) => layer.includes(name))
  }

  private scale() {
    return SCALES[this.genre]
  }

  private pickChord(step: number) {
    const scale = this.scale()
    const root = this.progression[step % this.progression.length] % scale.length
    return [scale[root], scale[(root + 2) % scale.length], scale[(root + 4) % scale.length]]
  }

  private pickIdleChord() {
    const chord = this.pickChord(Math.floor(Tone.Transport.ticks / Tone.Time('1m').toTicks()))
    return [chord[0], chord[1], chord[2]]
  }

  private pickBass(step: number) {
    const scale = this.scale()
    const index = this.bassPattern[step % this.bassPattern.length] % scale.length
    return scale[index]
  }

  private pickArp(step: number) {
    const scale = this.scale()
    const base = this.progression[Math.floor(step / 2) % this.progression.length]
    return scale[(base + this.sparkPattern[step % this.sparkPattern.length]) % scale.length]
  }

  private pickLead(step: number) {
    const scale = this.scale()
    return scale[(this.melodyPattern[step % this.melodyPattern.length] + Math.floor(this.seedProfile.complexity * 2)) % scale.length]
  }

  private pickTexture(step: number) {
    const scale = this.scale()
    return scale[(this.sparkPattern[(step + 2) % this.sparkPattern.length] + 2) % scale.length]
  }

  private applyVoiceCharacter() {
    if (this.genre === 'classical') {
      this.masterFilter.frequency.value = 1900
      this.delay.feedback.value = 0.16
      this.widener.width.value = 0.42
    } else if (this.genre === 'jazz') {
      this.masterFilter.frequency.value = 2400
      this.delay.feedback.value = 0.22
      this.widener.width.value = 0.34
    } else {
      this.masterFilter.frequency.value = 3000
      this.delay.feedback.value = 0.28
      this.widener.width.value = 0.6
    }
  }

  setGenre(genre: GenreMode) {
    this.genre = genre
    this.applyVoiceCharacter()
  }

  setSeed(seed: string) {
    this.seed = seed
    this.random = createSeededRandom(seed)
    this.seedProfile = {
      density: this.random(),
      complexity: this.random(),
      swing: this.random() * 0.18,
      openness: this.random(),
      sparkle: this.random(),
      noise: this.random(),
      glitch: this.random(),
    }
    this.progression = Array.from({ length: 8 }, () => Math.floor(this.random() * 7))
    this.bassPattern = Array.from({ length: 8 }, () => Math.floor(this.random() * 8))
    this.melodyPattern = Array.from({ length: 8 }, () => Math.floor(this.random() * 8) + 1)
    this.sparkPattern = Array.from({ length: 8 }, () => Math.floor(this.random() * 8))
    Tone.Transport.swing = this.seedProfile.swing
  }

  setMode(mode: EngineMode, fade = 1.2) {
    if (this.disposed) return
    this.mode = mode
    this.idleBus.gain.rampTo(mode === 'idle' ? 0.58 : 0, fade)
    this.experienceBus.gain.rampTo(mode === 'experience' ? 0.82 : 0, fade)
  }

  async start() {
    if (this.disposed) return
    await Tone.start()
    this.applyVoiceCharacter()
    if (!this.started) {
      this.loops.forEach((loop) => loop.start(0))
      Tone.Transport.start('+0.01')
      this.started = true
    }
  }

  stop() {
    if (this.disposed) return
    Tone.Transport.stop()
    this.started = false
  }

  update(metrics: MotionMetrics) {
    if (this.disposed) return
    const mapped = mapMetricsToMusicState(this.genre, metrics, this.seedProfile)
    this.currentLayers = mapped.layers
    Tone.Transport.bpm.rampTo(mapped.bpm, 0.16)
    this.master.gain.rampTo(mapped.volume, 0.14)
    this.masterFilter.frequency.rampTo(mapped.filterCutoff, 0.18)
    this.reverb.wet.rampTo(mapped.reverbMix, 0.18)
    this.delay.wet.rampTo(mapped.delayMix, 0.14)
    this.delay.feedback.rampTo(0.16 + mapped.delayMix * 0.8, 0.14)
    this.widener.width.rampTo(mapped.stereoWidth, 0.18)
    this.saturation.distortion = mapped.drive

    if (metrics.detected && metrics.motionEnergy > 0.05) {
      this.setMode('experience', 0.9)
    } else {
      this.setMode('idle', 1.2)
    }

    if (metrics.motionEnergy > 0.82 && this.hasLayer('Reverse FX')) {
      this.reverseFx.triggerAttackRelease('8n', Tone.now() + 0.02, 0.09)
    }
    if (metrics.dominantMovement === 'legs' && this.hasLayer('Sub Boom')) {
      this.kick.triggerAttackRelease('C0', '8n', Tone.now() + 0.02, 0.85)
    }
    if (metrics.dominantMovement === 'arms' && this.hasLayer('Delay FX')) {
      this.perc.triggerAttackRelease('32n', Tone.now() + 0.01, 0.12)
    }

    this.triggerMotionDrums(metrics)
  }

  private triggerMotionDrums(metrics: MotionMetrics) {
    if (!metrics.detected || this.mode !== 'experience') return

    const now = Tone.now()
    const energyBoost = 0.08 + metrics.motionEnergy * 0.22

    if (metrics.beatPulse && metrics.legEnergy > 0.22 && now - this.lastKickTriggerAt > 0.22) {
      this.kick.triggerAttackRelease('C1', '16n', now, Math.min(0.95, 0.38 + metrics.legEnergy * 0.42 + energyBoost))
      this.lastKickTriggerAt = now
    }

    if (metrics.beatPulse && metrics.armEnergy > 0.24 && now - this.lastSnareTriggerAt > 0.18) {
      this.snare.triggerAttackRelease('32n', now, Math.min(0.4, 0.12 + metrics.armEnergy * 0.2))
      this.lastSnareTriggerAt = now
    }

    if (metrics.armEnergy > 0.14 && metrics.movementChaos > 0.18 && now - this.lastHatTriggerAt > 0.1) {
      this.hat.triggerAttackRelease('64n', now, Math.min(0.22, 0.06 + metrics.armEnergy * 0.12))
      this.lastHatTriggerAt = now
    }

    if (metrics.torsoEnergy > 0.16 && metrics.rhythmStability > 0.32 && now - this.lastPercTriggerAt > 0.16) {
      this.perc.triggerAttackRelease('64n', now, Math.min(0.18, 0.05 + metrics.torsoEnergy * 0.08))
      this.lastPercTriggerAt = now
    }
  }

  updateIdleIntensity(level: number) {
    if (this.disposed) return
    const target = 0.18 + level * 0.18
    this.idleReverb.wet.rampTo(0.22 + level * 0.16, 0.4)
    this.masterFilter.frequency.rampTo(1400 + level * 1200, 0.5)
    this.idleBus.gain.rampTo(this.mode === 'idle' ? target : 0, 0.5)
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
      envelope: { attack: 0.05, decay: 0.2, sustain: 0.18, release: 0.6 },
    }).toDestination()
    const notes = SCALES[genre]
    const now = Tone.now() + 0.05
    synth.triggerAttackRelease([notes[0], notes[2], notes[4]], '8n', now, 0.14)
    synth.triggerAttackRelease(notes[6], '16n', now + 0.35, 0.12)
    synth.triggerAttackRelease([notes[1], notes[3], notes[5]], '4n', now + 0.75, 0.16)
    window.setTimeout(() => synth.dispose(), 2200)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.stop()
    this.loops.forEach((loop) => loop.dispose())
    this.loops = []
    this.idlePad.dispose()
    this.idleBass.dispose()
    this.idlePulse.dispose()
    this.idleNoise.dispose()
    this.pad.dispose()
    this.choir.dispose()
    this.arp.dispose()
    this.lead.dispose()
    this.bass.dispose()
    this.texture.dispose()
    this.reverseFx.dispose()
    this.kick.dispose()
    this.snare.dispose()
    this.hat.dispose()
    this.perc.dispose()
    this.idleReverb.dispose()
    this.reverb.dispose()
    this.delay.dispose()
    this.widener.dispose()
    this.compressor.dispose()
    this.saturation.dispose()
    this.masterFilter.dispose()
    this.idleBus.dispose()
    this.experienceBus.dispose()
    this.master.dispose()
    this.analyser.dispose()
  }
}
