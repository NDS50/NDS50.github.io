import { useId } from 'react'

type Props = {
  label: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
}

export function Range({ label, value, onChange, min = 0, max = 100, step = 1, unit = '%' }: Props) {
  const id = useId()
  return (
    <div className="range">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{value}{unit}</output>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        aria-valuetext={`${value}${unit}`}
        onChange={(e) => onChange(+e.target.value)}
      />
    </div>
  )
}
