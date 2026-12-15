import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { Chess } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { fetchAllPuzzles, fetchBlocks } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Puzzle, Block } from '../types'
import UiSelect from '../components/UiSelect'

type IconName = 'home' | 'cycles' | 'solo' | 'puzzles' | 'vision' | 'history' | 'ranking' | 'blind' | 'openings' | 'endings'

const CATEGORIES: { id: string; label: string; description: string }[] = [
  { id: 'checkmate_patterns', label: 'The Checkmate Patterns Manual', description: 'Patrones esenciales de mate.' },
  { id: 'palomita', label: 'Woodpecker Method', description: 'El método clásico de repetición espaciada.' },
  { id: 'woodpecker_method2', label: 'Woodpecker Method 2', description: 'Segunda vuelta del método Woodpecker.' },
  { id: 'patterns_must_know', label: 'Los 100 patrones que debes saber', description: 'Patrones tácticos que debes reconocer al instante.' },
  { id: '1001_exercises', label: '1001 Chess Exercises for Beginners', description: 'Ejercicios tácticos para principiantes por temas.' },
  { id: '1001_club_players', label: '1001 Chess Exercises for Club Players', description: 'Ejercicios tácticos para jugadores de club por capítulos.' },
  { id: '1001_advanced_club_players', label: '1001 Chess Exercises for Advanced Club Players', description: 'Ejercicios avanzados para jugadores de club por capítulos.' },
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

function ChevronLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 6-6 6 6 6"/>
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6"/>
    </svg>
  )
}

function ExternalIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h6v6"/>
      <path d="M10 14 21 3"/>
      <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>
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

interface Position {
  fen: string
  from?: string
  to?: string
}

function buildPositions(puzzle: Puzzle): Position[] {
  const g = new Chess()
  try { g.load(puzzle.fen) } catch { return [{ fen: puzzle.fen }] }
  const list: Position[] = [{ fen: g.fen() }]
  for (const san of puzzle.solution) {
    let mv
    try { mv = g.move(san) } catch { break }
    if (!mv) break
    list.push({ fen: g.fen(), from: mv.from, to: mv.to })
  }
  return list
}

function buildLichessUrl(puzzle: Puzzle): string {
  const fen = puzzle.fen
  const color = fen.split(' ')[1] === 'w' ? 'white' : 'black'
  const fenForUrl = fen.replace(/ /g, '_')
  return `https://lichess.org/analysis/${fenForUrl}?color=${color}`
}

function buildPgnMoves(puzzle: Puzzle): string {
  const g = new Chess()
  try {
    g.load(puzzle.fen)
    for (const san of puzzle.solution) { try { g.move(san) } catch { break } }
  } catch { /* ignore */ }
  return g.pgn()
}

function formatPly(puzzle: Puzzle, ply: number): string {
  if (ply <= 0) return ''
  const san = puzzle.solution[ply - 1]
  if (!san) return ''
  return ply % 2 === 1 ? `${Math.ceil(ply / 2)}. ${san}` : `${ply / 2}... ${san}`
}

