/**
 * The shipped Switch, reproduced with a local class prefix.
 * Source: @deepseek-ai/dsh-client-ui-primitives 0.2.3-alpha.4
 *         src/client/Switch.tsx and Switch.module.css.
 */

import React from 'react'

export function Switch(props: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  title?: string
  className?: string
  autoFocus?: boolean
  describedBy?: string
}): React.ReactNode {
  const className = props.className === undefined ? 'wvt-switch' : 'wvt-switch ' + props.className
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label={props.label}
      aria-describedby={props.describedBy}
      title={props.title}
      disabled={props.disabled}
      autoFocus={props.autoFocus}
      className={className}
      onClick={() => { props.onChange(!props.checked) }}
    >
      <span className="wvt-switch-thumb" />
    </button>
  )
}
