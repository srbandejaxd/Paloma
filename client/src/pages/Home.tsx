import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { register, loginApi } from '../lib/api'
import { useAuth } from '../lib/auth'

type Mode = 'login' | 'register'

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  )
}

type ToolName = 'cycles' | 'openings' | 'endings' | 'solo' | 'puzzles' | 'vision' | 'blind' | 'history' | 'ranking'

function ToolIcon({ name }: { name: ToolName }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  } as const

  switch (name) {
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
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4 12.5 5 5L20 6.5"/>
    </svg>
  )
}

function CrossIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18"/>
    </svg>
  )
}

const REVIEWS = [
  { n: '01', work: '10 días', rest: '1 día de descanso' },
  { n: '02', work: '7 días', rest: '3 días de descanso' },
  { n: '03', work: '4 días', rest: '5 días de descanso' },
  { n: '04', work: '1 día', rest: '7 días de descanso' },
]

const COMPARISON = [
  { bad: 'Siempre algo nuevo', good: 'El mismo set, repetido N veces' },
  { bad: 'Sensación de progreso inmediato', good: 'Cada ciclo, un poco más rápido' },
  { bad: 'Patrones olvidados en 48 horas', good: 'Patrones grabados en memoria' },
  { bad: 'Difícil medir la mejora real', good: 'El tiempo por ciclo mide el progreso' },
]

const TOOLS: { icon: ToolName; name: string; sub: string; desc: string; tag?: 'principal' | 'nuevo' }[] = [
  {
    icon: 'cycles',
    name: 'Ciclos',
    sub: 'La Paloma, el método principal',
    desc: 'Crea un macrociclo y recorre el mismo material (Libro WoodPecker) en cuatro repasos. Los descansos crecen, las sesiones se cronometran y cada vuelta debería costarte menos tiempo.',
    tag: 'principal',
  },
  {
    icon: 'openings',
    name: 'Aperturas',
    sub: 'Repertorio con blancas y negras',
    desc: 'Construye tu repertorio desde cero o importa un PGN con variantes, comentarios y flechas. Organiza las líneas en carpetas, recórrelas en el árbol y entrénalas de memoria.',
    tag: 'nuevo',
  },
  {
    icon: 'endings',
    name: 'Finales',
    sub: 'Los cien finales de Jesús de la Villa',
    desc: 'Estudia la teoría jugada a jugada, con las variantes comentadas y la posición sobre el tablero. Después, defiende la misma posición contra el motor y registra el resultado.',
    tag: 'nuevo',
  },
  {
    icon: 'solo',
    name: 'Solo',
    sub: 'Práctica libre cronometrada',
    desc: 'Elige un bloque y resuélvelo sin la estructura del ciclo. Tus tiempos y errores quedan registrados para que puedas volver sobre lo que fallaste.',
  },
  {
    icon: 'puzzles',
    name: 'Puzzles',
    sub: 'Explorador del banco completo',
    desc: 'Navega todas las categorías y dificultades, revisa cada posición jugada a jugada y abre cualquier ejercicio en Lichess para seguir analizando.',
  },
  {
    icon: 'vision',
    name: 'Visión',
    sub: 'Calentamiento de 30 segundos',
    desc: 'Señala la coordenada que te piden a contrarreloj. Treinta segundos para activar la visión del tablero antes de una sesión de puzzles.',
  },
  {
    icon: 'blind',
    name: 'Ciego',
    sub: 'El nivel más exigente',
    desc: 'Memoriza la posición, el tablero desaparece y resuelves de memoria. La variante que más trabaja el cálculo sin apoyo visual.',
  },
  {
    icon: 'history',
    name: 'Historial',
    sub: 'Seguimiento de sesiones',
    desc: 'Consulta intentos, tiempos, rachas y calendario. Cada sesión deja una marca medible para comparar un repaso con el siguiente.',
  },
  {
    icon: 'ranking',
    name: 'Ranking',
    sub: 'Competencia global',
    desc: 'Compara tu ritmo con el resto de jugadores por bloque y por modo de visión. Una forma rápida de calibrar tu nivel.',
  },
]

