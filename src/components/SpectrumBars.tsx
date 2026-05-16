interface SpectrumBarsProps {
  values: number[]
}

export function SpectrumBars({ values }: SpectrumBarsProps) {
  return (
    <div className="flex h-28 items-end gap-1 rounded-3xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-md">
      {values.map((value, index) => (
        <div
          key={`${index}-${value.toFixed(3)}`}
          className="w-full rounded-full bg-gradient-to-t from-sky-300/30 via-sky-200/70 to-white"
          style={{ height: `${Math.max(10, value * 100)}%` }}
        />
      ))}
    </div>
  )
}
