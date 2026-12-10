import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { fetchBlocks, fetchLeaderboard, LeaderboardEntry, fetchVisionLeaderboard, VisionLeaderboardEntry } from '../lib/api'
import { Block } from '../types'
import UiSelect from '../components/UiSelect'

interface RankingEntry extends LeaderboardEntry {
  rank: number
}

interface VisionRankingEntry extends VisionLeaderboardEntry {
  rank: number
}

type Tab = 'puzzles' | 'vision'
type IconName = 'home' | 'cycles' | 'solo' | 'puzzles' | 'vision' | 'history' | 'ranking' | 'blind' | 'openings' | 'endings'

const CATEGORIES: { id: string; label: string }[] = [
  { id: 'checkmate_patterns', label: 'The Checkmate Patterns Manual' },
  { id: 'palomita', label: 'Woodpecker Method' },
  { id: 'woodpecker_method2', label: 'Woodpecker Method 2' },
  { id: 'patterns_must_know', label: 'Los 100 patrones que debes saber' },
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

function CrownIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8l4 3 4-7 4 7 4-3-2 11H6L4 8Z"/>
      <path d="M6 21h12"/>
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14"/>
      <path d="m13 6 6 6-6 6"/>
    </svg>
  )
}

function formatMMSS(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatScore(value: number): string {
  return Math.round(value).toLocaleString('es-ES')
}

function initials(nickname: string): string {
  return nickname.slice(0, 2).toUpperCase()
}

export default function Leaderboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [blocks, setBlocks] = useState<Block[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null)
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null)
  const [ranking, setRanking] = useState<RankingEntry[]>([])
  const [visionLeaderboard, setVisionLeaderboard] = useState<VisionRankingEntry[]>([])
  const [dark, setDark] = useState(true)
  const [loading, setLoading] = useState(true)
  const [rankingLoading, setRankingLoading] = useState(false)
  const [visionLoading, setVisionLoading] = useState(false)
  const [tab, setTab] = useState<Tab>('puzzles')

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
    fetchBlocks().then(b => {
      setBlocks(b)
      const blockIdParam = searchParams.get('blockId')
      if (blockIdParam) {
        const bid = parseInt(blockIdParam)
        const block = b.find(x => x.id === bid)
        if (block) {
          setSelectedCategory(block.category)
          setSelectedSubcategory(block.subcategory || null)
          setSelectedBlockId(bid)
        }
      }
      setLoading(false)
    }).catch(console.error)
  }, [user, navigate, searchParams])

  const blocksForCategory = blocks.filter(b => b.category === selectedCategory)
  const subcategoriesForCategory = [...new Set(blocksForCategory.map(b => b.subcategory).filter(Boolean))] as string[]
  const hasSubcategories = subcategoriesForCategory.length > 0
  const blocksToShow = selectedCategory
    ? hasSubcategories
      ? (selectedSubcategory ? blocksForCategory.filter(b => b.subcategory === selectedSubcategory) : [])
      : blocksForCategory
    : []

  const selectedBlock = blocks.find(b => b.id === selectedBlockId)
  const visibleCategories = CATEGORIES.filter(cat => blocks.some(b => b.category === cat.id))

  useEffect(() => {
    if (!selectedBlockId) {
      setRanking([])
      return
    }
    setRankingLoading(true)
    fetchLeaderboard(selectedBlockId)
      .then((entries: LeaderboardEntry[]) => {
        const rankingData: RankingEntry[] = entries.map((entry, idx) => ({
          ...entry,
          rank: idx + 1,
        }))
        setRanking(rankingData)
        setRankingLoading(false)
      })
      .catch((err: Error) => {
        console.error('Error loading leaderboard:', err)
        setRankingLoading(false)
      })
  }, [selectedBlockId])

  useEffect(() => {
    if (tab !== 'vision') return
    if (visionLeaderboard.length > 0) return
    setVisionLoading(true)
    fetchVisionLeaderboard('coordinates')
      .then((entries) => {
        const rankingData: VisionRankingEntry[] = entries.map((entry, idx) => ({
          ...entry,
          rank: idx + 1,
        }))
        setVisionLeaderboard(rankingData)
        setVisionLoading(false)
      })
      .catch((err: Error) => {
        console.error('Error loading vision leaderboard:', err)
        setVisionLoading(false)
      })
  }, [tab, visionLeaderboard.length])

  function selectCategory(catId: string | null) {
    setSelectedCategory(catId)
    setSelectedSubcategory(null)
    setSelectedBlockId(null)
  }

  function selectSubcategory(sub: string | null) {
    setSelectedSubcategory(sub)
    setSelectedBlockId(null)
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
  const primaryBtn = `inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold ${t.accentBg} ${t.accentInk} transition-opacity hover:opacity-90 disabled:opacity-50 ${t.ring}`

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
          <p className={`font-mono text-[10px] ${t.text3}`}>Ranking · Puzzles y Visión</p>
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

  function PodiumCell({ entry, rank, orderClass }: { entry?: RankingEntry; rank: number; orderClass: string }) {
    if (!entry) return <div className={`hidden md:block ${orderClass}`} />
    const isFirst = rank === 1
    return (
      <div className={`relative px-6 py-8 text-center ${orderClass}`}>
        {isFirst && <span className="absolute left-0 right-0 top-0 h-0.5" style={{ backgroundColor: accentColor }} />}
        <div className="flex flex-col items-center">
          {isFirst ? (
            <span style={{ color: accentColor }}><CrownIcon /></span>
          ) : (
            <span className={`flex h-[22px] items-center font-mono text-[11px] tabular-nums ${t.text3}`}>0{rank}</span>
          )}
          <span
            className={`mt-4 flex h-12 w-12 items-center justify-center rounded-full border font-display text-lg ${t.border} ${t.bg3} ${isFirst ? t.text : t.text2}`}
            style={isFirst ? { borderColor: accentColor, color: accentColor } : undefined}
          >
            {entry.nickname.charAt(0).toUpperCase()}
          </span>
          <h3 className={`mt-3 max-w-full truncate font-display text-2xl leading-tight ${isFirst ? t.accentText : t.text}`}>
            {entry.nickname}
          </h3>
          <p className={`mt-3 font-mono text-xl tabular-nums ${isFirst ? t.accentText : t.text}`}>
            {formatScore(entry.bestScore)} <span className={`text-[10px] ${t.text3}`}>pts</span>
          </p>
          <p className={`mt-1 font-mono text-[11px] tabular-nums ${t.text3}`}>{formatMMSS(entry.bestTimeMs)} min</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className={`flex min-h-screen flex-col ${t.bg} ${t.text} transition-colors duration-300`}>
        <Nav />
        <main className="flex flex-1 items-center justify-center px-6">
          <p className={`font-mono text-[11px] ${t.text3}`}>Cargando bloques…</p>
        </main>
      </div>
    )
  }

  const first = ranking[0]
  const second = ranking[1]
  const third = ranking[2]

  return (
    <div className={`flex min-h-screen flex-col ${t.bg} ${t.text} transition-colors duration-300`}>
      <Nav />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-14 md:py-20">
          <section>
            <p className={`font-mono text-[11px] ${t.text3}`}>Clasificaciones</p>
            <h1 className={`mt-5 font-display text-6xl leading-[0.92] tracking-[-0.02em] sm:text-7xl md:text-8xl ${t.text}`}>
              Ranking.
            </h1>
            <p className={`mt-7 max-w-2xl text-base leading-relaxed md:text-lg ${t.text2}`}>
              {tab === 'puzzles'
                ? 'Selecciona una categoría, subcategoría y bloque para ver el ranking global de ese bloque.'
                : 'Ranking global de los jugadores en modo Visión · Coordenadas'}
            </p>

            <div className={`mt-8 inline-flex rounded-lg border ${t.border} ${t.bg2} p-1`} role="tablist" aria-label="Tipo de ranking">
              <button
                role="tab"
                aria-selected={tab === 'puzzles'}
                onClick={() => setTab('puzzles')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${t.ring} ${tab === 'puzzles' ? `${t.accentBg} ${t.accentInk}` : `${t.text2} ${t.hoverText}`}`}
              >
                <Icon name="puzzles" size={15} />
                Puzzles
              </button>
              <button
                role="tab"
                aria-selected={tab === 'vision'}
                onClick={() => setTab('vision')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${t.ring} ${tab === 'vision' ? `${t.accentBg} ${t.accentInk}` : `${t.text2} ${t.hoverText}`}`}
              >
                <Icon name="vision" size={15} />
                Visión
              </button>
            </div>
          </section>

          {tab === 'puzzles' && (
            <>
              <section className={`mt-12 rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
                <div className="grid gap-6 md:grid-cols-3">
                  <div>
                    <label htmlFor="leaderboard-category" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Categoría</label>
                    <UiSelect
                      id="leaderboard-category"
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
                            <strong className={`font-bold ${t.accentText}`}>{blocksForCategory.length.toLocaleString('es-ES')}</strong> {blocksForCategory.length === 1 ? 'bloque' : 'bloques'}
                          </>
                        )
                        : 'Todas las categorías disponibles'}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="leaderboard-subcategory" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Subcategoría</label>
                    <UiSelect
                      id="leaderboard-subcategory"
                      dark={dark}
                      value={selectedSubcategory || ''}
                      options={subcategoriesForCategory.map(sub => ({ value: sub, label: sub }))}
                      onChange={(value) => selectSubcategory(value || null)}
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
                    <label htmlFor="leaderboard-block" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Bloque</label>
                    <UiSelect
                      id="leaderboard-block"
                      dark={dark}
                      value={selectedBlockId ? String(selectedBlockId) : ''}
                      options={blocksToShow.map(block => ({ value: String(block.id), label: block.name }))}
                      onChange={(value) => setSelectedBlockId(value ? Number(value) : null)}
                      disabled={!selectedCategory || blocksToShow.length === 0}
                      placeholder={!selectedCategory ? 'Elige una categoría…' : hasSubcategories && !selectedSubcategory ? 'Elige una subcategoría…' : blocksToShow.length === 0 ? 'Sin bloques' : 'Elige un bloque…'}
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
                              : 'Elige un bloque para ver el ranking'}
                    </p>
                  </div>
                </div>
              </section>

              {rankingLoading ? (
                <section className={`mt-10 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-mono text-[11px] ${t.text3}`}>Cargando ranking…</p>
                </section>
              ) : selectedBlockId && selectedBlock && ranking.length > 0 ? (
                <section className="mt-12">
                  <div className={`flex flex-wrap items-end justify-between gap-4 border-b ${t.border} pb-3`}>
                    <div className="min-w-0">
                      <p className={`truncate font-mono text-[10px] ${t.text3}`}>{selectedBlock.name}</p>
                      <h2 className={`mt-2 font-display text-2xl leading-tight md:text-3xl ${t.text}`}>Top ranking</h2>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono text-[10px] tabular-nums ${t.text3}`}>{ranking.length} {ranking.length === 1 ? 'jugador' : 'jugadores'}</p>
                      <p className={`mt-1 font-mono text-[10px] ${t.text3}`}>Score = 1000 × puzzles − tiempo (s)</p>
                    </div>
                  </div>

                  <div className={`overflow-hidden rounded-b-xl border border-t-0 ${t.border} ${t.bg2}`}>
                    <div className={`grid divide-y md:grid-cols-3 md:divide-x md:divide-y-0 ${t.border}`}>
                      <PodiumCell entry={second} rank={2} orderClass="order-2 md:order-1" />
                      <PodiumCell entry={first} rank={1} orderClass="order-1 md:order-2" />
                      <PodiumCell entry={third} rank={3} orderClass="order-3" />
                    </div>
                  </div>

                  <div className={`mt-8 overflow-hidden rounded-xl border ${t.border} ${t.bg2}`}>
                    <div className={`hidden grid-cols-[56px_minmax(0,1fr)_120px_110px_100px] gap-4 border-b ${t.border} ${t.bg3} px-6 py-3 font-mono text-[10px] ${t.text3} md:grid`}>
                      <span className="text-center">Puesto</span>
                      <span>Jugador</span>
                      <span className="text-right">Score</span>
                      <span className="text-right">Mejor tiempo</span>
                      <span className="text-right">Puzzles</span>
                    </div>
                    <div>
                      {ranking.map(player => {
                        const isCurrentUser = player.nickname === user?.nickname
                        return (
                          <div
                            key={`${player.nickname}-${player.rank}`}
                            className={`grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 border-b px-5 py-4 last:border-b-0 md:grid-cols-[56px_minmax(0,1fr)_120px_110px_100px] md:px-6 ${t.border} ${t.hoverBg}`}
                            style={isCurrentUser ? { backgroundColor: 'rgba(212,160,23,0.06)', boxShadow: `inset 3px 0 0 ${accentColor}` } : undefined}
                          >
                            <span className={`text-center font-mono text-sm tabular-nums ${isCurrentUser ? t.accentText : t.text3}`}>
                              {String(player.rank).padStart(2, '0')}
                            </span>
                            <span className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] ${t.border} ${t.bg3} ${isCurrentUser ? t.accentText : t.text3}`}
                                style={isCurrentUser ? { borderColor: accentColor } : undefined}
                              >
                                {initials(player.nickname)}
                              </span>
                              <span className="min-w-0">
                                <span className={`flex items-center gap-2 text-sm font-medium ${isCurrentUser ? t.accentText : t.text}`}>
                                  <span className="truncate">{player.nickname}</span>
                                  {isCurrentUser && (
                                    <span className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-medium ${t.accentBg} ${t.accentInk}`}>Tú</span>
                                  )}
                                </span>
                                <span className={`mt-0.5 block font-mono text-[10px] tabular-nums ${t.text3} md:hidden`}>
                                  {player.bestSolved}/{player.totalPuzzles} · {formatMMSS(player.bestTimeMs)}
                                </span>
                              </span>
                            </span>
                            <span className={`text-right font-mono text-base tabular-nums md:text-sm ${isCurrentUser ? t.accentText : t.text}`}>
                              {formatScore(player.bestScore)}
                              <span className={`ml-1 font-mono text-[10px] md:hidden ${t.text3}`}>pts</span>
                            </span>
                            <span className={`hidden text-right font-mono text-sm tabular-nums ${t.text2} md:block`}>{formatMMSS(player.bestTimeMs)}</span>
                            <span className={`hidden text-right font-mono text-sm tabular-nums ${t.text3} md:block`}>
                              {player.bestSolved}/{player.totalPuzzles}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </section>
              ) : selectedBlockId && selectedBlock && ranking.length === 0 ? (
                <section className={`mt-10 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-display text-3xl ${t.text}`}>Aún no hay intentos en este bloque.</p>
                  <p className={`mx-auto mt-3 max-w-md text-sm leading-relaxed ${t.text2}`}>
                    Completa algunos ciclos en Solo para ver el ranking de este bloque.
                  </p>
                  <button onClick={() => navigate('/solo')} className={`${primaryBtn} mt-6`}>
                    Ir a Solo
                    <ArrowRightIcon />
                  </button>
                </section>
              ) : (
                <section className={`mt-10 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-display text-3xl ${t.text}`}>Elige un bloque para ver el ranking.</p>
                  <p className={`mx-auto mt-3 max-w-md text-sm leading-relaxed ${t.text2}`}>
                    El score combina los puzzles resueltos con el tiempo: 1000 × puzzles − tiempo en segundos.
                  </p>
                </section>
              )}
            </>
          )}

          {tab === 'vision' && (
            <>
              {visionLoading ? (
                <section className={`mt-12 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-mono text-[11px] ${t.text3}`}>Cargando ranking de visión…</p>
                </section>
              ) : visionLeaderboard.length > 0 ? (
                <section className="mt-12">
                  <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
                    <h2 className={`font-display text-2xl leading-tight md:text-3xl ${t.text}`}>Coordenadas</h2>
                    <span className={`font-mono text-[10px] tabular-nums ${t.text3}`}>
                      {visionLeaderboard.length} {visionLeaderboard.length === 1 ? 'jugador' : 'jugadores'}
                    </span>
                  </div>
                  <div className={`overflow-hidden rounded-b-xl border border-t-0 ${t.border} ${t.bg2}`}>
                    <div className={`hidden grid-cols-[56px_minmax(0,1fr)_140px_110px] gap-4 border-b ${t.border} ${t.bg3} px-6 py-3 font-mono text-[10px] ${t.text3} md:grid`}>
                      <span className="text-center">Puesto</span>
                      <span>Jugador</span>
                      <span className="text-right">Mejor score</span>
                      <span className="text-right">Sesiones</span>
                    </div>
                    <div>
                      {visionLeaderboard.map(player => {
                        const isCurrentUser = player.nickname === user?.nickname
                        return (
                          <div
                            key={`${player.nickname}-${player.rank}`}
                            className={`grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 border-b px-5 py-4 last:border-b-0 md:grid-cols-[56px_minmax(0,1fr)_140px_110px] md:px-6 ${t.border} ${t.hoverBg}`}
                            style={isCurrentUser ? { backgroundColor: 'rgba(212,160,23,0.06)', boxShadow: `inset 3px 0 0 ${accentColor}` } : undefined}
                          >
                            <span className={`text-center font-mono text-sm tabular-nums ${isCurrentUser ? t.accentText : t.text3}`}>
                              {String(player.rank).padStart(2, '0')}
                            </span>
                            <span className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] ${t.border} ${t.bg3} ${isCurrentUser ? t.accentText : t.text3}`}
                                style={isCurrentUser ? { borderColor: accentColor } : undefined}
                              >
                                {initials(player.nickname)}
                              </span>
                              <span className="min-w-0">
                                <span className={`flex items-center gap-2 text-sm font-medium ${isCurrentUser ? t.accentText : t.text}`}>
                                  <span className="truncate">{player.nickname}</span>
                                  {isCurrentUser && (
                                    <span className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-medium ${t.accentBg} ${t.accentInk}`}>Tú</span>
                                  )}
                                </span>
                                <span className={`mt-0.5 block font-mono text-[10px] tabular-nums ${t.text3} md:hidden`}>
                                  {player.totalSessions} {player.totalSessions === 1 ? 'sesión' : 'sesiones'}
                                </span>
                              </span>
                            </span>
                            <span className={`text-right font-mono text-base tabular-nums md:text-sm ${isCurrentUser ? t.accentText : t.text}`}>
                              {formatScore(player.bestScore)}
                            </span>
                            <span className={`hidden text-right font-mono text-sm tabular-nums ${t.text2} md:block`}>
                              {player.totalSessions}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </section>
              ) : (
                <section className={`mt-12 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-display text-3xl ${t.text}`}>Aún no hay ranking de Visión.</p>
                  <p className={`mx-auto mt-3 max-w-md text-sm leading-relaxed ${t.text2}`}>
                    Completa sesiones de Visión para aparecer en la clasificación.
                  </p>
                  <button onClick={() => navigate('/vision')} className={`${primaryBtn} mt-6`}>
                    Ir a Visión
                    <ArrowRightIcon />
                  </button>
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
