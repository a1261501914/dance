import { useMemo } from 'react'
import type { PoseLandmarkPoint } from '@/types/session'

interface HumanOutlineProps {
  landmarks?: Partial<Record<string, PoseLandmarkPoint>>
  silhouette?: { x: number; y: number }[]
  idle?: boolean
  className?: string
}

const IDLE_POSE: Partial<Record<string, PoseLandmarkPoint>> = {
  leftShoulder: { x: 0.42, y: 0.28, z: 0, visibility: 1 },
  rightShoulder: { x: 0.58, y: 0.28, z: 0, visibility: 1 },
  leftElbow: { x: 0.36, y: 0.43, z: 0, visibility: 1 },
  rightElbow: { x: 0.64, y: 0.43, z: 0, visibility: 1 },
  leftWrist: { x: 0.34, y: 0.59, z: 0, visibility: 1 },
  rightWrist: { x: 0.66, y: 0.59, z: 0, visibility: 1 },
  leftHip: { x: 0.45, y: 0.54, z: 0, visibility: 1 },
  rightHip: { x: 0.55, y: 0.54, z: 0, visibility: 1 },
  leftKnee: { x: 0.44, y: 0.73, z: 0, visibility: 1 },
  rightKnee: { x: 0.56, y: 0.73, z: 0, visibility: 1 },
  leftAnkle: { x: 0.43, y: 0.92, z: 0, visibility: 1 },
  rightAnkle: { x: 0.57, y: 0.92, z: 0, visibility: 1 },
}

const SEGMENTS: Array<[string, string]> = [
  ['leftShoulder', 'rightShoulder'],
  ['leftShoulder', 'leftElbow'],
  ['leftElbow', 'leftWrist'],
  ['rightShoulder', 'rightElbow'],
  ['rightElbow', 'rightWrist'],
  ['leftShoulder', 'leftHip'],
  ['rightShoulder', 'rightHip'],
  ['leftHip', 'rightHip'],
  ['leftHip', 'leftKnee'],
  ['leftKnee', 'leftAnkle'],
  ['rightHip', 'rightKnee'],
  ['rightKnee', 'rightAnkle'],
]

function toViewPoint(point: { x: number; y: number }) {
  return {
    x: point.x * 100,
    y: point.y * 140,
  }
}

export function HumanOutline({ landmarks, silhouette, idle = false, className }: HumanOutlineProps) {
  const pose = !landmarks || !Object.keys(landmarks).length ? IDLE_POSE : landmarks

  const { segments, torso, head, pointCloud } = useMemo(() => {
    const activePose = pose
    const leftShoulder = activePose.leftShoulder
    const rightShoulder = activePose.rightShoulder
    const leftHip = activePose.leftHip
    const rightHip = activePose.rightHip

    const nextSegments = SEGMENTS.flatMap(([fromKey, toKey]) => {
      const from = activePose[fromKey]
      const to = activePose[toKey]
      if (!from || !to) return []
      return [{ from: toViewPoint(from), to: toViewPoint(to) }]
    })

    const nextTorso =
      leftShoulder && rightShoulder && rightHip && leftHip
        ? [leftShoulder, rightShoulder, rightHip, leftHip].map(toViewPoint).map((point) => `${point.x},${point.y}`).join(' ')
        : ''

    const nextHead =
      leftShoulder && rightShoulder
        ? {
            cx: ((leftShoulder.x + rightShoulder.x) * 0.5) * 100,
            cy: (Math.min(leftShoulder.y, rightShoulder.y) - Math.abs(rightShoulder.x - leftShoulder.x) * 0.62) * 140,
            rx: Math.max(4.8, Math.abs(rightShoulder.x - leftShoulder.x) * 24),
            ry: Math.max(6, Math.abs(rightShoulder.x - leftShoulder.x) * 30),
          }
        : null

    const nextPointCloud = (silhouette ?? []).slice(0, 1800).map((point, index) => {
      const mapped = toViewPoint(point)
      return {
        id: `${index}-${mapped.x.toFixed(2)}-${mapped.y.toFixed(2)}`,
        x: mapped.x,
        y: mapped.y,
      }
    })

    return {
      segments: nextSegments,
      torso: nextTorso,
      head: nextHead,
      pointCloud: nextPointCloud,
    }
  }, [pose, silhouette])

  return (
    <div className={className ?? 'relative h-full w-full'}>
      <div className="absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_top,rgba(176,226,255,0.16),transparent_46%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))]" />
      <svg viewBox="0 0 100 140" className="relative h-full w-full" preserveAspectRatio="xMidYMid meet" aria-label="Human outline visualization">
        <defs>
          <filter id="outline-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect x="0" y="0" width="100" height="140" fill="transparent" />

        {pointCloud.length ? (
          <g filter="url(#outline-glow)">
            {pointCloud.map((point) => (
              <circle key={point.id} cx={point.x} cy={point.y} r={0.55} fill="rgba(214,240,255,0.95)" />
            ))}
          </g>
        ) : (
          <g filter="url(#outline-glow)" className={idle ? 'animate-pulse' : undefined}>
            {head ? (
              <ellipse
                cx={head.cx}
                cy={head.cy}
                rx={head.rx}
                ry={head.ry}
                fill="rgba(148, 214, 255, 0.08)"
                stroke="rgba(220, 244, 255, 0.95)"
                strokeWidth="1.25"
              />
            ) : null}
            {torso ? (
              <polygon
                points={torso}
                fill="rgba(148, 214, 255, 0.08)"
                stroke="rgba(220, 244, 255, 0.92)"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
            ) : null}
            {segments.map((segment) => (
              <line
                key={`${segment.from.x}-${segment.from.y}-${segment.to.x}-${segment.to.y}`}
                x1={segment.from.x}
                y1={segment.from.y}
                x2={segment.to.x}
                y2={segment.to.y}
                stroke="rgba(220, 244, 255, 0.95)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            ))}
            {Object.values(pose).map((point, index) =>
              point ? <circle key={`${index}-${point.x}-${point.y}`} cx={point.x * 100} cy={point.y * 140} r={1.1} fill="rgba(255,255,255,0.92)" /> : null,
            )}
          </g>
        )}
      </svg>
    </div>
  )
}
