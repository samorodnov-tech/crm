import type { InputHTMLAttributes, ReactNode } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  children?: ReactNode // для select или textarea вместо input
}

/** Подпись над полем ввода. Если передан children — рисуем его вместо input */
export function Field({ label, children, className = '', ...input }: Props) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-medium">{label}</span>
      {children ?? (
        <input
          {...input}
          className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 disabled:bg-paper"
        />
      )}
    </label>
  )
}

export const controlClass = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2'
