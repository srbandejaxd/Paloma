import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { fetchBlocks, fetchPuzzlesForBlock, saveAttempt } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Block, Puzzle } from '../types'
import { useTimer } from '../hooks/useTimer'
import { formatTimerDisplay, formatTimeLong } from '../lib/time'
import PuzzleBoard from '../components/Board/PuzzleBoard'
import UiSelect from '../components/UiSelect'

type Phase = 'category' | 'select' | 'racing' | 'done'
type IconName = 'home' | 'cycles' | 'solo' | 'puzzles' | 'vision' | 'history' | 'ranking' | 'blind' | 'openings' | 'endings'
type CategoryIconName = 'crown' | 'target'

const CATEGORIES: { id: string; label: string; description: string; icon: CategoryIconName }[] = [
  { id: 'checkmate_patterns', label: 'Checkmate Patterns Manual', description: 'Domina los 34 patrones de mate esenciales', icon: 'crown' },
  { id: 'patterns_must_know', label: 'Los 100 patrones que debes saber', description: 'Conocer los 100 patrones tácticos esenciales ayuda a reconocer amenazas inmediatas y mejorar notablemente el rendimiento', icon: 'target' },
]

const NAV_ITEMS: { path: string; label: string; icon: IconName }[] = [
  { path: '/home', label: 'Home', icon: 'home' },
  { path: '/cycles', label: 'Ciclos', icon: 'cycles' },
  { path: '/solo', label: 'Solo', icon: 'solo' },
  { path: '/puzzles', label: 'Puzzles', icon: 'puzzles' },
  { path: '/vision', label: 'Visión', icon: 'vision' },
  { path: '/history', label: 'Historial', icon: 'history' },
  { path: '/leaderboard', label: 'Ranking', icon: 'ranking' },
  { path: '/blind', label: 'Ciego', icon: 'blind' },
  { path: '/openings', label: 'Aperturas', icon: 'openings' },
  { path: '/endings', label: 'Finales', icon: 'endings' },
]


interface FailedPuzzle {
  puzzleId: number
  idx: number
  orderInBlock: number
  errors: number
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  )
}

function Icon({ name, size = 15 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  } as const

  switch (name) {
    case 'home':
      return <svg {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/></svg>
    case 'cycles':
      return <svg {...common}><path d="M20 11a8.1 8.1 0 0 0-15.5-2M4 4v5h5"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2M20 20v-5h-5"/></svg>
    case 'openings':
      return <svg {...common}><circle cx="12" cy="5.5" r="2.5"/><path d="M10.3 9h3.4L15 15H9l1.3-6Z"/><path d="M8 15h8l1.2 3H6.8L8 15Z"/><path d="M5.5 21h13"/></svg>
    case 'endings':
      return <svg {...common}><path d="M4 18h16"/><path d="M5 8.5l3.2 2.7L12 4l3.8 7.2L19 8.5V17H5V8.5Z"/></svg>
    case 'solo':
      return <svg {...common}><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>
    case 'puzzles':
      return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
    case 'vision':
      return <svg {...common}><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>
    case 'blind':
      return <svg {...common}><path d="m3 3 18 18"/><path d="M10.6 6.2A11 11 0 0 1 12 6c6.5 0 10 6 10 6a17.7 17.7 0 0 1-3.2 3.8"/><path d="M6.6 6.6C3.6 8.4 2 12 2 12s3.5 6 10 6c1.5 0 2.8-.3 4-.8"/></svg>
    case 'history':
      return <svg {...common}><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
    case 'ranking':
      return <svg {...common}><path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 5H4v2a3 3 0 0 0 3 3"/><path d="M17 5h3v2a3 3 0 0 1-3 3"/></svg>
    default:
      return null
  }
}

function CategoryIcon({ name, size = 22 }: { name: CategoryIconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  } as const

  switch (name) {
    case 'crown':
      return <svg {...common}><path d="M4 8l4 3 4-7 4 7 4-3-2 11H6L4 8Z"/><path d="M6 21h12"/></svg>
    case 'target':
      return <svg {...common}><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
    default:
      return null
  }
}

function ArrowLeftIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5"/>
      <path d="m11 18-6-6 6-6"/>
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6"/>
    </svg>
  )
}

