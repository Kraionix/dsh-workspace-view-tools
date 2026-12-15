/** Stock-shaped button: 36/28px heights, ghost/primary/outline/danger variants. */

import React, { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'md' | 'sm'
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(props, ref) {
  const { variant = 'ghost', size = 'md', icon, className, children, ...rest } = props
  const classes = ['wvt-btn', 'wvt-btn-' + variant, 'wvt-btn-' + size, className ?? ''].filter(Boolean).join(' ')
  return (
    <button ref={ref} type="button" className={classes} {...rest}>
      {icon !== undefined ? <span className="wvt-btn-icon">{icon}</span> : null}
      {children}
    </button>
  )
})