function ForgettingCurve({ accent, muted, rule }: { accent: string; muted: string; rule: string }) {
  return (
    <svg viewBox="0 0 360 212" className="w-full h-auto" role="img" aria-labelledby="curve-title">
      <title id="curve-title">Curva del olvido interrumpida por cuatro repasos</title>
      <defs>
        <pattern id="home-grid" width="40" height="30" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V30" fill="none" stroke={rule} strokeWidth="0.6" opacity="0.55"/>
        </pattern>
      </defs>

      <rect x="32" y="18" width="300" height="150" fill="url(#home-grid)"/>

      <path d="M32 168H332M32 18V168" stroke={rule} strokeWidth="1"/>

      <path
        d="M40 38C120 62 220 128 326 152"
        fill="none"
        stroke={muted}
        strokeWidth="1.2"
        strokeDasharray="3 5"
        opacity="0.8"
      />

      <path
        d="M40 38C68 42 92 92 110 118L110 54C138 60 164 102 185 126L185 63C212 69 236 108 255 132L255 72C282 78 304 118 326 138"
        fill="none"
        stroke={accent}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {[[110, 54], [185, 63], [255, 72]].map(([x, y]) => (
        <g key={x}>
          <line x1={x} y1={y} x2={x} y2="168" stroke={rule} strokeWidth="0.8" strokeDasharray="2 4"/>
          <circle cx={x} cy={y} r="2.6" fill={accent}/>
        </g>
      ))}
      <circle cx="40" cy="38" r="2.6" fill={accent}/>

      <text x="332" y="188" fill={muted} fontSize="8.5" fontFamily="'JetBrains Mono', monospace" textAnchor="end">tiempo</text>
      <text x="32" y="12" fill={muted} fontSize="8.5" fontFamily="'JetBrains Mono', monospace">retención</text>

      <line x1="150" y1="202" x2="168" y2="202" stroke={accent} strokeWidth="1.8"/>
      <text x="175" y="205" fill={muted} fontSize="8.5" fontFamily="'JetBrains Mono', monospace">con cuatro repasos</text>
      <line x1="32" y1="202" x2="50" y2="202" stroke={muted} strokeWidth="1.2" strokeDasharray="3 4"/>
      <text x="57" y="205" fill={muted} fontSize="8.5" fontFamily="'JetBrains Mono', monospace">sin repaso</text>
    </svg>
  )
}

