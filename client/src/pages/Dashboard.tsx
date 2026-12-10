import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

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

function ChevronIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6"/>
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14"/>
      <path d="m13 6 6 6-6 6"/>
    </svg>
  )
}

type IconName = 'home' | 'cycles' | 'solo' | 'puzzles' | 'vision' | 'history' | 'ranking' | 'blind' | 'openings' | 'endings'

function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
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

const REVIEWS = [
  { n: '01', label: 'Primera exposición', rest: '1 día de descanso', work: '10 días' },
  { n: '02', label: 'Consolidación inicial', rest: '3 días de descanso', work: '7 días' },
  { n: '03', label: 'Refuerzo profundo', rest: '5 días de descanso', work: '4 días' },
  { n: '04', label: 'Verificación final', rest: '7 días de descanso', work: '1 día' },
]

const TOOLS: { path: string; icon: IconName; label: string; sub: string; desc: string; tag?: string }[] = [
  {
    path: '/openings',
    icon: 'openings',
    label: 'Aperturas',
    sub: 'Repertorio con blancas y negras',
    desc: 'Construye tu repertorio desde cero o importa un PGN con variantes, comentarios y flechas. Organiza las líneas en carpetas, recórrelas en el árbol y entrénalas de memoria.',
    tag: 'Nuevo',
  },
  {
    path: '/endings',
    icon: 'endings',
    label: 'Finales',
    sub: 'Cien finales esenciales',
    desc: 'Estudia la teoría jugada a jugada, con las variantes comentadas y la posición sobre el tablero. Después, defiende la misma posición contra el motor y registra el resultado.',
    tag: 'Nuevo',
  },
  {
    path: '/solo',
    icon: 'solo',
    label: 'Solo',
    sub: 'Práctica libre cronometrada',
    desc: 'Practica un bloque completo sin la estructura del ciclo. Tus tiempos y errores quedan registrados para que puedas volver sobre lo que fallaste.',
  },
  {
    path: '/puzzles',
    icon: 'puzzles',
    label: 'Puzzles',
    sub: 'Explorador del banco completo',
    desc: 'Navega todas las categorías y dificultades, revisa cada posición jugada a jugada y abre cualquier ejercicio en Lichess para seguir analizando.',
  },
  {
    path: '/vision',
    icon: 'vision',
    label: 'Visión',
    sub: 'Calentamiento de 30 segundos',
    desc: 'Señala la coordenada que te piden a contrarreloj. Treinta segundos para activar la visión del tablero antes de una sesión de puzzles.',
  },
  {
    path: '/blind',
    icon: 'blind',
    label: 'Ciego',
    sub: 'El nivel más exigente',
    desc: 'Memoriza la posición, el tablero desaparece y resuelves de memoria. La variante que más trabaja el cálculo sin apoyo visual.',
  },
  {
    path: '/history',
    icon: 'history',
    label: 'Historial',
    sub: 'Seguimiento de sesiones',
    desc: 'Consulta intentos, tiempos, rachas y calendario. El progreso de La Paloma tiene su propio seguimiento dentro de Ciclos.',
  },
  {
    path: '/leaderboard',
    icon: 'ranking',
    label: 'Ranking',
    sub: 'Competencia global',
    desc: 'Compara tu ritmo con el resto de jugadores por bloque y por modo de visión. Una forma rápida de calibrar tu nivel.',
  },
]