export default function Puzzles() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const [dark, setDark] = useState(true)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [allPuzzles, setAllPuzzles] = useState<Puzzle[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null)
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reviewPly, setReviewPly] = useState(0)
  const interactiveMode = true
  const [wrongFlash, setWrongFlash] = useState(false)
  const [opponentThinking, setOpponentThinking] = useState(false)
  const [copied, setCopied] = useState(false)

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
    Promise.all([fetchBlocks(), fetchAllPuzzles()])
      .then(([b, p]) => {
        setBlocks(b)
        setAllPuzzles(p)

        const blockIdParam = searchParams.get('blockId')
        const puzzleIdParam = searchParams.get('puzzleId')

        if (blockIdParam) {
          const bid = parseInt(blockIdParam)
          const block = b.find(x => x.id === bid)
          if (block) {
            setSelectedCategory(block.category)
            setSelectedSubcategory(block.subcategory || null)
            setSelectedBlockId(bid)

            if (puzzleIdParam) {
              const puzzleId = parseInt(puzzleIdParam)
              const idx = p.filter(x => x.blockId === bid).findIndex(x => x.id === puzzleId)
              if (idx >= 0) setCurrentIdx(idx)
            }
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [user, navigate, searchParams])

  const blocksForCategory = blocks.filter(b => b.category === selectedCategory)
  const subcategoriesForCategory = [...new Set(blocksForCategory.map(b => b.subcategory).filter(Boolean))] as string[]
  const hasSubcategories = subcategoriesForCategory.length > 0
  const blocksToShow = selectedCategory
    ? hasSubcategories
      ? (selectedSubcategory ? blocksForCategory.filter(b => b.subcategory === selectedSubcategory) : [])
      : blocksForCategory
    : []

  const filteredPuzzles = selectedBlockId
    ? allPuzzles.filter(p => p.blockId === selectedBlockId)
    : []

  const currentPuzzle = filteredPuzzles[currentIdx]
  const selectedBlock = blocks.find(b => b.id === selectedBlockId)

  const positions = useMemo(() => currentPuzzle ? buildPositions(currentPuzzle) : [], [currentPuzzle])
  const maxPly = Math.max(0, positions.length - 1)
  const clampedPly = Math.min(reviewPly, maxPly)
  const reviewPos = positions[clampedPly]

  // Reset review state when puzzle changes
  useEffect(() => {
    setReviewPly(0)
    setWrongFlash(false)
    setOpponentThinking(false)
  }, [currentIdx, selectedBlockId])

  function selectCategory(catId: string | null) {
    setSelectedCategory(catId)
    setSelectedSubcategory(null)
    setSelectedBlockId(null)
    setCurrentIdx(0)
  }

  function selectSubcategory(sub: string) {
    setSelectedSubcategory(sub)
    setSelectedBlockId(null)
    setCurrentIdx(0)
  }

  function selectBlock(id: number) {
    setSelectedBlockId(id)
    setCurrentIdx(0)
  }

  function stepPly(delta: number) {
    setReviewPly(p => Math.max(0, Math.min(maxPly, p + delta)))
  }

  function handlePieceDrop(sourceSquare: string, targetSquare: string): boolean {
    if (!currentPuzzle || !interactiveMode || opponentThinking) return false
    const expectedSan = currentPuzzle.solution[clampedPly]
    if (!expectedSan) return false
    const g = new Chess()
    try { g.load(reviewPos?.fen ?? currentPuzzle.fen) } catch { return false }
    let parsed: ReturnType<typeof g.move> | null = null
    try { parsed = g.move(expectedSan) } catch { return false }
    if (!parsed) return false
    if (parsed.from === sourceSquare && parsed.to === targetSquare) {
      setReviewPly(p => p + 1)
      if (clampedPly + 1 < maxPly) {
        setOpponentThinking(true)
        setTimeout(() => {
          setReviewPly(p => p + 1)
          setOpponentThinking(false)
        }, 500)
      }
      return true
    } else {
      setWrongFlash(true)
      setTimeout(() => setWrongFlash(false), 500)
      return false
    }
  }

  function openInLichess() {
    if (!currentPuzzle) return
    window.open(buildLichessUrl(currentPuzzle), '_blank', 'noopener,noreferrer')
    const pgn = buildPgnMoves(currentPuzzle)
    navigator.clipboard?.writeText(pgn).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }).catch(() => {})
  }

  function categoryStats(categoryId: string | null) {
    if (!categoryId) return { blocks: 0, puzzles: 0 }
    const list = blocks.filter(b => b.category === categoryId)
    const ids = new Set(list.map(b => b.id))
    return {
      blocks: list.length,
      puzzles: allPuzzles.filter(p => ids.has(p.blockId)).length,
    }
  }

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
  }
  const accentColor = dark ? '#D4A017' : '#A07810'
  const primaryBtn = `inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold ${t.accentBg} ${t.accentInk} transition-opacity hover:opacity-90 disabled:opacity-50 ${t.ring}`
  const ghostBtn = `inline-flex items-center justify-center gap-2 rounded-lg border ${t.border} px-4 py-2.5 text-sm font-medium ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors disabled:opacity-50 ${t.ring}`
  const iconBtn = `inline-flex h-10 w-10 items-center justify-center rounded-lg border ${t.border} ${t.text3} ${t.hoverText} ${t.hoverBg} transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${t.ring}`
  const stepForwardBtn = `inline-flex h-10 w-10 items-center justify-center rounded-lg ${t.accentBg} ${t.accentInk} transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed ${t.ring}`

  function Nav() {
    return (
      <nav className={`sticky top-0 z-50 ${t.bg2} border-b ${t.border} backdrop-blur-xl transition-colors duration-300`}>
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex min-w-0 items-baseline gap-2.5">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentColor }} />
              <span className={`font-display text-xl leading-none ${t.text}`}>Woodpecker</span>
              <span className={`hidden font-mono text-[10px] sm:inline ${t.text3}`}>panel de entrenamiento</span>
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
                <div key={item.path} className="flex shrink-0 items-center">
                  <button
                    onClick={() => navigate(item.path)}
                    className={`relative flex items-center gap-2 px-3.5 py-2 text-sm font-medium transition-colors ${t.ring} ${isActive ? t.text : `${t.text3} ${t.hoverText}`}`}
                  >
                    <Icon name={item.icon} size={15} />
                    <span className="whitespace-nowrap">{item.label}</span>
                    <span
                      className={`absolute bottom-0 left-2 right-2 h-0.5 rounded-full transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                      style={{ backgroundColor: accentColor }}
                    />
                  </button>
                  {idx < NAV_ITEMS.length - 1 && <span className={`h-3 w-px ${t.track}`} />}
                </div>
              )
            })}
          </div>
        </div>
      </nav>
    )
  }

  function SiteFooter() {
    return (
      <footer className={`border-t ${t.border}`}>
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className={`font-display text-lg leading-none ${t.text}`}>Woodpecker</span>
          </div>
          <p className={`font-mono text-[10px] ${t.text3}`}>Puzzles · revisión sin cronómetro</p>
          <button
            onClick={() => { logout(); navigate('/') }}
            className={`self-start text-xs transition-colors sm:self-auto ${t.text3} ${t.hoverText} ${t.ring}`}
          >
            Cerrar sesión
          </button>
        </div>
      </footer>
    )
  }

  if (loading) {
    return (
      <div className={`flex min-h-screen flex-col ${t.bg} ${t.text} transition-colors duration-300`}>
        <Nav />
        <main className="flex flex-1 items-center justify-center px-6">
          <p className={`font-mono text-[11px] ${t.text3}`}>Cargando puzzles…</p>
        </main>
      </div>
    )
  }

  const playerColor = currentPuzzle ? (currentPuzzle.fen.split(' ')[1] === 'w' ? 'white' : 'black') : 'white'
  const plyCount = currentPuzzle?.solution.length ?? 0
  const reviewProgress = maxPly > 0 ? (clampedPly / maxPly) * 100 : 0
  const selectedCategoryStats = categoryStats(selectedCategory)
  const visibleCategories = CATEGORIES.filter(cat => blocks.some(b => b.category === cat.id))
  const currentMoveLabel = currentPuzzle ? formatPly(currentPuzzle, clampedPly) : ''

  const reviewHighlights: Record<string, { background: string }> = {}
  if (!wrongFlash && reviewPos?.from && reviewPos?.to) {
    reviewHighlights[reviewPos.from] = { background: 'rgba(212,160,23,0.25)' }
    reviewHighlights[reviewPos.to] = { background: 'rgba(212,160,23,0.4)' }
  }

  return (
    <div className={`flex min-h-screen flex-col ${t.bg} ${t.text} transition-colors duration-300`}>
      <Nav />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-14 md:py-20">
          <section>
            <p className={`font-mono text-[11px] ${t.text3}`}>Revisión sin cronómetro</p>
            <h1 className={`mt-5 font-display text-6xl leading-[0.92] tracking-[-0.02em] sm:text-7xl md:text-8xl ${t.text}`}>
              Puzzles.
            </h1>
            <p className={`mt-7 max-w-2xl text-base leading-relaxed md:text-lg ${t.text2}`}>
              Elige una categoría, subcategoría y bloque. Resuelve a tu ritmo, revisa la solución
              jugada a jugada o ábrela en Lichess para analizarla con motor.
            </p>
            <p className={`mt-5 font-mono text-sm font-semibold tabular-nums ${t.text2}`}>
              <strong className={`font-bold ${t.accentText}`}>{blocks.length.toLocaleString('es-ES')}</strong> {blocks.length === 1 ? 'bloque' : 'bloques'}
              {' · '}
              <strong className={`font-bold ${t.accentText}`}>{allPuzzles.length.toLocaleString('es-ES')}</strong> {allPuzzles.length === 1 ? 'puzzle' : 'puzzles'}
            </p>
          </section>

          <section className={`mt-12 rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <label htmlFor="puzzle-category" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>
                  Categoría
                </label>
                <UiSelect
                  id="puzzle-category"
                  dark={dark}
                  value={selectedCategory || ''}
                  options={visibleCategories.map(cat => ({ value: cat.id, label: cat.label }))}
                  onChange={(value) => selectCategory(value || null)}
                  placeholder="Elige una categoría…"
                  ariaLabel="Categoría"
                />
                <p className={`mt-2 font-mono text-xs font-semibold tabular-nums ${t.text2}`}>
                  {selectedCategory
                    ? (
                      <>
                        <strong className={`font-bold ${t.accentText}`}>{selectedCategoryStats.blocks.toLocaleString('es-ES')}</strong> {selectedCategoryStats.blocks === 1 ? 'bloque' : 'bloques'}
                        {' · '}
                        <strong className={`font-bold ${t.accentText}`}>{selectedCategoryStats.puzzles.toLocaleString('es-ES')}</strong> {selectedCategoryStats.puzzles === 1 ? 'puzzle' : 'puzzles'}
                      </>
                    )
                    : 'Todas las categorías disponibles'}
                </p>
              </div>

              <div>
                <label htmlFor="puzzle-subcategory" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>
                  Subcategoría
                </label>
                <UiSelect
                  id="puzzle-subcategory"
                  dark={dark}
                  value={selectedSubcategory || ''}
                  options={subcategoriesForCategory.map(sub => ({ value: sub, label: sub }))}
                  onChange={(value) => selectSubcategory(value)}
                  disabled={!selectedCategory || !hasSubcategories}
                  placeholder={!selectedCategory ? 'Elige una categoría…' : !hasSubcategories ? 'Sin subcategorías' : 'Elige una subcategoría…'}
                  ariaLabel="Subcategoría"
                />
                <p className={`mt-2 font-mono text-xs font-semibold tabular-nums ${t.text2}`}>
                  {!selectedCategory
                    ? 'Primero elige una categoría'
                    : !hasSubcategories
                      ? 'Esta categoría no usa subcategorías'
                      : selectedSubcategory
                        ? (
                          <>
                            <strong className={`font-bold ${t.accentText}`}>{blocksToShow.length.toLocaleString('es-ES')}</strong> {blocksToShow.length === 1 ? 'bloque' : 'bloques'}
                          </>
                        )
                        : 'Elige para filtrar bloques'}
                </p>
              </div>

              <div>
                <label htmlFor="puzzle-block" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>
                  Bloque
                </label>
                <UiSelect
                  id="puzzle-block"
                  dark={dark}
                  value={selectedBlockId ? String(selectedBlockId) : ''}
                  options={blocksToShow.map(block => ({ value: String(block.id), label: block.name }))}
                  onChange={(value) => { if (value) selectBlock(Number(value)) }}
                  disabled={!selectedCategory || blocksToShow.length === 0}
                  placeholder={!selectedCategory
                    ? 'Elige una categoría…'
                    : hasSubcategories && !selectedSubcategory
                      ? 'Elige una subcategoría…'
                      : blocksToShow.length === 0
                        ? 'Sin bloques'
                        : 'Elige un bloque…'}
                  ariaLabel="Bloque"
                />
                <p className={`mt-2 font-mono text-xs font-semibold tabular-nums ${t.text2}`}>
                  {selectedBlock
                    ? (
                      <>
                        <strong className={`font-bold ${t.accentText}`}>{selectedBlock.puzzleCount.toLocaleString('es-ES')}</strong> {selectedBlock.puzzleCount === 1 ? 'puzzle' : 'puzzles'}
                      </>
                    )
                    : !selectedCategory
                      ? 'Primero elige una categoría'
                      : hasSubcategories && !selectedSubcategory
                        ? 'Primero elige una subcategoría'
                        : blocksToShow.length === 0
                          ? 'Sin bloques en esta selección'
                          : 'Elige un bloque para abrir el tablero'}
                </p>
              </div>
            </div>
          </section>

          {!selectedBlockId && (
            <section className={`mt-10 rounded-xl border ${t.border} ${t.bg2} p-8 md:p-10`}>
              <p className={`font-mono text-[10px] ${t.text3}`}>Tablero</p>
              <h2 className={`mt-3 font-display text-3xl leading-tight md:text-4xl ${t.text}`}>Elige un bloque para empezar.</h2>
              <p className={`mt-3 max-w-xl text-sm leading-relaxed ${t.text2}`}>
                Una vez seleccionado, podrás jugar la solución en el tablero, retroceder jugada a jugada
                y abrir la posición en Lichess.
              </p>
            </section>
          )}

          {selectedBlockId && selectedBlock && currentPuzzle && (
            <section className="mt-10 flex flex-col items-center justify-center gap-8 lg:flex-row lg:items-start">
              <aside className="hidden w-44 shrink-0 lg:block">
                <div className={`sticky top-32 max-h-[70vh] overflow-y-auto rounded-xl border ${t.border} ${t.bg2} p-3`}>
                  <div className={`flex items-baseline justify-between border-b ${t.border} px-2 pb-3`}>
                    <span className={`font-mono text-[10px] ${t.text3}`}>Bloque</span>
                    <span className={`font-mono text-[10px] tabular-nums ${t.text3}`}>{filteredPuzzles.length}</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {filteredPuzzles.map((p, i) => (
                      <button
                        key={p.id}
                        onClick={() => setCurrentIdx(i)}
                        className={`w-full rounded-lg px-3 py-2 text-left font-mono text-xs transition-colors ${t.ring} ${i === currentIdx ? '' : `${t.text3} ${t.hoverText} ${t.hoverBg}`}`}
                        style={i === currentIdx ? { backgroundColor: 'rgba(212,160,23,0.12)', color: accentColor } : {}}
                      >
                        #{p.orderInBlock}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>

              <div className="flex w-full max-w-[560px] flex-col items-center gap-4">
                <div className="flex w-full items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className={`truncate font-mono text-[10px] ${t.text3}`}>{selectedBlock.name}</p>
                    <h2 className={`mt-2 font-display text-3xl leading-none md:text-4xl ${t.text}`}>
                      Puzzle #{currentPuzzle.orderInBlock}
                    </h2>
                  </div>
                  <p className={`shrink-0 font-mono text-[11px] tabular-nums ${t.text3}`}>
                    {currentIdx + 1} / {filteredPuzzles.length}
                  </p>
                </div>

                <div className="w-full">
                  <div className={`mb-3 flex items-center gap-2 font-mono text-[10px] ${t.text3}`}>
                    <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: wrongFlash ? '#E74C3C' : accentColor }} />
                    <span>{clampedPly === 0 ? 'Posición inicial' : `Jugada ${clampedPly} de ${maxPly}`}</span>
                    {wrongFlash && <span style={{ color: '#E74C3C' }}>· incorrecta</span>}
                    {opponentThinking && <span>· rival pensando…</span>}
                  </div>
                  <div className="board-shadow overflow-hidden rounded-sm">
                    <Chessboard
                      position={reviewPos?.fen ?? currentPuzzle.fen}
                      boardOrientation={playerColor}
                      customSquareStyles={reviewHighlights}
                      arePiecesDraggable={interactiveMode}
                      onPieceDrop={handlePieceDrop}
                      customBoardStyle={{
                        borderRadius: '2px',
                        boxShadow: wrongFlash
                          ? '0 0 0 4px rgba(239,68,68,0.7)'
                          : `0 0 0 2px ${accentColor}55`,
                      }}
                      customDarkSquareStyle={{ backgroundColor: '#b58863' }}
                      customLightSquareStyle={{ backgroundColor: '#f0d9b5' }}
                      animationDuration={200}
                    />
                  </div>

                  {currentMoveLabel && (
                    <p className={`mt-3 text-center font-mono text-sm font-medium ${t.accentText}`}>
                      {currentMoveLabel}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
                    disabled={currentIdx === 0}
                    className={ghostBtn}
                  >
                    <ChevronLeftIcon />
                    Anterior
                  </button>
                  <button
                    onClick={() => setCurrentIdx(i => Math.min(filteredPuzzles.length - 1, i + 1))}
                    disabled={currentIdx === filteredPuzzles.length - 1}
                    className={ghostBtn}
                  >
                    Siguiente
                    <ChevronRightIcon />
                  </button>
                </div>

                <div className="flex flex-wrap justify-center gap-1.5 lg:hidden">
                  {filteredPuzzles.map((p, i) => (
                    <button
                      key={p.id}
                      onClick={() => setCurrentIdx(i)}
                      className={`h-9 min-w-9 rounded-lg border px-2 font-mono text-xs transition-colors ${t.ring} ${i === currentIdx ? 'border-transparent' : `${t.border} ${t.text3} ${t.hoverText}`}`}
                      style={i === currentIdx ? { backgroundColor: 'rgba(212,160,23,0.12)', color: accentColor } : {}}
                    >
                      {p.orderInBlock}
                    </button>
                  ))}
                </div>
              </div>

              <aside className="w-full max-w-[560px] shrink-0 lg:sticky lg:top-32 lg:w-64">
                <section className={`rounded-xl border ${t.border} ${t.bg2} p-6`}>
                  <div className="flex items-center justify-between gap-4">
                    <p className={`font-mono text-[10px] ${t.text3}`}>Revisión</p>
                    <p className={`font-mono text-[11px] tabular-nums ${t.text3}`}>
                      {clampedPly}/{maxPly}
                    </p>
                  </div>

                  <h3 className={`mt-3 font-display text-2xl leading-tight ${t.text}`}>
                    {clampedPly === 0 ? 'Posición inicial.' : currentMoveLabel || 'Posición inicial.'}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: wrongFlash ? '#E74C3C' : undefined }}>
                    <span className={wrongFlash ? '' : t.text2}>
                      {wrongFlash
                        ? 'Esa no es la jugada. Inténtalo de nuevo.'
                        : opponentThinking
                          ? 'La respuesta rival está en camino.'
                          : 'Juega la solución en el tablero o avanza jugada a jugada.'}
                    </span>
                  </p>

                  <div className={`mt-5 h-1 w-full overflow-hidden rounded-full ${t.track}`}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${reviewProgress}%`, backgroundColor: accentColor }}
                    />
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2">
                    <button
                      onClick={() => stepPly(-1)}
                      disabled={clampedPly === 0}
                      aria-label="Retroceder jugada"
                      title="Retroceder jugada"
                      className={iconBtn}
                    >
                      <ChevronLeftIcon />
                    </button>
                    <span className={`font-mono text-xs tabular-nums ${t.text3}`}>
                      {plyCount} {plyCount === 1 ? 'jugada' : 'jugadas'}
                    </span>
                    <button
                      onClick={() => stepPly(1)}
                      disabled={clampedPly === maxPly}
                      aria-label="Siguiente jugada"
                      title="Siguiente jugada"
                      className={stepForwardBtn}
                    >
                      <ChevronRightIcon />
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button onClick={() => setReviewPly(0)} disabled={clampedPly === 0} className={`${ghostBtn} w-full px-3 text-xs`}>
                      Inicio
                    </button>
                    <button onClick={() => setReviewPly(maxPly)} disabled={clampedPly === maxPly} className={`${ghostBtn} w-full px-3 text-xs`}>
                      Final
                    </button>
                  </div>

                  <div className={`mt-6 border-t ${t.border} pt-5`}>
                    <button onClick={openInLichess} className={`${ghostBtn} w-full`}>
                      <ExternalIcon />
                      Abrir en Lichess
                    </button>
                    {copied && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: '#5b8c3e' }}>
                        <CheckIcon />
                        Solución copiada — pégala en Lichess
                      </p>
                    )}
                    <p className={`mt-2 text-xs leading-relaxed ${t.text3}`}>
                      Abre la posición inicial y copia el PGN de la solución.
                    </p>
                  </div>
                </section>
              </aside>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
