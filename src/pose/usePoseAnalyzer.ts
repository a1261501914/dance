import { useEffect, useMemo, useRef, useState } from 'react'
import { Pose } from '@mediapipe/pose'
import type { MotionMetrics, PoseLandmarkPoint } from '@/types/session'

const POINTS = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const

const DEFAULT_METRICS: MotionMetrics = {
  motionEnergy: 0,
  movementAmplitude: 0,
  rhythmStability: 0,
  dominantMovement: 'balanced',
  bpm: 72,
  activeLayers: ['Ambient'],
  movementChaos: 0,
  detected: false,
}

type LandmarkMap = Partial<Record<keyof typeof POINTS, PoseLandmarkPoint>>

export function usePoseAnalyzer(enabled: boolean) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [metrics, setMetrics] = useState<MotionMetrics>(DEFAULT_METRICS)
  const [landmarks, setLandmarks] = useState<LandmarkMap>({})
  const [permissionError, setPermissionError] = useState('')
  const streamRef = useRef<MediaStream | null>(null)
  const prevRef = useRef<LandmarkMap>({})
  const rhythmPeaksRef = useRef<number[]>([])
  const rafRef = useRef<number>(0)
  const poseRef = useRef<Pose | null>(null)

  const teardown = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    poseRef.current?.close()
    poseRef.current = null
  }

  useEffect(() => {
    if (!enabled || !videoRef.current) {
      return () => teardown()
    }

    let mounted = true
    const video = videoRef.current

    const buildMetrics = (nextLandmarks: LandmarkMap) => {
      const trackedKeys = Object.keys(POINTS) as (keyof typeof POINTS)[]
      let speedSum = 0
      let armEnergy = 0
      let torsoEnergy = 0
      let legEnergy = 0
      let minX = 1
      let minY = 1
      let maxX = 0
      let maxY = 0

      trackedKeys.forEach((key) => {
        const current = nextLandmarks[key]
        const previous = prevRef.current[key]
        if (!current) {
          return
        }
        minX = Math.min(minX, current.x)
        minY = Math.min(minY, current.y)
        maxX = Math.max(maxX, current.x)
        maxY = Math.max(maxY, current.y)

        const speed = previous ? Math.hypot(current.x - previous.x, current.y - previous.y) : 0
        speedSum += speed
        if (key.includes('Wrist') || key.includes('Elbow')) armEnergy += speed
        else if (key.includes('Hip') || key.includes('Shoulder')) torsoEnergy += speed
        else legEnergy += speed
      })

      const pointCount = Object.keys(nextLandmarks).length || 1
      const energy = Math.min(1, speedSum / (pointCount * 0.045))
      const amplitude = Math.min(1, ((maxX - minX) + (maxY - minY)) * 0.6)
      const chaos = Math.min(1, Math.abs(armEnergy - legEnergy) + Math.abs(torsoEnergy - armEnergy))
      const now = performance.now()

      if (energy > 0.45) {
        const peaks = rhythmPeaksRef.current
        if (!peaks.length || now - peaks[peaks.length - 1] > 260) {
          peaks.push(now)
          if (peaks.length > 6) peaks.shift()
        }
      }

      let rhythmStability = 0.35
      if (rhythmPeaksRef.current.length >= 3) {
        const diffs = rhythmPeaksRef.current.slice(1).map((value, index) => value - rhythmPeaksRef.current[index])
        const avg = diffs.reduce((sum, value) => sum + value, 0) / diffs.length
        const variance = diffs.reduce((sum, value) => sum + (value - avg) ** 2, 0) / diffs.length
        rhythmStability = Math.max(0, 1 - variance / 80000)
      }

      const dominantMovement =
        armEnergy > torsoEnergy && armEnergy > legEnergy
          ? 'arms'
          : legEnergy > armEnergy && legEnergy > torsoEnergy
            ? 'legs'
            : torsoEnergy > armEnergy && torsoEnergy > legEnergy
              ? 'torso'
              : 'balanced'

      const nextMetrics: MotionMetrics = {
        motionEnergy: energy,
        movementAmplitude: amplitude,
        rhythmStability,
        dominantMovement,
        bpm: Math.round(72 + energy * 68),
        activeLayers: energy < 0.12 ? ['Ambient'] : energy < 0.3 ? ['Ambient', 'Groove'] : ['Ambient', 'Groove', 'Lead'],
        movementChaos: Math.min(1, chaos),
        detected: pointCount >= 6,
      }

      prevRef.current = nextLandmarks
      setLandmarks(nextLandmarks)
      setMetrics(nextMetrics)
    }

    const pose = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    })
    pose.setOptions({
      modelComplexity: 1,
      selfieMode: true,
      smoothLandmarks: true,
      enableSegmentation: false,
      minDetectionConfidence: 0.55,
      minTrackingConfidence: 0.55,
    })
    pose.onResults((results) => {
      if (!mounted) return
      const next: LandmarkMap = {}
      ;(Object.entries(POINTS) as [keyof typeof POINTS, number][]).forEach(([key, index]) => {
        const landmark = results.poseLandmarks?.[index]
        if (landmark && (landmark.visibility ?? 1) > 0.35) {
          next[key] = {
            x: landmark.x,
            y: landmark.y,
            z: landmark.z,
            visibility: landmark.visibility ?? 1,
          }
        }
      })
      if (Object.keys(next).length >= 6) buildMetrics(next)
      else {
        setMetrics(DEFAULT_METRICS)
        setLandmarks({})
      }
    })
    poseRef.current = pose

    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 } },
          audio: false,
        })
        streamRef.current = stream
        video.srcObject = stream
        await video.play()

        const tick = async () => {
          if (!mounted || !videoRef.current || video.readyState < 2) {
            rafRef.current = requestAnimationFrame(tick)
            return
          }
          await pose.send({ image: video })
          rafRef.current = requestAnimationFrame(tick)
        }
        tick()
      } catch (error) {
        setPermissionError(error instanceof Error ? error.message : '摄像头启动失败')
      }
    }

    init()

    return () => {
      mounted = false
      teardown()
    }
  }, [enabled])

  return useMemo(
    () => ({
      videoRef,
      landmarks,
      metrics,
      permissionError,
    }),
    [landmarks, metrics, permissionError],
  )
}
