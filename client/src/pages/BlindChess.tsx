import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Chess } from 'chess.js'
import { useAuth } from '../lib/auth'
import { fetchBlindPuzzle, advanceBlindPuzzle, BlindPuzzle } from '../lib/api'

const errorSound = new Audio('/sounds/error.mp3')
const correctSound = new Audio('/sounds/correct.mp3')
errorSound.preload = 'auto'
correctSound.preload = 'auto'

function normalizeNotation(input: string): string {
  return input
    .replace(/^D/g, 'Q').replace(/^T/g, 'R').replace(/^A/g, 'B').replace(/^C/g, 'N').replace(/^R(?=[a-h\d])/g, 'K')
    .replace(/xD/g, 'xQ').replace(/xT/g, 'xR').replace(/xA/g, 'xB').replace(/xC/g, 'xN')
}

const MEMORIZE_SECONDS = 60

function parseFenToPieces(fen: string): { white: string[]; black: string[] } {
  const board = fen.split(' ')[0]
  const white: string[] = []
  const black: string[] = []
  const pieceNames: Record<string, string> = {
    K: 'Rey', Q: 'Dama', R: 'Torre', B: 'Alfil', N: 'Caballo', P: 'Peón'
  }
  let rank = 8, file = 0
  for (const ch of board) {
    if (ch === '/') { rank--; file = 0; continue }
    if (!isNaN(Number(ch))) { file += Number(ch); continue }
    const square = 'abcdefgh'[file] + rank
    const name = pieceNames[ch.toUpperCase()] || ch.toUpperCase()
    if (ch === ch.toUpperCase()) white.push(`${name} ${square}`)
    else black.push(`${name} ${square}`)
    file++
  }
  return { white, black }
}

type Phase = 'intro' | 'memorize' | 'input' | 'opponent' | 'correct' | 'wrong'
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

function CheckIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5"/>
    </svg>
  )
}