export default function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [dark, setDark] = useState(true)

  useEffect(() => {
    if (!user) { navigate('/'); return }
    const saved = localStorage.getItem('wp_theme')
    if (saved) setDark(saved === 'dark')
  }, [user, navigate])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    localStorage.setItem('wp_theme', next ? 'dark' : 'light')
  }

  const t = dark ? {
    bg: 'bg-[#0A0A0F]',
    bg2: 'bg-[#12121A]',
    panel: 'bg-[#12121A]',
    raise: 'bg-[#1C1C28]',
    border: 'border-[#252535]',
    text: 'text-[#E8E6E0]',
    text2: 'text-[#B8B5AC]',
    text3: 'text-[#7A776E]',
    accentText: 'text-[#D4A017]',
    accentBg: 'bg-[#D4A017]',
    accentInk: 'text-[#0A0A0F]',
    hoverText: 'hover:text-[#E8E6E0]',
    hoverBg: 'hover:bg-[#12121A]',
    toggle: 'border-[#252535] bg-[#1C1C28] text-[#7A776E] hover:text-[#E8E6E0]',
    ruleBg: 'bg-[#2A2A3A]',
    ring: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A017]',
    shadow: '0 30px 80px -50px rgba(212,160,23,0.4)',
  } : {
    bg: 'bg-[#F5F0E8]',
    bg2: 'bg-[#EDE8DF]',
    panel: 'bg-[#EDE8DF]',
    raise: 'bg-[#E2DBD0]',
    border: 'border-[#D4CABF]',
    text: 'text-[#1A1814]',
    text2: 'text-[#4A4640]',
    text3: 'text-[#8A8478]',
    accentText: 'text-[#A07810]',
    accentBg: 'bg-[#A07810]',
    accentInk: 'text-[#F5F0E8]',
    hoverText: 'hover:text-[#1A1814]',
    hoverBg: 'hover:bg-[#EDE8DF]',
    toggle: 'border-[#D4CABF] bg-[#E2DBD0] text-[#8A8478] hover:text-[#1A1814]',
    ruleBg: 'bg-[#D9D2C8]',
    ring: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A07810]',
    shadow: '0 30px 80px -50px rgba(26,24,20,0.3)',
  }

  if (!user) return null

  const accentColor = dark ? '#D4A017' : '#A07810'
  const primaryBtn = `inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold ${t.accentBg} ${t.accentInk} transition-opacity hover:opacity-90 ${t.ring}`

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 6 || hour >= 21 ? 'Buenas noches' : hour < 13 ? 'Buenos días' : 'Buenas tardes'
  const today = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>

      <nav className={`sticky top-0 z-50 ${t.bg2} border-b ${t.border} backdrop-blur-xl transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accentColor }} />
              <span className="font-display text-xl leading-none">Woodpecker</span>
              <span className={`hidden sm:inline font-mono text-[10px] ${t.text3}`}>panel de entrenamiento</span>
            </div>
            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              title={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${t.toggle} ${t.ring}`}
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
                  {idx < NAV_ITEMS.length - 1 && <span className={`w-px h-3 ${t.ruleBg}`} />}
                </div>
              )
            })}
          </div>
        </div>
      </nav>

      <main>
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 md:pt-20 md:pb-24">
          <div className="animate-slide-up motion-reduce:animate-none">
            <p className={`font-mono text-[11px] ${t.text3}`}>
              Sesión de entrenamiento · {today}
            </p>
            <h1 className={`mt-5 font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-[0.95] tracking-[-0.02em] ${t.text} break-words`}>
              {greeting}, {user.nickname}<span style={{ color: accentColor }} className="animate-pulse motion-reduce:animate-none">.</span>
            </h1>
            <p className={`mt-5 font-display italic text-2xl md:text-3xl ${t.text2}`}>
              ¿Por dónde empezamos?
            </p>
            <p className={`mt-6 max-w-2xl text-base md:text-lg leading-relaxed ${t.text2}`}>
              Tu panel de entrenamiento de ajedrez. Ciclos es la herramienta principal: cuatro
              repasos del mismo material ( Puzzles del libro WoodPecker ) con descansos crecientes. Las demás herramientas — aperturas, finales,
              táctica libre, puzzles, visión, ajedrez a ciegas, historial y ranking — cubren lo basico para tu mejora en el ajedrez.
            </p>
          </div>

          <div className={`mt-12 md:mt-16 border-t ${t.border}`}>
            <a
              href="#la-paloma"
              className={`group grid grid-cols-[2.5rem_1fr_auto] md:grid-cols-[4rem_1fr_auto] items-center gap-4 md:gap-8 border-b ${t.border} py-6 md:py-7 ${t.hoverBg} transition-colors ${t.ring}`}
            >
              <span className="font-display text-2xl md:text-3xl leading-none" style={{ color: accentColor }}>01</span>
              <span>
                <span className={`block font-display text-2xl md:text-4xl leading-none ${t.text}`}>La Paloma</span>
                <span className={`mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[10px] ${t.text3}`}>
                  <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                    {[0, 1, 2, 3].map(i => (
                      <span
                        key={i}
                        className="h-1.5 w-1.5 rounded-full animate-review-dot motion-reduce:animate-none motion-reduce:opacity-100"
                        style={{ backgroundColor: accentColor, animationDelay: `${i * 0.7}s` }}
                      />
                    ))}
                  </span>
                  <span>4 repasos · intervalos crecientes</span>
                </span>
              </span>
              <span className={`${t.text3} transition-transform duration-300 group-hover:translate-x-1`} aria-hidden="true">
                <ArrowIcon />
              </span>
            </a>
            <a
              href="#herramientas"
              className={`group grid grid-cols-[2.5rem_1fr_auto] md:grid-cols-[4rem_1fr_auto] items-center gap-4 md:gap-8 border-b ${t.border} py-6 md:py-7 ${t.hoverBg} transition-colors ${t.ring}`}
            >
              <span className="font-display text-2xl md:text-3xl leading-none" style={{ color: accentColor }}>02</span>
              <span>
                <span className={`block font-display text-2xl md:text-4xl leading-none ${t.text}`}>Herramientas</span>
                <span className={`mt-2.5 block font-mono text-[10px] ${t.text3}`}>
                  8 modos · aperturas, finales y táctica
                </span>
              </span>
              <span className={`${t.text3} transition-transform duration-300 group-hover:translate-x-1`} aria-hidden="true">
                <ArrowIcon />
              </span>
            </a>
          </div>
        </section>

        <section id="la-paloma" className={`border-t ${t.border} scroll-mt-28`}>
          <div className="max-w-7xl mx-auto px-6 py-16 md:py-24">
            <div className="grid lg:grid-cols-[1fr_0.95fr] gap-12 lg:gap-20 items-start">
              <div>
                <p className={`font-mono text-[10px] ${t.text3}`}>01 · Método principal</p>
                <h2 className={`mt-4 font-display text-4xl md:text-6xl leading-[1.02] ${t.text}`}>
                  La Paloma.
                </h2>
                <p className={`mt-3 text-sm ${t.text3}`}>Ciclos de repetición espaciada</p>
                <div className={`mt-8 max-w-xl space-y-5 text-base leading-relaxed ${t.text2}`}>
                  <p>
                    Crea un macrociclo para una categoría y el sistema te guía por 4 repasos del
                    mismo material. Cada repaso recorre los mismos ejercicios desde el principio.
                    El objetivo no es ver más puzzles — es resolver los mismos en menos tiempo cada vez.
                  </p>
                  <p>
                    Los descansos son crecientes: el primer descanso dura menos, el último más.
                    Fundamentado en la curva del olvido de Ebbinghaus — exactamente lo contrario al
                    Woodpecker original.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <button onClick={() => navigate('/cycles')} className={primaryBtn}>
                    Abrir La Paloma
                  </button>
                  <p className={`font-mono text-[10px] ${t.text3}`}>
                    4 repasos · sesiones cronometradas · intervalos crecientes
                  </p>
                </div>
              </div>

              <div className={`rounded-xl border ${t.border} ${t.panel} p-6 md:p-7`} style={{ boxShadow: t.shadow }}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className={`font-mono text-[10px] ${t.text3}`}>Estructura de repasos</p>
                    <h3 className="font-display text-2xl mt-1">Cuatro vueltas</h3>
                  </div>
                  <span className="mt-2 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                </div>

                <div className={`mt-5 border-t ${t.border}`}>
                  {REVIEWS.map((r, i) => (
                    <div
                      key={r.n}
                      className={`grid grid-cols-[2rem_1fr_auto] items-baseline gap-4 py-3.5 ${i > 0 ? `border-t ${t.border}` : ''}`}
                    >
                      <span className="font-display text-2xl leading-none" style={{ color: accentColor }}>{r.n}</span>
                      <div>
                        <p className={`text-sm font-medium ${t.text}`}>{r.label}</p>
                        <p className={`text-[11px] ${t.text3} mt-0.5`}>{r.rest}</p>
                      </div>
                      <span className={`font-mono text-xs tabular-nums ${t.text2}`}>{r.work}</span>
                    </div>
                  ))}
                </div>

                <p className={`mt-4 text-[11px] ${t.text3} leading-relaxed`}>
                  Los descansos crecen en cada vuelta. El tiempo por sesión mide cuánto se ha automatizado.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="herramientas" className={`border-t ${t.border} scroll-mt-28`}>
          <div className="max-w-7xl mx-auto px-6 py-16 md:py-24">
            <div className="grid lg:grid-cols-[1fr_1.6fr] gap-8 lg:gap-16 items-start mb-10 md:mb-14">
              <div>
                <p className={`font-mono text-[10px] ${t.text3}`}>02 · Herramientas</p>
                <h2 className={`mt-3 font-display text-3xl md:text-5xl leading-[1.05] ${t.text}`}>
                  Las herramientas.
                </h2>
              </div>
              <p className={`max-w-xl text-sm md:text-base leading-relaxed ${t.text2} lg:pt-1.5`}>
                Ocho formas de trabajar fuera del ciclo. Aperturas y Finales se suman a los puzzles,
                la visión y el juego a ciegas.
              </p>
            </div>

            <div className={`border-t ${t.border}`}>
              {TOOLS.map(tool => (
                <button
                  key={tool.path}
                  type="button"
                  aria-label={`Abrir ${tool.label}`}
                  onClick={() => navigate(tool.path)}
                  className={`w-full text-left grid grid-cols-[2.25rem_1fr_auto] md:grid-cols-[2.25rem_13rem_1fr_auto] gap-x-4 md:gap-x-8 gap-y-2 border-b ${t.border} py-6 md:py-7 ${t.hoverBg} transition-colors ${t.ring}`}
                >
                  <span className="row-span-2 md:row-span-1 pt-1" style={tool.tag ? { color: accentColor } : undefined}>
                    <span className={tool.tag ? '' : t.text3}><Icon name={tool.icon} size={18} /></span>
                  </span>
                  <span>
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className={`font-display text-xl md:text-2xl leading-none ${t.text}`}>{tool.label}</span>
                      {tool.tag && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px]" style={{ color: accentColor }}>
                          <span className="w-1 h-1 rounded-full" style={{ backgroundColor: accentColor }} />
                          {tool.tag}
                        </span>
                      )}
                    </span>
                    <span className={`mt-1.5 block font-mono text-[10px] ${t.text3}`}>{tool.sub}</span>
                  </span>
                  <span className={`col-start-2 md:col-start-3 max-w-2xl text-sm leading-relaxed ${t.text2}`}>
                    {tool.desc}
                  </span>
                  <span
                    className={`col-start-3 md:col-start-4 row-start-1 row-span-2 md:row-span-1 self-center ${t.text3}`}
                    aria-hidden="true"
                  >
                    <ChevronIcon />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className={`border-t ${t.border}`}>
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className="font-display text-lg leading-none">Woodpecker</span>
          </div>
          <p className={`font-mono text-[10px] ${t.text3}`}>
            Método de Axel Smith y Hans Tikkanen. Entrenamiento táctico por repetición.
          </p>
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
