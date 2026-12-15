/**
 * The shipped state dot and ongoing loader, reproduced from
 * dsh-client-ui-primitives/src/client/StateDot.tsx with prefixed class names.
 * No DSH client package is imported at runtime.
 */

import React, { useRef } from 'react'
import type { CSSProperties } from 'react'
import type { StatusState } from '../../../shared/types.ts'
import { useOngoingLoaderClock } from './useOngoingLoaderClock.ts'

function OngoingLoader(props: { edge: number }): React.ReactNode {
  const root = useRef<HTMLSpanElement>(null)
  useOngoingLoaderClock(root)
  const spinnerStyle = {
    width: props.edge,
    height: props.edge,
    '--dsh-state-dot-stroke': `${props.edge / 12}px`,
    '--dsh-state-dot-inset': `${props.edge / 16}px`,
  } as CSSProperties
  return (
    <span ref={root} className="wvt-spinner" data-state="ongoing" style={spinnerStyle} aria-hidden="true">
      <span className="wvt-spinner-track" />
      <span className="wvt-spinner-rotor">
        <span className="wvt-spinner-clip" data-side="left"><span className="wvt-spinner-arc" /></span>
        <span className="wvt-spinner-clip" data-side="right"><span className="wvt-spinner-arc" /></span>
      </span>
    </span>
  )
}

/** Render a state dot; ongoing uses the 14px animated loader. */
export function StateDot(props: { state: StatusState; size?: number }): React.ReactNode {
  const state = props.state === 'done' || props.state === 'warning' || props.state === 'error' ? props.state : 'ongoing'
  const edge = props.size ?? (state === 'ongoing' ? 14 : 10)
  if (state === 'ongoing') return <OngoingLoader edge={edge} />
  return <span className="wvt-state-dot" data-state={state} style={{ width: edge, height: edge }} aria-hidden="true" />
}