export default function Solo() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [phase, setPhase] = useState<Phase>('category')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [blocksLoaded, setBlocksLoaded] = useState(false)
  const [selectedBlock, setSelectedBlock] = useState<Block | null>(null)
  const [puzzles, setPuzzles] = useState<Puzzle[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [solved, setSolved] = useState(0)
  const [totalErrors, setTotalErrors] = useState(0)
  const [puzzleErrors, setPuzzleErrors] = useState(0)
  const [finalTime, setFinalTime] = useState(0)
  const [failedPuzzles, setFailedPuzzles] = useState<FailedPuzzle[]>([])
  const [dark, setDark] = useState(true)

  const puzzleTimesRef = useRef<{ puzzleId: number; orderInBlock: number; timeMs: number; errors: number }[]>([])
  const puzzleStartRef = useRef<number>(Date.now())
  const solvedRef = useRef(0)
  const totalErrorsRef = useRef(0)

  const { elapsed, reset: resetTimer } = useTimer(phase === 'racing')

  useEffect(() => { solvedRef.current = solved }, [solved])
  useEffect(() => { totalErrorsRef.current = totalErrors }, [totalErrors])

  useEffect(() => {
    const saved = localStorage.getItem('wp_theme')
    if (saved) setDark(saved === 'dark')
  }, [])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    localStorage.setItem('wp_theme', next ? 'dark' : 'light')
  }

  useEffect(() => {
    if (!user) { navigate('/'); return }
    fetchBlocks()
      .then(data => { setBlocks(data); setBlocksLoaded(true) })
      .catch(e => { console.error(e); setBlocksLoaded(true) })
  }, [user, navigate])

  const blocksForCategory = blocks.filter(b => b.category === selectedCategory)
  const subcategoriesForCategory = [...new Set(blocksForCategory.map(b => b.subcategory).filter(Boolean))] as string[]
  const hasSubcategories = subcategoriesForCategory.length > 0
  const blocksToShow = hasSubcategories
    ? blocksForCategory.filter(b => b.subcategory === selectedSubcategory)
    : blocksForCategory.filter(b => !b.subcategory)

  async function startSolo(block: Block) {
    setSelectedBlock(block)
    const fetched = await fetchPuzzlesForBlock(block.id)
    setPuzzles(fetched)
    setCurrentIdx(0)
    setSolved(0)
    setTotalErrors(0)
    setFailedPuzzles([])
    puzzleTimesRef.current = []
    puzzleStartRef.current = Date.now()
    solvedRef.current = 0
    totalErrorsRef.current = 0
    resetTimer()
    setPhase('racing')
  }

  const advancePuzzle = useCallback(async (timeMs: number, errors: number, skipped: boolean, idxOverride?: number) => {
    if (!selectedBlock) return
    const idx = idxOverride ?? currentIdx
    const puzzle = puzzles[idx]
    if (!puzzle) return

    puzzleTimesRef.current.push({ puzzleId: puzzle.id, orderInBlock: puzzle.orderInBlock, timeMs, errors })

    const newSolved = skipped ? solvedRef.current : solvedRef.current + 1
    const newErrors = totalErrorsRef.current + errors
    setSolved(newSolved)
    setTotalErrors(newErrors)
    setPuzzleErrors(0)

    const nextIdx = idx + 1
    if (nextIdx >= puzzles.length) {
      const total = elapsed
      setFinalTime(total)
      setPhase('done')
      try {
        await saveAttempt({
          blockId: selectedBlock.id,
          totalTimeMs: total,
          solved: newSolved,
          totalPuzzles: puzzles.length,
          errors: newErrors,
          puzzleTimes: puzzleTimesRef.current,
        })
      } catch (e) { console.error('Failed to save attempt', e) }
    } else {
      setCurrentIdx(nextIdx)
      puzzleStartRef.current = Date.now()
    }
  }, [currentIdx, puzzles, elapsed, selectedBlock])

  const handleSolved = useCallback((timeMs: number, errors: number) => advancePuzzle(timeMs, errors, false), [advancePuzzle])

  const handleSkip = useCallback((errors: number) => {
    const timeMs = Date.now() - puzzleStartRef.current
    const puzzle = puzzles[currentIdx]
    setFailedPuzzles(prev => [...prev, {
      puzzleId: puzzle?.id ?? 0,
      idx: currentIdx,
      orderInBlock: puzzle?.orderInBlock ?? currentIdx + 1,
      errors,
    }])
    advancePuzzle(timeMs, errors, true, currentIdx)
  }, [currentIdx, puzzles, advancePuzzle])

  const handleError = useCallback(() => setPuzzleErrors(prev => prev + 1), [])

  // THEME TOKENS
  const t = dark ? {
    bg: 'bg-[#0A0A0F]', bg2: 'bg-[#12121A]', bg3: 'bg-[#1C1C28]',
    border: 'border-[#252535]', borderLight: 'border-[#2A2A3A]',
    text: 'text-[#E8E6E0]', text2: 'text-[#B8B5AC]', text3: 'text-[#7A776E]',
    accentText: 'text-[#D4A017]', accentBg: 'bg-[#D4A017]', accentInk: 'text-[#0A0A0F]',
    inputBg: 'bg-[#12121A] border-[#252535] text-[#E8E6E0] placeholder:text-[#7A776E]',
    track: 'bg-[#252535]',
    hoverText: 'hover:text-[#E8E6E0]',
    hoverBg: 'hover:bg-[#12121A]',
    ring: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A017]',
    muted: '#7A776E',
    rule: '#252535',
  } : {
    bg: 'bg-[#F5F0E8]', bg2: 'bg-[#EDE8DF]', bg3: 'bg-[#E2DBD0]',
    border: 'border-[#D4CABF]', borderLight: 'border-[#D9D2C8]',
    text: 'text-[#1A1814]', text2: 'text-[#4A4640]', text3: 'text-[#8A8478]',
    accentText: 'text-[#A07810]', accentBg: 'bg-[#A07810]', accentInk: 'text-[#F5F0E8]',
    inputBg: 'bg-[#F5F0E8] border-[#D4CABF] text-[#1A1814] placeholder:text-[#8A8478]',
    track: 'bg-[#D4CABF]',
    hoverText: 'hover:text-[#1A1814]',
    hoverBg: 'hover:bg-[#EDE8DF]',
    ring: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A07810]',
    muted: '#8A8478',
    rule: '#D4CABF',
  }

  const accentColor = dark ? '#D4A017' : '#A07810'
  const primaryBtn = `inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold ${t.accentBg} ${t.accentInk} transition-opacity hover:opacity-90 disabled:opacity-50 ${t.ring}`
  const ghostBtn = `inline-flex items-center justify-center gap-2 rounded-lg border ${t.border} px-4 py-2.5 text-sm font-medium ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors disabled:opacity-50 ${t.ring}`
  const iconBtn = `inline-flex h-9 w-9 items-center justify-center rounded-lg border ${t.border} ${t.text3} ${t.hoverText} ${t.hoverBg} transition-colors disabled:opacity-50 ${t.ring}`

  function resetSolo() {
    setPhase('category')
    setSelectedCategory(null)
    setSelectedSubcategory(null)
    setSelectedBlock(null)
  }

  function categoryStats(categoryId: string) {
    const list = blocks.filter(b => b.category === categoryId)
    return { blocks: list.length, puzzles: list.reduce((sum, b) => sum + b.puzzleCount, 0) }
  }

  // NAVBAR
  function Nav() {
    return (
      <nav className={`sticky top-0 z-50 ${t.bg2} border-b ${t.border} backdrop-blur-xl transition-colors duration-300`}>
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accentColor }} />
              <span className={`font-display text-xl leading-none ${t.text}`}>Woodpecker</span>
              <span className={`hidden sm:inline font-mono text-[10px] ${t.text3}`}>panel de entrenamiento</span>
            </div>
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              title={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${t.bg3} ${t.border} ${t.text3} ${t.hoverText} ${t.ring}`}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
          <div className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV_ITEMS.map((item, idx) => {
              const isActive = location.pathname === item.path
              return (
                <div key={item.path} className="flex items-center shrink-0">
                  <button
                    onClick={() => {
                      if (item.path === '/solo') {
                        resetSolo()
                      } else {
                        navigate(item.path)
                      }
                    }}
                    className={`relative flex items-center gap-2 px-3.5 py-2 text-sm font-medium transition-colors ${t.ring} ${isActive ? t.text : `${t.text3} ${t.hoverText}`}`}
                  >
                    <Icon name={item.icon} size={15} />
                    <span className="whitespace-nowrap">{item.label}</span>
                    <span
                      className={`absolute bottom-0 left-2 right-2 h-0.5 rounded-full transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                      style={{ backgroundColor: accentColor }}
                    />
                  </button>
                  {idx < NAV_ITEMS.length - 1 && <span className={`w-px h-3 ${t.track}`} />}
                </div>
              )
            })}
          </div>
        </div>
      </nav>
    )
  }

  function BackLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
    return (
      <button
        onClick={onClick}
        className={`mb-8 inline-flex items-center gap-2 text-xs font-medium ${t.text3} ${t.hoverText} transition-colors ${t.ring}`}
      >
        <ArrowLeftIcon />
        {children}
      </button>
    )
  }

  function SiteFooter() {
    return (
      <footer className={`border-t ${t.border}`}>
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className={`font-display text-lg leading-none ${t.text}`}>Woodpecker</span>
          </div>
          <p className={`font-mono text-[10px] ${t.text3}`}>Solo · entrenamiento individual</p>
          <button
            onClick={() => { logout(); navigate('/') }}
            className={`self-start sm:self-auto text-xs ${t.text3} ${t.hoverText} transition-colors ${t.ring}`}
          >
            Cerrar sesión
          </button>
        </div>
      </footer>
    )
  }

  // CATEGORY SCREEN
  if (phase === 'category') {
    return (
      <div className={`min-h-screen ${t.bg} ${t.text} flex flex-col transition-colors duration-300`}>
        <Nav />
        <main className="flex-1">
          <div className="max-w-6xl mx-auto px-6 py-14 md:py-20">
            <section>
              <p className={`font-mono text-[11px] ${t.text3}`}>Entrenamiento individual</p>
              <h1 className={`mt-5 font-display text-6xl sm:text-7xl md:text-8xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
                Solo.
              </h1>
              <p className={`mt-7 max-w-2xl text-base md:text-lg leading-relaxed ${t.text2}`}>
                Selecciona una categoría y elige el bloque de puzzles en el que deseas entrenar.
                Cada sesión es un ciclo, y tu progreso se mantiene guardado.
              </p>
            </section>

            <section className="mt-14 md:mt-20">
              <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
                <h2 className={`font-display text-2xl md:text-3xl ${t.text}`}>Categorías</h2>
                <span className={`font-mono text-[10px] ${t.text3}`}>{CATEGORIES.length} disponibles</span>
              </div>
              <div className={`border-b ${t.border}`}>
                {CATEGORIES.map(cat => {
                  const stats = categoryStats(cat.id)
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategory(cat.id)
                        setSelectedSubcategory(null)
                        setSelectedBlock(null)
                        setPhase('select')
                      }}
                      className={`group flex w-full items-start justify-between gap-6 border-b last:border-0 ${t.border} py-7 text-left ${t.ring}`}
                    >
                      <div className="flex items-start gap-4 md:gap-5">
                        <span className={`mt-1 shrink-0 ${t.text3}`}>
                          <CategoryIcon name={cat.icon} />
                        </span>
                        <div>
                          <h3 className={`font-display text-2xl md:text-3xl leading-tight ${t.text}`}>{cat.label}</h3>
                          <p className={`mt-2 max-w-2xl text-sm leading-relaxed ${t.text2}`}>{cat.description}</p>
                          <p className={`mt-3 font-mono text-xs font-semibold ${t.text2}`}>
                            {!blocksLoaded
                              ? 'Cargando…'
                              : stats.blocks > 0
                                ? (
                                  <>
                                    <strong className={`font-bold ${t.accentText}`}>{stats.blocks}</strong> {stats.blocks === 1 ? 'bloque' : 'bloques'}
                                    {' · '}
                                    <strong className={`font-bold ${t.accentText}`}>{stats.puzzles}</strong> {stats.puzzles === 1 ? 'puzzle' : 'puzzles'}
                                  </>
                                )
                                : 'Sin bloques'}
                          </p>
                        </div>
                      </div>
                      <span className={`mt-1 shrink-0 ${t.text3} transition-transform group-hover:translate-x-0.5`}>
                        <ChevronIcon />
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  // SELECT SCREEN (Subcategoría + Bloque)
  if (phase === 'select' && selectedCategory) {
    const catLabel = CATEGORIES.find(c => c.id === selectedCategory)?.label
    
    return (
      <div className={`min-h-screen ${t.bg} ${t.text} flex flex-col transition-colors duration-300`}>
        <Nav />
        <main className="flex-1">
          <div className="max-w-4xl mx-auto px-6 py-14 md:py-20">
            <BackLink onClick={resetSolo}>Categorías</BackLink>

            <header className="mb-10">
              <p className={`font-mono text-[10px] ${t.text3}`}>{catLabel}</p>
              <h1 className={`mt-4 font-display text-4xl md:text-6xl leading-[0.95] tracking-[-0.02em] ${t.text}`}>
                Elige un bloque.
              </h1>
              <p className={`mt-4 max-w-xl text-sm leading-relaxed ${t.text2}`}>
                Cada bloque contiene un conjunto de puzzles. Completa el bloque y ese será un ciclo.
              </p>
            </header>

            <div className={`rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
              <div className={`grid ${hasSubcategories ? 'md:grid-cols-2' : 'md:grid-cols-1'} gap-6`}>
                {hasSubcategories && (
                  <div>
                    <label className={`block font-mono text-[10px] ${t.text3} mb-2`}>
                      Subcategoría
                    </label>
                    <UiSelect
                      dark={dark}
                      value={selectedSubcategory || ''}
                      options={subcategoriesForCategory.map(sub => ({ value: sub, label: sub }))}
                      onChange={(value) => {
                        setSelectedSubcategory(value || null)
                        setSelectedBlock(null)
                      }}
                      placeholder="Elige una subcategoría…"
                      ariaLabel="Subcategoría"
                    />
                  </div>
                )}

                <div>
                  <label className={`block font-mono text-[10px] ${t.text3} mb-2`}>
                    Bloque
                  </label>
                  <UiSelect
                    dark={dark}
                    value={selectedBlock?.id ? String(selectedBlock.id) : ''}
                    options={blocksToShow.map(block => ({ value: String(block.id), label: block.name }))}
                    onChange={(value) => {
                      if (value) {
                        const block = blocks.find(b => b.id === Number(value))
                        setSelectedBlock(block || null)
                      } else {
                        setSelectedBlock(null)
                      }
                    }}
                    disabled={blocksToShow.length === 0}
                    placeholder={!blocksLoaded ? 'Cargando bloques…' : hasSubcategories && !selectedSubcategory ? 'Elige una subcategoría…' : blocksToShow.length === 0 ? 'Sin bloques' : 'Elige un bloque…'}
                    ariaLabel="Bloque"
                  />
                  {hasSubcategories && !selectedSubcategory && (
                    <p className={`mt-2 text-xs ${t.text3}`}>Elige una subcategoría para ver los bloques.</p>
                  )}
                </div>
              </div>

              {selectedBlock && (
                <div className={`mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-t ${t.border} pt-6`}>
                  <div className="min-w-0">
                    <p className={`font-mono text-[11px] font-semibold ${t.text2}`}>Bloque seleccionado</p>
                    <p className={`mt-2 font-display text-2xl font-medium leading-tight ${t.text}`}>{selectedBlock.name}</p>
                    <p className={`mt-1.5 font-mono text-sm font-semibold ${t.text2}`}>
                      <strong className={`font-bold ${t.accentText}`}>{selectedBlock.puzzleCount}</strong> {selectedBlock.puzzleCount === 1 ? 'puzzle' : 'puzzles'}
                    </p>
                  </div>
                  <button
                    onClick={() => startSolo(selectedBlock)}
                    className={`${primaryBtn} shrink-0`}
                  >
                    Empezar ciclo
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  // DONE SCREEN
  if (phase === 'done') {
    const accuracy = ((solved / puzzles.length) * 100).toFixed(0)
    return (
      <div className={`min-h-screen ${t.bg} ${t.text} flex items-center justify-center px-6 py-16 transition-colors duration-300`}>
        <div className="w-full max-w-2xl">
          <p className={`font-mono text-[10px] ${t.text3}`}>Resultado del bloque</p>
          <h1 className={`mt-4 font-display text-5xl md:text-6xl leading-[0.95] ${t.text}`}>
            Ciclo completado.
          </h1>
          <p className={`mt-3 text-sm ${t.text2}`}>{selectedBlock?.name}</p>

          <div className={`mt-8 rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className={`font-mono text-[10px] ${t.text3}`}>Tiempo total</p>
                <p className="mt-2 font-display text-4xl md:text-5xl leading-none tabular-nums" style={{ color: accentColor }}>
                  {formatTimeLong(finalTime)}
                </p>
              </div>
              <div className="text-right">
                <p className={`font-mono text-[10px] ${t.text3}`}>Precisión</p>
                <p className={`mt-1 font-display text-3xl leading-none ${t.text}`}>{accuracy}%</p>
                <p className={`mt-1 font-mono text-[10px] ${t.text3}`}>{solved}/{puzzles.length} resueltos</p>
              </div>
            </div>

            <div className={`mt-6 grid grid-cols-2 gap-6 border-t ${t.border} pt-4`}>
              <div>
                <p className={`font-mono text-[10px] ${t.text3}`}>Errores</p>
                <p className={`mt-1 font-mono text-lg ${t.text}`} style={{ color: totalErrors > 5 ? '#E74C3C' : undefined }}>{totalErrors}</p>
                <p className={`font-mono text-[10px] ${t.text3}`}>en todo el bloque</p>
              </div>
              <div>
                <p className={`font-mono text-[10px] ${t.text3}`}>Fallados</p>
                <p className={`mt-1 font-mono text-lg ${t.text}`}>{failedPuzzles.length}</p>
                <p className={`font-mono text-[10px] ${t.text3}`}>puzzles saltados</p>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <button
              onClick={() => startSolo(selectedBlock!)}
              className={`${primaryBtn} w-full`}
            >
              Repetir bloque
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate(`/history?blockId=${selectedBlock?.id}`)}
                className={`${ghostBtn} w-full`}
              >
                Ver historial
              </button>
              <button
                onClick={() => navigate(`/leaderboard?blockId=${selectedBlock?.id}`)}
                className={`${ghostBtn} w-full`}
              >
                Ver ranking
              </button>
            </div>
            <button
              onClick={resetSolo}
              className={`w-full py-2 text-xs font-medium ${t.text3} ${t.hoverText} transition-colors ${t.ring}`}
            >
              Elegir otra categoría
            </button>
          </div>
        </div>
      </div>
    )
  }

  // RACING SCREEN
  const currentPuzzle = puzzles[currentIdx]
  const progress = puzzles.length > 0 ? (solved / puzzles.length) * 100 : 0

  return (
    <div className={`min-h-screen ${t.bg} ${t.text} flex flex-col transition-colors duration-300`}>
      <div className={`sticky top-0 z-40 border-b ${t.border} ${t.bg2} backdrop-blur-xl`}>
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className={`truncate font-mono text-[10px] ${t.text3}`}>Solo · {selectedBlock?.name}</p>
              <p className="font-mono text-2xl tabular-nums leading-none" style={{ color: accentColor }}>
                {formatTimerDisplay(elapsed)}
              </p>
            </div>
            <div className="flex items-center gap-5">
              <div className="text-right">
                <p className={`font-mono text-[9px] ${t.text3}`}>Resueltos</p>
                <p className={`font-mono text-sm tabular-nums leading-none ${t.text2}`}>
                  {solved}<span className={t.text3}> / {puzzles.length}</span>
                </p>
              </div>
              <button
                onClick={toggleTheme}
                aria-label={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                className={iconBtn}
              >
                {dark ? <SunIcon /> : <MoonIcon />}
              </button>
            </div>
          </div>

          <div className={`mt-3 h-0.5 w-full overflow-hidden rounded-full ${t.track}`}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%`, backgroundColor: accentColor }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-start justify-center px-6 pb-10 pt-8">
        <div className="w-full max-w-[560px]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className={`font-mono text-[10px] ${t.text3}`}>Puzzle {currentIdx + 1} de {puzzles.length}</span>
            {puzzleErrors > 0 && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px]" style={{ color: '#E74C3C' }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: '#E74C3C' }} />
                {puzzleErrors} error{puzzleErrors !== 1 ? 'es' : ''}
              </span>
            )}
          </div>

          {currentPuzzle && (
            <PuzzleBoard
              key={currentPuzzle.id}
              puzzle={currentPuzzle}
              onSolved={handleSolved}
              onError={handleError}
              onSkip={handleSkip}
              autoSkipAfterErrors={1}
            />
          )}
        </div>
      </div>
    </div>
  )
}
