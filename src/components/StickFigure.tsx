import { useMemo } from 'react'
import type { PoseLandmarkPoint } from '@/types/session'

interface StickFigureProps {
  landmarks?: Partial<Record<string, PoseLandmarkPoint>>
  idle?: boolean
  className?: string
}

const IDLE_POSE: Partial<Record<string, PoseLandmarkPoint>> = {
  leftShoulder: { x: 0.42, y: 0.28, z: 0, visibility: 1 },
  rightShoulder: { x: 0.58, y: 0.28, z: 0, visibility: 1 },
  leftElbow: { x: 0.36, y: 0.42, z: 0, visibility: 1 },
  rightElbow: { x: 0.64, y: 0.42, z: 0, visibility: 1 },
  leftWrist: { x: 0.34, y: 0.58, z: 0, visibility: 1 },
  rightWrist: { x: 0.66, y: 0.58, z: 0, visibility: 1 },
  leftHip: { x: 0.46, y: 0.55, z: 0, visibility: 1 },
  rightHip: { x: 0.54, y: 0.55, z: 0, visibility: 1 },
  leftKnee: { x: 0.45, y: 0.74, z: 0, visibility: 1 },
  rightKnee: { x: 0.55, y: 0.74, z: 0, visibility: 1 },
  leftAnkle: { x: 0.44, y: 0.93, z: 0, visibility: 1 },
  rightAnkle: { x: 0.56, y: 0.93, z: 0, visibility: 1 },
}

const BONES: Array<[string, string]> = [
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

export function StickFigure({ landmarks, idle = false, className }: StickFigureProps) {
  const pose = !landmarks || !Object.keys(landmarks).length ? IDLE_POSE : landmarks

  const { bones, joints, head, spine } = useMemo(() => {
    const leftShoulder = pose.leftShoulder
    const rightShoulder = pose.rightShoulder
    const leftHip = pose.leftHip
    const rightHip = pose.rightHip

    const nextBones = BONES.flatMap(([fromKey, toKey]) => {
      const from = pose[fromKey]
      const to = pose[toKey]
      if (!from || !to) return []
      return [{ from: toViewPoint(from), to: toViewPoint(to) }]
    })

    const nextJoints = Object.values(pose)
      .filter((point): point is PoseLandmarkPoint => Boolean(point))
      .map((point, index) => ({ id: `${index}-${point.x}-${point.y}`, ...toViewPoint(point) }))

    const nextHead =
      leftShoulder && rightShoulder
        ? {
            cx: ((leftShoulder.x + rightShoulder.x) * 0.5) * 100,
            cy: (Math.min(leftShoulder.y, rightShoulder.y) - Math.abs(rightShoulder.x - leftShoulder.x) * 0.7) * 140,
            r: Math.max(5.4, Math.abs(rightShoulder.x - leftShoulder.x) * 22),
          }
        : null

    const nextSpine =
      leftShoulder && rightShoulder && leftHip && rightHip
        ? {
            from: toViewPoint({
              x: (leftShoulder.x + rightShoulder.x) * 0.5,
              y: (leftShoulder.y + rightShoulder.y) * 0.5,
            }),
            to: toViewPoint({
              x: (leftHip.x + rightHip.x) * 0.5,
              y: (leftHip.y + rightHip.y) * 0.5,
            }),
          }
        : null

    return {
      bones: nextBones,
      joints: nextJoints,
      head: nextHead,
      spine: nextSpine,
    }
  }, [pose])

  return (
    <div className={className ?? 'relative h-full w-full'}>
      <div className="absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_top,rgba(130,205,255,0.14),transparent_36%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))]" />
      <svg viewBox="0 0 100 140" className="relative h-full w-full" preserveAspectRatio="xMidYMid meet" aria-label="Stick figure joint visualization">
        <defs>
          <filter id="stick-figure-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.1" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g filter="url(#stick-figure-glow)" className={idle ? 'animate-pulse' : undefined}>
          {head ? <circle cx={head.cx} cy={head.cy} r={head.r} fill="none" stroke="rgba(232,247,255,0.96)" strokeWidth="1.8" /> : null}
          {spine ? <line x1={spine.from.x} y1={spine.from.y} x2={spine.to.x} y2={spine.to.y} stroke="rgba(232,247,255,0.96)" strokeWidth="1.8" strokeLinecap="round" /> : null}
          {bones.map((bone) => (
            <line
              key={`${bone.from.x}-${bone.from.y}-${bone.to.x}-${bone.to.y}`}
              x1={bone.from.x}
              y1={bone.from.y}
              x2={bone.to.x}
              y2={bone.to.y}
              stroke="rgba(214,240,255,0.96)"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          ))}
          {joints.map((joint) => (
            <circle key={joint.id} cx={joint.x} cy={joint.y} r={1.65} fill="rgba(255,255,255,0.98)" />
          ))}
        </g>
      </svg>
    </div>
  )
}
