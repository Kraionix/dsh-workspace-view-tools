/** Stock-shaped settings dropdown for a fixed option set. */

import React, { useEffect, useRef, useState } from 'react'
import { ChevronDownIcon } from '../icons.tsx'
import { MenuCard } from '../popovers/MenuCard.tsx'
import { MenuCheckGlyph } from '../popovers/MenuCheckGlyph.tsx'

export interface SelectOption<T extends string> {
  readonly value: T
  readonly label: string
}

export interface SelectButtonProps<T extends string> {
  readonly value: T
  readonly options: readonly SelectOption<T>[]
  readonly label: string
  readonly describedBy?: string
  readonly disabled?: boolean
  readonly draggable?: boolean
  readonly onChange: (value: T) => void
}

interface OptionListProps<T extends string> {
  readonly value: T
  readonly options: readonly SelectOption<T>[]
  readonly onChoose: (value: T) => void
}

function OptionList<T extends string>(props: OptionListProps<T>): React.ReactNode {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const selected = list.current?.querySelector<HTMLElement>('[aria-checked="true"]')
      ?? list.current?.querySelector<HTMLElement>('[role="menuitemradio"]')
    selected?.focus()
  }, [])
  return (
    <div
      ref={list}
      className="wvt-tag-list"
      onKeyDown={event => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
        const options = [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
        if (options.length === 0) return
        event.preventDefault()
        const current = options.indexOf(document.activeElement as HTMLElement)
        const next = event.key === 'Home' ? 0
          : event.key === 'End' ? options.length - 1
            : event.key === 'ArrowDown' ? Math.min(options.length - 1, current + 1)
              : Math.max(0, current - 1)
        options[next]?.focus()
      }}
    >
      {props.options.map(option => (
        <button
          key={option.value}
          type="button"
          role="menuitemradio"
          aria-checked={props.value === option.value}
          className="wvt-tag-option wvt-select-option"
          onClick={() => props.onChoose(option.value)}
        >
          <span className="wvt-tag-option-label">{option.label}</span>
          {props.value === option.value ? <MenuCheckGlyph /> : null}
        </button>
      ))}
    </div>
  )
}

export function SelectButton<T extends string>(props: SelectButtonProps<T>): React.ReactNode {
  const { value, options, label, disabled = false, onChange } = props
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const selected = options.find(option => option.value === value) ?? options[0]
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="wvt-select-trigger"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-describedby={props.describedBy}
        disabled={disabled}
        onClick={() => { setOpen(current => !current) }}
      >
        <span className="wvt-select-value">{selected?.label ?? value}</span>
        <span className={'wvt-select-chevron' + (open ? ' is-open' : '')} aria-hidden="true"><ChevronDownIcon /></span>
      </button>
      {open && trigger.current !== null
        ? (
            <MenuCard
              anchor={trigger.current}
              placement="below-end"
              gap={4}
              role="menu"
              ariaLabel={label}
              className="wvt-popover-select"
              draggable={props.draggable !== false}
              onClose={() => { setOpen(false) }}
            >
              <OptionList
                value={value}
                options={options}
                onChoose={next => {
                  setOpen(false)
                  if (next !== value) onChange(next)
                }}
              />
            </MenuCard>
          )
        : null}
    </>
  )
}
