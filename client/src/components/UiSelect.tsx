import { useEffect, useRef, useState } from 'react'

export interface UiSelectOption {
  value: string
  label: string
}

interface UiSelectProps {
  id?: string
  dark: boolean
  value: string
  options: UiSelectOption[]
  onChange: (value: string) => void
  placeholder: string
  disabled?: boolean
  ariaLabel?: string
}

function ChevronDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6"/>
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5"/>
    </svg>
  )
}

/**
 * Desplegable propio (sin <select> nativo): el menú nativo lo posiciona el
 * navegador y en ventanas pequeñas el clic de apertura puede atravesar y
 * elegir una opción al azar. Aquí la apertura es un clic normal y el menú
 * se monta después, así que no hay selección accidental.
 */
export default function UiSelect({ id, dark, value, options, onChange, placeholder, disabled = false, ariaLabel }: UiSelectProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)

  const accent = dark ? '#D4A017' : '#A07810'
  const triggerStyle: React.CSSProperties = {
    backgroundColor: dark ? '#12121A' : '#F5F0E8',
    borderColor: dark ? '#252535' : '#D4CABF',
    color: dark ? '#E8E6E0' : '#1A1814',
  }
  const placeholderColor = dark ? '#7A776E' : '#8A8478'
  const menuStyle: React.CSSProperties = {
    backgroundColor: dark ? '#12121A' : '#EDE8DF',
    borderColor: dark ? '#252535' : '#D4CABF',
  }
  const hoverBg = dark ? '#1C1C28' : '#E2DBD0'

  const selectedIndex = options.findIndex(option => option.value === value)
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    menuRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  function openMenu() {
    if (disabled || options.length === 0) return
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }

  function selectOption(index: number) {
    const option = options[index]
    if (!option) return
    onChange(option.value)
    setOpen(false)
    buttonRef.current?.focus()
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (disabled) return
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        openMenu()
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex(i => (options.length ? (i + 1) % options.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(i => (options.length ? (i - 1 + options.length) % options.length : 0))
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectOption(activeIndex)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        id={id}
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${dark ? 'focus-visible:ring-[#D4A017]' : 'focus-visible:ring-[#A07810]'}`}
        style={triggerStyle}
      >
        <span className="min-w-0 flex-1 truncate" style={selectedOption ? undefined : { color: placeholderColor }}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} style={{ color: placeholderColor }}>
          <ChevronDownIcon />
        </span>
      </button>

      {open && options.length > 0 && (
        <ul
          ref={menuRef}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-64 overflow-y-auto rounded-lg border p-1 shadow-xl"
          style={menuStyle}
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex
            const isActive = index === activeIndex
            return (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-active={isActive}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(index)}
                  className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors"
                  style={{
                    backgroundColor: isActive ? hoverBg : 'transparent',
                    color: isSelected ? accent : triggerStyle.color,
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected && <span className="shrink-0"><CheckIcon /></span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
