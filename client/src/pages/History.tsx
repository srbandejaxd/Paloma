import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { fetchBlocks, fetchAttempts, fetchVisionHistory, VisionSession } from '../lib/api'
import { Block, AttemptRecord } from '../types'
import UiSelect from '../components/UiSelect'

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

function ChevronDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6"/>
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

function ArrowRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14"/>
      <path d="m13 6 6 6-6 6"/>
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5"/>
    </svg>
  )
}

// Clave para localStorage
const STREAK_CACHE_KEY = 'wp_streak_cache'

interface StreakCache {
  activeDays: string[]
  lastUpdated: string
}

export default function History() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [blocks, setBlocks] = useState<Block[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null)
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null)
  const [attempts, setAttempts] = useState<AttemptRecord[]>([])
  const [dark, setDark] = useState(true)
  const [loading, setLoading] = useState(true)
  const [streakLoading, setStreakLoading] = useState(true)
  const [expandedAttemptId, setExpandedAttemptId] = useState<number | null>(null)
  const [showAllBlocks, setShowAllBlocks] = useState(false)
  const [allBlocksData, setAllBlocksData] = useState<{ block: Block; attempts: number; bestAccuracy: number }[]>([])
  const [allBlocksLoading, setAllBlocksLoading] = useState(false)
  const [tab, setTab] = useState<Tab>('puzzles')
  const [visionSessions, setVisionSessions] = useState<VisionSession[]>([])
  const [visionLoading, setVisionLoading] = useState(false)

  const [activeDays, setActiveDays] = useState<Set<string>>(new Set())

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
          fetchAttempts(bid).then(a => {
            setAttempts(a)
          }).catch(console.error)
        }
      }

      setLoading(false)
    }).catch(console.error)
  }, [user, navigate, searchParams])

  useEffect(() => {
    if (!blocks.length) return

    const cached = localStorage.getItem(STREAK_CACHE_KEY)
    if (cached) {
      try {
        const parsed: StreakCache = JSON.parse(cached)
        setActiveDays(new Set(parsed.activeDays))
        setStreakLoading(false)
      } catch (_) {}
    }

    const refresh = async () => {
      try {
        const allDays = new Set<string>()
        for (const block of blocks) {
          const data: AttemptRecord[] = await fetchAttempts(block.id)
          for (const a of data) {
            const d = new Date(a.createdAt)
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
            allDays.add(key)
          }
        }
        setActiveDays(allDays)
        setStreakLoading(false)
        const cache: StreakCache = {
          activeDays: Array.from(allDays),
          lastUpdated: new Date().toISOString(),
        }
        localStorage.setItem(STREAK_CACHE_KEY, JSON.stringify(cache))
      } catch (err) {
        console.error('Error refreshing streak data:', err)
        setStreakLoading(false)
      }
    }

    refresh()
  }, [blocks])

  const calculateDayStreak = useCallback(() => {
    const today = new Date()
    let streak = 0
    for (let i = 0; i < 365; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (activeDays.has(key)) {
        streak++
      } else {
        break
      }
    }
    return streak
  }, [activeDays])

  const getMonthActivity = useCallback(() => {
    const today = new Date()
    const year = today.getFullYear()
    const month = today.getMonth() + 1
    const active = new Set<number>()
    for (const day of activeDays) {
      const [y, m, d] = day.split('-').map(Number)
      if (y === year && m === month) active.add(d)
    }
    return active
  }, [activeDays])

  const generateCalendar = useCallback(() => {
    const today = new Date()
    const year = today.getFullYear()
    const month = today.getMonth()
    const firstDay = new Date(year, month, 1)
    const startOffset = (firstDay.getDay() + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    return { startOffset, daysInMonth, todayDate: today.getDate() }
  }, [])

  const categories = CATEGORIES.filter(cat => blocks.some(b => b.category === cat.id))
  const blocksForCategory = selectedCategory ? blocks.filter(b => b.category === selectedCategory) : []
  const subcategoriesForCategory = selectedCategory
    ? [...new Set(blocksForCategory.map(b => b.subcategory).filter(Boolean))] as string[]
    : []
  const hasSubcategories = subcategoriesForCategory.length > 0
  const blocksToShow = selectedCategory
    ? selectedSubcategory
      ? blocksForCategory.filter(b => b.subcategory === selectedSubcategory)
      : blocksForCategory.filter(b => !b.subcategory)
    : []

  useEffect(() => {
    if (tab !== 'vision') return
    if (visionSessions.length > 0) return
    setVisionLoading(true)
    fetchVisionHistory('coordinates')
      .then((data: VisionSession[]) => {
        setVisionSessions(data)
        setVisionLoading(false)
      })
      .catch(() => setVisionLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  useEffect(() => {
    if (!selectedBlockId) { setAttempts([]); return }
    setLoading(true)
    fetchAttempts(selectedBlockId)
      .then((data: AttemptRecord[]) => {
        setAttempts(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()))
        setLoading(false)
      })
      .catch((err: Error) => { console.error(err); setLoading(false) })
  }, [selectedBlockId])

  async function toggleAllBlocks() {
    if (showAllBlocks) {
      setShowAllBlocks(false)
      return
    }
    setAllBlocksLoading(true)
    setShowAllBlocks(true)
    try {
      const results = await Promise.all(
        blocksToShow.map(async (block) => {
          try {
            const data = await fetchAttempts(block.id)
            const myAttempts = data.filter((a: AttemptRecord) => a.nickname === user?.nickname)
            const bestAcc = myAttempts.length > 0 ? Math.max(...myAttempts.map((a: AttemptRecord) => a.accuracy)) : 0
            return { block, attempts: myAttempts.length, bestAccuracy: bestAcc }
          } catch { return { block, attempts: 0, bestAccuracy: 0 } }
        })
      )
      setAllBlocksData(results)
    } finally { setAllBlocksLoading(false) }
  }

  const dayStreak = calculateDayStreak()
  const monthActivity = getMonthActivity()
  const { startOffset, daysInMonth, todayDate } = generateCalendar()

  const selectedBlock = blocks.find(b => b.id === selectedBlockId)

  const stats = {
    totalAttempts: attempts.length,
    bestScore: attempts.length > 0 ? Math.max(...attempts.map(a => a.score)) : 0,
    avgAccuracy: attempts.length > 0 ? (attempts.reduce((sum, a) => sum + a.accuracy, 0) / attempts.length) : 0,
    bestTime: attempts.length > 0 ? Math.min(...attempts.map(a => a.totalTimeMs)) / 1000 : 0,
  }

  const monthLabelRaw = new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
  const monthLabel = monthLabelRaw.charAt(0).toUpperCase() + monthLabelRaw.slice(1)
  const visionBest = visionSessions.length > 0 ? Math.max(...visionSessions.map(s => s.score)) : 0
  const visionAverage = visionSessions.length > 0
    ? visionSessions.reduce((sum, s) => sum + s.score, 0) / visionSessions.length
    : 0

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
  const ghostBtn = `inline-flex items-center justify-center gap-2 rounded-lg border ${t.border} px-4 py-2.5 text-sm font-medium ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors disabled:opacity-50 ${t.ring}`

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
          <p className={`font-mono text-[10px] ${t.text3}`}>Historial · tu progreso</p>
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

  return (
    <div className={`flex min-h-screen flex-col ${t.bg} ${t.text} transition-colors duration-300`}>
      <Nav />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-14 md:py-20">
          <section>
            <p className={`font-mono text-[11px] ${t.text3}`}>Tu progreso</p>
            <h1 className={`mt-5 font-display text-6xl leading-[0.92] tracking-[-0.02em] sm:text-7xl md:text-8xl ${t.text}`}>
              Historial.
            </h1>
            <p className={`mt-7 max-w-2xl text-base leading-relaxed md:text-lg ${t.text2}`}>
              Tus ciclos, tu racha y tus sesiones de visión en un solo sitio.
            </p>

            <div className={`mt-8 inline-flex rounded-lg border ${t.border} ${t.bg2} p-1`} role="tablist" aria-label="Tipo de historial">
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

          {tab === 'vision' && (
            <section className="mt-12">
              {visionLoading ? (
                <div className={`rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-mono text-[11px] ${t.text3}`}>Cargando sesiones…</p>
                </div>
              ) : visionSessions.length > 0 ? (
                <>
                  <div className={`overflow-hidden rounded-xl border ${t.border} ${t.bg2}`}>
                    <div className="grid md:grid-cols-3">
                      <div className={`border-b px-6 py-7 text-center md:border-b-0 md:border-r ${t.border}`}>
                        <p className={`font-mono text-[10px] ${t.text3}`}>Mejor score</p>
                        <p className="mt-3 font-display text-5xl leading-none tabular-nums" style={{ color: accentColor }}>{visionBest}</p>
                        <p className={`mt-2 font-mono text-[10px] ${t.text3}`}>casillas correctas</p>
                      </div>
                      <div className={`border-b px-6 py-7 text-center md:border-b-0 md:border-r ${t.border}`}>
                        <p className={`font-mono text-[10px] ${t.text3}`}>Sesiones</p>
                        <p className={`mt-3 font-display text-5xl leading-none tabular-nums ${t.text}`}>{visionSessions.length}</p>
                        <p className={`mt-2 font-mono text-[10px] ${t.text3}`}>partidas jugadas</p>
                      </div>
                      <div className="px-6 py-7 text-center">
                        <p className={`font-mono text-[10px] ${t.text3}`}>Promedio</p>
                        <p className={`mt-3 font-display text-5xl leading-none tabular-nums ${t.text}`}>{visionAverage.toFixed(1)}</p>
                        <p className={`mt-2 font-mono text-[10px] ${t.text3}`}>puntos por sesión</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-12">
                    <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
                      <h2 className={`font-display text-2xl md:text-3xl ${t.text}`}>Últimas sesiones</h2>
                      <span className={`font-mono text-[10px] tabular-nums ${t.text3}`}>
                        {visionSessions.length} {visionSessions.length === 1 ? 'sesión' : 'sesiones'}
                      </span>
                    </div>
                    <div className={`overflow-hidden rounded-b-xl border border-t-0 ${t.border} ${t.bg2}`}>
                      {visionSessions.map((session, idx) => {
                        const date = new Date(session.createdAt)
                        const dateStr = date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })
                        const timeStr = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
                        return (
                          <div key={idx} className={`flex items-center justify-between gap-4 px-5 py-4 ${idx < visionSessions.length - 1 ? `border-b ${t.border}` : ''}`}>
                            <div className="flex min-w-0 items-center gap-4">
                              <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border ${t.border} ${t.bg3}`}>
                                <p className={`font-mono text-[9px] uppercase ${t.text3}`}>{dateStr}</p>
                                <p className={`font-mono text-xs tabular-nums ${t.text}`}>{timeStr}</p>
                              </div>
                              <div className="min-w-0">
                                <p className={`truncate text-sm font-medium ${t.text}`}>Coordenadas · 30 s</p>
                                <p className={`mt-0.5 font-mono text-[10px] tabular-nums ${t.text3}`}>{session.errors} {session.errors === 1 ? 'error' : 'errores'}</p>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className={`font-mono text-[9px] ${t.text3}`}>Score</p>
                              <p className="font-display text-3xl leading-none tabular-nums" style={{ color: accentColor }}>{session.score}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className={`rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-display text-3xl ${t.text}`}>Aún no hay sesiones de Visión.</p>
                  <p className={`mx-auto mt-3 max-w-md text-sm leading-relaxed ${t.text2}`}>
                    Ve al modo Visión y completa una partida para ver tu historial aquí.
                  </p>
                  <button onClick={() => navigate('/vision')} className={`${primaryBtn} mt-6`}>
                    Ir a Visión
                    <ArrowRightIcon />
                  </button>
                </div>
              )}
            </section>
          )}

          {tab === 'puzzles' && (
            <>
              <section className="mt-12 grid gap-6 lg:grid-cols-2">
                <div className={`rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className={`font-mono text-[10px] ${t.text3}`}>Racha actual</p>
                      <p className={`mt-2 text-sm leading-relaxed ${t.text2}`}>Días consecutivos haciendo al menos un ciclo</p>
                    </div>
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentColor }} />
                  </div>
                  {streakLoading ? (
                    <p className={`mt-8 font-display text-6xl leading-none ${t.text3}`}>–</p>
                  ) : (
                    <p className="mt-8 flex items-baseline gap-3">
                      <span className="font-display text-7xl leading-none tabular-nums" style={{ color: accentColor }}>{dayStreak}</span>
                      <span className={`text-sm ${t.text2}`}>{dayStreak === 1 ? 'día' : 'días'}</span>
                    </p>
                  )}
                  {streakLoading && <p className={`mt-3 font-mono text-[10px] ${t.text3}`}>Calculando racha…</p>}
                  {!streakLoading && dayStreak === 0 && (
                    <p className={`mt-3 text-xs leading-relaxed ${t.text3}`}>Completa un ciclo hoy para empezar tu racha.</p>
                  )}
                </div>

                <div className={`rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className={`font-display text-2xl leading-tight ${t.text}`}>
                        {monthLabel}
                      </h2>
                      <p className={`mt-1 text-sm ${t.text2}`}>Días que entrenaste este mes</p>
                    </div>
                    {streakLoading && <p className={`font-mono text-[10px] ${t.text3}`}>Cargando…</p>}
                  </div>

                  <div className="mt-6 grid grid-cols-7 gap-1">
                    {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => (
                      <div key={`${d}-${i}`} className={`pb-1 text-center font-mono text-[10px] ${t.text3}`}>{d}</div>
                    ))}
                    {Array.from({ length: startOffset }).map((_, i) => (
                      <div key={`empty-${i}`} className="aspect-square" />
                    ))}
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                      const hasActivity = monthActivity.has(day)
                      const isToday = day === todayDate
                      return (
                        <div key={day} className="flex aspect-square items-center justify-center">
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs tabular-nums"
                            style={{
                              backgroundColor: hasActivity ? accentColor : (dark ? '#252535' : '#D4CABF'),
                              color: hasActivity ? (dark ? '#0A0A0F' : '#F5F0E8') : isToday ? accentColor : (dark ? '#7A776E' : '#8A8478'),
                              fontWeight: isToday || hasActivity ? 700 : 400,
                              boxShadow: isToday && !hasActivity ? `inset 0 0 0 2px ${accentColor}` : undefined,
                            }}
                          >
                            {day}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </section>

              <section className={`mt-10 rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
                <div className="grid gap-6 md:grid-cols-3">
                  <div>
                    <label htmlFor="history-category" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Categoría</label>
                    <UiSelect
                      id="history-category"
                      dark={dark}
                      value={selectedCategory || ''}
                      options={categories.map(cat => ({ value: cat.id, label: cat.label }))}
                      onChange={(value) => { setSelectedCategory(value || null); setSelectedSubcategory(null); setSelectedBlockId(null); setShowAllBlocks(false); setAllBlocksData([]) }}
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
                    <label htmlFor="history-subcategory" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Subcategoría</label>
                    <UiSelect
                      id="history-subcategory"
                      dark={dark}
                      value={selectedSubcategory || ''}
                      options={subcategoriesForCategory.map(sub => ({ value: sub, label: sub }))}
                      onChange={(value) => { setSelectedSubcategory(value || null); setSelectedBlockId(null); setShowAllBlocks(false); setAllBlocksData([]) }}
                      disabled={!selectedCategory || subcategoriesForCategory.length === 0}
                      placeholder={!selectedCategory ? 'Elige una categoría…' : subcategoriesForCategory.length === 0 ? 'Sin subcategorías' : 'Elige una subcategoría…'}
                      ariaLabel="Subcategoría"
                    />
                    <p className={`mt-2 font-mono text-xs font-semibold tabular-nums ${t.text2}`}>
                      {!selectedCategory
                        ? 'Primero elige una categoría'
                        : subcategoriesForCategory.length === 0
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
                    <label htmlFor="history-block" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Bloque</label>
                    <UiSelect
                      id="history-block"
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
                              : 'Elige un bloque para ver intentos'}
                    </p>
                  </div>
                </div>

                {selectedCategory && blocksToShow.length > 0 && (
                  <div className={`mt-6 flex flex-wrap items-center gap-3 border-t ${t.border} pt-5`}>
                    <button onClick={toggleAllBlocks} disabled={allBlocksLoading} className={showAllBlocks ? primaryBtn : ghostBtn}>
                      <span className={`transition-transform ${showAllBlocks ? 'rotate-180' : ''}`}>
                        <ChevronDownIcon />
                      </span>
                      {showAllBlocks ? 'Ocultar resumen' : 'Ver resumen de todos los bloques'}
                    </button>
                    {allBlocksLoading && <span className={`font-mono text-[10px] ${t.text3}`}>Cargando…</span>}
                  </div>
                )}
              </section>

              {showAllBlocks && !allBlocksLoading && (
                <section className="mt-10">
                  <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
                    <h2 className={`font-display text-2xl md:text-3xl ${t.text}`}>Resumen de bloques</h2>
                    <span className={`font-mono text-xs font-semibold tabular-nums ${t.text2}`}>
                      <strong className={`font-bold ${t.accentText}`}>{allBlocksData.filter(b => b.attempts > 0).length}</strong>
                      {' de '}
                      <strong className={`font-bold ${t.text}`}>{allBlocksData.length}</strong>
                      {' completados'}
                    </span>
                  </div>
                  <div className={`overflow-hidden rounded-b-xl border border-t-0 ${t.border} ${t.bg2}`}>
                    {allBlocksData.map(({ block, attempts: cnt, bestAccuracy }, idx) => {
                      const done = cnt > 0
                      return (
                        <button
                          key={block.id}
                          onClick={() => { setSelectedBlockId(block.id); setShowAllBlocks(false) }}
                          className={`group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors ${t.ring} ${t.hoverBg} ${idx < allBlocksData.length - 1 ? `border-b ${t.border}` : ''}`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs tabular-nums ${t.border} ${t.bg3}`}
                            style={{ color: done ? accentColor : undefined }}
                          >
                            {idx + 1}
                          </span>
                          <span className={`min-w-0 flex-1 truncate text-sm font-medium ${done ? t.text : t.text3}`}>{block.name}</span>
                          {done ? (
                            <span className={`flex shrink-0 items-center gap-4 font-mono text-xs font-semibold tabular-nums ${t.text2}`}>
                              <span className="hidden sm:inline opacity-90"><strong className={`font-bold ${t.text}`}>{cnt}</strong> {cnt === 1 ? 'intento' : 'intentos'}</span>
                              <span className={`text-sm font-bold ${t.accentText}`}>{bestAccuracy.toFixed(0)}%</span>
                              <span className={t.text3}><ChevronRightIcon /></span>
                            </span>
                          ) : (
                            <span className={`shrink-0 font-mono text-[11px] font-semibold ${t.text2}`}>Sin intentos</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}

              {selectedBlockId && selectedBlock && loading && attempts.length === 0 ? (
                <section className={`mt-10 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-mono text-[11px] ${t.text3}`}>Cargando intentos…</p>
                </section>
              ) : selectedBlockId && selectedBlock && attempts.length > 0 ? (
                <section className="mt-12">
                  <div className={`overflow-hidden rounded-xl border ${t.border} ${t.bg2}`}>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        { label: 'Mejor score', value: String(Math.round(stats.bestScore)), sub: `en ${attempts.length} ${attempts.length === 1 ? 'intento' : 'intentos'}`, accent: true },
                        { label: 'Precisión', value: `${stats.avgAccuracy.toFixed(0)}%`, sub: 'promedio', accent: true },
                        { label: 'Mejor tiempo', value: `${stats.bestTime.toFixed(1)}s`, sub: 'en un intento', accent: false },
                        { label: 'Total', value: String(stats.totalAttempts), sub: 'entrenamientos', accent: false },
                      ].map((card, i) => (
                        <div key={card.label} className={`border-b px-6 py-6 text-center sm:border-b-0 ${i < 2 ? `sm:border-r ${t.border}` : ''} ${i === 1 ? 'border-b lg:border-b-0' : ''} ${i < 3 ? `lg:border-r ${t.border}` : ''} ${t.border}`}>
                          <p className={`font-mono text-[10px] ${t.text3}`}>{card.label}</p>
                          <p className="mt-3 font-display text-4xl leading-none tabular-nums" style={{ color: card.accent ? accentColor : undefined }}>
                            <span className={card.accent ? '' : t.text}>{card.value}</span>
                          </p>
                          <p className={`mt-2 font-mono text-[10px] ${t.text3}`}>{card.sub}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-12">
                    <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
                      <h2 className={`font-display text-2xl md:text-3xl ${t.text}`}>Últimos entrenamientos</h2>
                      <span className={`font-mono text-[10px] tabular-nums ${t.text3}`}>
                        {attempts.length} {attempts.length === 1 ? 'intento registrado' : 'intentos registrados'}
                      </span>
                    </div>
                    <div className={`overflow-hidden rounded-b-xl border border-t-0 ${t.border} ${t.bg2}`}>
                      {attempts.map((attempt, idx) => {
                        const date = new Date(attempt.createdAt)
                        const dateStr = date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })
                        const timeStr = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
                        const score = 1000 * attempt.solved - (attempt.totalTimeMs / 1000)
                        const isExpanded = expandedAttemptId === attempt.id
                        const hasFailed = attempt.failedPuzzles && attempt.failedPuzzles.length > 0

                        return (
                          <div key={attempt.id} className={idx < attempts.length - 1 ? `border-b ${t.border}` : ''}>
                            <button
                              className={`w-full px-5 py-5 text-left transition-colors ${t.ring} ${t.hoverBg}`}
                              onClick={() => setExpandedAttemptId(isExpanded ? null : attempt.id)}
                              aria-expanded={isExpanded}
                            >
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex min-w-0 flex-1 items-center gap-4">
                                  <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border ${t.border} ${t.bg3}`}>
                                    <p className={`font-mono text-[9px] uppercase ${t.text3}`}>{dateStr}</p>
                                    <p className={`font-mono text-xs tabular-nums ${t.text}`}>{timeStr}</p>
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className={`font-medium ${t.text}`}>Intento #{stats.totalAttempts - idx}</h3>
                                      {hasFailed ? (
                                        <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-medium" style={{ backgroundColor: 'rgba(231,76,60,0.12)', color: '#E74C3C' }}>
                                          {attempt.failedPuzzles.length} {attempt.failedPuzzles.length === 1 ? 'error' : 'errores'}
                                        </span>
                                      ) : (
                                        <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-medium" style={{ backgroundColor: 'rgba(39,174,96,0.12)', color: '#27ae60' }}>
                                          Perfecto
                                        </span>
                                      )}
                                    </div>
                                    <p className={`mt-1 truncate font-mono text-[11px] tabular-nums ${t.text3}`}>
                                      {(attempt.totalTimeMs / 1000).toFixed(1)} s · {attempt.solved}/{attempt.totalPuzzles} resueltos
                                    </p>
                                  </div>
                                </div>

                                <div className="hidden grid-cols-4 gap-6 sm:grid">
                                  <div className="text-right">
                                    <p className={`font-mono text-[9px] ${t.text3}`}>Score</p>
                                    <p className="mt-1 font-mono text-base tabular-nums" style={{ color: accentColor }}>{Math.round(score)}</p>
                                  </div>
                                  <div className="text-right">
                                    <p className={`font-mono text-[9px] ${t.text3}`}>Precisión</p>
                                    <p className={`mt-1 font-mono text-base tabular-nums ${t.text}`}>{attempt.accuracy.toFixed(0)}%</p>
                                  </div>
                                  <div className="text-right">
                                    <p className={`font-mono text-[9px] ${t.text3}`}>Errores</p>
                                    <p className={`mt-1 font-mono text-base tabular-nums ${t.text}`}>{attempt.errors}</p>
                                  </div>
                                  <div className="text-right">
                                    <p className={`font-mono text-[9px] ${t.text3}`}>Tiempo</p>
                                    <p className={`mt-1 font-mono text-base tabular-nums ${t.text}`}>{(attempt.totalTimeMs / 1000).toFixed(1)}s</p>
                                  </div>
                                </div>

                                <span className={`shrink-0 transition-transform duration-200 ${t.text3} ${isExpanded ? 'rotate-180' : ''}`}>
                                  <ChevronDownIcon />
                                </span>
                              </div>

                              <div className={`mt-4 h-1 w-full overflow-hidden rounded-full ${t.track}`}>
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${attempt.totalPuzzles > 0 ? (attempt.solved / attempt.totalPuzzles) * 100 : 0}%`, backgroundColor: accentColor }}
                                />
                              </div>
                            </button>

                            {isExpanded && (
                              <div className={`border-t ${t.border} px-5 py-5`}>
                                {hasFailed ? (
                                  <>
                                    <p className={`mb-3 font-mono text-[10px] ${t.text3}`}>Puzzles fallados en este ciclo</p>
                                    <div className="space-y-2">
                                      {attempt.failedPuzzles.map((fp) => (
                                        <button
                                          key={fp.puzzleId}
                                          onClick={() => window.open(`/puzzles?blockId=${attempt.blockId}&puzzleId=${fp.puzzleId}`, '_blank')}
                                          className={`group flex w-full items-center justify-between gap-3 rounded-lg border ${t.border} ${t.bg3} px-4 py-3 text-left transition-colors ${t.ring} ${t.hoverText}`}
                                        >
                                          <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-medium text-white" style={{ backgroundColor: '#E74C3C' }}>
                                              {fp.orderInBlock}
                                            </span>
                                            <span className="min-w-0">
                                              <span className={`block truncate text-sm font-medium ${t.text}`}>Puzzle #{fp.puzzleId}</span>
                                              <span className={`block font-mono text-[10px] ${t.text3}`}>Posición {fp.orderInBlock} en el bloque</span>
                                            </span>
                                          </div>
                                          <span className="flex shrink-0 items-center gap-3">
                                            <span className="rounded-md px-2 py-1 font-mono text-[10px] font-medium" style={{ backgroundColor: 'rgba(231,76,60,0.12)', color: '#E74C3C' }}>
                                              {fp.errors} {fp.errors === 1 ? 'error' : 'errores'}
                                            </span>
                                            <span className={t.text3}><ArrowRightIcon /></span>
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  </>
                                ) : (
                                  <div className="py-3 text-center">
                                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full text-white" style={{ backgroundColor: '#27ae60' }}>
                                      <CheckIcon />
                                    </span>
                                    <p className={`mt-3 text-sm font-medium ${t.text}`}>Ciclo perfecto</p>
                                    <p className={`mt-1 text-xs ${t.text3}`}>No fallaste ningún puzzle en este intento</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </section>
              ) : selectedBlockId && selectedBlock && attempts.length === 0 && !loading ? (
                <section className={`mt-10 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
                  <p className={`font-display text-3xl ${t.text}`}>Sin intentos en este bloque.</p>
                  <p className={`mx-auto mt-3 max-w-md text-sm leading-relaxed ${t.text2}`}>
                    Comienza un entrenamiento en Solo para ver tu historial aquí.
                  </p>
                  <button onClick={() => navigate('/solo')} className={`${primaryBtn} mt-6`}>
                    Ir a Solo
                    <ArrowRightIcon />
                  </button>
                </section>
              ) : null}
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
