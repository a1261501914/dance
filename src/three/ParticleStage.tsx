import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { PoseLandmarkPoint } from '@/types/session'

interface ParticleStageProps {
  landmarks?: Partial<Record<string, PoseLandmarkPoint>>
  silhouette?: { x: number; y: number }[]
  idle?: boolean
  mode?: 'cloud' | 'outline' | 'silhouette'
  className?: string
}

const POINT_COUNT = 7200

function createIdlePose(time: number) {
  const poses = [
    {
      leftShoulder: { x: 0.41, y: 0.28, z: 0, visibility: 1 },
      rightShoulder: { x: 0.58, y: 0.27, z: 0, visibility: 1 },
      leftElbow: { x: 0.34, y: 0.41, z: 0, visibility: 1 },
      rightElbow: { x: 0.67, y: 0.37, z: 0, visibility: 1 },
      leftWrist: { x: 0.33, y: 0.55, z: 0, visibility: 1 },
      rightWrist: { x: 0.69, y: 0.48, z: 0, visibility: 1 },
      leftHip: { x: 0.46, y: 0.5, z: 0, visibility: 1 },
      rightHip: { x: 0.56, y: 0.49, z: 0, visibility: 1 },
      leftKnee: { x: 0.45, y: 0.7, z: 0, visibility: 1 },
      rightKnee: { x: 0.56, y: 0.68, z: 0, visibility: 1 },
      leftAnkle: { x: 0.45, y: 0.91, z: 0, visibility: 1 },
      rightAnkle: { x: 0.57, y: 0.88, z: 0, visibility: 1 },
    },
    {
      leftShoulder: { x: 0.39, y: 0.26, z: 0, visibility: 1 },
      rightShoulder: { x: 0.61, y: 0.29, z: 0, visibility: 1 },
      leftElbow: { x: 0.31, y: 0.35, z: 0, visibility: 1 },
      rightElbow: { x: 0.64, y: 0.43, z: 0, visibility: 1 },
      leftWrist: { x: 0.3, y: 0.25, z: 0, visibility: 1 },
      rightWrist: { x: 0.66, y: 0.56, z: 0, visibility: 1 },
      leftHip: { x: 0.45, y: 0.49, z: 0, visibility: 1 },
      rightHip: { x: 0.56, y: 0.52, z: 0, visibility: 1 },
      leftKnee: { x: 0.44, y: 0.68, z: 0, visibility: 1 },
      rightKnee: { x: 0.58, y: 0.72, z: 0, visibility: 1 },
      leftAnkle: { x: 0.43, y: 0.89, z: 0, visibility: 1 },
      rightAnkle: { x: 0.58, y: 0.94, z: 0, visibility: 1 },
    },
    {
      leftShoulder: { x: 0.43, y: 0.3, z: 0, visibility: 1 },
      rightShoulder: { x: 0.57, y: 0.25, z: 0, visibility: 1 },
      leftElbow: { x: 0.36, y: 0.44, z: 0, visibility: 1 },
      rightElbow: { x: 0.6, y: 0.34, z: 0, visibility: 1 },
      leftWrist: { x: 0.34, y: 0.59, z: 0, visibility: 1 },
      rightWrist: { x: 0.63, y: 0.22, z: 0, visibility: 1 },
      leftHip: { x: 0.45, y: 0.53, z: 0, visibility: 1 },
      rightHip: { x: 0.54, y: 0.48, z: 0, visibility: 1 },
      leftKnee: { x: 0.43, y: 0.74, z: 0, visibility: 1 },
      rightKnee: { x: 0.55, y: 0.68, z: 0, visibility: 1 },
      leftAnkle: { x: 0.41, y: 0.94, z: 0, visibility: 1 },
      rightAnkle: { x: 0.55, y: 0.88, z: 0, visibility: 1 },
    },
    {
      leftShoulder: { x: 0.42, y: 0.27, z: 0, visibility: 1 },
      rightShoulder: { x: 0.6, y: 0.29, z: 0, visibility: 1 },
      leftElbow: { x: 0.35, y: 0.4, z: 0, visibility: 1 },
      rightElbow: { x: 0.68, y: 0.41, z: 0, visibility: 1 },
      leftWrist: { x: 0.37, y: 0.18, z: 0, visibility: 1 },
      rightWrist: { x: 0.71, y: 0.54, z: 0, visibility: 1 },
      leftHip: { x: 0.46, y: 0.51, z: 0, visibility: 1 },
      rightHip: { x: 0.56, y: 0.51, z: 0, visibility: 1 },
      leftKnee: { x: 0.47, y: 0.7, z: 0, visibility: 1 },
      rightKnee: { x: 0.57, y: 0.73, z: 0, visibility: 1 },
      leftAnkle: { x: 0.48, y: 0.9, z: 0, visibility: 1 },
      rightAnkle: { x: 0.59, y: 0.95, z: 0, visibility: 1 },
    },
  ] as const

  const keys = Object.keys(poses[0]) as (keyof typeof poses[0])[]
  const travel = (time * 0.12) % poses.length
  const index = Math.floor(travel)
  const nextIndex = (index + 1) % poses.length
  const blend = (1 - Math.cos((travel - index) * Math.PI)) * 0.5
  const breath = Math.sin(time * 0.9) * 0.008
  const drift = Math.sin(time * 0.35) * 0.015
  const pose: Record<string, PoseLandmarkPoint> = {}

  keys.forEach((key) => {
    const current = poses[index][key]
    const next = poses[nextIndex][key]
    pose[key] = {
      x: THREE.MathUtils.lerp(current.x, next.x, blend) + drift * (key.includes('Wrist') ? 1.2 : 0.35),
      y: THREE.MathUtils.lerp(current.y, next.y, blend) + breath * (key.includes('Shoulder') || key.includes('Hip') ? 1 : 0.4),
      z: 0,
      visibility: 1,
    }
  })

  return pose as Partial<Record<string, PoseLandmarkPoint>>
}

