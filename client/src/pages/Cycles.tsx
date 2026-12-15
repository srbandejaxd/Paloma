	import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react'
    import { flushSync } from 'react-dom'
	import { Chess } from 'chess.js'
	import { useNavigate, useLocation } from 'react-router-dom'
	import { useAuth } from '../lib/auth'
	import {
	  fetchMacrocycles, createMacrocycle, fetchMacrocycle,
	  fetchCycle, fetchReview, startReviewSession,
	  fetchSessionPuzzle, submitSessionPuzzle, endReviewSession,
	  Macrocycle, Cycle, Review, ReviewSession, ReviewConfig,
	  CyclePuzzle, updateMacrocycleConfig, deleteMacrocycle
	} from '../lib/api'
	import PuzzleBoard from '../components/Board/PuzzleBoard'
import UiSelect from '../components/UiSelect'
	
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
	
	const CATEGORIES = [
	  { id: 'palomita', label: 'Woodpecker Method' },
	  { id: 'woodpecker_method2', label: 'Woodpecker Method 2' },
	  { id: '1001_exercises', label: '1001 Chess Exercises for Beginners' },
	  { id: '1001_club_players', label: '1001 Chess Exercises for Club Players' },
	  { id: '1001_advanced_club_players', label: '1001 Chess Exercises for Advanced Club Players' },
	]
	
	const DEFAULT_REVIEW_CONFIG = [
	  { review_number: 1, days_work: 10, days_rest: 1 },
	  { review_number: 2, days_work: 7, days_rest: 3 },
	  { review_number: 3, days_work: 4, days_rest: 5 },
	  { review_number: 4, days_work: 1, days_rest: 7 },
	]
	
	const SUBCATEGORY_LABELS: Record<string, { label: string; color: string }> = {
	  'Easy Exercises':              { label: 'Fácil',        color: '#27ae60' },
	  'Intermediate Exercises 1':    { label: 'Intermedio I',  color: '#f39c12' },
	  'Intermediate Exercises 2':    { label: 'Intermedio II', color: '#e67e22' },
	  'Advanced Exercises':          { label: 'Avanzado',      color: '#e74c3c' },
	  'Ejercicios de Educacion Publica': { label: 'Educación Pública', color: '#27ae60' },
	  'Ejercicios de Examen':        { label: 'Examen',        color: '#f39c12' },
	  'Ejercicios de Nivel Academico': { label: 'Nivel Académico', color: '#e67e22' },
	  'Ejercicios de Dificultad Media': { label: 'Dificultad Media', color: '#e74c3c' },
	  'Ejercicios de Dificultad Dificil': { label: 'Difícil',   color: '#8e44ad' },
	  'Ejercicios de Dificultad Experta': { label: 'Experto',   color: '#2c3e50' },
	}
	
	const errorSound = new Audio('/sounds/error.mp3')
	errorSound.preload = 'auto'
	


	type Screen = 'intro' | 'list' | 'macrocycle' | 'cycle' | 'review' | 'session' | 'create'
	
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

	function TrashIcon() {
	  return (
	    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
	      <path d="M3 6h18"/>
	      <path d="M8 6V4h8v2"/>
	      <path d="M19 6l-1 14H6L5 6"/>
	      <path d="M10 11v5M14 11v5"/>
	    </svg>
	  )
	}

	function LightbulbIcon() {
	  return (
	    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
	      <path d="M9 18h6"/>
	      <path d="M10 22h4"/>
	      <path d="M12 2a7 7 0 0 0-4 12.7V18h8v-3.3A7 7 0 0 0 12 2Z"/>
	    </svg>
	  )
	}
	
	function formatHMS(ms: number): string {
	  const s = Math.max(0, Math.floor(ms / 1000))
	  const h = Math.floor(s / 3600)
	  const m = Math.floor((s % 3600) / 60)
	  const sec = s % 60
	  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
	  return `${m}:${String(sec).padStart(2, '0')}`
	}
	
	function formatDuration(hoursPerDay: number): string {
  const totalMinutes = Math.round(hoursPerDay * 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  if (h === 0) return `${m}min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}

function formatDate(iso: string): string {
	  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
	}
	
	function timeUntil(iso: string): string {
	  const diff = new Date(iso).getTime() - Date.now()
	  if (diff <= 0) return 'Disponible ahora'
	  const h = Math.floor(diff / 3600000)
	  const m = Math.floor((diff % 3600000) / 60000)
	  return `${h}h ${m}m`
	}

	function CycleCurve({ accent, muted, rule }: { accent: string; muted: string; rule: string }) {
	  const reviews = [
	    { x: 80, y: 48, label: 'R1' },
	    { x: 176, y: 64, label: 'R2' },
	    { x: 320, y: 58, label: 'R3' },
	    { x: 480, y: 54, label: 'R4' },
	  ]
	  const amber = 'M80 48 C96 116 128 150 176 168 L176 64 C200 102 244 122 320 132 L320 58 C346 84 394 100 480 104 L480 54 C496 66 526 72 576 74'

	  return (
	    <svg viewBox="0 0 640 320" className="w-full h-auto" role="img" aria-labelledby="cycle-curve-title cycle-curve-desc">
	      <title id="cycle-curve-title">Curva del olvido con y sin repasos espaciados</title>
	      <desc id="cycle-curve-desc">La línea discontinua muestra la caída de la retención sin repaso. La línea ámbar muestra cómo cuatro repasos, con descansos crecientes, reinician la curva y mantienen la retención más alta.</desc>
	      <defs>
	        <linearGradient id="cycle-curve-fill" x1="0" y1="0" x2="0" y2="1">
	          <stop offset="0%" stopColor={accent} stopOpacity="0.13" />
	          <stop offset="100%" stopColor={accent} stopOpacity="0" />
	        </linearGradient>
	      </defs>

	      {[92, 152, 212].map(y => (
	        <line key={y} x1="64" y1={y} x2="576" y2={y} stroke={rule} strokeWidth="0.7" opacity="0.55" />
	      ))}
	      {[192, 320, 448].map(x => (
	        <line key={x} x1={x} y1="32" x2={x} y2="272" stroke={rule} strokeWidth="0.7" strokeDasharray="2 5" opacity="0.45" />
	      ))}
	      <path d="M64 272H576M64 32V272" stroke={rule} strokeWidth="1" />

	      {[['100', 32], ['75', 92], ['50', 152], ['25', 212], ['0', 272]].map(([label, y]) => (
	        <text key={label} x="52" y={Number(y) + 3} fill={muted} fontSize="9" fontFamily="'JetBrains Mono', monospace" textAnchor="end">{label}</text>
	      ))}
	      <text x="64" y="20" fill={muted} fontSize="9" fontFamily="'JetBrains Mono', monospace">retención</text>
	      <text x="576" y="296" fill={muted} fontSize="9" fontFamily="'JetBrains Mono', monospace" textAnchor="end">tiempo</text>

	      <path d={amber} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
	      <path d={`${amber} L576 272 L80 272 Z`} fill="url(#cycle-curve-fill)" stroke="none" />
	      <path d="M80 48 C180 82 340 206 560 252" fill="none" stroke={muted} strokeWidth="1.4" strokeDasharray="4 5" opacity="0.85" />

	      {reviews.map(r => (
	        <g key={r.label}>
	          <line x1={r.x} y1={r.y} x2={r.x} y2="272" stroke={rule} strokeWidth="0.8" strokeDasharray="2 4" />
	          <circle cx={r.x} cy={r.y} r="3.6" fill={accent} />
	          <text x={r.x} y="292" fill={muted} fontSize="9.5" fontFamily="'JetBrains Mono', monospace" textAnchor="middle">{r.label}</text>
	        </g>
	      ))}
	    </svg>
	  )
	}
	
	const BOOK_INFO: Record<string, { description: string; meta: string }> = {
	  palomita: {
	    description: 'El método clásico de repetición espaciada: el mismo set de puzzles en cuatro repasos con descansos crecientes.',
	    meta: '22 bloques · 1129 puzzles',
	  },
	  woodpecker_method2: {
	    description: 'Segunda vuelta del método Woodpecker, con más puzzles y una vuelta de tuerca a los repasos.',
	    meta: '21 bloques · 1031 puzzles',
	  },
	  '1001_exercises': {
	    description: 'De F. Masetti & R. Messa: 1001 ejercicios tácticos para principiantes organizados por temas — mates, clavadas, ataques dobles, promociones y más.',
	    meta: '17 bloques · 985 puzzles',
	  },
	  '1001_club_players': {
	    description: 'De Frank Erwich: ejercicios tácticos para jugadores de club, por capítulos — eliminación de la defensa, ataque doble, descubiertas, mates y más.',
	    meta: '11 bloques · 840 puzzles',
	  },
	  '1001_advanced_club_players': {
	    description: 'De Frank Erwich: ejercicios avanzados para jugadores de club — jugadas intermedias, jugadas automáticas, trampas y cálculo.',
	    meta: '11 bloques · 767 puzzles',
	  },
	}

	function BookCover({ categoryId, label, accent, muted, border, borderColor }: { categoryId: string; label: string; accent: string; muted: string; border: string; borderColor: string }) {
	  const [failed, setFailed] = useState(false)
	  useEffect(() => { setFailed(false) }, [categoryId])
	  const initials = label.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

	  if (failed) {
	    return (
	      <div
	        className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-3 rounded-lg border p-6 text-center"
	        style={{ borderColor, backgroundColor: `${accent}0d` }}
	        aria-label={`Portada de ${label} (pendiente de subir)`}
	      >
	        <span className="font-display text-5xl leading-none" style={{ color: accent }}>{initials}</span>
	        <span className={`max-w-[14rem] font-mono text-[10px] leading-relaxed ${muted}`}>{label}</span>
	        <span className={`font-mono text-[9px] ${muted}`}>portada pendiente · /portadas/{categoryId}.jpg</span>
	      </div>
	    )
	  }

	  return (
	    <img
	      src={`/portadas/${categoryId}.jpg`}
	      alt={`Portada de ${label}`}
	      onError={() => setFailed(true)}
	      className="aspect-[3/4] w-full rounded-lg border object-cover"
	      style={{ borderColor }}
	      draggable={false}
	    />
	  )
	}

	export default function Cycles() {
	  const { user, logout } = useAuth()
	  const navigate = useNavigate()
	  const location = useLocation()
	  const [dark, setDark] = useState(true)
	  const [screen, setScreen] = useState<Screen>('intro')
	
	  // Data states
	  const [macrocycles, setMacrocycles] = useState<Macrocycle[]>([])
	  const [activeMacrocycle, setActiveMacrocycle] = useState<Macrocycle | null>(null)
	  const [activeCycle, setActiveCycle] = useState<(Cycle & { reviews: Review[]; category: string; hoursPerDay: number }) | null>(null)
	  const [activeReview, setActiveReview] = useState<(Review & { sessions: ReviewSession[]; category: string; hoursPerDay: number; cycleStart: number }) | null>(null)
	
	  // Session state
	  const [sessionId, setSessionId] = useState<number | null>(null)
	  const [currentPuzzle, setCurrentPuzzle] = useState<CyclePuzzle | null>(null)
	  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null)
	  const [sessionLimitMs, setSessionLimitMs] = useState<number>(0)
	  const [elapsed, setElapsed] = useState(0)
	  const [puzzleIndex, setPuzzleIndex] = useState(0)
	  const [solutionStep, setSolutionStep] = useState(0)
	  const [puzzleAttempts, setPuzzleAttempts] = useState(0)
	  const [hintUsed, setHintUsed] = useState(false)
	  const [hintSquare, setHintSquare] = useState<string | null>(null)
	  const boardStepRef = useRef(0)
	  const [sessionSolved, setSessionSolved] = useState(0)
  const [sessionTotal, setSessionTotal] = useState<number | null>(null)
	  const [timeUp, setTimeUp] = useState(false)
	  const [sessionResult, setSessionResult] = useState<{ reviewComplete?: boolean; cycleComplete?: boolean; macrocycleComplete?: boolean; restDays?: number } | null>(null)
	
	  // Create modal state
	  const [createCategory, setCreateCategory] = useState<string>('palomita')
	  const [createHours, setCreateHours] = useState<number>(0)
      const [createMinutes, setCreateMinutes] = useState<number>(30)
	  const [createConfig, setCreateConfig] = useState(DEFAULT_REVIEW_CONFIG)
	  const [creating, setCreating] = useState(false)
	  const [createError, setCreateError] = useState<string | null>(null)
	
	  const [loading, setLoading] = useState(false)
	  const [sessionError, setSessionError] = useState<string | null>(null)
	  const [availableAt, setAvailableAt] = useState<string | null>(null)
      const [activeOrphanSession, setActiveOrphanSession] = useState<{ id: number; elapsedMs: number; limitMs: number; puzzle: CyclePuzzle | null } | null>(null)
	
	  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
	  const puzzleStartRef = useRef<number>(Date.now())
	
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
	  }, [user, navigate])
	
	  // Cronómetro de sesión
	  useEffect(() => {
	    if (screen !== 'session' || !sessionStartedAt || timeUp) return
	    timerRef.current = setInterval(() => {
	      const e = Date.now() - sessionStartedAt
	      setElapsed(e)
	      if (e >= sessionLimitMs) {
	        setTimeUp(true)
	        clearInterval(timerRef.current!)
	      }
	    }, 500)
	    return () => clearInterval(timerRef.current!)
	  }, [screen, sessionStartedAt, sessionLimitMs, timeUp])
	
	  // Cargar macrociclos
	  async function loadMacrocycles() {
	    setLoading(true)
	    try {
	      const data = await fetchMacrocycles()
	      setMacrocycles(data)
	    } catch (e) { console.error(e) }
	    finally { setLoading(false) }
	  }
	
	  async function goToList() {
	    await loadMacrocycles()
	    setScreen('list')
	  }
	
	  async function goToMacrocycle(id: number) {
	    setLoading(true)
	    try {
	      const data = await fetchMacrocycle(id)
	      setActiveMacrocycle(data)
	      setScreen('macrocycle')
	    } catch (e) { console.error(e) }
	    finally { setLoading(false) }
	  }
	
	  async function goToCycle(id: number) {
	    setLoading(true)
	    try {
	      const data = await fetchCycle(id)
	      setActiveCycle(data)
	      setScreen('cycle')
	    } catch (e) { console.error(e) }
	    finally { setLoading(false) }
	  }
	
	  async function goToReview(id: number) {
	    setLoading(true)
	    try {
	      const data = await fetchReview(id)
	      setActiveReview(data)
	      setSessionError(null)
	      setAvailableAt(null)
	      setActiveOrphanSession(null)

	      // Detectar sesión activa huérfana
	      const orphan = data.sessions?.find((s: ReviewSession) => s.status === 'active')
	      if (orphan) {
	        const startedAt = new Date(orphan.startedAt.endsWith('Z') ? orphan.startedAt : orphan.startedAt + 'Z')
	        const elapsedMs = Date.now() - startedAt.getTime()
	        const limitMs = Number(data.hoursPerDay) * 3600 * 1000
	        if (elapsedMs < limitMs) {
	          setActiveOrphanSession({ id: Number(orphan.id), elapsedMs, limitMs, puzzle: null })
	        } else {
	          // Tiempo ya venció — cerrar automáticamente
	          try { await endReviewSession(Number(orphan.id)) } catch {}
	          const refreshed = await fetchReview(id)
	          setActiveReview(refreshed)
	        }
	      }

	      setScreen('review')
	    } catch (e) { console.error(e) }
	    finally { setLoading(false) }
	  }
	
	  async function handleResumeSession() {
	    if (!activeOrphanSession || !activeReview) return
	    setLoading(true)
	    try {
	      const data = await fetchSessionPuzzle(activeOrphanSession.id)
	      if (data.timeUp || !data.puzzle) {
	        try { await endReviewSession(activeOrphanSession.id) } catch {}
	        setActiveOrphanSession(null)
	        await goToReview(activeReview.id)
	        return
	      }
	      const elapsedNow = data.elapsedMs || activeOrphanSession.elapsedMs
	      const realPuzzleIndex = typeof data.puzzleIndex === 'number' ? data.puzzleIndex : activeOrphanSession.elapsedMs
	      puzzleStartRef.current = Date.now()
	      flushSync(() => {
	        setSessionId(activeOrphanSession.id)
	        setCurrentPuzzle(data.puzzle!)
	        setPuzzleIndex(typeof data.puzzleIndex === 'number' ? data.puzzleIndex : 0)
	        setSessionStartedAt(Date.now() - elapsedNow)
	        setSessionLimitMs(data.limitMs || activeOrphanSession.limitMs)
	        setElapsed(elapsedNow)
	        setSessionSolved((data as any).puzzlesAttempted || 0)
	        setSessionTotal((data as any).totalPuzzles ?? null)
	        setPuzzleAttempts(0)
	        setSolutionStep(0)
	        setHintUsed(false)
	        setHintSquare(null)
	        setTimeUp(false)
	        setSessionResult(null)
	        setScreen('session')
	      })
	    } catch (e) { console.error(e) }
	    finally { setLoading(false) }
	  }

	  async function handleStartSession(reviewId: number) {
	    setLoading(true)
	    setSessionError(null)
	    try {
	      const data = await startReviewSession(reviewId)
	      setSessionId(data.sessionId)
	      setCurrentPuzzle(data.puzzle)
	      setPuzzleIndex(data.puzzleIndex)
	      setSessionStartedAt(Date.now())
	      setSessionLimitMs(data.hoursPerDay * 3600 * 1000)
	      setElapsed(0)
	      setSessionSolved(0)
      setSessionTotal((data as any).totalPuzzles ?? null)
	      setPuzzleAttempts(0)
	      setHintUsed(false)
	      setHintSquare(null)
	      setTimeUp(false)
	      setSessionResult(null)
	      puzzleStartRef.current = Date.now()
	      setScreen('session')
	    } catch (e: unknown) {
	      const err = e as Error
	      if (err.message?.includes('disponible')) {
	        // Extraer availableAt del servidor
	        setSessionError(err.message)
	      } else {
	        setSessionError(err.message || 'Error al iniciar sesión')
	      }
	    } finally { setLoading(false) }
	  }
	
	  const handlePuzzleSolved = useCallback(async (_timeMs: number, errors: number) => {
	    if (!sessionId || !currentPuzzle) return
	    const timeMs = Date.now() - puzzleStartRef.current

	    // Lanzar API y timer del flash en paralelo
	    const [result] = await Promise.all([
	      submitSessionPuzzle(sessionId, {
	        puzzleId: currentPuzzle.id,
	        attempts: puzzleAttempts + 1,
	        hintUsed,
	        timeMs,
	      }),
	      new Promise(r => setTimeout(r, 600)), // esperar flash
	    ])

	    setSessionSolved(s => s + 1)
	    setPuzzleAttempts(0)
	    setSolutionStep(0)
	    boardStepRef.current = 0
	    setHintUsed(false)
	    setHintSquare(null)

	    try {
	      if (result.sessionComplete) {
	        const endResult = await endReviewSession(sessionId)
	        setSessionResult(endResult)
	        setTimeUp(true)
	      } else if (result.nextPuzzle) {
	        setCurrentPuzzle(result.nextPuzzle)
	        setPuzzleIndex(p => p + 1)
	        puzzleStartRef.current = Date.now()
	        if (result.elapsedMs !== undefined) setElapsed(result.elapsedMs)
	      }
	    } catch (e) { console.error(e) }
	  }, [sessionId, currentPuzzle, puzzleAttempts, hintUsed])
	
	  const handlePuzzleError = useCallback(() => {
	    errorSound.currentTime = 0
	    errorSound.play().catch(() => {})
	    setPuzzleAttempts(p => p + 1)
	  }, [])
	
	  function handleHint() {
	  if (!currentPuzzle) return
	  setHintUsed(true)
	  try {
	    const step = boardStepRef.current
	    const game = new Chess()
	    game.load(currentPuzzle.fen)
	    for (let i = 0; i < step; i++) {
	      game.move(currentPuzzle.solution[i])
	    }
	    const move = game.move(currentPuzzle.solution[step])
	    setHintSquare(move ? move.from : null)
	  } catch { setHintSquare(null) }
	}
	
	  async function handleTimeUpConfirm() {
	    if (!sessionId) return
	    setLoading(true)
	    try {
	      const result = await endReviewSession(sessionId)
	      setSessionResult(result)
	    } catch (e) { console.error(e) }
	    finally { setLoading(false) }
	  }
	
	  async function handleDeleteMacrocycle(id: number) {
	    if (!confirm('¿Eliminar este macrociclo? Se borrarán todos sus ciclos, repasos y sesiones. Esta acción no se puede deshacer.')) return
	    setLoading(true)
	    try {
	      await deleteMacrocycle(id)
	      setActiveMacrocycle(null)
	      await goToList()
	    } catch (e) { console.error(e) }
	    finally { setLoading(false) }
	  }

	  async function handleCreateMacrocycle() {
	    setCreating(true)
	    setCreateError(null)
	    try {
	      await createMacrocycle({
	        category: createCategory,
	        hoursPerDay: createHours + createMinutes / 60,
	        reviewConfig: createConfig,
	      })
	      await goToList()
	    } catch (e: unknown) {
	      const err = e as Error
	      setCreateError(err.message || 'Error al crear')
	    } finally { setCreating(false) }
	  }
	
	  // THEME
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
	          <div className="flex items-center gap-0 overflow-x-auto pb-2">
	            {NAV_ITEMS.map((item, idx) => {
	              const isActive = location.pathname === item.path
	              return (
	                <div key={item.path} className="flex items-center flex-shrink-0">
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
	
	  function StatusBadge({ status }: { status: string }) {
	    const info: Record<string, { label: string; color: string }> = {
	      active: { label: 'Activo', color: '#D4A017' },
	      completed: { label: 'Completado', color: '#2ECC71' },
	      failed: { label: 'Cancelado', color: '#E74C3C' },
	    }
	    const current = info[status] || { label: status, color: '#7A776E' }
	    return (
	      <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] ${t.text3}`}>
	        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: current.color }} />
	        {current.label}
	      </span>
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
	
	  // ── INTRO ─────────────────────────────────────────────────────────────────
	  if (screen === 'intro') {
	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
	        <Nav />
	        <div className="max-w-6xl mx-auto px-6 py-16 md:py-24">
	          <section>
	            <p className={`font-mono text-[11px] ${t.text3}`}>Método principal · Ciclos</p>
	            <h1 className={`mt-5 font-display text-6xl sm:text-7xl md:text-8xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
	              Ciclos.
	            </h1>
	            <p className={`mt-7 max-w-2xl text-base md:text-lg leading-relaxed ${t.text2}`}>
	              El núcleo del método Woodpecker: resuelve cientos de puzzles en secuencia, repite
	              el mismo bloque varias veces y mide tu mejora real ciclo a ciclo.
	            </p>
	            <div className="mt-8 flex flex-wrap items-center gap-3">
	              <button onClick={goToList} className={primaryBtn}>Ver mis macrociclos</button>
	              <a href="#fundamento" className={ghostBtn}>Por qué funciona</a>
	            </div>
	          </section>


	          {/* ── FUNDAMENTO TEÓRICO ─────────────────────────────────── */}
	          <section id="fundamento" className={`mt-16 border-t ${t.border} pt-14 md:pt-20 scroll-mt-28`}>
	            <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-20 items-start">
	              <div>
	                <p className={`font-mono text-[10px] ${t.text3}`}>01 · Fundamento</p>
	                <h2 className={`mt-4 font-display text-3xl md:text-5xl leading-[1.02] ${t.text}`}>
	                  Por qué los descansos crecen.
	                </h2>
	                <p className={`mt-4 font-mono text-[10px] ${t.text3}`}>Hermann Ebbinghaus · 1885</p>
	                <p className={`mt-7 text-base leading-relaxed ${t.text2}`}>
	                  El psicólogo alemán Hermann Ebbinghaus descubrió que la memoria decae de forma
	                  exponencial con el tiempo. A esa caída la llamó <strong className={t.text}>la curva del olvido</strong>:
	                  la retención se pierde muy rápido al principio y cada vez más despacio después.
	                  Sin repaso, olvidamos cerca del 70 % de lo aprendido en 24 horas. Su hallazgo
	                  clave: cada vez que repasamos un material <em>justo antes de olvidarlo</em>, el
	                  recuerdo se consolida más profundamente y tarda más en decaer la próxima vez.
	                </p>
	                <h3 className={`mt-8 font-display text-xl ${t.text}`}>Repetición espaciada</h3>
	                <p className={`mt-2 text-base leading-relaxed ${t.text2}`}>
	                  La ciencia del aprendizaje es clara: el intervalo óptimo entre repasos debe
	                  <strong className={t.text}> aumentar</strong> con cada repetición. Repaso 1 → corto.
	                  Repaso 2 → más largo. Repaso 3 → aún más largo. Así la memoria se graba a largo
	                  plazo en lugar de mantenerse artificialmente en la memoria a corto plazo.
	                </p>
	              </div>

	              <div>
	                <p className={`font-mono text-[10px] ${t.text3}`}>02 · La diferencia</p>
	                <h2 className={`mt-4 font-display text-3xl md:text-5xl leading-[1.02] ${t.text}`}>
	                  Woodpecker vs. Ciclos.
	                </h2>
	                <p className={`mt-7 text-base leading-relaxed ${t.text2}`}>
	                  El Woodpecker propone 6 repasos con intervalos <strong className={t.text}>decrecientes</strong>.
	                  Esto va en sentido contrario a la curva del olvido: los repasos se vuelven más
	                  frecuentes justo cuando el material ya empieza a consolidarse, lo que reduce su
	                  efectividad y desperdicia tiempo de estudio.
	                </p>
	                <p className={`mt-4 text-base leading-relaxed ${t.text2}`}>
	                  Ciclos invierte la progresión: los primeros descansos son los más cortos
	                  (cuando el material es nuevo y difícil) y los últimos son largos (cuando ya está
	                  casi consolidado).
	                </p>

	                <div className={`mt-8 overflow-hidden rounded-xl border ${t.border}`}>
	                  <table className="w-full border-collapse text-left">
	                    <caption className="sr-only">Días de descanso entre repasos en el Woodpecker original y en Ciclos</caption>
	                    <thead>
	                      <tr className={`border-b ${t.border}`}>
	                        <th className={`px-4 py-3 font-mono text-[10px] font-normal ${t.text3}`}>Repaso</th>
	                        <th className={`px-4 py-3 font-mono text-[10px] font-normal ${t.text3}`}>Woodpecker original</th>
	                        <th className={`px-4 py-3 font-mono text-[10px] font-normal ${t.accentText}`}>Ciclos</th>
	                      </tr>
	                    </thead>
	                    <tbody>
	                      {[
	                        { n: '01', wp: 7, lp: 1 },
	                        { n: '02', wp: 7, lp: 3 },
	                        { n: '03', wp: 2, lp: 5 },
	                        { n: '04', wp: 1, lp: 7 },
	                      ].map(row => (
	                        <tr key={row.n} className={`border-b last:border-0 ${t.border}`}>
	                          <td className={`px-4 py-3.5 font-mono text-[11px] ${t.text3}`}>{row.n}</td>
	                          <td className="px-4 py-3.5">
	                            <div className="flex items-center gap-3">
	                              <span className={`w-8 shrink-0 font-mono text-xs tabular-nums ${t.text3}`}>{row.wp} d</span>
	                              <span className={`h-1 flex-1 rounded-full ${t.track}`}>
	                                <span className="block h-full rounded-full" style={{ width: `${(row.wp / 7) * 100}%`, backgroundColor: t.muted }} />
	                              </span>
	                            </div>
	                          </td>
	                          <td className="px-4 py-3.5">
	                            <div className="flex items-center gap-3">
	                              <span className="w-8 shrink-0 font-mono text-xs tabular-nums" style={{ color: accentColor }}>{row.lp} d</span>
	                              <span className={`h-1 flex-1 rounded-full ${t.track}`}>
	                                <span className="block h-full rounded-full" style={{ width: `${(row.lp / 7) * 100}%`, backgroundColor: accentColor }} />
	                              </span>
	                            </div>
	                          </td>
	                        </tr>
	                      ))}
	                    </tbody>
	                  </table>
	                </div>
	                <p className={`mt-4 text-xs leading-relaxed ${t.text3}`}>
	                  Días de descanso entre repasos. La app trabaja con cuatro repasos; la tabla compara
	                  esos cuatro. Ciclos los hace crecer; el Woodpecker original los reduce. Por
	                  defecto, los repasos de Ciclos trabajan 10 → 7 → 4 → 1 día. Los valores
	                  anteriores son el punto de partida: al crear un macrociclo puedes ajustar
	                  libremente los días de trabajo y descanso de cada repaso según tu ritmo,
	                  disponibilidad o preferencia.
	                </p>
	              </div>
	            </div>
	          </section>

	          <section className="mt-16 md:mt-20">
	            <figure className={`rounded-xl border ${t.border} ${t.bg2} p-5 md:p-8`}>
	              <div className="flex flex-wrap items-start justify-between gap-5">
	                <div>
	                  <p className={`font-mono text-[10px] ${t.text3}`}>Fig. 1</p>
	                  <h2 className={`mt-2 font-display text-2xl md:text-3xl leading-tight ${t.text}`}>
	                    La curva del olvido, interrumpida.
	                  </h2>
	                </div>
	                <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] ${t.text3}`}>
	                  <span className="inline-flex items-center gap-2">
	                    <span className="h-px w-6" style={{ backgroundColor: accentColor }} />
	                    Con Ciclos
	                  </span>
	                  <span className="inline-flex items-center gap-2">
	                    <span className="h-px w-6 border-t border-dashed" style={{ borderColor: t.muted }} />
	                    Sin repaso
	                  </span>
	                </div>
	              </div>
	              <div className="mt-6">
	                <CycleCurve accent={accentColor} muted={t.muted} rule={t.rule} />
	              </div>
	              <figcaption className={`mt-4 max-w-3xl text-xs leading-relaxed ${t.text3}`}>
	                Representación esquemática. Cada repaso reinicia la curva y la hace más plana:
	                con descansos crecientes de 1, 3, 5 y 7 días, la retención cae cada vez más despacio.
	              </figcaption>
	            </figure>
	          </section>

	          <section id="como-funciona" className={`mt-16 border-t ${t.border} pt-14 md:pt-20`}>
	            <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
	              <div>
	                <p className={`font-mono text-[10px] ${t.text3}`}>Cómo funciona</p>
	                <h2 className={`mt-4 font-display text-3xl md:text-5xl leading-[1.02] ${t.text}`}>
	                  Seis piezas, una rutina.
	                </h2>
	                <p className={`mt-6 max-w-sm text-sm leading-relaxed ${t.text2}`}>
	                  Un vocabulario corto para entender todo lo que ves en la app.
	                </p>
	              </div>
	              <dl className="grid sm:grid-cols-2 gap-x-10">
	                {[
	                  { title: 'Macrociclo', desc: 'Un macrociclo es el intento completo de pasar por todos los ejercicios de una categoría. Puedes tener uno activo por categoría.' },
	                  { title: 'Ciclo', desc: 'Cada ciclo cubre un tramo del pool de ejercicios. El siguiente ciclo arranca donde el anterior terminó.' },
	                  { title: 'Repaso', desc: 'Dentro de cada ciclo hay varios repasos. Cada repaso recorre el mismo tramo desde el principio. El objetivo es hacerlo más rápido cada vez.' },
	                  { title: 'Sesión diaria', desc: 'Cada repaso tiene N días de trabajo con horas fijas. Tienes un día de gracia: si saltas 2 días seguidos el repaso se cancela.' },
	                  { title: 'Pista', desc: 'Puedes pedir una pista en cualquier momento — se iluminará la pieza que debes mover. Sin costo en tus métricas.' },
	                  { title: 'Sin saltar', desc: 'No avanzas hasta resolver el puzzle correctamente. El cronómetro sigue corriendo aunque estés atascado.' },
	                ].map(item => (
	                  <div key={item.title} className={`border-t ${t.border} py-5`}>
	                    <dt className={`font-display text-xl ${t.text}`}>{item.title}</dt>
	                    <dd className={`mt-2 text-sm leading-relaxed ${t.text2}`}>{item.desc}</dd>
	                  </div>
	                ))}
	              </dl>
	            </div>
	          </section>

	          <section className={`mt-16 border-t ${t.border} pt-14 md:pt-16`}>
	            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
	              <div>
	                <p className={`font-mono text-[10px] ${t.text3}`}>Empieza aquí</p>
	                <h2 className={`mt-3 font-display text-3xl md:text-4xl leading-tight ${t.text}`}>
	                  Tu primer macrociclo.
	                </h2>
	                <p className={`mt-3 max-w-xl text-sm leading-relaxed ${t.text2}`}>
	                  Por defecto los repasos siguen la progresión de Ciclos: 10 → 7 → 4 → 1 día de
	                  trabajo, con descansos crecientes de 1, 3, 5 y 7 días. Al crear un macrociclo
	                  puedes personalizar esta configuración.
	                </p>
	                <p className={`mt-3 max-w-xl text-sm leading-relaxed ${t.text2}`}>
	                  Cada vez que completas un repaso, el cronómetro del siguiente ciclo de puzzles
	                  registra el tiempo por bloque, y la app compara esos tiempos con los del repaso
	                  anterior. Si el bloque se repite más rápido, la mejora está cuantificada. Si no,
	                  tienes datos concretos para trabajar la técnica.
	                </p>
	              </div>
	              <button onClick={goToList} className={`${primaryBtn} shrink-0`}>Ver mis macrociclos</button>
	            </div>
	          </section>
	        </div>
	        <footer className={`border-t ${t.border}`}>
	          <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
	            <div className="flex items-center gap-2.5">
	              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
	              <span className={`font-display text-lg leading-none ${t.text}`}>Woodpecker</span>
	            </div>
	            <p className={`font-mono text-[10px] ${t.text3}`}>Ciclos · repetición espaciada</p>
	            <button
	              onClick={() => { logout(); navigate('/') }}
	              className={`self-start sm:self-auto text-xs ${t.text3} ${t.hoverText} transition-colors ${t.ring}`}
	            >
	              Cerrar sesión
	            </button>
	          </div>
	        </footer>
	      </div>
	    )
	  }
	
	  // ── CREAR MACROCICLO ──────────────────────────────────────────────────────
	  if (screen === 'create') {
	    const selectedBook = CATEGORIES.find(c => c.id === createCategory)
	    const selectedBookInfo = BOOK_INFO[createCategory]
	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
	        <Nav />
	        <div className="max-w-6xl mx-auto px-6 py-14 md:py-20">
	          <BackLink onClick={() => setScreen('list')}>Mis macrociclos</BackLink>

	          <header className="mb-10">
	            <p className={`font-mono text-[10px] ${t.text3}`}>Nuevo</p>
	            <h1 className={`mt-4 font-display text-4xl md:text-6xl leading-[0.95] tracking-[-0.02em] ${t.text}`}>
	              Crear macrociclo.
	            </h1>
	            <p className={`mt-4 max-w-xl text-sm leading-relaxed ${t.text2}`}>
	              Elige la categoría, el tiempo diario y la progresión de repasos.
	            </p>
	          </header>

	          <div className="grid items-start gap-10 lg:grid-cols-[320px_minmax(0,1fr)]">
	            <aside className="lg:sticky lg:top-32">
	              <BookCover categoryId={createCategory} label={selectedBook?.label || createCategory} accent={accentColor} muted={t.text3} border={t.border} borderColor={t.rule} />
	              <h2 className={`mt-5 font-display text-2xl leading-tight ${t.text}`}>{selectedBook?.label || createCategory}</h2>
	              {selectedBookInfo && (
	                <>
	                  <p className={`mt-2 text-sm leading-relaxed ${t.text2}`}>{selectedBookInfo.description}</p>
	                  <p className={`mt-3 font-mono text-xs font-semibold tabular-nums ${t.accentText}`}>{selectedBookInfo.meta}</p>
	                </>
	              )}
	            </aside>

	            <div className={`rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8 space-y-8`}>
	            <div>
	              <p className={`font-mono text-[11px] ${t.accentText}`}>01</p>
	              <label htmlFor="create-category" className={`mt-1 block font-display text-xl ${t.text}`}>Categoría</label>
	              <div className="mt-3">
	                <UiSelect
	                  id="create-category"
	                  dark={dark}
	                  value={createCategory}
	                  options={CATEGORIES.map(c => ({ value: c.id, label: c.label }))}
	                  onChange={(value) => setCreateCategory(value)}
	                  placeholder="Elige una categoría…"
	                  ariaLabel="Categoría del macrociclo"
	                />
	              </div>
	            </div>

	            <div>
	              <p className={`font-mono text-[11px] ${t.accentText}`}>02</p>
	              <label className={`mt-1 block font-display text-xl ${t.text}`}>Tiempo de trabajo por día</label>
	              <div className="mt-3 flex flex-wrap items-center gap-3">
	                <div className="flex items-center gap-2">
	                  <input
	                    type="number"
	                    min={0}
	                    value={createHours}
	                    onChange={e => setCreateHours(Math.max(0, Math.floor(Number(e.target.value))))}
	                    style={{ colorScheme: dark ? 'dark' : 'light' }}
	                    className={`w-24 rounded-lg border px-3 py-3 text-center font-mono text-lg tabular-nums focus:outline-none ${t.inputBg} ${t.ring}`}
	                  />
	                  <span className={`text-sm font-medium ${t.text2}`}>horas</span>
	                </div>
	                <div className="flex items-center gap-2">
	                  <input
	                    type="number"
	                    min={0}
	                    max={59}
	                    value={createMinutes}
	                    onChange={e => setCreateMinutes(Math.min(59, Math.max(0, Math.floor(Number(e.target.value)))))}
	                    style={{ colorScheme: dark ? 'dark' : 'light' }}
	                    className={`w-24 rounded-lg border px-3 py-3 text-center font-mono text-lg tabular-nums focus:outline-none ${t.inputBg} ${t.ring}`}
	                  />
	                  <span className={`text-sm font-medium ${t.text2}`}>min</span>
	                </div>
	                {(createHours > 0 || createMinutes > 0) && (
	                  <p className={`rounded-full px-3 py-1.5 font-mono text-xs font-semibold tabular-nums ${t.accentText}`} style={{ backgroundColor: `${accentColor}14` }}>
	                    = {createHours > 0 ? `${createHours}h ` : ''}{createMinutes > 0 ? `${createMinutes}min` : ''} por sesión
	                  </p>
	                )}
	              </div>
	            </div>

	            <div>
	              <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
	                <div>
	                  <p className={`font-mono text-[11px] ${t.accentText}`}>03</p>
	                  <label className={`mt-1 block font-display text-xl ${t.text}`}>Configuración de repasos</label>
	                </div>
	                <span className={`font-mono text-[10px] ${t.text3}`}>trabajo · descanso</span>
	              </div>
	              <div className={`border-y ${t.border}`}>
	                {createConfig.map((rc, idx) => (
	                  <div key={idx} className={`flex flex-wrap items-center gap-4 py-3 border-b last:border-0 ${t.border}`}>
	                    <span className={`w-24 font-display text-lg leading-none ${t.text}`}>Repaso {rc.review_number}</span>
	                    <div className="flex min-w-[150px] flex-1 items-center gap-2">
	                      <input
	                        type="number" min={1} max={30}
	                        value={rc.days_work}
	                        onChange={e => {
	                          const next = [...createConfig]
	                          next[idx] = { ...next[idx], days_work: Number(e.target.value) }
	                          setCreateConfig(next)
	                        }}
	                        style={{ colorScheme: dark ? 'dark' : 'light' }}
	                        className={`w-20 rounded-lg border px-2 py-2.5 text-center font-mono text-base tabular-nums focus:outline-none ${t.inputBg} ${t.ring}`}
	                      />
	                      <span className={`text-xs font-medium ${t.text2}`}>días trabajo</span>
	                    </div>
	                    <div className="flex min-w-[150px] flex-1 items-center gap-2">
	                      <input
	                        type="number" min={0} max={14}
	                        value={rc.days_rest}
	                        onChange={e => {
	                          const next = [...createConfig]
	                          next[idx] = { ...next[idx], days_rest: Number(e.target.value) }
	                          setCreateConfig(next)
	                        }}
	                        style={{ colorScheme: dark ? 'dark' : 'light' }}
	                        className={`w-20 rounded-lg border px-2 py-2.5 text-center font-mono text-base tabular-nums focus:outline-none ${t.inputBg} ${t.ring}`}
	                      />
	                      <span className={`text-xs font-medium ${t.text2}`}>días descanso</span>
	                    </div>
	                  </div>
	                ))}
	              </div>
	            </div>

	            {createError && (
	              <div className="rounded-lg border px-4 py-3 text-sm font-medium" style={{ backgroundColor: 'rgba(231,76,60,0.08)', borderColor: 'rgba(231,76,60,0.3)', color: '#E74C3C' }}>
	                {createError}
	              </div>
	            )}

	            <button
	              onClick={handleCreateMacrocycle}
	              disabled={creating}
	              className={`${primaryBtn} w-full`}
	            >
	              {creating ? 'Creando…' : 'Crear macrociclo'}
	            </button>
	            <p className={`text-center text-xs leading-relaxed ${t.text3}`}>
	              Un macrociclo activo por categoría. Podrás ajustar su configuración al crearlo.
	            </p>
	            </div>
	          </div>
	        </div>
	      </div>
	    )
	  }
	
	  // ── LISTA DE MACROCICLOS ──────────────────────────────────────────────────
	  if (screen === 'list') {
	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
	        <Nav />
	        <div className="max-w-6xl mx-auto px-6 py-14 md:py-20">
	          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
	            <div>
	              <p className={`font-mono text-[10px] ${t.text3}`}>Ciclos</p>
	              <h1 className={`mt-4 font-display text-5xl md:text-7xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
	                Mis macrociclos.
	              </h1>
	              <p className={`mt-4 max-w-xl text-sm leading-relaxed ${t.text2}`}>
	                Un macrociclo activo por categoría. Cada uno guarda su propio progreso.
	              </p>
	            </div>
	            <button onClick={() => setScreen('create')} className={`${primaryBtn} shrink-0 gap-2`}>
	              <span className="text-base leading-none">+</span> Nuevo
	            </button>
	          </div>

	          {loading ? (
	            <p className={`py-20 font-mono text-xs ${t.text3}`}>Cargando…</p>
	          ) : macrocycles.length === 0 ? (
	            <div className={`border-t ${t.border} py-16`}>
	              <p className={`font-display text-2xl ${t.text}`}>No tienes macrociclos aún.</p>
	              <p className={`mt-2 text-sm ${t.text3}`}>Crea uno para empezar tu método Woodpecker.</p>
	              <button onClick={() => setScreen('create')} className={`${ghostBtn} mt-6`}>Crear el primero</button>
	            </div>
	          ) : (
	            <div className={`border-t ${t.border}`}>
	              {macrocycles.map(m => {
	                const catLabel = CATEGORIES.find(c => c.id === m.category)?.label || m.category
	                return (
	                  <div key={m.id} className={`group flex items-center gap-3 border-b ${t.border} py-5`}>
	                    <button onClick={() => goToMacrocycle(m.id)} className={`flex-1 min-w-0 text-left ${t.ring}`}>
	                      <div className="flex flex-wrap items-center gap-3">
	                        <h2 className={`font-display text-2xl ${t.text}`}>{catLabel}</h2>
	                        <StatusBadge status={m.status} />
	                      </div>
	                      <p className={`mt-1.5 font-mono text-[11px] ${t.text3}`}>
	                        Iniciado {formatDate(m.createdAt)} · {formatDuration(Number(m.hoursPerDay))}/día · Ejercicio {m.globalPuzzlePointer} alcanzado
	                      </p>
	                    </button>
	                    <button
	                      onClick={() => handleDeleteMacrocycle(m.id)}
	                      disabled={loading}
	                      title="Eliminar macrociclo"
	                      aria-label="Eliminar macrociclo"
	                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${t.border} ${t.text3} transition-colors hover:border-[#E74C3C]/50 hover:text-[#E74C3C] disabled:opacity-50 ${t.ring}`}
	                    >
	                      <TrashIcon />
	                    </button>
	                    <button
	                      onClick={() => goToMacrocycle(m.id)}
	                      aria-label="Abrir macrociclo"
	                      className={`${iconBtn} shrink-0`}
	                    >
	                      <ChevronIcon />
	                    </button>
	                  </div>
	                )
	              })}
	            </div>
	          )}
	        </div>
	      </div>
	    )
	  }
	
	  // ── DETALLE DE MACROCICLO ─────────────────────────────────────────────────
	  if (screen === 'macrocycle' && activeMacrocycle) {
	    const catLabel = CATEGORIES.find(c => c.id === activeMacrocycle.category)?.label || activeMacrocycle.category
	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
	        <Nav />
	        <div className="max-w-6xl mx-auto px-6 py-14 md:py-20">
	          <BackLink onClick={goToList}>Mis macrociclos</BackLink>

	          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
	            <div>
	              <div className="flex items-center gap-3">
	                <p className={`font-mono text-[10px] ${t.text3}`}>{catLabel}</p>
	                <StatusBadge status={activeMacrocycle.status} />
	              </div>
	              <h1 className={`mt-4 font-display text-5xl md:text-7xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
	                Macrociclo.
	              </h1>
	              <div className={`mt-5 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] ${t.text3}`}>
	                <span>{formatDuration(Number(activeMacrocycle.hoursPerDay))} por sesión</span>
	                <span>Ejercicio {activeMacrocycle.globalPuzzlePointer} alcanzado</span>
	                <span>Iniciado {formatDate(activeMacrocycle.createdAt)}</span>
	              </div>
	            </div>
	            <button
	              onClick={() => handleDeleteMacrocycle(activeMacrocycle.id)}
	              disabled={loading}
	              className={`${ghostBtn} shrink-0 hover:border-[#E74C3C]/50 hover:text-[#E74C3C]`}
	            >
	              <TrashIcon /> Eliminar
	            </button>
	          </div>

	          <div>
	            <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
	              <h2 className={`font-display text-2xl ${t.text}`}>Ciclos</h2>
	              <span className={`font-mono text-[10px] ${t.text3}`}>{activeMacrocycle.cycles?.length ?? 0} en total</span>
	            </div>
	            {!activeMacrocycle.cycles || activeMacrocycle.cycles.length === 0 ? (
	              <p className={`py-10 text-sm ${t.text3}`}>No hay ciclos aún.</p>
	            ) : (
	              <div className={`border-b ${t.border}`}>
	                {activeMacrocycle.cycles.map(c => (
	                  <button
	                    key={c.id}
	                    onClick={() => goToCycle(c.id)}
	                    className={`group flex w-full items-center justify-between gap-4 border-b last:border-0 ${t.border} py-5 text-left ${t.ring}`}
	                  >
	                    <div className="min-w-0">
	                      <div className="flex flex-wrap items-center gap-3">
	                        <h3 className={`font-display text-2xl ${t.text}`}>Ciclo {c.cycleNumber}</h3>
	                        <StatusBadge status={c.status} />
	                      </div>
	                      <p className={`mt-1.5 font-mono text-[11px] ${t.text3}`}>
	                        Ejercicios {c.puzzleStart + 1}–{c.puzzleEnd ? c.puzzleEnd : '?'} · Iniciado {formatDate(c.createdAt)}
	                      </p>
	                    </div>
	                    <span className={`shrink-0 ${t.text3} transition-transform group-hover:translate-x-0.5`}>
	                      <ChevronIcon />
	                    </span>
	                  </button>
	                ))}
	              </div>
	            )}
	          </div>
	        </div>
	      </div>
	    )
	  }
	
	  // ── DETALLE DE CICLO ──────────────────────────────────────────────────────
	  if (screen === 'cycle' && activeCycle) {
	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
	        <Nav />
	        <div className="max-w-6xl mx-auto px-6 py-14 md:py-20">
	          <BackLink onClick={() => activeMacrocycle && goToMacrocycle(activeMacrocycle.id)}>Macrociclo</BackLink>

	          <div className="mb-10">
	            <div className="flex items-center gap-3">
	              <p className={`font-mono text-[10px] ${t.text3}`}>Ciclo {activeCycle.cycleNumber}</p>
	              <StatusBadge status={activeCycle.status} />
	            </div>
	            <h1 className={`mt-4 font-display text-5xl md:text-7xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
	              Ejercicios {activeCycle.puzzleStart + 1}–{activeCycle.puzzleEnd ?? '?'}.
	            </h1>
	            <p className={`mt-4 max-w-xl text-sm leading-relaxed ${t.text2}`}>
	              Cada repaso recorre este mismo tramo desde el principio. El objetivo es resolverlo
	              más rápido en cada pasada.
	            </p>
	          </div>

	          <div>
	            <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
	              <h2 className={`font-display text-2xl ${t.text}`}>Repasos</h2>
	              <span className={`font-mono text-[10px] ${t.text3}`}>{activeCycle.reviews?.length ?? 0} en total</span>
	            </div>
	            <div className={`border-b ${t.border}`}>
	              {activeCycle.reviews?.map(r => {
	                const sessionsCount = (r as any).completedSessions ?? r.sessions?.filter((s: any) => s.status === 'completed').length ?? 0
	                const pct = r.daysWork > 0 ? Math.min(100, (sessionsCount / r.daysWork) * 100) : 0
	                return (
	                  <button
	                    key={r.id}
	                    onClick={() => goToReview(r.id)}
	                    className={`group flex w-full items-center justify-between gap-4 border-b last:border-0 ${t.border} py-5 text-left ${t.ring}`}
	                  >
	                    <div className="min-w-0 flex-1">
	                      <div className="flex flex-wrap items-center gap-3">
	                        <h3 className={`font-display text-2xl ${t.text}`}>Repaso {r.reviewNumber}</h3>
	                        <StatusBadge status={r.status} />
	                      </div>
	                      <p className={`mt-1.5 font-mono text-[11px] ${t.text3}`}>
	                        {sessionsCount}/{r.daysWork} días · {r.daysRest} días de descanso después
	                      </p>
	                      <div className={`mt-3 h-1 max-w-xs rounded-full ${t.track}`}>
	                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: accentColor }} />
	                      </div>
	                    </div>
	                    <span className={`shrink-0 ${t.text3} transition-transform group-hover:translate-x-0.5`}>
	                      <ChevronIcon />
	                    </span>
	                  </button>
	                )
	              })}
	            </div>
	          </div>
	        </div>
	      </div>
	    )
	  }
	
	  // ── DETALLE DE REPASO ─────────────────────────────────────────────────────
	  if (screen === 'review' && activeReview) {
	    const hoursMs = activeReview.hoursPerDay * 3600 * 1000
	    const sessionsDone = activeReview.sessions?.filter(s => {
	      if (s.status === 'completed') return true
	      // sesión activa cuyo tiempo ya venció cuenta como hecha
	      if (s.status === 'active') {
	        const start = new Date(s.startedAt.endsWith('Z') ? s.startedAt : s.startedAt + 'Z')
	        return Date.now() - start.getTime() >= hoursMs
	      }
	      return false
	    }).length || 0
	    const lastSession = activeReview.sessions?.filter(s => s.status === 'completed' || s.status === 'active').sort((a, b) => b.dayNumber - a.dayNumber)[0]
	    const nextAvailable = lastSession
	        ? new Date(new Date(lastSession.startedAt.endsWith('Z') ? lastSession.startedAt : lastSession.startedAt + 'Z').getTime() + 16 * 3600 * 1000).toISOString()
	        : null
	    const canStart = activeReview.status === 'active' && sessionsDone < activeReview.daysWork && (!nextAvailable || new Date() >= new Date(nextAvailable))

	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
	        <Nav />
	        <div className="max-w-4xl mx-auto px-6 py-14 md:py-20">
	          <BackLink onClick={() => activeCycle && goToCycle(activeCycle.id)}>Ciclo</BackLink>

	          <div className="mb-10">
	            <div className="flex items-center gap-3">
	              <p className={`font-mono text-[10px] ${t.text3}`}>Repaso {activeReview.reviewNumber}</p>
	              <StatusBadge status={activeReview.status} />
	            </div>
	            <h1 className={`mt-4 font-display text-5xl md:text-7xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
	              Día {sessionsDone + 1} de {activeReview.daysWork}.
	            </h1>
	            <p className={`mt-4 max-w-xl text-sm leading-relaxed ${t.text2}`}>
	              {activeReview.daysWork} días de trabajo y {activeReview.daysRest} de descanso antes
	              del siguiente repaso.
	            </p>
	          </div>

	          <div className={`rounded-xl border ${t.border} ${t.bg2} p-6 md:p-8`}>
	            <div className="flex flex-wrap items-end justify-between gap-4">
	              <p className={`font-mono text-[10px] ${t.text3}`}>Progreso del repaso</p>
	              <p className="font-display text-2xl" style={{ color: accentColor }}>
	                {sessionsDone}<span className={`text-base ${t.text3}`}> / {activeReview.daysWork}</span>
	              </p>
	            </div>
	            <div className="mt-4 flex gap-1.5">
	              {Array.from({ length: activeReview.daysWork }).map((_, i) => (
	                <div
	                  key={i}
	                  className="h-2 flex-1 rounded-full"
	                  style={{ backgroundColor: i < sessionsDone ? accentColor : (dark ? '#252535' : '#D4CABF') }}
	                />
	              ))}
	            </div>
	            <p className={`mt-3 text-xs ${t.text3}`}>{sessionsDone} de {activeReview.daysWork} días completados</p>
	          </div>

	          {nextAvailable && new Date() < new Date(nextAvailable) && (
	            <div className={`mt-4 flex flex-wrap items-end justify-between gap-4 border-l-2 pl-5 py-1`} style={{ borderColor: accentColor }}>
	              <div>
	                <p className={`font-mono text-[10px] ${t.text3}`}>Próxima sesión</p>
	                <p className={`mt-1 font-display text-2xl ${t.text}`}>{timeUntil(nextAvailable)}</p>
	              </div>
	              <p className={`font-mono text-[10px] ${t.text3}`}>
	                Disponible a las {new Date(nextAvailable).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
	              </p>
	            </div>
	          )}

	          {sessionError && (
	            <div className="mt-4 rounded-lg border px-4 py-3 text-sm font-medium" style={{ backgroundColor: 'rgba(231,76,60,0.08)', borderColor: 'rgba(231,76,60,0.3)', color: '#E74C3C' }}>
	              {sessionError}
	            </div>
	          )}

	          {activeOrphanSession && (
	            <div className="mt-6 rounded-xl border p-6" style={{ backgroundColor: 'rgba(212,160,23,0.07)', borderColor: 'rgba(212,160,23,0.3)' }}>
	              <p className="font-mono text-[10px]" style={{ color: accentColor }}>Sesión en curso</p>
	              <p className={`mt-2 text-sm ${t.text2}`}>
	                Tienes una sesión activa. Tiempo restante:{' '}
	                <span className="font-mono font-semibold" style={{ color: accentColor }}>
	                  {formatHMS(Math.max(0, activeOrphanSession.limitMs - activeOrphanSession.elapsedMs))}
	                </span>
	              </p>
	              <button
	                onClick={handleResumeSession}
	                disabled={loading}
	                className={`${primaryBtn} mt-4 w-full`}
	              >
	                {loading ? 'Cargando…' : 'Reanudar sesión'}
	              </button>
	            </div>
	          )}

	          {canStart && !activeOrphanSession && (
	            <button
	              onClick={() => handleStartSession(activeReview.id)}
	              disabled={loading}
	              className={`${primaryBtn} mt-6 w-full py-3.5`}
	            >
	              {loading ? 'Iniciando…' : `Iniciar día ${sessionsDone + 1}`}
	            </button>
	          )}

	          {activeReview.sessions && activeReview.sessions.length > 0 && (
	            <div className="mt-12">
	              <div className={`flex items-baseline justify-between gap-4 border-b ${t.border} pb-3`}>
	                <h2 className={`font-display text-2xl ${t.text}`}>Sesiones anteriores</h2>
	                <span className={`font-mono text-[10px] ${t.text3}`}>{activeReview.sessions.length} en total</span>
	              </div>
	              <div className={`border-b ${t.border}`}>
	                {activeReview.sessions.map(s => (
	                  <div key={s.id} className={`flex items-center justify-between gap-4 border-b last:border-0 ${t.border} py-4`}>
	                    <div>
	                      <p className={`font-display text-lg ${t.text}`}>Día {s.dayNumber}</p>
	                      <p className={`font-mono text-[10px] ${t.text3}`}>{formatDate(s.startedAt)}</p>
	                    </div>
	                    <div className="flex items-center gap-6">
	                      <div className="text-right">
	                        <p className={`font-mono text-[10px] ${t.text3}`}>Puzzles</p>
	                        <p className={`font-mono text-sm ${t.text}`}>{s.puzzlesSolved}</p>
	                      </div>
	                      <StatusBadge status={s.status} />
	                    </div>
	                  </div>
	                ))}
	              </div>
	            </div>
	          )}
	        </div>
	      </div>
	    )
	  }
	
	  // ── SESIÓN ACTIVA ─────────────────────────────────────────────────────────
	  if (screen === 'session') {
	    const remaining = Math.max(0, sessionLimitMs - elapsed)
	    const progress = sessionLimitMs > 0 ? Math.min(1, elapsed / sessionLimitMs) : 0
	    const timerWarning = remaining < 5 * 60 * 1000 // últimos 5 minutos
	
	    // Pantalla de resultado al terminar
	    if (timeUp && sessionResult !== null) {
	      return (
	        <div className={`min-h-screen ${t.bg} ${t.text} flex items-center justify-center px-6 transition-colors duration-300`}>
	          <div className="w-full max-w-lg">
	            <div className={`border-t ${t.border} pt-8`}>
	              <p className={`font-mono text-[10px] ${t.text3}`}>Sesión finalizada</p>
	              {sessionResult.macrocycleComplete ? (
	                <>
	                  <h1 className={`mt-4 font-display text-5xl md:text-6xl leading-[0.95] ${t.text}`}>Macrociclo completo.</h1>
	                  <p className={`mt-4 text-sm leading-relaxed ${t.text2}`}>Has completado todos los ejercicios. Puedes iniciar un nuevo macrociclo.</p>
	                </>
	              ) : sessionResult.cycleComplete ? (
	                <>
	                  <h1 className={`mt-4 font-display text-5xl md:text-6xl leading-[0.95] ${t.text}`}>Ciclo completado.</h1>
	                  <p className={`mt-4 text-sm leading-relaxed ${t.text2}`}>El siguiente ciclo arrancará desde donde quedaste.</p>
	                </>
	              ) : sessionResult.reviewComplete ? (
	                <>
	                  <h1 className={`mt-4 font-display text-5xl md:text-6xl leading-[0.95] ${t.text}`}>Repaso completado.</h1>
	                  <p className={`mt-4 text-sm leading-relaxed ${t.text2}`}>
	                    {sessionResult.restDays ? `${sessionResult.restDays} días de descanso antes del próximo repaso.` : 'El siguiente repaso empieza desde el principio del tramo.'}
	                  </p>
	                </>
	              ) : (
	                <>
	                  <h1 className={`mt-4 font-display text-5xl md:text-6xl leading-[0.95] ${t.text}`}>Sesión completada.</h1>
	                  <p className={`mt-4 text-sm leading-relaxed ${t.text2}`}>Vuelve mañana para continuar desde donde quedaste.</p>
	                </>
	              )}

	              <div className={`mt-8 flex items-center justify-between border-y ${t.border} py-4`}>
	                <div>
	                  <p className={`font-mono text-[10px] ${t.text3}`}>Puzzles resueltos</p>
	                  <p className="font-mono text-2xl tabular-nums" style={{ color: accentColor }}>{sessionSolved}</p>
	                </div>
	                <div className="text-right">
	                  <p className={`font-mono text-[10px] ${t.text3}`}>Tiempo</p>
	                  <p className={`font-mono text-sm ${t.text2}`}>{formatHMS(elapsed)}</p>
	                </div>
	              </div>

	              <button
	                onClick={() => { setScreen('review'); activeReview && goToReview(activeReview.id) }}
	                className={`${primaryBtn} mt-8 w-full`}
	              >
	                Volver al repaso
	              </button>
	            </div>
	          </div>
	        </div>
	      )
	    }
	
	  // Tiempo agotado — cerrar sesión inmediatamente
	  if (timeUp && sessionResult === null) {
	    // Llamar endSession automáticamente si no se ha llamado aún
	    if (sessionId && !loading) {
	      handleTimeUpConfirm()
	    }
	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} flex items-center justify-center px-6 transition-colors duration-300`}>
	        <div className="w-full max-w-md">
	          <div className={`border-t ${t.border} pt-8`}>
	            <p className={`font-mono text-[10px] ${t.text3}`}>Tiempo agotado</p>
	            <h1 className={`mt-4 font-display text-5xl leading-[0.95] ${t.text}`}>Se acabó el tiempo.</h1>
	            <div className={`mt-6 flex items-center justify-between border-y ${t.border} py-4`}>
	              <div>
	                <p className={`font-mono text-[10px] ${t.text3}`}>Puzzles resueltos</p>
	                <p className="font-mono text-2xl tabular-nums" style={{ color: accentColor }}>{sessionSolved}</p>
	              </div>
	              <p className={`font-mono text-[11px] ${t.text3}`}>Cerrando sesión…</p>
	            </div>
	          </div>
	        </div>
	      </div>
	    )
	  }
	
	    const bookLabel = CATEGORIES.find(c => c.id === (activeMacrocycle?.category || currentPuzzle?.category))?.label
	      || activeMacrocycle?.category || currentPuzzle?.category || 'Ciclos'
	    const blockCatLabel = currentPuzzle?.subcategory
	      ? (SUBCATEGORY_LABELS[currentPuzzle.subcategory]?.label || currentPuzzle.subcategory)
	      : (currentPuzzle?.blockName || '—')
	
	    return (
	      <div className={`min-h-screen ${t.bg} ${t.text} flex flex-col transition-colors duration-300`}>
	        {/* HUD */}
	        <div className={`sticky top-0 z-40 border-b ${t.border} ${t.bg2} backdrop-blur-xl`}>
	          <div className="max-w-5xl mx-auto px-6 py-4">
	            <div className="flex items-center justify-between gap-4">
	              <div className="flex items-center gap-2.5 min-w-0">
	                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accentColor }} />
	                <span className={`hidden sm:inline font-display text-lg leading-none ${t.text}`}>Woodpecker</span>
	                <span className={`font-mono text-[10px] ${t.text3}`}>Ciclos</span>
	              </div>

	              <div className="flex items-center gap-5 sm:gap-7">
	                <div>
	                  <p className={`font-mono text-[9px] ${t.text3}`}>Tiempo</p>
	                  <p
	                    className="font-mono text-2xl tabular-nums leading-none"
	                    style={{ color: timerWarning ? '#E74C3C' : accentColor }}
	                  >
	                    {formatHMS(remaining)}
	                  </p>
	                </div>
	                <div>
	                  <p className={`font-mono text-[10px] font-semibold ${t.text2}`}>Puzzle</p>
	                  <p className="font-mono text-2xl font-bold tabular-nums leading-none">
	                    <span style={{ color: accentColor }}>{puzzleIndex + 1}</span>
	                    {sessionTotal ? <span className={t.text3}> / {sessionTotal}</span> : null}
	                  </p>
	                </div>
	              </div>

	              <div className="flex items-center gap-2">
	                <button
	                  onClick={handleHint}
	                  className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg border ${t.border} px-3 text-xs font-medium ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors ${t.ring}`}
	                  style={{ color: hintUsed ? accentColor : undefined }}
	                  title="Ver pista"
	                >
	                  <LightbulbIcon /> <span className="hidden sm:inline">Pista</span>
	                </button>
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
	                className="h-full rounded-full transition-all duration-500"
	                style={{ width: `${(1 - progress) * 100}%`, backgroundColor: timerWarning ? '#E74C3C' : accentColor }}
	              />
	            </div>

	            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
	              <span className={`font-mono text-[13px] font-semibold ${t.text2}`}>
	                Libro: <strong className={`text-sm font-bold ${t.accentText}`}>{bookLabel}</strong>
	              </span>
	              <span className={`font-mono text-[13px] font-semibold ${t.text2}`}>
	                Categoría: <strong className={`text-sm font-bold ${t.text}`}>{blockCatLabel}</strong>
	              </span>
	            </div>
	          </div>
	        </div>

	        {/* Board */}
	        <div className="flex-1 flex items-start justify-center px-4 pb-10 pt-8">
	          <div className="relative">
	            {currentPuzzle && (
	              <PuzzleBoard
	                key={currentPuzzle.id}
	                puzzle={currentPuzzle}
	                onSolved={handlePuzzleSolved}
	                onError={handlePuzzleError}
	                externalHighlights={hintSquare ? [hintSquare] : []}
	                autoSkipAfterErrors={0}
	                onStepChange={step => { boardStepRef.current = step }}
	              />
	            )}

	          </div>
	        </div>
	      </div>
	    )
	  }
	
	  return null
	}