export default function Home() {
  const [mode, setMode] = useState<Mode>('login')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [dark, setDark] = useState(true)
  const { login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const saved = localStorage.getItem('wp_theme')
    if (saved) setDark(saved === 'dark')
  }, [])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    localStorage.setItem('wp_theme', next ? 'dark' : 'light')
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (!nickname.trim() || !password.trim()) { setError('Completa todos los campos'); return }
    setLoading(true)
    try {
      const data = mode === 'register'
        ? await register(nickname.trim(), password)
        : await loginApi(nickname.trim(), password)
      login(data.nickname, data.token)
      navigate('/home')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function goToRegister() {
    setMode('register')
    setError('')
    document.getElementById('acceso')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const t = dark ? {
    bg: 'bg-[#0A0A0F]',
    panel: 'bg-[#12121A]',
    band: 'bg-[#12121A]',
    raise: 'bg-[#1C1C28]',
    border: 'border-[#252535]',
    text: 'text-[#E8E6E0]',
    text2: 'text-[#B8B5AC]',
    text3: 'text-[#7A776E]',
    accentText: 'text-[#D4A017]',
    accentBg: 'bg-[#D4A017]',
    accentInk: 'text-[#0A0A0F]',
    input: 'bg-[#0A0A0F] border-[#252535] text-[#E8E6E0] placeholder:text-[#7A776E] focus:border-[#D4A017]',
    hoverText: 'hover:text-[#E8E6E0]',
    navBg: 'bg-[#0A0A0F]/90',
    toggle: 'border-[#252535] bg-[#12121A] text-[#7A776E] hover:text-[#E8E6E0]',
    rule: 'bg-[#3A3A4A]',
    ring: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A017] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0F]',
    shadow: '0 30px 80px -50px rgba(212,160,23,0.4)',
    curveMuted: '#7A776E',
    curveRule: '#252535',
  } : {
    bg: 'bg-[#F5F0E8]',
    panel: 'bg-[#EDE8DF]',
    band: 'bg-[#EDE8DF]',
    raise: 'bg-[#E2DBD0]',
    border: 'border-[#D4CABF]',
    text: 'text-[#1A1814]',
    text2: 'text-[#4A4640]',
    text3: 'text-[#8A8478]',
    accentText: 'text-[#A07810]',
    accentBg: 'bg-[#A07810]',
    accentInk: 'text-[#F5F0E8]',
    input: 'bg-[#F5F0E8] border-[#D4CABF] text-[#1A1814] placeholder:text-[#8A8478] focus:border-[#A07810]',
    hoverText: 'hover:text-[#1A1814]',
    navBg: 'bg-[#F5F0E8]/90',
    toggle: 'border-[#D4CABF] bg-[#EDE8DF] text-[#8A8478] hover:text-[#1A1814]',
    rule: 'bg-[#C9BFB2]',
    ring: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A07810] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F0E8]',
    shadow: '0 30px 80px -50px rgba(26,24,20,0.3)',
    curveMuted: '#8A8478',
    curveRule: '#D4CABF',
  }

  const accentColor = dark ? '#D4A017' : '#A07810'
  const primaryBtn = `inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold ${t.accentBg} ${t.accentInk} transition-opacity hover:opacity-90 disabled:opacity-50 ${t.ring}`

  return (
    <div id="top" className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>

      <header className={`sticky top-0 z-50 border-b ${t.border} ${t.navBg} backdrop-blur`}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="#top" className={`flex items-baseline gap-2.5 ${t.ring}`}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className="font-display text-xl leading-none">Woodpecker</span>
            <span className={`hidden sm:inline font-mono text-[10px] ${t.text3}`}>entrenamiento táctico</span>
          </a>
          <div className="flex items-center gap-2">
            <a
              href="#acceso"
              onClick={() => { setMode('login'); setError('') }}
              className={`hidden sm:inline-flex items-center rounded-lg px-3 py-2 text-xs font-medium ${t.text2} ${t.hoverText} ${t.ring}`}
            >
              Entrar
            </a>
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              title={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${t.toggle} ${t.ring}`}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-6 pt-16 pb-16 md:pt-24 md:pb-24">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-14 lg:gap-20 items-start">
            <div className="animate-slide-up motion-reduce:animate-none">
              <p className={`font-mono text-[11px] ${t.text3}`}>Axel Smith & Hans Tikkanen</p>
              <h1 className={`mt-5 font-display text-6xl sm:text-7xl lg:text-8xl leading-[0.92] tracking-[-0.02em] ${t.text}`}>
                Repite.<br />
                Acelera.<br />
                Domina.
              </h1>
              <p className={`mt-8 max-w-lg text-base md:text-lg leading-relaxed ${t.text2}`}>
                El método Woodpecker es simple: resuelves el mismo set de puzzles tácticos una y otra vez,
                cada vez más rápido. Los patrones dejan de ser algo que calculas y pasan a ser algo que ves.
              </p>
              <div className={`mt-8 flex items-center gap-3 font-mono text-[11px] ${t.text3}`}>
                <span className={`h-px w-8 ${t.rule}`} />
                <span>Un mismo set. Cuatro repasos. Menos tiempo.</span>
              </div>
              <a href="#herramientas" className={`mt-10 inline-flex text-sm ${t.text2} underline decoration-1 underline-offset-4 ${t.hoverText} ${t.ring}`}>
                Ver las herramientas
              </a>
            </div>

            <div id="acceso" className="scroll-mt-24 lg:pt-2">
              <form
                onSubmit={handleSubmit}
                className={`rounded-xl border ${t.border} ${t.panel} p-6 md:p-8`}
                style={{ boxShadow: t.shadow }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className={`font-mono text-[10px] ${t.text3}`}>Acceso</p>
                    <h2 className="font-display text-2xl mt-1">Tu sesión</h2>
                  </div>
                  <span className="mt-2 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                </div>

                <div className={`mt-6 grid grid-cols-2 gap-1 rounded-lg border p-1 ${t.border} ${t.raise}`}>
                  {(['login', 'register'] as Mode[]).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => { setMode(m); setError('') }}
                      className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${t.ring} ${
                        mode === m ? `${t.accentBg} ${t.accentInk}` : `${t.text3} ${t.hoverText}`
                      }`}
                    >
                      {m === 'login' ? 'Entrar' : 'Crear cuenta'}
                    </button>
                  ))}
                </div>

                <div className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="nickname" className={`block text-xs ${t.text2} mb-1.5`}>Nickname</label>
                    <input
                      id="nickname"
                      type="text"
                      value={nickname}
                      onChange={e => setNickname(e.target.value)}
                      placeholder="Tu nombre de jugador"
                      autoComplete="username"
                      className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition-colors ${t.input} ${t.ring}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="password" className={`block text-xs ${t.text2} mb-1.5`}>Contraseña</label>
                    <input
                      id="password"
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Tu contraseña"
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition-colors ${t.input} ${t.ring}`}
                    />
                  </div>

                  {error && <p role="alert" className="text-xs text-[#E74C3C]">{error}</p>}

                  <button type="submit" disabled={loading} className={`w-full ${primaryBtn}`}>
                    {loading ? (mode === 'login' ? 'Entrando…' : 'Creando cuenta…') : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
                  </button>
                </div>

                <p className={`mt-5 text-center text-xs ${t.text3}`}>
                  {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
                  <button
                    type="button"
                    onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
                    className={`${t.accentText} underline underline-offset-4 ${t.hoverText} ${t.ring}`}
                  >
                    {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
                  </button>
                </p>
              </form>
            </div>
          </div>
        </section>

        <section className={`border-y ${t.border} ${t.band}`}>
          <div className="max-w-6xl mx-auto px-6 py-10 md:py-12">
            <div className="grid md:grid-cols-[1fr_1.6fr] gap-8 md:gap-16 items-start">
              <div>
                <h2 className="font-display text-2xl md:text-3xl leading-tight">Cuatro repasos.<br />Un mismo set.</h2>
                <p className={`mt-3 max-w-sm text-sm leading-relaxed ${t.text3}`}>
                  La Paloma recorre el material desde el principio en cada vuelta.
                  Los descansos crecen y el tiempo por sesión baja.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4">
                {REVIEWS.map((r, i) => (
                  <div
                    key={r.n}
                    className={`py-4 sm:py-0 ${i % 2 === 1 ? `border-l ${t.border} pl-4` : ''} ${i > 0 ? 'sm:pl-6 sm:border-l' : ''} ${i >= 2 ? `border-t sm:border-t-0 ${t.border}` : ''}`}
                  >
                    <span className="font-display text-3xl leading-none" style={{ color: accentColor }}>{r.n}</span>
                    <p className={`mt-2 font-mono text-sm ${t.text}`}>{r.work}</p>
                    <p className={`mt-0.5 text-[11px] ${t.text3}`}>{r.rest}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-16 md:py-24">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-20 items-start">
            <div>
              <h2 className={`font-display text-3xl md:text-5xl leading-[1.05] max-w-xl ${t.text}`}>
                Resolver puzzles nuevos no basta.
              </h2>
              <p className={`mt-6 max-w-xl text-sm md:text-base leading-relaxed ${t.text2}`}>
                La mayoría hace diez puzzles nuevos cada día y se siente productiva. Al día siguiente
                no recuerda ninguno. La memoria no retiene lo que solo ve una vez: necesita repetición espaciada.
              </p>

              <div className={`mt-10 border-t ${t.border}`}>
                <div className="grid sm:grid-cols-2">
                  <div className="py-5 sm:pr-6">
                    <p className={`font-mono text-[11px] ${t.text3}`}>Puzzles sueltos</p>
                    <ul className="mt-4 space-y-3">
                      {COMPARISON.map(row => (
                        <li key={row.bad} className={`flex items-start gap-2.5 text-sm ${t.text3}`}>
                          <span className="mt-0.5 shrink-0 text-[#C0564A]"><CrossIcon /></span>
                          <span>{row.bad}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={`border-t sm:border-t-0 sm:border-l ${t.border} py-5 sm:pl-6`}>
                    <p className="font-mono text-[11px]" style={{ color: accentColor }}>Método Woodpecker</p>
                    <ul className="mt-4 space-y-3">
                      {COMPARISON.map(row => (
                        <li key={row.good} className={`flex items-start gap-2.5 text-sm ${t.text2}`}>
                          <span className="mt-0.5 shrink-0" style={{ color: accentColor }}><CheckIcon /></span>
                          <span>{row.good}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <figure>
              <div className={`rounded-xl border ${t.border} ${t.panel} p-4 md:p-5`}>
                <ForgettingCurve
                  accent={accentColor}
                  muted={t.curveMuted}
                  rule={t.curveRule}
                />
              </div>
              <figcaption className={`mt-3 font-mono text-[11px] ${t.text3}`}>
                Fig. 1. La curva del olvido, interrumpida por cuatro repasos.
              </figcaption>
              <p className={`mt-5 max-w-md text-sm leading-relaxed ${t.text2}`}>
                Sin repaso, la retención cae en picado en las primeras 24 horas. Cada vuelta al mismo
                material reanuda la curva y la hace más plana. Por eso el tiempo por ciclo es la
                medida real del progreso.
              </p>
            </figure>
          </div>
        </section>

        <section id="herramientas" className={`border-t ${t.border} scroll-mt-20`}>
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-24">
            <div className="grid lg:grid-cols-[1fr_1.6fr] gap-8 lg:gap-16 items-start mb-10 md:mb-14">
              <h2 className={`font-display text-3xl md:text-5xl leading-[1.05] ${t.text}`}>
                Lo que hay<br className="hidden lg:block" /> dentro.
              </h2>
              <p className={`max-w-xl text-sm md:text-base leading-relaxed ${t.text2} lg:pt-1.5`}>
                Ciclos es el centro. Alrededor, herramientas para estudiar aperturas y finales,
                calentar la visión, jugar a ciegas y medir tu progreso.
              </p>
            </div>

            <div className={`border-t ${t.border}`}>
              {TOOLS.map(tool => (
                <article
                  key={tool.name}
                  className={`grid grid-cols-[2.25rem_1fr] md:grid-cols-[2.25rem_13rem_1fr] gap-x-4 md:gap-x-8 gap-y-2 border-b ${t.border} py-6 md:py-7`}
                >
                  <div
                    className="row-span-2 md:row-span-1 pt-1"
                    style={tool.tag ? { color: accentColor } : undefined}
                  >
                    <span className={tool.tag ? '' : t.text3}><ToolIcon name={tool.icon} /></span>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className={`font-display text-xl md:text-2xl leading-none ${t.text}`}>{tool.name}</h3>
                      {tool.tag && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px]" style={{ color: accentColor }}>
                          <span className="w-1 h-1 rounded-full" style={{ backgroundColor: accentColor }} />
                          {tool.tag === 'principal' ? 'Método principal' : 'Nuevo'}
                        </span>
                      )}
                    </div>
                    <p className={`mt-1.5 font-mono text-[10px] ${t.text3}`}>{tool.sub}</p>
                  </div>
                  <p className={`col-start-2 md:col-start-3 max-w-2xl text-sm leading-relaxed ${t.text2}`}>
                    {tool.desc}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <p className={`text-xs ${t.text3}`}>Aperturas y Finales se abren desde el menú una vez dentro.</p>
              <button onClick={goToRegister} className={`text-sm ${t.accentText} underline underline-offset-4 ${t.hoverText} ${t.ring}`}>
                Crear cuenta
              </button>
            </div>
          </div>
        </section>

        <section className={`border-t ${t.border}`}>
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-24 grid lg:grid-cols-[1.2fr_0.8fr] gap-10 lg:gap-20 items-end">
            <h2 className={`font-display text-4xl md:text-6xl leading-[1.02] ${t.text}`}>
              El primer ciclo es el más lento.<br />
              <span className={t.text3}>El siguiente, más rápido.</span>
            </h2>
            <div className="lg:pb-1.5">
              <p className={`max-w-sm text-sm leading-relaxed ${t.text2}`}>
                Crea tu cuenta y empieza por un macrociclo corto. El progreso se mide en segundos,
                no en puzzles vistos.
              </p>
              <button onClick={goToRegister} className={`mt-6 ${primaryBtn}`}>
                Crear cuenta
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className={`border-t ${t.border}`}>
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className="font-display text-lg leading-none">Woodpecker</span>
          </div>
          <p className={`font-mono text-[10px] ${t.text3}`}>
            Método de Axel Smith y Hans Tikkanen. Entrenamiento táctico por repetición.
          </p>
        </div>
      </footer>
    </div>
  )
}