function sampleSilhouette(points: { x: number; y: number }[]) {
  if (!points.length) return []
  const samples: { x: number; y: number; z: number; edge: number }[] = []

  for (let index = 0; index < points.length; index += 1) {
    const p = points[index]
    const z = (Math.random() - 0.5) * 0.06
    samples.push({
      x: p.x + (Math.random() - 0.5) * 0.0009,
      y: p.y + (Math.random() - 0.5) * 0.0009,
      z,
      edge: 0.22,
    })
  }

  samples.push(...samples.slice(0, 120))
  return samples
}

function sampleBody(
  landmarks: Partial<Record<string, PoseLandmarkPoint>>,
  mode: 'cloud' | 'outline' | 'silhouette',
  silhouette: { x: number; y: number }[] | undefined,
) {
  if (mode === 'silhouette' && silhouette?.length) {
    return sampleSilhouette(silhouette)
  }
  const ls = landmarks.leftShoulder
  const rs = landmarks.rightShoulder
  const le = landmarks.leftElbow
  const re = landmarks.rightElbow
  const lw = landmarks.leftWrist
  const rw = landmarks.rightWrist
  const lh = landmarks.leftHip
  const rh = landmarks.rightHip
  const lk = landmarks.leftKnee
  const rk = landmarks.rightKnee
  const la = landmarks.leftAnkle
  const ra = landmarks.rightAnkle
  if (!(ls && rs && lh && rh)) return []

  const samples: { x: number; y: number; z: number; edge: number }[] = []
  const shoulderWidth = Math.max(0.08, Math.abs(rs.x - ls.x))
  const hipWidth = Math.max(0.07, Math.abs(rh.x - lh.x))
  const headCenter = {
    x: (ls.x + rs.x) / 2,
    y: Math.min(ls.y, rs.y) - shoulderWidth * 0.6,
  }

  const pushEllipseFill = (cx: number, cy: number, rx: number, ry: number, count: number, edge = 0.2) => {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2
      const radius = Math.sqrt(Math.random())
      samples.push({
        x: cx + Math.cos(angle) * rx * radius,
        y: cy + Math.sin(angle) * ry * radius,
        z: (Math.random() - 0.5) * 0.2,
        edge,
      })
    }
  }

  const pushEllipseOutline = (cx: number, cy: number, rx: number, ry: number, count: number, edge = 0.28, thickness = 0.12) => {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2
      const shell = 1 - Math.pow(Math.random(), 2) * thickness
      samples.push({
        x: cx + Math.cos(angle) * rx * shell,
        y: cy + Math.sin(angle) * ry * shell,
        z: (Math.random() - 0.5) * 0.08,
        edge,
      })
    }
  }

  const pushCapsuleFill = (a: PoseLandmarkPoint, b: PoseLandmarkPoint, radius: number, count: number, edge = 0.45) => {
    for (let index = 0; index < count; index += 1) {
      const t = Math.random()
      const angle = Math.random() * Math.PI * 2
      const spread = Math.sqrt(Math.random()) * radius
      samples.push({
        x: THREE.MathUtils.lerp(a.x, b.x, t) + Math.cos(angle) * spread,
        y: THREE.MathUtils.lerp(a.y, b.y, t) + Math.sin(angle) * spread,
        z: (Math.random() - 0.5) * 0.26,
        edge,
      })
    }
  }

  const pushStroke = (a: PoseLandmarkPoint, b: PoseLandmarkPoint, thickness: number, count: number, edge = 0.28) => {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.max(0.0001, Math.hypot(dx, dy))
    const nx = -dy / len
    const ny = dx / len
    for (let index = 0; index < count; index += 1) {
      const t = Math.random()
      const spread = (Math.random() - 0.5) * thickness
      samples.push({
        x: THREE.MathUtils.lerp(a.x, b.x, t) + nx * spread,
        y: THREE.MathUtils.lerp(a.y, b.y, t) + ny * spread,
        z: (Math.random() - 0.5) * 0.06,
        edge,
      })
    }
  }

  const pushDust = (a: PoseLandmarkPoint, b: PoseLandmarkPoint, thickness: number, count: number, edge = 0.92) => {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.max(0.0001, Math.hypot(dx, dy))
    const nx = -dy / len
    const ny = dx / len
    for (let index = 0; index < count; index += 1) {
      const t = Math.random()
      const spread = thickness * (0.75 + Math.random() * 1.2)
      const wobble = (Math.random() - 0.5) * spread
      samples.push({
        x: THREE.MathUtils.lerp(a.x, b.x, t) + nx * wobble,
        y: THREE.MathUtils.lerp(a.y, b.y, t) + ny * wobble,
        z: (Math.random() - 0.5) * 0.2,
        edge,
      })
    }
  }

  if (mode === 'outline') {
    const torsoCenter = { x: (ls.x + rs.x + lh.x + rh.x) / 4, y: (ls.y + lh.y) / 2, z: 0, visibility: 1 }
    const torsoRx = Math.max(shoulderWidth, hipWidth) * 0.65
    const torsoRy = Math.max(0.12, (Math.max(lh.y, rh.y) - Math.min(ls.y, rs.y)) * 0.62)
    const limbThickness = shoulderWidth * 0.18
    const legThickness = hipWidth * 0.2

    pushEllipseOutline(torsoCenter.x, torsoCenter.y, torsoRx, torsoRy, 2800, 0.26, 0.1)
    pushEllipseOutline(headCenter.x, headCenter.y, shoulderWidth * 0.44, shoulderWidth * 0.54, 1400, 0.28, 0.12)
    pushStroke(ls, rs, shoulderWidth * 0.2, 720, 0.26)
    pushStroke(lh, rh, hipWidth * 0.24, 620, 0.28)
    pushStroke({ ...torsoCenter, y: torsoCenter.y - torsoRy * 0.72 }, { ...torsoCenter, y: torsoCenter.y + torsoRy * 0.72 }, shoulderWidth * 0.08, 460, 0.3)

    if (le) pushStroke(ls, le, limbThickness, 760, 0.28)
    if (lw && le) pushStroke(le, lw, limbThickness * 0.85, 720, 0.3)
    if (re) pushStroke(rs, re, limbThickness, 760, 0.28)
    if (rw && re) pushStroke(re, rw, limbThickness * 0.85, 720, 0.3)

    if (lk) pushStroke(lh, lk, legThickness, 880, 0.28)
    if (rk) pushStroke(rh, rk, legThickness, 880, 0.28)
    if (la && lk) pushStroke(lk, la, legThickness * 0.85, 920, 0.3)
    if (ra && rk) pushStroke(rk, ra, legThickness * 0.85, 920, 0.3)

    pushDust(ls, rs, shoulderWidth * 0.25, 180)
    if (le) pushDust(ls, le, limbThickness * 1.6, 140)
    if (lw && le) pushDust(le, lw, limbThickness * 1.5, 140)
    if (re) pushDust(rs, re, limbThickness * 1.6, 140)
    if (rw && re) pushDust(re, rw, limbThickness * 1.5, 140)
    if (lk) pushDust(lh, lk, legThickness * 1.7, 160)
    if (rk) pushDust(rh, rk, legThickness * 1.7, 160)
    if (la && lk) pushDust(lk, la, legThickness * 1.6, 160)
    if (ra && rk) pushDust(rk, ra, legThickness * 1.6, 160)
  } else {
    pushEllipseFill((ls.x + rs.x) / 2, (ls.y + lh.y) / 2, shoulderWidth * 0.6, (lh.y - ls.y) * 0.62, 2200, 0.18)
    pushEllipseFill(headCenter.x, headCenter.y, shoulderWidth * 0.42, shoulderWidth * 0.52, 900, 0.36)
    pushCapsuleFill(ls, rs, shoulderWidth * 0.12, 700, 0.34)
    pushCapsuleFill(lh, rh, hipWidth * 0.16, 650, 0.28)
    if (le) pushCapsuleFill(ls, le, shoulderWidth * 0.1, 700, 0.44)
    if (lw && le) pushCapsuleFill(le, lw, shoulderWidth * 0.08, 650, 0.58)
    if (re) pushCapsuleFill(rs, re, shoulderWidth * 0.1, 700, 0.44)
    if (rw && re) pushCapsuleFill(re, rw, shoulderWidth * 0.08, 650, 0.58)
    if (lk) pushCapsuleFill(lh, lk, hipWidth * 0.11, 850, 0.38)
    if (rk) pushCapsuleFill(rh, rk, hipWidth * 0.11, 850, 0.38)
    if (la && lk) pushCapsuleFill(lk, la, hipWidth * 0.09, 900, 0.44)
    if (ra && rk) pushCapsuleFill(rk, ra, hipWidth * 0.09, 900, 0.44)
  }
  samples.push(...samples.slice(0, 200))
  return samples
}