export default function BlindChess() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [puzzle, setPuzzle] = useState<BlindPuzzle | null>(null)
  const [loading, setLoading] = useState(true)
  const [phase, setPhase] = useState<Phase>('intro')
  const [timeLeft, setTimeLeft] = useState(MEMORIZE_SECONDS)
  const [inputValue, setInputValue] = useState('')
  const [solutionIndex, setSolutionIndex] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [opponentMove, setOpponentMove] = useState<string | null>(null)
  const [opponentTimeLeft, setOpponentTimeLeft] = useState(MEMORIZE_SECONDS)
  const [game, setGame] = useState<Chess | null>(null)
  const [dark, setDark] = useState(true)

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const saved = localStorage.getItem('wp_theme')
    if (saved) setDark(saved === 'dark')
  }, [])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    localStorage.setItem('wp_theme', next ? 'dark' : 'light')
  }

  function stopTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  function focusInputSoon() {
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  function goToInput() {
    setPhase('input')
    focusInputSoon()
  }

  function finishOpponentPhase() {
    stopTimer()
    setOpponentMove(null)
    if (puzzle && solutionIndex + 2 < puzzle.solution.length) {
      setSolutionIndex(si => si + 2)
      goToInput()
    } else {
      void handleAdvance()
    }
  }

  function answerNow() {
    if (phase === 'memorize') {
      stopTimer()
      setTimeLeft(0)
      goToInput()
      return
    }
    if (phase === 'opponent') {
      setOpponentTimeLeft(0)
      finishOpponentPhase()
    }
  }

  const loadPuzzle = useCallback(async () => {
    setLoading(true)
    try {
      const p = await fetchBlindPuzzle()
      setPuzzle(p)
      const g = new Chess()
      g.load(p.fen)
      setGame(g)
      setPhase('memorize')
      setTimeLeft(MEMORIZE_SECONDS)
      setSolutionIndex(0)
      setInputValue('')
      setError(null)
      setOpponentMove(null)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user) { navigate('/'); return }
    // Solo cargamos puzzle, no arrancamos todavía (la intro lo hará)
    fetchBlindPuzzle().then(p => {
      setPuzzle(p)
      const g = new Chess()
      g.load(p.fen)
      setGame(g)
      setLoading(false)
    }).catch(console.error)
  }, [user, navigate])

  // Timer memorización — solo corre en fase 'memorize'
  useEffect(() => {
    if (phase !== 'memorize') return
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          stopTimer()
          goToInput()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => stopTimer()
  }, [phase])

  // Timer movimiento rival
  useEffect(() => {
    if (phase !== 'opponent') return
    setOpponentTimeLeft(MEMORIZE_SECONDS)
    timerRef.current = setInterval(() => {
      setOpponentTimeLeft(prev => {
        if (prev <= 1) {
          finishOpponentPhase()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => stopTimer()
    // finishOpponentPhase usa el estado al entrar en la fase; no reiniciar el timer si cambia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  async function handleAdvance() {
    try {
      await advanceBlindPuzzle()
      correctSound.currentTime = 0; correctSound.play()
      setPhase('correct')
      setTimeout(() => loadPuzzle(), 1500)
    } catch (e) { console.error(e) }
  }

  function handleSubmit() {
    if (!puzzle || !game) return
    const input = inputValue.trim()
    if (!input) return

    const expectedSAN = puzzle.solution[solutionIndex]
    const gameCopy = new Chess()
    gameCopy.load(game.fen())

    const normalized = normalizeNotation(input)
    let moveResult
    try { moveResult = gameCopy.move(normalized) } catch { moveResult = null }
    if (!moveResult) {
      const cleanInput = input.replace(/[+#]/g, '').trim()
      try { moveResult = gameCopy.move(cleanInput) } catch { moveResult = null }
      if (!moveResult) {
        try { moveResult = gameCopy.move(input) } catch { }
      }
    }

    if (!moveResult) {
      setError('Notación inválida')
      return
    }

    let expectedResult
    try {
      const tempGame = new Chess()
      tempGame.load(game.fen())
      const cleanExpected = expectedSAN.replace(/[+#]/g, '').trim()
      expectedResult = tempGame.move(cleanExpected)
    } catch { expectedResult = null }

    if (!expectedResult || moveResult.from !== expectedResult.from || moveResult.to !== expectedResult.to) {
      errorSound.currentTime = 0; errorSound.play()
      setError(`Incorrecto. La respuesta era: ${expectedSAN}`)
      setPhase('wrong')
      setTimeout(() => {
        setPhase('input')
        setError(null)
        setInputValue('')
        focusInputSoon()
      }, 2000)
      return
    }

    setGame(gameCopy)
    setInputValue('')
    setError(null)

    const rivalIndex = solutionIndex + 1
    if (rivalIndex < puzzle.solution.length) {
      const rivalSAN = puzzle.solution[rivalIndex]
      const gameWithRival = new Chess()
      gameWithRival.loadPgn(gameCopy.pgn())
      try { gameWithRival.move(rivalSAN) } catch { }
      setGame(gameWithRival)
      setOpponentMove(rivalSAN)
      setPhase('opponent')
    } else {
      void handleAdvance()
    }
  }

  function startPuzzle() {
    setPhase('memorize')
    setTimeLeft(MEMORIZE_SECONDS)
    setSolutionIndex(0)
    setInputValue('')
    setError(null)
    setOpponentMove(null)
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
                  {idx < NAV_ITEMS.length - 1 && <span className={`w-px h-3 ${t.track}`} />}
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
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className={`font-display text-lg leading-none ${t.text}`}>Woodpecker</span>
          </div>
          <p className={`font-mono text-[10px] ${t.text3}`}>Ciego · entrenamiento sin tablero</p>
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

  // ── INTRO SCREEN ────────────────────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <div className={`min-h-screen ${t.bg} ${t.text} flex flex-col transition-colors duration-300`}>
        <Nav />
        <main className="flex-1">
          <div className="max-w-6xl mx-auto px-6 py-14 md:py-20">
            <section>
              <p className={`font-mono text-[11px] ${t.text3}`}>Entrenamiento sin tablero</p>
              <h1 className={`mt-5 font-display text-6xl sm:text-7xl md:text-8xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
                Ajedrez ciego.
              </h1>
              <p className={`mt-7 max-w-2xl text-base md:text-lg leading-relaxed ${t.text2}`}>
                Entrena tu visión del tablero resolviendo posiciones sin ver las piezas.
                Solo tienes la lista de piezas y sus coordenadas.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={startPuzzle}
                  disabled={!puzzle || loading}
                  className={primaryBtn}
                >
                  Comenzar
                </button>
                {puzzle ? (
                  <p className={`font-mono text-[11px] ${t.text3}`}>
                    Puzzle {puzzle.currentNumber} de {puzzle.total}
                  </p>
                ) : (
                  <p className={`font-mono text-[11px] ${t.text3}`}>{loading ? 'Cargando puzzle…' : 'Sin puzzle disponible'}</p>
                )}
              </div>
            </section>

            <section className="mt-14 md:mt-20 grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div>
                <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
                  <h2 className={`font-display text-2xl md:text-3xl ${t.text}`}>Cómo funciona</h2>
                  <span className={`font-mono text-[10px] ${t.text3}`}>4 pasos</span>
                </div>
                <div className={`border-b ${t.border}`}>
                  {[
                    { n: '01', title: 'Memoriza la posición', desc: `Tienes ${MEMORIZE_SECONDS} segundos para recordar dónde está cada pieza. El tablero está vacío: solo ves coordenadas. Si lo tienes claro antes, pulsa «Contestar ya».` },
                    { n: '02', title: 'Escribe tu movimiento', desc: 'Al acabar el tiempo —o al pulsar «Contestar ya»— escribe la mejor jugada en notación algebraica (Dh5+, Cf3, O-O).' },
                    { n: '03', title: 'Respuesta rival', desc: 'Si el rival responde, verás su jugada. Puedes responder en cuanto la tengas memorizada, sin esperar al final.' },
                    { n: '04', title: 'Completa la secuencia', desc: 'Resuelve todas las jugadas de la línea para avanzar al siguiente puzzle. Los puzzles se desbloquean en orden.' },
                  ].map(step => (
                    <div key={step.n} className={`flex gap-5 border-b last:border-0 ${t.border} py-6`}>
                      <span className={`font-mono text-[11px] ${t.accentText} pt-1`}>{step.n}</span>
                      <div>
                        <h3 className={`font-display text-xl leading-tight ${t.text}`}>{step.title}</h3>
                        <p className={`mt-2 text-sm leading-relaxed ${t.text2}`}>{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
                  <h2 className={`font-display text-2xl md:text-3xl ${t.text}`}>Notación</h2>
                  <span className={`font-mono text-[10px] ${t.text3}`}>ES / EN</span>
                </div>
                <div className={`border-b ${t.border}`}>
                  {[
                    { es: 'D · Dama', en: 'Q' },
                    { es: 'T · Torre', en: 'R' },
                    { es: 'A · Alfil', en: 'B' },
                    { es: 'C · Caballo', en: 'N' },
                    { es: 'R · Rey', en: 'K' },
                    { es: 'O-O · Enroque', en: 'O-O-O' },
                  ].map(item => (
                    <div key={item.es} className={`flex items-center justify-between gap-4 border-b last:border-0 ${t.border} py-3`}>
                      <span className={`text-sm ${t.text2}`}>{item.es}</span>
                      <span className={`font-mono text-sm ${t.text}`}>{item.en}</span>
                    </div>
                  ))}
                </div>
                <p className={`mt-4 text-xs leading-relaxed ${t.text3}`}>
                  Puedes escribir en notación española o inglesa. Los símbolos de jaque y mate son opcionales.
                </p>
              </div>
            </section>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  // ── PUZZLE SCREEN ───────────────────────────────────────────────────────────
  if (!puzzle || !game) {
    return (
      <div className={`min-h-screen ${t.bg} ${t.text} flex flex-col transition-colors duration-300`}>
        <Nav />
        <main className="flex flex-1 items-center justify-center px-6">
          <p className={`font-mono text-[11px] ${t.text3}`}>Cargando puzzle…</p>
        </main>
      </div>
    )
  }

  const pieces = parseFenToPieces(puzzle.fen)
  const playerColor = puzzle.fen.split(' ')[1] === 'w' ? 'Blancas' : 'Negras'
  const rivalColor = playerColor === 'Blancas' ? 'Negras' : 'Blancas'
  const activeTimer = phase === 'memorize' ? timeLeft : opponentTimeLeft
  const timerWarning = activeTimer <= 10 && (phase === 'memorize' || phase === 'opponent')
  const timerProgress = Math.max(0, Math.min(100, (activeTimer / MEMORIZE_SECONDS) * 100))
  const moveNumber = Math.floor(solutionIndex / 2) + 1
  const progress = puzzle.total > 0 ? Math.min(100, (puzzle.currentNumber / puzzle.total) * 100) : 0

  return (
    <div className={`min-h-screen ${t.bg} ${t.text} flex flex-col transition-colors duration-300`}>
      <Nav />
      <main className="flex-1">
        <div className="max-w-6xl mx-auto w-full px-6 py-8 md:py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`font-mono text-[10px] ${t.text3}`}>Ajedrez ciego</p>
              <h1 className={`mt-3 font-display text-4xl md:text-5xl leading-[0.95] tracking-[-0.02em] ${t.text}`}>
                {phase === 'memorize' ? 'Memoriza.' : phase === 'opponent' ? 'Respuesta rival.' : phase === 'correct' ? 'Correcto.' : 'Tu turno.'}
              </h1>
            </div>
            <p className={`font-mono text-[11px] tabular-nums ${t.text3}`}>
              Puzzle {puzzle.currentNumber} de {puzzle.total}
            </p>
          </div>

          <div className={`mt-6 h-0.5 w-full overflow-hidden rounded-full ${t.track}`}>
            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${progress}%`, backgroundColor: accentColor }} />
          </div>

          <div className="mt-10 flex flex-col gap-10 lg:flex-row lg:items-start">
            <div className="order-2 w-full max-w-[480px] shrink-0 lg:order-1">
              <div className={`aspect-square w-full overflow-hidden rounded-xl border ${t.border}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)' }}>
                {Array.from({ length: 64 }).map((_, i) => {
                  const row = Math.floor(i / 8)
                  const col = i % 8
                  const isDark = (row + col) % 2 === 1
                  const rank = 8 - row
                  const file = 'abcdefgh'[col]
                  const labelColor = isDark ? '#f0d9b5' : '#b58863'
                  return (
                    <div
                      key={i}
                      className="relative aspect-square"
                      style={{ backgroundColor: isDark ? '#b58863' : '#f0d9b5' }}
                    >
                      {col === 0 && (
                        <span className="absolute left-1 top-1 font-mono text-[9px] leading-none" style={{ color: labelColor }}>{rank}</span>
                      )}
                      {row === 7 && (
                        <span className="absolute bottom-1 right-1 font-mono text-[9px] leading-none" style={{ color: labelColor }}>{file}</span>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="mt-3 flex items-center justify-between gap-4">
                <p className={`inline-flex items-center gap-2 font-mono text-[11px] ${t.text2}`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                  Juegas con {playerColor}
                </p>
                <p className={`font-mono text-[11px] tabular-nums ${t.text3}`}>{puzzle.currentNumber} / {puzzle.total}</p>
              </div>
            </div>

            <div className="order-1 min-w-0 flex-1 space-y-6 lg:order-2 lg:max-w-[620px]">
              {(phase === 'memorize' || phase === 'opponent') && (
                <section className={`rounded-xl border ${t.border} ${t.bg2} p-6`}>
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <p className={`font-mono text-[10px] ${t.text3}`}>
                        {phase === 'memorize' ? 'Memorizando' : `Respuesta de ${rivalColor}`}
                      </p>
                      <p className={`mt-2 text-sm leading-relaxed ${t.text2}`}>
                        {phase === 'memorize'
                          ? 'Recuerda la posición antes de responder.'
                          : 'Memoriza la jugada rival antes de continuar.'}
                      </p>
                    </div>
                    <p
                      className="font-mono text-4xl leading-none tabular-nums"
                      style={{ color: timerWarning ? '#E74C3C' : accentColor }}
                    >
                      {activeTimer}
                    </p>
                  </div>

                  {phase === 'opponent' && opponentMove && (
                    <p className="mt-5 font-mono text-5xl leading-none" style={{ color: accentColor }}>{opponentMove}</p>
                  )}

                  <div className={`mt-5 h-1 w-full overflow-hidden rounded-full ${t.track}`}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${timerProgress}%`, backgroundColor: timerWarning ? '#E74C3C' : accentColor }}
                    />
                  </div>

                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button onClick={answerNow} className={`${primaryBtn} shrink-0`}>
                      {phase === 'memorize' ? 'Contestar ya' : 'Responder ya'}
                    </button>
                    <p className={`text-xs leading-relaxed ${t.text3}`}>
                      Detiene el temporizador y abre tu respuesta.
                    </p>
                  </div>
                </section>
              )}

              {phase === 'memorize' && (
                <section className={`rounded-xl border ${t.border} ${t.bg2} p-6`}>
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className={`font-display text-2xl ${t.text}`}>Posiciones</h2>
                    <span className={`font-mono text-[10px] ${t.text3}`}>Sin tablero</span>
                  </div>
                  <div className={`mt-5 space-y-5 border-t ${t.border} pt-5`}>
                    <div>
                      <p className={`flex items-center gap-2 font-mono text-[10px] ${t.accentText}`}>
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                        Blancas
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {pieces.white.map((p, i) => (
                          <span key={i} className={`rounded-lg border ${t.bg3} ${t.border} px-2.5 py-1.5 font-mono text-xs ${t.text}`}>{p}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className={`font-mono text-[10px] ${t.text3}`}>Negras</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {pieces.black.map((p, i) => (
                          <span key={i} className={`rounded-lg border ${t.bg3} ${t.border} px-2.5 py-1.5 font-mono text-xs ${t.text}`}>{p}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {(phase === 'input' || phase === 'wrong') && (
                <section className={`rounded-xl border ${t.border} ${t.bg2} p-6`}>
                  <p className={`font-mono text-[10px] ${t.text3}`}>Tu movimiento</p>
                  <h2 className={`mt-2 font-display text-2xl ${t.text}`}>
                    {playerColor} · jugada {moveNumber}
                  </h2>

                  {error && (
                    <div
                      className="mt-4 rounded-lg border px-4 py-3 text-sm font-medium"
                      style={{ backgroundColor: 'rgba(231,76,60,0.08)', borderColor: 'rgba(231,76,60,0.3)', color: '#E74C3C' }}
                    >
                      {error}
                    </div>
                  )}

                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputValue}
                      onChange={e => { setInputValue(e.target.value); setError(null) }}
                      onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                      placeholder="ej. Dh5+, Cf3, O-O"
                      className={`min-w-0 flex-1 rounded-lg border px-4 py-3 font-mono text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                      disabled={phase === 'wrong'}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                    />
                    <button
                      onClick={handleSubmit}
                      disabled={phase === 'wrong'}
                      className={`${primaryBtn} shrink-0`}
                    >
                      Responder
                    </button>
                  </div>
                  <p className={`mt-3 text-xs leading-relaxed ${t.text3}`}>
                    Notación algebraica en español o inglés. Enter para confirmar.
                  </p>
                </section>
              )}

              {phase === 'correct' && (
                <section className={`rounded-xl border p-6 ${t.bg2}`} style={{ borderColor: 'rgba(39,174,96,0.55)' }}>
                  <div className="flex items-center gap-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full text-white" style={{ backgroundColor: '#27ae60' }}>
                      <CheckIcon />
                    </span>
                    <div>
                      <h2 className="font-display text-2xl" style={{ color: '#27ae60' }}>Correcto.</h2>
                      <p className={`mt-1 text-sm ${t.text2}`}>Cargando siguiente puzzle…</p>
                    </div>
                  </div>
                </section>
              )}

              {phase === 'memorize' && (
                <p className={`text-xs leading-relaxed ${t.text3}`}>
                  Cuando el tiempo termine deberás escribir el mejor movimiento sin ver las piezas.
                  Si ya lo tienes claro, pulsa «Contestar ya».
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
