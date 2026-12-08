import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Chessboard } from 'react-chessboard'
import { useAuth } from '../lib/auth'
import { saveVisionSession } from '../lib/api'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8']
const DURATION = 30

function randomSquare(exclude?: string): string {
  let sq: string
  do { sq = FILES[Math.floor(Math.random() * 8)] + RANKS[Math.floor(Math.random() * 8)] }
  while (sq === exclude)
  return sq
}

type IconName = 'home' | 'cycles' | 'solo' | 'puzzles' | 'vision' | 'history' | 'ranking' | 'blind' | 'openings' | 'endings'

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

function SwapIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3 4 7l4 4"/>
      <path d="M4 7h16"/>
      <path d="m16 21 4-4-4-4"/>
      <path d="M20 17H4"/>
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7Z"/>
    </svg>
  )
}

type Phase = 'idle' | 'playing' | 'done'

export default function Vision() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [dark, setDark] = useState(true)
  const [phase, setPhase] = useState<Phase>('idle')
  const [target, setTarget] = useState('')
  const [score, setScore] = useState(0)
  const [errors, setErrors] = useState(0)
  const [timeLeft, setTimeLeft] = useState(DURATION)
  const [flash, setFlash] = useState<{ sq: string; correct: boolean } | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [bestScore, setBestScore] = useState<number | null>(null)
  const [boardSize, setBoardSize] = useState(560)

  const scoreRef = useRef(0)
  const errorsRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const boardWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const saved = localStorage.getItem('wp_theme')
    if (saved) setDark(saved === 'dark')
    const stored = localStorage.getItem('vision_coords_best')
    if (stored) setBestScore(Number(stored))
  }, [])

  useEffect(() => {
    if (!user) navigate('/')
  }, [user, navigate])

  useEffect(() => {
    const el = boardWrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => {
      const width = Math.floor(el.getBoundingClientRect().width)
      if (width > 0) setBoardSize(Math.min(560, width))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    localStorage.setItem('wp_theme', next ? 'dark' : 'light')
  }

  const endGame = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('done')
    const finalScore = scoreRef.current
    const finalErrors = errorsRef.current
    const stored = localStorage.getItem('vision_coords_best')
    const prev = stored ? Number(stored) : 0
    if (finalScore > prev) {
      localStorage.setItem('vision_coords_best', String(finalScore))
      setBestScore(finalScore)
    }
    try {
      await saveVisionSession({ mode: 'coordinates', score: finalScore, errors: finalErrors, durationMs: DURATION * 1000 })
    } catch { /* silent */ }
  }, [])

  const startGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    scoreRef.current = 0
    errorsRef.current = 0
    setScore(0)
    setErrors(0)
    setTimeLeft(DURATION)
    setFlash(null)
    setTarget(randomSquare())
    setPhase('playing')
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { endGame(); return 0 }
        return prev - 1
      })
    }, 1000)
  }, [endGame])

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  const handleSquareClick = useCallback((square: string) => {
    if (phase !== 'playing') return
    const correct = square === target
    setFlash({ sq: square, correct })
    setTimeout(() => setFlash(null), 250)
    if (correct) {
      scoreRef.current += 1
      setScore(s => s + 1)
      setTarget(randomSquare(square))
    } else {
      errorsRef.current += 1
      setErrors(e => e + 1)
    }
  }, [phase, target])

  const customSquareStyles: Record<string, React.CSSProperties> = {}
  if (flash) {
    customSquareStyles[flash.sq] = {
      backgroundColor: flash.correct ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.6)',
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
  const primaryBtn = `inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold ${t.accentBg} ${t.accentInk} transition-opacity hover:opacity-90 disabled:opacity-50 ${t.ring}`
  const ghostBtn = `inline-flex items-center justify-center gap-2 rounded-lg border ${t.border} px-4 py-2.5 text-sm font-medium ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors disabled:opacity-50 ${t.ring}`
  const precision = score + errors > 0 ? Math.round(score / (score + errors) * 100) : 0
  const timerProgress = Math.max(0, Math.min(100, (timeLeft / DURATION) * 100))
  const timerWarning = phase === 'playing' && timeLeft <= 10
  const isRecord = phase === 'done' && score > 0 && bestScore !== null && score >= bestScore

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
          <p className={`font-mono text-[10px] ${t.text3}`}>Visión · coordenadas a contrarreloj</p>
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

  const stats = [
    { label: 'Tiempo', value: `${timeLeft}s`, color: timerWarning ? '#E74C3C' : undefined },
    { label: 'Correctas', value: String(score), color: '#27ae60' },
    { label: 'Errores', value: String(errors), color: errors > 0 ? '#E74C3C' : undefined },
    ...(bestScore !== null ? [{ label: 'Récord', value: String(bestScore), color: accentColor }] : []),
  ]

  return (
    <div className={`flex min-h-screen flex-col ${t.bg} ${t.text} transition-colors duration-300`}>
      <Nav />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-10 md:py-12">
          <section className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`font-mono text-[10px] ${t.text3}`}>Coordenadas a contrarreloj</p>
              <h1 className={`mt-3 font-display text-4xl leading-[0.95] tracking-[-0.02em] md:text-5xl ${t.text}`}>
                Visión.
              </h1>
            </div>
            <p className={`font-mono text-[11px] tabular-nums ${t.text3}`}>
              {DURATION} segundos{bestScore !== null ? ` · Récord ${bestScore}` : ''}
            </p>
          </section>

          <section className="mt-10 flex flex-col items-start justify-center gap-10 lg:flex-row">
            <div className="w-full max-w-[560px]">
              <div className={`rounded-xl border ${t.border} ${t.bg2} p-6`}>
                {phase === 'idle' && (
                  <>
                    <p className={`font-mono text-[10px] ${t.text3}`}>Coordenadas</p>
                    <h2 className={`mt-3 font-display text-3xl leading-tight ${t.text}`}>Encuentra la casilla.</h2>
                    <p className={`mt-2 max-w-md text-sm leading-relaxed ${t.text2}`}>
                      Haz clic en la casilla indicada lo más rápido que puedas. Tienes {DURATION} segundos.
                    </p>
                    <button onClick={startGame} className={`${primaryBtn} mt-5`}>
                      <PlayIcon />
                      Iniciar
                    </button>
                  </>
                )}

                {phase === 'playing' && (
                  <div className="flex flex-wrap items-end justify-between gap-5">
                    <div>
                      <p className={`font-mono text-[10px] ${t.text3}`}>Encuentra</p>
                      <p className="mt-2 font-mono text-6xl font-medium leading-none tabular-nums" style={{ color: accentColor }}>
                        {target}
                      </p>
                    </div>
                    <p className="font-mono text-3xl leading-none tabular-nums" style={{ color: timerWarning ? '#E74C3C' : accentColor }}>
                      {timeLeft}s
                    </p>
                  </div>
                )}

                {phase === 'done' && (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-5">
                      <div>
                        <p className={`font-mono text-[10px] ${t.text3}`}>Resultado</p>
                        <p className="mt-2 font-mono text-6xl font-medium leading-none tabular-nums" style={{ color: accentColor }}>
                          {score}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono text-[10px] ${t.text3}`}>Precisión</p>
                        <p className={`mt-2 font-display text-3xl leading-none ${t.text}`}>{precision}%</p>
                        <p className={`mt-1 font-mono text-[10px] ${t.text3}`}>{score} correctas · {errors} errores</p>
                      </div>
                    </div>
                    {isRecord && (
                      <p className="mt-4 text-sm font-medium" style={{ color: '#27ae60' }}>Nuevo récord.</p>
                    )}
                    <button onClick={startGame} className={`${primaryBtn} mt-5`}>
                      <PlayIcon />
                      Reintentar
                    </button>
                  </>
                )}
              </div>

              <div ref={boardWrapRef} className="mt-6 w-full">
                <div className="board-shadow overflow-hidden rounded-sm" style={{ width: boardSize, height: boardSize, maxWidth: '100%' }}>
                  <Chessboard
                    id="vision-coords"
                    boardWidth={boardSize}
                    position="start"
                    boardOrientation={flipped ? 'black' : 'white'}
                    onSquareClick={handleSquareClick}
                    customSquareStyles={customSquareStyles}
                    arePiecesDraggable={false}
                    customDarkSquareStyle={{ backgroundColor: '#b58863' }}
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5' }}
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-4">
                <p className={`inline-flex items-center gap-2 font-mono text-[11px] ${t.text2}`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                  Vista de {flipped ? 'negras' : 'blancas'}
                </p>
                <p className={`font-mono text-[11px] tabular-nums ${t.text3}`}>{DURATION} segundos</p>
              </div>
            </div>

            <aside className="w-full max-w-[560px] shrink-0 space-y-6 lg:sticky lg:top-32 lg:w-80">
              <section className={`overflow-hidden rounded-xl border ${t.border} ${t.bg2}`}>
                <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} px-6 py-4`}>
                  <h2 className={`font-display text-2xl ${t.text}`}>Marcadores</h2>
                  <span className={`font-mono text-[10px] tabular-nums ${t.text3}`}>{timeLeft}/{DURATION}s</span>
                </div>
                <div>
                  {stats.map((stat, i) => (
                    <div key={stat.label} className={`px-6 py-4 ${i < stats.length - 1 ? `border-b ${t.border}` : ''}`}>
                      <div className="flex items-center justify-between gap-4">
                        <span className={`font-mono text-[10px] ${t.text3}`}>{stat.label}</span>
                        <span
                          className="font-mono text-lg tabular-nums"
                          style={{ color: stat.color || (dark ? '#E8E6E0' : '#1A1814') }}
                        >
                          {stat.value}
                        </span>
                      </div>
                      {stat.label === 'Tiempo' && (
                        <div className={`mt-3 h-1 w-full overflow-hidden rounded-full ${t.track}`}>
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${timerProgress}%`, backgroundColor: timerWarning ? '#E74C3C' : accentColor }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <section className={`overflow-hidden rounded-xl border ${t.border} ${t.bg2}`}>
                <div className={`border-b ${t.border} px-6 py-4`}>
                  <h2 className={`font-display text-2xl ${t.text}`}>Controles</h2>
                </div>
                <div className="space-y-3 px-6 py-5">
                  <button onClick={() => setFlipped(f => !f)} className={`${ghostBtn} w-full`}>
                    <SwapIcon />
                    Cambiar a vista de {flipped ? 'blancas' : 'negras'}
                  </button>
                  <p className={`text-xs leading-relaxed ${t.text3}`}>
                    La orientación no detiene el temporizador y se puede cambiar en cualquier momento.
                  </p>
                </div>
              </section>
            </aside>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