export function ParticleStage({ landmarks, silhouette, idle = false, mode = 'cloud', className }: ParticleStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const latestLandmarks = useRef(landmarks)
  latestLandmarks.current = landmarks
  const latestSilhouette = useRef(silhouette)
  latestSilhouette.current = silhouette

  const idlePose = useMemo(() => createIdlePose(0), [])

  useEffect(() => {
    if (!containerRef.current) return
    const container = containerRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true })
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, container.clientWidth / Math.max(container.clientHeight, 1), 0.1, 100)
    camera.position.z = 9
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    container.appendChild(renderer.domElement)

    const positions = new Float32Array(POINT_COUNT * 3)
    const seeds = new Float32Array(POINT_COUNT)
    const edges = new Float32Array(POINT_COUNT)
    for (let index = 0; index < POINT_COUNT; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 4
      positions[index * 3 + 1] = (Math.random() - 0.5) * 6
      positions[index * 3 + 2] = (Math.random() - 0.5) * 1.5
      seeds[index] = Math.random()
      edges[index] = Math.random()
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1))
    geometry.setAttribute('edgeMix', new THREE.BufferAttribute(edges, 1))
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSizeMul: { value: 1 }, uAlphaMul: { value: 1 }, uPulseMix: { value: 1 } },
      vertexShader: `
        attribute float seed;
        attribute float edgeMix;
        uniform float uTime;
        uniform float uSizeMul;
        uniform float uPulseMix;
        varying float vEdge;
        varying float vAlpha;
        void main() {
          vec3 pos = position;
          float pulseRaw = sin(uTime * 1.8 + seed * 16.0) * 0.5 + 0.5;
          float pulse = mix(0.5, pulseRaw, uPulseMix);
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = (1.8 + pulse * 1.4 + edgeMix * 0.5) * (300.0 / -mvPosition.z) * uSizeMul;
          vEdge = edgeMix;
          vAlpha = 0.12 + (1.0 - edgeMix) * 0.1 + pulse * 0.05;
        }
      `,
      fragmentShader: `
        varying float vEdge;
        varying float vAlpha;
        uniform float uAlphaMul;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float body = smoothstep(0.5, 0.06, d);
          float core = smoothstep(0.18, 0.0, d);
          vec3 color = mix(vec3(0.74, 0.88, 1.0), vec3(1.0), core + (1.0 - vEdge) * 0.15);
          gl_FragColor = vec4(color, body * vAlpha * uAlphaMul);
        }
      `,
    })
    const points = new THREE.Points(geometry, material)
    scene.add(points)

    let frame = 0
    let raf = 0
    const render = () => {
      frame += 1
      const time = frame / 60
      material.uniforms.uTime.value = time
      material.uniforms.uSizeMul.value = mode === 'silhouette' ? 0.52 : mode === 'outline' ? 0.8 : 1
      material.uniforms.uAlphaMul.value = mode === 'silhouette' ? 0.92 : 1
      material.uniforms.uPulseMix.value = mode === 'silhouette' ? 0.12 : 1
      const pose = idle || !latestLandmarks.current || !Object.keys(latestLandmarks.current).length ? createIdlePose(time) : { ...idlePose, ...latestLandmarks.current }
      const body = sampleBody(pose, mode, latestSilhouette.current)
      const buffer = geometry.getAttribute('position') as THREE.BufferAttribute
      const edgeBuffer = geometry.getAttribute('edgeMix') as THREE.BufferAttribute
      const driftThreshold = mode === 'outline' ? 0.86 : mode === 'silhouette' ? 0.9 : 0.55
      const noiseScale = mode === 'silhouette' ? 0.00075 : 0.002
      for (let index = 0; index < POINT_COUNT; index += 1) {
        const target = body[index % body.length] ?? { x: 0.5, y: 0.5, z: 0, edge: 1 }
        const base = index * 3
        const tx = (target.x - 0.5) * 9
        const ty = (0.5 - target.y) * 12
        const tz = target.z * 4 + (seeds[index] - 0.5) * (target.edge > 0.5 ? 0.8 : 1.6)
        positions[base] += (tx - positions[base]) * 0.1 + Math.sin(time + seeds[index] * 10) * noiseScale
        positions[base + 1] += (ty - positions[base + 1]) * 0.1 + Math.cos(time * 0.9 + seeds[index] * 14) * noiseScale
        positions[base + 2] += (tz - positions[base + 2]) * 0.08
        if (target.edge > driftThreshold && !idle) {
          positions[base] += (seeds[index] - 0.5) * 0.02
          positions[base + 1] += Math.sin(time * 2 + seeds[index] * 8) * 0.018
        }
        edgeBuffer.array[index] = target.edge
      }
      buffer.needsUpdate = true
      edgeBuffer.needsUpdate = true
      points.rotation.y = Math.sin(time * 0.4) * 0.12
      renderer.render(scene, camera)
      raf = requestAnimationFrame(render)
    }

    render()

    const onResize = () => {
      camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1)
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
      geometry.dispose()
      material.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [idle, idlePose, mode])

  return <div ref={containerRef} className={className ?? 'h-full w-full'} />
}
