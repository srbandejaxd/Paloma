import { useState, useEffect, useRef, type ReactNode } from 'react'

const moveSound = new Audio('/sounds/move.mp3')
const captureSound = new Audio('/sounds/capture.mp3')
const victorySound = new Audio('/sounds/correct.mp3')
const defeatSound = new Audio('/sounds/error.mp3')
moveSound.preload = 'auto'
captureSound.preload = 'auto'
victorySound.preload = 'auto'
defeatSound.preload = 'auto'

function playSound(sound: HTMLAudioElement) {
  try {
    sound.currentTime = 0
    void sound.play().catch(() => {})
  } catch {}
}
import { useNavigate, useLocation } from 'react-router-dom'
import { Chess } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { useAuth } from '../lib/auth'

type NavIconName = 'home' | 'cycles' | 'solo' | 'puzzles' | 'vision' | 'history' | 'ranking' | 'blind' | 'openings' | 'endings'

const NAV_ITEMS: { path: string; label: string; icon: NavIconName }[] = [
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

function NavIcon({ name, size = 15 }: { name: NavIconName; size?: number }) {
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

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const COVER_FEN = '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1'

const STUDY_STEPS = [
  { title: 'Elige una posiciónn', desc: 'Dieciséis capítulos ordenados por material: peones, torres, piezas menores, damas y combinaciones.' },
  { title: 'Lee la teoría', desc: 'Comentarios jugada a jugada y variantes en árbol, con el tablero siempre a la vista.' },
  { title: 'Juega la posición', desc: 'Stockfish defiende el otro bando. Convierte o defiende sin ayuda.' },
  { title: 'Revisa el intento', desc: 'El tiempo y el resultado quedan en el historial para medir el progreso real.' },
]

interface EndingItem { title: string; pgn: string }
interface Chapter { title: string; endings: EndingItem[] }

interface EndNode {
  id: number
  parentId: number | null
  move: string
  fen: string
  moveNumber: number
  color: 'white' | 'black'
  orderIndex: number
  annotationText: string
  annotationSymbol: string
  children: EndNode[]
}

// ─── PGN PARSER (adapted from Openings) ───────────────────────────────────────
const NAG_TO_SYMBOL: Record<number, string> = {
  1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!',
  10: '=', 13: '∞', 14: '±', 15: '∓', 16: '⩲', 17: '⩱',
  18: '+−', 19: '+-', 20: '-+',
}

function parsePgnToNodes(pgn: string): { nodes: { tempId: string; parentTempId: string | null; move: string; fen: string; moveNumber: number; color: 'white' | 'black'; orderIndex: number }[]; annotationMap: Map<string, { text: string; symbol: string }> } {
  let tempIdCounter = 0
  function nextId() { return `n${tempIdCounter++}` }
  const dedupeMap = new Map<string, string>()
  const nodes: any[] = []
  const annotationMap = new Map<string, { text: string; symbol: string }>()
  const nodeMap = new Map<string, { parentTempId: string | null; parentFen: string }>()

  function tokenizeGame(text: string): string[] {
    const tokens: string[] = []
    let i = 0
    let buf = ''
    function flushBuf() { if (buf.trim()) { tokens.push(...buf.trim().split(/\s+/).filter(Boolean)); buf = '' } }
    while (i < text.length) {
      const ch = text[i]
      if (ch === '{') {
        flushBuf()
        let comment = ''
        i++
        while (i < text.length && text[i] !== '}') { comment += text[i]; i++ }
        const cleaned = comment.replace(/\[%csl[^\]]*\]/g, '').replace(/\[%cal[^\]]*\]/g, '').replace(/_[JTN]/g, '').trim()
        if (cleaned) tokens.push(`{${cleaned}}`)
      } else if (ch === '(' || ch === ')') {
        flushBuf(); tokens.push(ch)
      } else { buf += ch }
      i++
    }
    flushBuf()
    return tokens
  }

  function parseVariation(tokens: string[], idx: number, parentTempId: string | null, game: Chess, orderIndex: number): { idx: number; lastId: string | null } {
    let lastId = parentTempId
    let firstMove = true
    while (idx < tokens.length) {
      const token = tokens[idx]
      if (token === ')') return { idx, lastId }
      if (token === '(') {
        let parentOfLast: string | null
        let fenForBranch: string
        if (lastId !== null && nodeMap.has(lastId)) {
          const meta = nodeMap.get(lastId)!
          parentOfLast = meta.parentTempId
          fenForBranch = meta.parentFen
        } else {
          parentOfLast = null
          fenForBranch = game.fen()
        }
        const result = parseVariation(tokens, idx + 1, parentOfLast, new Chess(fenForBranch), 0)
        idx = result.idx + 1
        continue
      }
      if (token.startsWith('{') && token.endsWith('}')) {
        if (lastId !== null) {
          const text = token.slice(1, -1).trim()
          const existing = annotationMap.get(lastId) ?? { text: '', symbol: '' }
          annotationMap.set(lastId, { ...existing, text: existing.text ? `${existing.text}\n${text}` : text })
        }
        idx++; continue
      }
      if (/^\$\d+$/.test(token)) {
        if (lastId !== null) {
          const sym = NAG_TO_SYMBOL[parseInt(token.slice(1))]
          if (sym) {
            const existing = annotationMap.get(lastId) ?? { text: '', symbol: '' }
            if (!existing.symbol) annotationMap.set(lastId, { ...existing, symbol: sym })
          }
        }
        idx++; continue
      }
      if (/^\d+\.\.\.?\.?/.test(token) || ['*', '1-0', '0-1', '1/2-1/2'].includes(token)) { idx++; continue }
      const sanMatch = token.match(/^(.+?)(!!|\?\?|!\?|\?!|!|\?)?$/)
      const cleanSan = sanMatch?.[1] ?? token
      const sanSuffix = sanMatch?.[2] ?? null
      try {
        const fenBeforeMove = game.fen()
        const moveResult = game.move(cleanSan)
        if (moveResult) {
          const fen = game.fen()
          const dedupeKey = `${lastId ?? 'root'}|${fen}`
          let id: string
          if (dedupeMap.has(dedupeKey)) {
            id = dedupeMap.get(dedupeKey)!
          } else {
            id = nextId()
            dedupeMap.set(dedupeKey, id)
            const thisOrder = firstMove ? orderIndex : 0
            nodeMap.set(id, { parentTempId: lastId, parentFen: fenBeforeMove })
            nodes.push({ tempId: id, parentTempId: lastId, move: moveResult.san, fen, moveNumber: parseInt(game.fen().split(' ')[5]), color: moveResult.color === 'w' ? 'white' : 'black', orderIndex: thisOrder })
          }
          if (sanSuffix) {
            const existing = annotationMap.get(id) ?? { text: '', symbol: '' }
            if (!existing.symbol) annotationMap.set(id, { ...existing, symbol: sanSuffix })
          }
          lastId = id
          firstMove = false
        }
      } catch {}
      idx++
    }
    return { idx, lastId }
  }

  const games = pgn.replace(/\r\n/g, '\n').split(/(?=\[Event )/).map(s => s.trim()).filter(Boolean)
  for (const gameText of games) {
    const fenMatch = gameText.match(/\[FEN "([^"]*)"\]/)
    const cleaned = gameText.replace(/\[[^\]]*\]/g, '').trim()
    if (!cleaned || cleaned === '*') continue
    const tokens = tokenizeGame(cleaned)
    const startGame = fenMatch ? new Chess(fenMatch[1]) : new Chess()
    parseVariation(tokens, 0, null, startGame, 0)
  }
  return { nodes, annotationMap }
}

function buildTree(nodes: { id: number; parentId: number | null; move: string; fen: string; moveNumber: number; color: 'white' | 'black'; orderIndex: number; annotationText: string; annotationSymbol: string }[]): EndNode[] {
  const map = new Map<number, EndNode>()
  const roots: EndNode[] = []
  for (const n of nodes) map.set(n.id, { ...n, children: [] })
  for (const n of nodes) {
    const node = map.get(n.id)!
    if (n.parentId === null) roots.push(node)
    else { const parent = map.get(n.parentId); if (parent) parent.children.push(node) }
  }
  function sortChildren(node: EndNode) { node.children.sort((a, b) => a.orderIndex - b.orderIndex); node.children.forEach(sortChildren) }
  roots.sort((a, b) => a.orderIndex - b.orderIndex)
  roots.forEach(sortChildren)
  return roots
}

// ─── chapter parsing ──────────────────────────────────────────────────────────
function parsePgnToChapters(text: string): Chapter[] {
  const parts = text.replace(/\r\n/g, '\n').split(/(?=\[Event )/).map(s => s.trim()).filter(Boolean)
  const map = new Map<string, EndingItem[]>()
  const order: string[] = []
  for (const p of parts) {
    const st = p.match(/\[SourceTitle "([^"]*)"\]/)?.[1] ?? p.match(/\[White "([^"]*)"\]/)?.[1] ?? 'Sin capítulo'
    const white = p.match(/\[White "([^"]*)"\]/)?.[1] ?? ''
    const black = p.match(/\[Black "([^"]*)"\]/)?.[1] ?? ''
    const title = ([white, black].filter(v => v && v !== '?').join(' ').trim()) || (p.match(/\[Event "([^"]*)"\]/)?.[1] ?? 'Final')
    if (!map.has(st)) { map.set(st, []); order.push(st) }
    map.get(st)!.push({ title, pgn: p })
  }
  return order.map(t => ({ title: t, endings: map.get(t)! }))
}

function SunIcon() { return (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>) }
function MoonIcon() { return (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>) }

type IconProps = { className?: string }
const iconBase = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }

function IconChevron({ open, className = '' }: { open?: boolean; className?: string }) {
  return (<svg width="16" height="16" viewBox="0 0 24 24" {...iconBase} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''} ${className}`}><polyline points="6 9 12 15 18 9" /></svg>)
}
function IconArrowLeft({ className = '' }: IconProps) {
  return (<svg width="16" height="16" viewBox="0 0 24 24" {...iconBase} className={className}><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>)
}
function IconArrowRight({ className = '' }: IconProps) {
  return (<svg width="16" height="16" viewBox="0 0 24 24" {...iconBase} className={className}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>)
}
function IconSearch({ className = '' }: IconProps) {
  return (<svg width="15" height="15" viewBox="0 0 24 24" {...iconBase} className={className}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>)
}
function IconBook({ className = '' }: IconProps) {
  return (<svg width="16" height="16" viewBox="0 0 24 24" {...iconBase} className={className}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>)
}
function IconPlay({ className = '' }: IconProps) {
  return (<svg width="16" height="16" viewBox="0 0 24 24" {...iconBase} className={className}><polygon points="7 4 20 12 7 20 7 4"/></svg>)
}
function IconBranch({ className = '' }: IconProps) {
  return (<svg width="14" height="14" viewBox="0 0 24 24" {...iconBase} className={className}><circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M6 7.5v9"/><path d="M18 7.5c0 5-6 3.5-9 6"/></svg>)
}
function IconCheckBig() {
  return (<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>)
}
function IconXBig() {
  return (<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>)
}
function IconClock({ className = '' }: IconProps) {
  return (<svg width="15" height="15" viewBox="0 0 24 24" {...iconBase} className={className}><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>)
}
function IconExternal({ className = '' }: IconProps) {
  return (<svg width="13" height="13" viewBox="0 0 24 24" {...iconBase} className={className}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>)
}
function IconStart({ className = '' }: IconProps) {
  return (<svg width="15" height="15" viewBox="0 0 24 24" {...iconBase} className={className}><line x1="6" y1="5" x2="6" y2="19"/><polyline points="18 5 10 12 18 19"/></svg>)
}
function IconChevronLeft({ className = '' }: IconProps) {
  return (<svg width="15" height="15" viewBox="0 0 24 24" {...iconBase} className={className}><polyline points="15 18 9 12 15 6"/></svg>)
}
function IconChevronRight({ className = '' }: IconProps) {
  return (<svg width="15" height="15" viewBox="0 0 24 24" {...iconBase} className={className}><polyline points="9 18 15 12 9 6"/></svg>)
}

function splitChapterTitle(title: string): { number: string; name: string } {
  const match = title.match(/^(\d{1,2})\s*[\s.\-–]\s*(.+)$/)
  return match ? { number: match[1], name: match[2].trim() } : { number: '', name: title }
}

function introOf(pgn: string): string {
  const match = pgn.replace(/\[[^\]]*\]/g, '').trim().match(/^\s*\{([^}]*)\}/)
  return match ? match[1].trim() : ''
}

function excerpt(text: string, max = 120): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, max).replace(/\s+\S*$/, '')}…`
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function normalizeComment(text: string): string {
  let t = (text || '').replace(/\s+/g, ' ').trim()
  t = t.replace(/(\S)(\d+\))/g, '$1 $2')
  t = t.replace(/vs\. /gi, 'vs.\u00A0')
  t = t.replace(/\. /g, '.\n')
  t = t.replace(/\n /g, '\n')
  t = t.replace(/ (\d+\))/g, '\n$1')
  t = t.replace(/vs\.\u00A0/g, 'vs. ')
  t = t.replace(/\n{2,}/g, '\n')
  return t
}

function evaluateBoard(g: Chess): number {
  const pieceVal: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
  let score = 0
  for (const row of g.board()) {
    for (const sq of row) {
      if (!sq) continue
      const v = pieceVal[sq.type] || 0
      score += sq.color === 'w' ? v : -v
    }
  }
  // mobility
  score += (g.moves().length) * 0.05 * (g.turn() === 'w' ? 1 : -1)
  return score
}

function minimax(g: Chess, depth: number, alpha: number, beta: number, maximizing: boolean): number {
  if (depth === 0 || g.isGameOver()) {
    if (g.isCheckmate()) return maximizing ? -100000 : 100000
    return evaluateBoard(g)
  }
  const moves = g.moves()
  if (maximizing) {
    let best = -Infinity
    for (const m of moves) {
      g.move(m)
      best = Math.max(best, minimax(g, depth - 1, alpha, beta, false))
      g.undo()
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const m of moves) {
      g.move(m)
      best = Math.min(best, minimax(g, depth - 1, alpha, beta, true))
      g.undo()
      beta = Math.min(beta, best)
      if (beta <= alpha) break
    }
    return best
  }
}

function bestMoveForBlack(g: Chess): string | null {
  const moves = g.moves()
  if (moves.length === 0) return null
  let best = Infinity
  let chosen: string | null = null
  for (const m of moves) {
    g.move(m)
    const score = minimax(g, 4, -Infinity, Infinity, true)
    g.undo()
    if (score < best) { best = score; chosen = m }
  }
  return chosen
}

function bestMoveForSide(g: Chess, side: 'white' | 'black'): string | null {
  const moves = g.moves()
  if (moves.length === 0) return null
  if (side === 'black') return bestMoveForBlack(g)
  // white: maximize
  let best = -Infinity
  let chosen: string | null = null
  for (const m of moves) {
    g.move(m)
    const score = minimax(g, 4, -Infinity, Infinity, false)
    g.undo()
    if (score > best) { best = score; chosen = m }
  }
  return chosen
}

// Worker persistente: se crea una sola vez para conservar la tabla hash
// entre jugadas (antes se recreaba y se destruía en cada respuesta).
let engineWorker: Worker | null = null
let engineReady = false
let engineResolve: ((move: string | null) => void) | null = null
let enginePendingFen: string | null = null

function sendEngineSearch(fen: string) {
  if (!engineWorker) return
  engineWorker.postMessage(`position fen ${fen}`)
  engineWorker.postMessage('setoption name Hash value 64')
  engineWorker.postMessage('go depth 20 movetime 2000')
}

function ensureEngine(): Worker | null {
  if (engineWorker) return engineWorker
  try {
    engineWorker = new Worker('/stockfish/stockfish-19-lite-single.js')
  } catch {
    return null
  }
  engineWorker.onmessage = (e) => {
    const line = String(e.data || '')
    if (line === 'uciok') {
      engineWorker?.postMessage('isready')
    } else if (line === 'readyok') {
      engineReady = true
      if (enginePendingFen) {
        const fen = enginePendingFen
        enginePendingFen = null
        sendEngineSearch(fen)
      }
    } else if (line.startsWith('bestmove')) {
      const resolve = engineResolve
      engineResolve = null
      resolve?.(line.match(/bestmove (\S+)/)?.[1] ?? null)
    }
  }
  engineWorker.onerror = () => {
    const resolve = engineResolve
    engineResolve = null
    engineReady = false
    enginePendingFen = null
    engineWorker = null
    resolve?.(null)
  }
  engineWorker.postMessage('uci')
  return engineWorker
}

function getBestMove(fen: string): Promise<string | null> {
  const worker = ensureEngine()
  if (!worker) return Promise.resolve(null)
  return new Promise((resolve) => {
    engineResolve = resolve
    if (engineReady) {
      sendEngineSearch(fen)
    } else {
      enginePendingFen = fen
    }
    setTimeout(() => {
      if (engineResolve === resolve) {
        engineResolve = null
        try { engineWorker?.postMessage('stop') } catch {}
        resolve(null)
      }
    }, 10000)
  })
}

export default function Endings() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [dark, setDark] = useState(true)
  const [screen, setScreen] = useState<'intro' | 'list' | 'historial'>('intro')
  const [tab, setTab] = useState<'teoria' | 'practica'>('teoria')
  const [query, setQuery] = useState('')
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [openChapters, setOpenChapters] = useState<Set<string>>(new Set())
  const [selectedEnding, setSelectedEnding] = useState<EndingItem | null>(null)

  // viewer state
  const [roots, setRoots] = useState<EndNode[]>([])
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)
  const [startFen, setStartFen] = useState(INITIAL_FEN)
  const [practiceStartFen, setPracticeStartFen] = useState(INITIAL_FEN)
  const [introComment, setIntroComment] = useState('')
  const [mode, setMode] = useState<'estudiar' | 'jugar'>('estudiar')
  const [showComment, setShowComment] = useState(false)
  const [studying, setStudying] = useState(false)
  const [readingOnly, setReadingOnly] = useState(false)
  const [playGame, setPlayGame] = useState<Chess | null>(null)
  const [playFen, setPlayFen] = useState('')
  const [userColor, setUserColor] = useState<'white' | 'black'>('white')
  const [timer, setTimer] = useState(0)
  const [timerRunning, setTimerRunning] = useState(false)
  const [playStarted, setPlayStarted] = useState(false)
  const [playOutcome, setPlayOutcome] = useState<'victoria' | 'derrota' | null>(null)
  const outcomeRef = useRef<'victoria' | 'derrota' | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string; color: 'white' | 'black' } | null>(null)
  const [attempts, setAttempts] = useState<{ title: string; result: string; time: number; date: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem('endings_history') || '[]') } catch { return [] }
  })
  const [showHistory, setShowHistory] = useState(false)
  const [historyExpanded, setHistoryExpanded] = useState<string | null>(null)
  const [histChapter, setHistChapter] = useState<string>('')
  const [histSource, setHistSource] = useState<'teoria' | 'practica'>('teoria')
  const [histEnding, setHistEnding] = useState<string>('')
  const [histPosition, setHistPosition] = useState<string>('')
  const [showAllPositions, setShowAllPositions] = useState(false)
  const [practiceIntroComment, setPracticeIntroComment] = useState('')
  const [selectedFen, setSelectedFen] = useState(INITIAL_FEN)
  const [nodeMap, setNodeMap] = useState<Map<number, EndNode>>(new Map())

  // practice
  const [practicePgn, setPracticePgn] = useState('')
  const [practiceChapters, setPracticeChapters] = useState<Chapter[]>([])
  const [practiceOpen, setPracticeOpen] = useState<Set<string>>(new Set())
  const [practiceSelected, setPracticeSelected] = useState<EndingItem | null>(null)
  const [practiceRoots, setPracticeRoots] = useState<EndNode[]>([])
  const [practiceSelectedNodeId, setPracticeSelectedNodeId] = useState<number | null>(null)
  const [practiceSelectedFen, setPracticeSelectedFen] = useState(INITIAL_FEN)
  const [practiceNodeMap, setPracticeNodeMap] = useState<Map<number, EndNode>>(new Map())

  useEffect(() => { const saved = localStorage.getItem('wp_theme'); if (saved) setDark(saved === 'dark') }, [])
  useEffect(() => {
    if (!timerRunning) return
    const id = setInterval(() => setTimer(t => t + 1), 1000)
    return () => clearInterval(id)
  }, [timerRunning])
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (screen !== 'list' || tab !== 'teoria' || mode !== 'estudiar' || !studying || !selectedEnding) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepViewer(-1) }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepViewer(1) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
  function toggleTheme() { const next = !dark; setDark(next); localStorage.setItem('wp_theme', next ? 'dark' : 'light') }

  useEffect(() => {
    if (!user) { navigate('/'); return }
    fetch('/endings.pgn').then(r => r.text()).then(text => setChapters(parsePgnToChapters(text))).catch(() => {})
  }, [user, navigate])
  useEffect(() => {
    if (!user) return
    fetch('/workbook.pgn').then(r => r.text()).then(text => { if (!practicePgn) setPracticeChapters(parsePgnToChapters(text)) }).catch(() => {})
  }, [user])

  function loadEnding(ending: EndingItem, practice: boolean) {
    if (timerRunning) recordResult('derrota')
    setStudying(false)
    setReadingOnly(false)
    setPlayOutcome(null)
    outcomeRef.current = null
    setPendingPromotion(null)
    setMode('estudiar')
    setPlayStarted(false)
    setTimer(0)
    setTimerRunning(false)
    setPlayGame(null)
    setPlayFen('')
    const fenMatch = ending.pgn.match(/\[FEN "([^"]*)"\]/)
    const sf = fenMatch ? fenMatch[1] : INITIAL_FEN
    const ic = introOf(ending.pgn)
    const { nodes: impNodes, annotationMap } = parsePgnToNodes(ending.pgn)
    const isReadingOnly = !fenMatch && impNodes.every(n => n.move === '--')
    const idMap = new Map<string, number>()
    let counter = 1
    for (const n of impNodes) { if (!idMap.has(n.tempId)) idMap.set(n.tempId, counter++) }
    const nodes = impNodes.map(n => ({
      id: idMap.get(n.tempId)!,
      parentId: n.parentTempId ? (idMap.get(n.parentTempId) ?? null) : null,
      move: n.move,
      fen: n.fen,
      moveNumber: n.moveNumber,
      color: n.color,
      orderIndex: n.orderIndex,
      annotationText: annotationMap.get(n.tempId)?.text ?? '',
      annotationSymbol: annotationMap.get(n.tempId)?.symbol ?? '',
    }))
    const r = buildTree(nodes)
    const nm = new Map<number, EndNode>()
    function collect(ns: EndNode[]) { for (const n of ns) { nm.set(n.id, n); collect(n.children) } }
    collect(r)
    if (practice) {
      setPracticeSelected(ending)
      setPracticeRoots(r)
      setPracticeSelectedNodeId(null)
      setPracticeSelectedFen(sf)
      setPracticeNodeMap(nm)
      setPracticeStartFen(sf)
      setPracticeIntroComment(ic)
    } else {
      setSelectedEnding(ending)
      setRoots(r)
      setSelectedNodeId(null)
      setSelectedFen(sf)
      setNodeMap(nm)
      setStartFen(sf)
      setIntroComment(ic)
      setReadingOnly(isReadingOnly)
      if (isReadingOnly) setStudying(true)
    }
  }

  function initPlay(sf: string) {
    outcomeRef.current = null
    setPlayOutcome(null)
    setPendingPromotion(null)
    const g = new Chess(sf)
    const uc: 'white' | 'black' = g.turn() === 'w' ? 'white' : 'black'
    setUserColor(uc)
    setPlayGame(g)
    setPlayFen(sf)
    setTimer(0)
    setTimerRunning(true)
    setPlayStarted(true)
    const mc: 'white' | 'black' = uc === 'white' ? 'black' : 'white'
    if (g.turn() === (mc === 'white' ? 'w' : 'b')) {
      setTimeout(() => {
        getBestMove(g.fen()).then((bm) => {
          const moveToPlay = bm ?? bestMoveForSide(new Chess(g.fen()), mc)
          if (moveToPlay) {
            const gg = new Chess(g.fen())
            let engineMove: ReturnType<typeof gg.move> | null = null
            try { engineMove = gg.move(moveToPlay) } catch {}
            if (engineMove) playSound(engineMove.captured ? captureSound : moveSound)
            setPlayGame(gg); setPlayFen(gg.fen())
            if (gg.isCheckmate()) finishPlay('derrota')
            else if (gg.isGameOver()) setTimerRunning(false)
          }
        })
      }, 400)
    }
  }

  function scheduleEngineReply(afterUserGame: Chess) {
    const mc: 'white' | 'black' = userColor === 'white' ? 'black' : 'white'
    setTimeout(() => {
      const gg = new Chess(afterUserGame.fen())
      if (gg.turn() === (mc === 'white' ? 'w' : 'b')) {
        getBestMove(gg.fen()).then((bm) => {
          const moveToPlay = bm ?? bestMoveForSide(new Chess(gg.fen()), mc)
          if (moveToPlay) {
            const ggg = new Chess(gg.fen())
            let engineMove: ReturnType<typeof ggg.move> | null = null
            try { engineMove = ggg.move(moveToPlay) } catch {}
            if (engineMove) playSound(engineMove.captured ? captureSound : moveSound)
            setPlayGame(ggg); setPlayFen(ggg.fen())
            if (ggg.isCheckmate()) finishPlay('derrota')
            else if (ggg.isGameOver()) setTimerRunning(false)
          }
        })
      }
    }, 400)
  }

  function applyPlayMove(g: Chess, move: ReturnType<typeof g.move>): boolean {
    if (!move) return false
    playSound(move.captured ? captureSound : moveSound)
    setPlayGame(g)
    setPlayFen(g.fen())
    if (g.isCheckmate()) { finishPlay('victoria'); return true }
    if (g.isGameOver()) { setTimerRunning(false); return true }
    scheduleEngineReply(g)
    return true
  }

  function handlePlayDrop(sourceSquare: string, targetSquare: string, piece?: string): boolean {
    if (!playGame) return false
    const g = new Chess(playGame.fen())
    const turnColor: 'white' | 'black' = g.turn() === 'w' ? 'white' : 'black'
    if (turnColor !== userColor) return false
    const movingPiece = g.get(sourceSquare as never)
    const isPromotion = movingPiece?.type === 'p' && (targetSquare[1] === '8' || targetSquare[1] === '1')
    const promotionPiece = piece ? piece[1].toLowerCase() : 'q'
    if (isPromotion && !['q', 'r', 'n', 'b'].includes(promotionPiece)) {
      setPendingPromotion({ from: sourceSquare, to: targetSquare, color: turnColor })
      return false
    }
    let move
    try { move = g.move({ from: sourceSquare, to: targetSquare, promotion: promotionPiece }) } catch { move = null }
    if (!move) return false
    return applyPlayMove(g, move)
  }

  function applyPromotionChoice(choice: string) {
    if (!pendingPromotion || !playGame) return
    const g = new Chess(playGame.fen())
    let move
    try { move = g.move({ from: pendingPromotion.from, to: pendingPromotion.to, promotion: choice }) } catch { move = null }
    setPendingPromotion(null)
    if (!move) return
    applyPlayMove(g, move)
  }

  function recordResult(result: 'victoria' | 'derrota' | 'reintentar') {
    setTimerRunning(false)
    setPlayStarted(false)
    const title = tab === 'practica' ? (practiceSelected?.title || '') : (selectedEnding?.title || '')
    const entry = { title, result: result === 'reintentar' ? 'derrota' : result, time: timer, date: new Date().toLocaleDateString() }
    const next = [entry, ...attempts]
    setAttempts(next)
    try { localStorage.setItem('endings_history', JSON.stringify(next)) } catch {}
    if (result === 'reintentar' && selectedEnding) {
      initPlay(startFen)
    }
  }

  function finishPlay(result: 'victoria' | 'derrota') {
    if (outcomeRef.current) return
    outcomeRef.current = result
    setPlayOutcome(result)
    playSound(result === 'victoria' ? victorySound : defeatSound)
    recordResult(result)
  }

  function toggleChapter(title: string, practice = false) {
    const setter = practice ? setPracticeOpen : setOpenChapters
    setter(prev => { const next = new Set(prev); next.has(title) ? next.delete(title) : next.add(title); return next })
  }

  function toggleAllChapters(chs: Chapter[], practice = false) {
    const current = practice ? practiceOpen : openChapters
    const allOpen = chs.length > 0 && chs.every(c => current.has(c.title))
    const next = allOpen ? new Set<string>() : new Set(chs.map(c => c.title))
    if (practice) setPracticeOpen(next)
    else setOpenChapters(next)
  }

  function selectTab(next: 'teoria' | 'practica') {
    setTab(next)
    setQuery('')
  }

  function startTheoryStudy() {
    setMode('estudiar')
    setStudying(true)
    setPlayStarted(false)
    setTimerRunning(false)
  }

  function startTheoryPlay() {
    setMode('jugar')
    setStudying(false)
    setPlayStarted(false)
    setTimerRunning(false)
    setTimer(0)
    const g = new Chess(startFen)
    setPlayGame(g)
    setPlayFen(startFen)
  }

  function closeTheory() {
    if (timerRunning) recordResult('derrota')
    setSelectedEnding(null)
    setRoots([])
    setSelectedNodeId(null)
    setSelectedFen(startFen)
    setMode('estudiar')
    setStudying(false)
    setReadingOnly(false)
    setPlayStarted(false)
    setTimerRunning(false)
  }

  function closePractice() {
    if (timerRunning) recordResult('derrota')
    setPracticeSelected(null)
    setPracticeRoots([])
    setPracticeSelectedNodeId(null)
    setPracticeSelectedFen(practiceStartFen)
    setPlayStarted(false)
    setTimerRunning(false)
  }

  function parsePractice() { setPracticeChapters(parsePgnToChapters(practicePgn)) }

  const t = dark ? {
    bg:'bg-[#0A0A0F]', bg2:'bg-[#12121A]', bg3:'bg-[#1C1C28]',
    border:'border-[#252535]', borderRaw:'#252535',
    text:'text-[#E8E6E0]', text2:'text-[#B8B5AC]', text3:'text-[#7A776E]',
    accentText:'text-[#D4A017]', accentBg:'bg-[#D4A017]', accentInk:'text-[#0A0A0F]',
    hoverText:'hover:text-[#E8E6E0]', hoverBg:'hover:bg-[#1C1C28]',
    placeholder:'placeholder:text-[#7A776E]', field:'bg-transparent border-[#252535]',
    track:'bg-[#252535]',
    ring:'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A017]',
  } : {
    bg:'bg-[#F5F0E8]', bg2:'bg-[#EDE8DF]', bg3:'bg-[#E2DBD0]',
    border:'border-[#D4CABF]', borderRaw:'#D4CABF',
    text:'text-[#1A1814]', text2:'text-[#4A4640]', text3:'text-[#8A8478]',
    accentText:'text-[#A07810]', accentBg:'bg-[#A07810]', accentInk:'text-[#F5F0E8]',
    hoverText:'hover:text-[#1A1814]', hoverBg:'hover:bg-[#EDE8DF]',
    placeholder:'placeholder:text-[#8A8478]', field:'bg-transparent border-[#D4CABF]',
    track:'bg-[#D4CABF]',
    ring:'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A07810]',
  }
  const accentColor = dark ? '#D4A017' : '#A07810'
  const onAccent = dark ? 'text-[#0A0A0F]' : 'text-[#F5F0E8]'
  const accentWash = dark ? 'rgba(212,160,23,0.12)' : 'rgba(160,120,16,0.10)'
  const focusRing = 'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A017]'
  const boardProps = {
    arePiecesDraggable: false,
    customBoardStyle: { borderRadius: '3px' },
    customDarkSquareStyle: { backgroundColor: '#b58863' },
    customLightSquareStyle: { backgroundColor: '#f0d9b5' },
    animationDuration: 200,
  }
  const primaryBtn = `inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg text-sm font-semibold ${onAccent} transition-all hover:opacity-90 active:scale-[0.99] ${focusRing}`
  const ghostBtn = `inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-medium border ${t.border} ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors ${focusRing}`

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
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative flex items-center gap-2 px-3.5 py-2 text-sm font-medium transition-colors ${t.ring} ${isActive ? t.text : `${t.text3} ${t.hoverText}`}`}
                  >
                    <NavIcon name={item.icon} size={15} />
                    <span className="whitespace-nowrap">{item.label}</span>
                    <span
                      className={`absolute bottom-0 left-2 right-2 h-0.5 rounded-full transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                      style={{ backgroundColor: accentColor }}
                    />
                  </button>
                  {idx < NAV_ITEMS.length - 1 && <span className="h-3 w-px" style={{ backgroundColor: t.borderRaw }} />}
                </div>
              )
            })}
          </div>
        </div>
      </nav>
    )
  }

  function statsFor(title: string) {
    const atts = attempts.filter(a => a.title === title)
    return { attempts: atts.length, wins: atts.filter(a => a.result === 'victoria').length }
  }

  function chapterStats(ch: Chapter) {
    const titles = new Set(ch.endings.map(e => e.title))
    let won = 0
    titles.forEach(title => {
      if (attempts.some(a => a.title === title && a.result === 'victoria')) won++
    })
    const chapterAttempts = attempts.filter(a => titles.has(a.title)).length
    return { won, total: titles.size, attempts: chapterAttempts }
  }

  function filterChapters(chs: Chapter[]): Chapter[] {
    const q = query.trim().toLowerCase()
    if (!q) return chs
    return chs
      .map(ch => {
        const chapterMatches = ch.title.toLowerCase().includes(q)
        const endings = chapterMatches ? ch.endings : ch.endings.filter(e => e.title.toLowerCase().includes(q))
        return { ...ch, endings }
      })
      .filter(ch => ch.endings.length > 0)
  }

  function getMovePrefix(n: EndNode, map: Map<number, EndNode>): string {
    if (n.color === 'white') return `${n.moveNumber}.`
    const parent = n.parentId != null ? map.get(n.parentId) ?? null : null
    if (!parent || parent.color === 'black') return `${n.moveNumber}...`
    return ''
  }

  function collectLines(startNodes: EndNode[]): { depth: number; nodes: EndNode[]; branchLabel: string | null; branchFromId: number | null; branchRoot: boolean }[] {
    const lines: { depth: number; nodes: EndNode[]; branchLabel: string | null; branchFromId: number | null; branchRoot: boolean }[] = []
    function buildLine(node: EndNode, depth: number, branchLabel: string | null = null, branchFromId: number | null = null, branchRoot = false) {
      const line: EndNode[] = []
      let cur: EndNode | null = node
      while (cur) {
        line.push(cur)
        cur = cur.children[0] ?? null
      }
      lines.push({ depth, nodes: line, branchLabel, branchFromId, branchRoot })
      for (const n of line) {
        for (let i = 1; i < n.children.length; i++) {
          buildLine(n.children[i], depth + 1, `Desde ${branchPrefix(n)} ${n.move}`, n.id, false)
        }
      }
    }
    startNodes.forEach((r, i) => buildLine(r, 0, i > 0 ? 'Desde la posición inicial' : null, null, i > 0))
    return lines
  }

  function branchPrefix(n: EndNode): string {
    return n.color === 'white' ? `${n.moveNumber}.` : `${n.moveNumber}…`
  }

  function renderMoveLines(startNodes: EndNode[], selectedId: number | null, onSelect: (id: number | null) => void, map: Map<number, EndNode>): JSX.Element {
    const lines = collectLines(startNodes)

    function goToBranch(line: { branchFromId: number | null; branchRoot: boolean }) {
      if (line.branchFromId != null) {
        onSelect(line.branchFromId)
        setTimeout(() => {
          document.querySelector(`[data-move-id="${line.branchFromId}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
        }, 50)
      } else if (line.branchRoot) {
        onSelect(null)
      }
    }

    return (
      <div className="space-y-2">
        {lines.map((line, li) => (
          <div
            key={li}
            style={{
              marginLeft: Math.min(line.depth, 5) * 20,
              borderLeftColor: line.depth > 0 || line.branchLabel ? `${accentColor}80` : undefined,
            }}
            className={`flex flex-wrap items-center gap-x-1 gap-y-1.5 ${line.depth > 0 || line.branchLabel ? 'border-l-2 pl-3' : ''}`}
          >
            {line.branchLabel && (
              <button
                type="button"
                onClick={() => goToBranch(line)}
                className={`mr-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold transition-opacity hover:opacity-75 ${focusRing}`}
                style={{ backgroundColor: `${accentColor}1F`, color: accentColor }}
                title={line.branchRoot ? 'Ir a la posición inicial' : 'Ir a esta jugada'}
                aria-label={line.branchRoot ? 'Ir a la posición inicial' : `Ir a la jugada ${line.branchLabel.replace('Desde ', '')}`}
              >
                <IconBranch />
                {line.branchLabel}
              </button>
            )}
            {line.nodes.map(n => {
              const active = selectedId === n.id
              return (
                <button
                  key={n.id}
                  data-move-id={n.id}
                  onClick={() => onSelect(n.id)}
                  className={`px-1.5 py-0.5 rounded font-mono text-[13px] transition-colors ${active ? '' : `${t.text2} ${t.hoverBg} ${t.hoverText}`} ${focusRing}`}
                  style={active ? { backgroundColor: accentColor, color: dark ? '#0A0A0F' : '#F5F0E8' } : undefined}
                >
                  {getMovePrefix(n, map)} {n.move}{n.annotationSymbol ? ` ${n.annotationSymbol}` : ''}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    )
  }

  function Viewer({ roots, selectedId, selectedFen, nodeMap, onSelect, onHome, onPrevMove, onNextMove, startFen, introComment, readingOnly = false }: {
    roots: EndNode[]; selectedId: number | null; selectedFen: string; nodeMap: Map<number, EndNode>;
    onSelect: (id: number | null) => void; onHome: () => void; onPrevMove: () => void; onNextMove: () => void; startFen: string; introComment: string; readingOnly?: boolean;
  }) {
    if (readingOnly) {
      return (
        <div className="max-w-3xl">
          <p className={`font-mono text-[11px] ${t.text3} mb-2`}>Lectura</p>
          <h3 className={`font-display text-2xl md:text-3xl ${t.text} leading-tight`}>Texto introductorio.</h3>
          <div className={`mt-6 border-l ${t.border} pl-4 md:pl-5`}>
            <p className={`text-sm md:text-[15px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${t.text2}`}>
              {introComment ? normalizeComment(introComment) : 'Sin texto para esta posición.'}
            </p>
          </div>
          <p className={`mt-8 font-mono text-[11px] ${t.text3}`}>Usa los controles superiores para avanzar a la siguiente posición.</p>
        </div>
      )
    }
    const node = selectedId != null ? nodeMap.get(selectedId) ?? null : null
    const turn = selectedFen.split(' ')[1] === 'w' ? 'blancas' : 'negras'
    const canNext = node ? node.children.length > 0 : roots.length > 0
    const comment = node ? (node.annotationText || '') : introComment
    const lichessUrl = `https://lichess.org/analysis/${selectedFen.replace(/ /g, '_')}`
    const navButton = `flex items-center justify-center w-8 h-8 rounded-md border ${t.border} ${t.bg2} ${t.text2} ${t.hoverText} ${t.hoverBg} disabled:opacity-30 disabled:pointer-events-none transition-colors ${focusRing}`
    return (
      <div className="grid gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] items-start">
        <figure className="w-full max-w-[460px]">
          <div className={`rounded-xl border ${t.border} ${t.bg2} p-2.5 md:p-3`}>
            <div className="overflow-hidden rounded-[3px]">
              <Chessboard position={selectedFen} boardOrientation="white" {...boardProps} />
            </div>
          </div>
          <figcaption className="mt-3 flex items-center justify-between gap-3">
            <span className={`flex items-center gap-2 text-xs ${t.text2}`}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
              Juegan {turn}
            </span>
            <div className="flex items-center gap-1">
              <button onClick={onHome} disabled={selectedId == null} className={navButton} aria-label="Volver a la posición inicial" title="Posición inicial"><IconStart /></button>
              <button onClick={onPrevMove} disabled={selectedId == null} className={navButton} aria-label="Jugada anterior" title="Jugada anterior"><IconChevronLeft /></button>
              <button onClick={onNextMove} disabled={!canNext} className={navButton} aria-label="Jugada siguiente" title="Jugada siguiente"><IconChevronRight /></button>
            </div>
          </figcaption>
          <div className={`mt-3 pt-3 border-t ${t.border} flex justify-end`}>
            <a
              href={lichessUrl}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${t.border} ${t.bg3} ${t.accentText} ${t.ring}`}
            >
              Analizar en Lichess <IconExternal />
            </a>
          </div>
        </figure>

        <div className="min-w-0">
          <p className={`font-mono text-[11px] ${t.text3} mb-2`}>Jugada seleccionada</p>
          <h3 className={`font-display text-2xl md:text-3xl ${t.text} leading-tight`}>
            {node ? `${getMovePrefix(node, nodeMap)} ${node.move}`.trim() : 'Posición inicial'}
            {node?.annotationSymbol && <span className="ml-2 align-middle font-mono text-sm" style={{ color: accentColor }}>{node.annotationSymbol}</span>}
          </h3>

          <div className={`mt-6 border-l ${t.border} pl-4 md:pl-5`}>
            <p className={`font-mono text-[11px] ${t.text3} mb-2`}>Comentario</p>
            <p className={`text-sm md:text-[15px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${comment ? t.text2 : t.text3}`}>
              {comment ? normalizeComment(comment) : 'Sin comentario para esta posición.'}
            </p>
          </div>

          <div className={`mt-8 border-t ${t.border} pt-5`}>
            <p className={`font-mono text-[11px] ${t.text3} mb-3`}>Notación</p>
            {renderMoveLines(roots, selectedId, onSelect, nodeMap)}
          </div>
        </div>
      </div>
    )
  }

  const renderChapterList = (chs: Chapter[], openSet: Set<string>, selected: EndingItem | null, onSelectEnding: (e: EndingItem) => void, onToggle: (title: string) => void, practice: boolean) => {
    const visible = filterChapters(chs)
    const searching = query.trim().length > 0
    if (visible.length === 0) {
      return (
        <div className={`border-t ${t.border} py-20 text-center`}>
          <p className={`font-display text-2xl ${t.text} mb-2`}>Sin resultados</p>
          <p className={`text-sm ${t.text3}`}>Prueba con otro título o limpia la búsqueda.</p>
        </div>
      )
    }
    return (
      <div className={`border-t ${t.border}`}>
        {visible.map((ch, ci) => {
          const { number, name } = splitChapterTitle(ch.title)
          const isOpen = searching || openSet.has(ch.title)
          const { won, total } = chapterStats(ch)
          const pct = total ? Math.round((won / total) * 100) : 0
          const isTest = /test/i.test(name)
          return (
            <section key={ch.title} className={`border-b ${t.border}`}>
              <button
                onClick={() => onToggle(ch.title)}
                aria-expanded={isOpen}
                className={`w-full grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 md:gap-6 py-5 text-left ${t.hoverBg} transition-colors ${focusRing}`}
              >
                <span className="font-display text-2xl md:text-3xl leading-none text-right" style={{ color: accentColor }}>
                  {number || String(ci + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2.5 flex-wrap">
                    <span className={`text-base md:text-lg font-semibold ${t.text}`}>{name}</span>
                    {isTest && <span className="font-mono text-[10px] px-1.5 py-0.5 rounded" style={{ backgroundColor: accentWash, color: accentColor }}>Test</span>}
                  </span>
                  <span className={`mt-1 block text-[13px] leading-snug font-semibold ${t.text2}`}>
                    {ch.endings.length} posiciones
                  </span>
                </span>
                <span className="flex items-center gap-4">
                  <span className="hidden sm:flex flex-col items-end gap-1.5 w-20">
                    <span className={`font-mono text-sm font-bold tabular-nums ${won > 0 ? 'text-green-500' : t.text2}`}>{won}/{total}</span>
                    <span className={`block h-[3px] w-full rounded-full overflow-hidden ${dark ? 'bg-[#2A2A3A]' : 'bg-[#D9D2C8]'}`}>
                      <span className="block h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: accentColor }} />
                    </span>
                  </span>
                  {!searching && <IconChevron open={isOpen} className={t.text3} />}
                </span>
              </button>
              {isOpen && (
                <div className={`ml-3 md:ml-[4.5rem] border-l ${t.border} pl-3 md:pl-6 pb-5`}>
                  {ch.endings.map((e, i) => {
                    const st = statsFor(e.title)
                    const see = e.pgn.match(/See Ending (\d+)/)?.[1]
                    const snippet = excerpt(introOf(e.pgn))
                    const isSelected = selected?.pgn === e.pgn
                    return (
                      <button
                        key={`${e.title}-${i}`}
                        onClick={() => { onSelectEnding(e); loadEnding(e, practice) }}
                        className={`w-full grid grid-cols-[1.5rem_1fr_auto] gap-3 md:gap-4 items-start text-left px-2 md:px-3 py-3 rounded-md transition-colors ${isSelected ? t.bg3 : t.hoverBg} ${focusRing}`}
                      >
                        <span className={`font-mono text-[10px] ${t.text3} pt-0.5 tabular-nums`}>{String(i + 1).padStart(2, '0')}</span>
                        <span className="min-w-0">
                          <span className={`block text-sm leading-snug ${isSelected ? t.text : t.text2}`}>{e.title}</span>
                          {snippet && <span className={`block text-xs ${t.text3} mt-1 leading-relaxed line-clamp-2`}>{snippet}</span>}
                          {see && <span className={`inline-block mt-1.5 font-mono text-[10px] ${t.text3}`}>Ref. Ending {see}</span>}
                        </span>
                        <span className="flex items-center gap-3 pt-0.5">
                          {st.attempts > 0 && (
                            <span className={`font-mono text-[11px] font-bold tabular-nums ${st.wins > 0 ? 'text-green-500' : t.text2}`}>{st.wins}/{st.attempts}</span>
                          )}
                          <IconChevronRight className={`${t.text3} opacity-50`} />
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </div>
    )
  }

  function chapterLabelOf(ch: Chapter | null | undefined, list: Chapter[]): string {
    if (!ch) return ''
    const { number, name } = splitChapterTitle(ch.title)
    const idx = list.indexOf(ch)
    const num = number || (idx >= 0 ? String(idx + 1).padStart(2, '0') : '')
    return num ? `Capítulo ${num} · ${name}` : name
  }

  function ReaderHeader({ backLabel, chapterLabel, title, onBack, children }: {
    backLabel: string; chapterLabel: string; title: string; onBack: () => void; children?: ReactNode;
  }) {
    return (
      <div className="mb-8 md:mb-10">
        <button onClick={onBack} className={`inline-flex items-center gap-2 text-xs ${t.text3} ${t.hoverText} transition-colors mb-6 ${focusRing}`}>
          <IconArrowLeft /> Volver a {backLabel}
        </button>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="min-w-0">
            <p className={`font-mono text-[11px] ${t.text3} mb-2 truncate`}>{chapterLabel}</p>
            <h2 className={`font-display text-3xl md:text-4xl leading-tight ${t.text} max-w-3xl`}>{title}</h2>
          </div>
          {children}
        </div>
      </div>
    )
  }

  function goToTheoryEnding(delta: number) {
    if (!selectedEnding) return
    const flat = chapters.flatMap(c => c.endings)
    const idx = flat.findIndex(e => e.title === selectedEnding.title && e.pgn === selectedEnding.pgn)
    const next = idx + delta
    if (next >= 0 && next < flat.length) loadEnding(flat[next], false)
  }

  function goToPracticeEnding(delta: number) {
    if (!practiceSelected) return
    const flat = practiceChapters.flatMap(c => c.endings)
    const idx = flat.findIndex(e => e.title === practiceSelected.title && e.pgn === practiceSelected.pgn)
    const next = idx + delta
    if (next >= 0 && next < flat.length) loadEnding(flat[next], true)
  }

  function stepViewer(dir: 1 | -1) {
    if (selectedNodeId == null) {
      if (dir === 1 && roots.length > 0) {
        setSelectedNodeId(roots[0].id)
        setSelectedFen(roots[0].fen)
      }
      return
    }
    const node = nodeMap.get(selectedNodeId)
    if (!node) return
    if (dir === 1) {
      const child = node.children[0]
      if (child) { setSelectedNodeId(child.id); setSelectedFen(child.fen) }
    } else if (node.parentId != null) {
      const parent = nodeMap.get(node.parentId)
      setSelectedNodeId(node.parentId)
      setSelectedFen(parent ? parent.fen : startFen)
    } else {
      setSelectedNodeId(null)
      setSelectedFen(startFen)
    }
  }

  function viewerHome() {
    setSelectedNodeId(null)
    setSelectedFen(startFen)
  }

  const theoryTotal = chapters.reduce((n, c) => n + c.endings.length, 0)
  const practiceTotal = practiceChapters.reduce((n, c) => n + c.endings.length, 0)

  if (screen === 'intro') {
    return (
      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
        <Nav />
        <main className="max-w-6xl mx-auto w-full px-6">
          <section className="grid lg:grid-cols-[1.15fr_0.85fr] gap-12 lg:gap-20 items-center py-14 md:py-24">
            <div>
              <p className={`mb-4 flex flex-wrap items-center gap-x-3 gap-y-1`}>
                <span className={`font-display text-xl md:text-2xl leading-tight ${t.text}`}>Jesús de la Villa</span>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                <span className={`font-mono text-xs font-semibold tracking-wide ${t.accentText}`}>100 FINALES QUE HAY QUE SABER</span>
              </p>
              <h2 className="font-display text-6xl md:text-8xl leading-[0.95] mb-6" style={{ letterSpacing: '-0.02em' }}>Finales</h2>
              <p className={`text-base md:text-lg ${t.text2} leading-relaxed max-w-xl mb-8`}>
                Cien finales que aparecen una y otra vez en las partidas reales. Primero la teoría, jugada a jugada. Después, la misma posición contra el motor.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={() => setScreen('list')} className={primaryBtn} style={{ backgroundColor: accentColor }}>
                  <IconBook /> Abrir la teoría
                </button>
                <button onClick={() => { setScreen('list'); setTab('practica') }} className={ghostBtn}>Ir a práctica</button>
              </div>
              <div className={`grid grid-cols-3 border-t ${t.border} mt-12 pt-6 max-w-md`}>
                {[
                  { value: chapters.length || 16, label: 'capítulos' },
                  { value: theoryTotal || 354, label: 'posiciones' },
                  { value: attempts.length, label: 'intentos' },
                ].map((stat, i) => (
                  <div key={stat.label} className={i > 0 ? `border-l ${t.border} pl-5` : ''}>
                    <p className={`font-mono text-2xl md:text-3xl tabular-nums ${t.text}`}>{stat.value}</p>
                    <p className={`text-xs ${t.text3} mt-1`}>{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
            <figure className="w-full max-w-[420px] justify-self-center lg:justify-self-end">
              <div
                className={`rounded-xl border ${t.border} ${t.bg2} p-3 md:p-4`}
                style={{ boxShadow: dark ? '0 30px 90px -40px rgba(212,160,23,0.35)' : '0 30px 90px -40px rgba(26,24,20,0.3)' }}
              >
                <div className="overflow-hidden rounded-[3px]">
                  <Chessboard position={COVER_FEN} boardOrientation="white" {...boardProps} />
                </div>
              </div>
              <figcaption className={`mt-3 flex items-center justify-between font-mono text-[11px] ${t.text3}`}>
                <span>Diagrama 1</span>
                <span>Lucena · torre y peón</span>
              </figcaption>
            </figure>
          </section>

          <div className={`border-t ${t.border}`} />

          <section className="py-14 md:py-20">
            <h3 className="font-display text-2xl md:text-3xl mb-10">Cómo se estudia</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
              {STUDY_STEPS.map((step, i) => (
                <div key={step.title} className={`border-t ${t.border} pt-5`}>
                  <span className="font-display text-2xl leading-none" style={{ color: accentColor }}>{String(i + 1).padStart(2, '0')}</span>
                  <h4 className={`text-sm font-semibold ${t.text} mt-4 mb-1.5`}>{step.title}</h4>
                  <p className={`text-sm ${t.text2} leading-relaxed`}>{step.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    )
  }

  if (screen === 'historial') {
    const sourceChapters = histSource === 'teoria' ? chapters : practiceChapters
    const chapterList = sourceChapters.map(c => c.title)
    const scoped = histChapter ? (sourceChapters.find(c => c.title === histChapter)?.endings ?? []) : sourceChapters.flatMap(c => c.endings)
    const endingOptions = Array.from(new Set(scoped.map(e => e.title)))
    const filtered = histEnding ? scoped.filter(e => e.title === histEnding) : scoped
    const uniqueEndings = Array.from(new Map(filtered.map(e => [e.title, e])).values())
    const tracked = new Set(attempts.map(a => a.title))
    const visiblePositions = showAllPositions ? uniqueEndings : uniqueEndings.filter(e => tracked.has(e.title))
    const totalAttempts = attempts.length
    const wins = attempts.filter(a => a.result === 'victoria').length
    const precision = totalAttempts ? Math.round((wins / totalAttempts) * 100) : 0
    const bestTime = attempts.reduce<number | null>((best, a) => (a.result === 'victoria' && (best == null || a.time < best) ? a.time : best), null)
    const selectClass = `appearance-none ${t.bg2} border ${t.border} rounded-lg pl-3 pr-9 py-2 text-sm ${t.text} w-full sm:w-auto max-w-full sm:max-w-[16rem] truncate ${focusRing}`
    return (
      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
        <Nav />
        <main className="max-w-5xl mx-auto w-full px-6 py-10 md:py-14">
          <button onClick={() => setScreen('list')} className={`inline-flex items-center gap-2 text-xs ${t.text3} ${t.hoverText} transition-colors mb-8 ${focusRing}`}>
            <IconArrowLeft /> Volver a los finales
          </button>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className={`font-mono text-[11px] ${t.text3} mb-2`}>Registro de entrenamiento</p>
              <h2 className="font-display text-5xl md:text-6xl leading-none">Historial</h2>
            </div>
            <p className={`text-sm ${t.text3} max-w-xs md:text-right leading-relaxed`}>Resultados guardados en este navegador, del más reciente al más antiguo.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 border-y" style={{ borderColor: t.borderRaw }}>
            {[
              { value: totalAttempts, label: 'intentos' },
              { value: wins, label: 'victorias' },
              { value: `${precision}%`, label: 'precisión' },
              { value: bestTime == null ? '—' : formatClock(bestTime), label: 'mejor tiempo' },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={`py-5 px-1 md:px-6 ${i % 2 === 1 ? 'border-l' : ''} ${i >= 2 ? 'border-t' : ''} ${i > 0 ? 'md:border-l' : ''} ${i >= 2 ? 'md:border-t-0' : ''}`}
                style={{ borderColor: t.borderRaw }}
              >
                <p className={`font-mono text-2xl md:text-3xl tabular-nums ${t.text}`}>{stat.value}</p>
                <p className={`mt-1 text-[13px] font-semibold ${t.text2}`}>{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 my-8">
            <div className={`inline-flex p-1 rounded-lg ${t.bg3}`}>
              {(['teoria', 'practica'] as const).map(src => (
                <button
                  key={src}
                  onClick={() => { setHistSource(src); setHistChapter(''); setHistEnding(''); setShowAllPositions(false) }}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${histSource === src ? '' : `${t.text2} ${t.hoverText}`} ${focusRing}`}
                  style={histSource === src ? { backgroundColor: accentColor, color: dark ? '#0A0A0F' : '#F5F0E8' } : undefined}
                >
                  {src === 'teoria' ? 'Teoría' : 'Práctica'}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-auto min-w-0">
              <select
                value={histChapter}
                onChange={e => { setHistChapter(e.target.value); setHistEnding(''); setHistPosition(''); setShowAllPositions(false) }}
                aria-label="Filtrar por capítulo"
                className={selectClass}
              >
                <option value="">Todos los capítulos</option>
                {chapterList.map(c => <option key={c} value={c}>{splitChapterTitle(c).number ? `${splitChapterTitle(c).number} · ${splitChapterTitle(c).name}` : c}</option>)}
              </select>
              <IconChevron className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${t.text3}`} />
            </div>
            <div className="relative w-full sm:w-auto min-w-0">
              <select
                value={histEnding}
                onChange={e => { setHistEnding(e.target.value); setHistPosition('') }}
                aria-label="Filtrar por posición"
                disabled={!histChapter}
                className={`${selectClass} disabled:opacity-40`}
              >
                <option value="">Todas las posiciones</option>
                {endingOptions.map(title => <option key={title} value={title}>{title}</option>)}
              </select>
              <IconChevron className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${t.text3}`} />
            </div>
            <button
              onClick={() => setShowAllPositions(v => !v)}
              className={`ml-auto inline-flex items-center gap-2 border ${t.border} rounded-lg px-3 py-2 text-xs ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors ${focusRing}`}
            >
              {showAllPositions ? 'Solo con intentos' : `Mostrar todas (${uniqueEndings.length})`}
            </button>
          </div>

          {visiblePositions.length === 0 ? (
            <div className={`border-y ${t.border} py-16 text-center`}>
              <p className={`font-display text-2xl ${t.text} mb-2`}>{totalAttempts === 0 ? 'Todavía no hay intentos' : 'Nada por aquí con estos filtros'}</p>
              <p className={`text-sm ${t.text3} mb-6 max-w-sm mx-auto leading-relaxed`}>
                Juega una posición en Teoría o Práctica y registra el resultado para verla en este historial.
              </p>
              <button onClick={() => { setScreen('list'); setTab('teoria') }} className={ghostBtn}>
                <IconBook /> Ir a la teoría
              </button>
            </div>
          ) : (
            <div className={`border-t ${t.border}`}>
              {visiblePositions.map(e => {
                const atts = attempts.filter(a => a.title === e.title)
                const correct = atts.filter(a => a.result === 'victoria').length
                const prec = atts.length ? Math.round((correct / atts.length) * 100) : 0
                const isOpen = historyExpanded === e.title
                return (
                  <div key={e.title} className={`border-b ${t.border}`}>
                    <button
                      onClick={() => setHistoryExpanded(isOpen ? null : e.title)}
                      aria-expanded={isOpen}
                      className={`w-full grid grid-cols-[1fr_auto_auto] items-center gap-4 md:gap-6 py-4 text-left ${t.hoverBg} transition-colors ${focusRing}`}
                    >
                      <span className="min-w-0">
                        <span className={`block text-sm font-medium ${t.text} truncate`}>{e.title}</span>
                        <span className={`mt-1 block text-[13px] leading-snug font-medium ${t.text2}`}>
                          <strong className={`font-bold ${t.text}`}>{atts.length} {atts.length === 1 ? 'intento' : 'intentos'}</strong>
                          {' · '}
                          <strong className="font-bold text-green-500">{correct} {correct === 1 ? 'victoria' : 'victorias'}</strong>
                        </span>
                      </span>
                      <span className="hidden sm:flex flex-col items-end gap-1.5 w-20">
                        <span className={`font-mono text-[11px] tabular-nums ${atts.length === 0 ? t.text3 : prec >= 50 ? 'text-green-500' : 'text-red-500'}`}>{prec}%</span>
                        <span className={`block h-[3px] w-full rounded-full overflow-hidden ${dark ? 'bg-[#2A2A3A]' : 'bg-[#D9D2C8]'}`}>
                          <span className="block h-full rounded-full" style={{ width: `${prec}%`, backgroundColor: prec >= 50 ? '#22c55e' : '#ef4444' }} />
                        </span>
                      </span>
                      <IconChevron open={isOpen} className={t.text3} />
                    </button>
                    {isOpen && (
                      <div className="pb-4">
                        {atts.length === 0 ? (
                          <p className={`text-sm ${t.text3} py-3`}>Aún no hay intentos registrados para esta posición.</p>
                        ) : (
                          <div className={`border-t ${t.border}`}>
                            {atts.map((a, i) => (
                              <div key={i} className={`grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 md:gap-6 py-2.5 ${i > 0 ? `border-t ${t.border}` : ''}`}>
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: a.result === 'victoria' ? '#22c55e' : '#ef4444' }} />
                                <span className={`text-sm ${t.text2}`}>{a.result === 'victoria' ? 'Victoria' : 'Derrota'}</span>
                                <span className={`font-mono text-sm tabular-nums ${t.text}`}>{formatClock(a.time)}</span>
                                <span className={`font-mono text-[11px] ${t.text3}`}>{a.date}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </main>
      </div>
    )
  }

  const flatTheory = chapters.flatMap(c => c.endings)
  const theoryChapter = selectedEnding ? chapters.find(c => c.endings.some(e => e.pgn === selectedEnding.pgn)) ?? null : null
  const practiceChapter = practiceSelected ? practiceChapters.find(c => c.endings.some(e => e.pgn === practiceSelected.pgn)) ?? null : null
  const theoryIdx = selectedEnding ? flatTheory.findIndex(e => e.pgn === selectedEnding.pgn) : -1
  const flatPractice = practiceChapters.flatMap(c => c.endings)
  const practiceIdx = practiceSelected ? flatPractice.findIndex(e => e.pgn === practiceSelected.pgn) : -1
  const listChapters = tab === 'teoria' ? chapters : practiceChapters
  const listOpen = tab === 'teoria' ? openChapters : practiceOpen
  const filteredCount = filterChapters(listChapters).reduce((n, c) => n + c.endings.length, 0)
  const allExpanded = listChapters.length > 0 && listChapters.every(c => listOpen.has(c.title))
  const startTurn = startFen.split(' ')[1] === 'w' ? 'blancas' : 'negras'
  const practiceTurn = practiceStartFen.split(' ')[1] === 'w' ? 'blancas' : 'negras'
  const playTurn = playStarted && playGame ? (playGame.turn() === 'w' ? 'blancas' : 'negras') : startTurn
  const practicePlayTurn = playStarted && playGame ? (playGame.turn() === 'w' ? 'blancas' : 'negras') : practiceTurn
  const practiceSee = practiceSelected?.pgn.match(/See Ending (\d+)/)?.[1] ?? ''
  const practiceComment = practiceSelected ? introOf(practiceSelected.pgn) : ''
  const iconBtn = `flex items-center justify-center w-9 h-9 rounded-lg border ${t.border} ${t.bg2} ${t.text2} ${t.hoverText} ${t.hoverBg} disabled:opacity-30 disabled:pointer-events-none transition-colors ${focusRing}`
  const playOverlay = playOutcome ? (
    <div
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
      style={{ backgroundColor: playOutcome === 'victoria' ? 'rgba(39,174,96,0.18)' : 'rgba(231,76,60,0.18)' }}
      aria-live="polite"
    >
      <span
        className="flex h-20 w-20 animate-pulse items-center justify-center rounded-full text-white shadow-xl"
        style={{ backgroundColor: playOutcome === 'victoria' ? '#27ae60' : '#E74C3C' }}
      >
        {playOutcome === 'victoria' ? <IconCheckBig /> : <IconXBig />}
      </span>
    </div>
  ) : null
  const promotionOverlay = pendingPromotion ? (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60" role="dialog" aria-label="Coronar el peón">
      <div className={`rounded-xl border ${t.border} ${t.bg2} p-4 shadow-xl`}>
        <p className={`mb-3 text-center font-mono text-[10px] ${t.text3}`}>Coronar como</p>
        <div className="flex items-center gap-2">
          {[
            { char: 'Q', label: 'Dama' },
            { char: 'R', label: 'Torre' },
            { char: 'N', label: 'Caballo' },
            { char: 'B', label: 'Alfil' },
          ].map(option => (
            <button
              key={option.char}
              type="button"
              onClick={() => applyPromotionChoice(option.char.toLowerCase())}
              aria-label={`Coronar como ${option.label.toLowerCase()}`}
              className={`flex h-16 w-16 flex-col items-center justify-center rounded-lg border transition-colors ${t.border} ${t.bg3} ${t.hoverBg} ${focusRing}`}
            >
              <img
                src={`/pieces/${pendingPromotion.color === 'white' ? 'w' : 'b'}${option.char}.svg`}
                alt={option.label}
                className="pointer-events-none h-10 w-10"
                draggable={false}
              />
              <span className={`mt-0.5 text-[10px] ${t.text2}`}>{option.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPendingPromotion(null)}
          className={`mt-3 w-full text-center text-xs ${t.text3} ${t.hoverText} transition-colors ${focusRing}`}
        >
          Cancelar
        </button>
      </div>
    </div>
  ) : null
  const resultWin = `inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold border border-green-500/40 text-green-500 transition-colors hover:bg-green-500/10 ${focusRing}`
  const resultLoss = `inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold border border-red-500/40 text-red-500 transition-colors hover:bg-red-500/10 ${focusRing}`

  function LibraryHeader() {
    return (
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className={`font-mono text-[11px] ${t.text3} mb-2`}>100 finales que hay que saber</p>
          <h2 className="font-display text-5xl md:text-6xl leading-none mb-3">{tab === 'teoria' ? 'Teoría' : 'Práctica'}</h2>
          <p className={`text-sm ${t.text2} max-w-lg leading-relaxed`}>
            {tab === 'teoria'
              ? `${chapters.length || 16} capítulos y ${theoryTotal || 354} posiciones. Abre un capítulo para leer la posición, sus jugadas y variantes.`
              : `${practiceTotal} posiciones del workbook. Lee el planteamiento, juega contra Stockfish y registra el intento.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className={`inline-flex p-1 rounded-lg ${t.bg3}`}>
            {(['teoria', 'practica'] as const).map(key => (
              <button
                key={key}
                onClick={() => selectTab(key)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === key ? '' : `${t.text2} ${t.hoverText}`} ${focusRing}`}
                style={tab === key ? { backgroundColor: accentColor, color: dark ? '#0A0A0F' : '#F5F0E8' } : undefined}
              >
                {key === 'teoria' ? 'Teoría' : 'Práctica'}
              </button>
            ))}
          </div>
          <button onClick={() => setScreen('historial')} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border ${t.border} text-sm ${t.text2} ${t.hoverText} ${t.hoverBg} transition-colors ${focusRing}`}>
            <IconClock /> Historial
          </button>
        </div>
      </div>
    )
  }

  function SearchBar({ chs, practice }: { chs: Chapter[]; practice: boolean }) {
    return (
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${t.border} pb-4`}>
        <div className={`flex items-center gap-2.5 w-full sm:max-w-sm ${t.text3}`}>
          <IconSearch />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={practice ? 'Buscar en la práctica…' : 'Buscar en la teoría…'}
            aria-label="Buscar posición"
            className={`w-full bg-transparent text-sm ${t.text} ${t.placeholder} focus:outline-none`}
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Limpiar búsqueda" className={`${t.text3} ${t.hoverText} text-lg leading-none ${focusRing}`}>×</button>
          )}
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-4">
          <span className={`font-mono text-[11px] tabular-nums ${t.text3}`}>{filteredCount} posiciones</span>
          {!query.trim() && (
            <button onClick={() => toggleAllChapters(chs, practice)} className={`text-xs ${t.text3} ${t.hoverText} transition-colors ${focusRing}`}>
              {allExpanded ? 'Contraer todo' : 'Expandir todo'}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300`}>
      <Nav />
      <main className="max-w-6xl mx-auto w-full px-6 py-10 md:py-14">
        {tab === 'teoria' ? (
          selectedEnding ? (
            <>
              <ReaderHeader
                backLabel="la teoría"
                chapterLabel={chapterLabelOf(theoryChapter, chapters)}
                title={selectedEnding.title}
                onBack={closeTheory}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <button onClick={() => goToTheoryEnding(-1)} disabled={theoryIdx <= 0} className={iconBtn} aria-label="Final anterior" title="Final anterior"><IconChevronLeft /></button>
                    <button onClick={() => goToTheoryEnding(1)} disabled={theoryIdx < 0 || theoryIdx >= flatTheory.length - 1} className={iconBtn} aria-label="Final siguiente" title="Final siguiente"><IconChevronRight /></button>
                  </div>
                  {!readingOnly && (
                  <div className={`inline-flex p-1 rounded-lg ${t.bg3}`}>
                    <button
                      onClick={startTheoryStudy}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${mode === 'estudiar' ? '' : `${t.text2} ${t.hoverText}`} ${focusRing}`}
                      style={mode === 'estudiar' ? { backgroundColor: accentColor, color: dark ? '#0A0A0F' : '#F5F0E8' } : undefined}
                    >
                      <IconBook /> Estudiar
                    </button>
                    <button
                      onClick={startTheoryPlay}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${mode === 'jugar' ? '' : `${t.text2} ${t.hoverText}`} ${focusRing}`}
                      style={mode === 'jugar' ? { backgroundColor: accentColor, color: dark ? '#0A0A0F' : '#F5F0E8' } : undefined}
                    >
                      <IconPlay /> Jugar
                    </button>
                  </div>
                  )}
                </div>
              </ReaderHeader>

              {mode === 'estudiar' ? (
                studying ? (
                  <Viewer
                    roots={roots}
                    selectedId={selectedNodeId}
                    selectedFen={selectedFen}
                    nodeMap={nodeMap}
                    startFen={startFen}
                    introComment={introComment}
                    onSelect={(id) => { setSelectedNodeId(id); setSelectedFen(id != null ? (nodeMap.get(id)?.fen ?? startFen) : startFen) }}
                    onHome={viewerHome}
                    onPrevMove={() => stepViewer(-1)}
                    onNextMove={() => stepViewer(1)}
                    readingOnly={readingOnly}
                  />
                ) : (
                  <div className="grid gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] items-start">
                    <figure className="w-full max-w-[460px]">
                      <div className={`rounded-xl border ${t.border} ${t.bg2} p-2.5 md:p-3`}>
                        <div className="overflow-hidden rounded-[3px]">
                          <Chessboard position={startFen} boardOrientation="white" {...boardProps} />
                        </div>
                      </div>
                      <figcaption className="mt-3 flex items-center justify-between gap-3">
                        <span className={`flex items-center gap-2 text-xs ${t.text2}`}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
                          Juegan {startTurn}
                        </span>
                        <span className={`font-mono text-[11px] ${t.text3}`}>Posición inicial</span>
                      </figcaption>
                    </figure>
                    <div className="lg:pt-2">
                      <p className={`font-mono text-[11px] ${t.text3} mb-2`}>Antes de empezar</p>
                      <h3 className="font-display text-2xl md:text-3xl leading-tight mb-3">Estúdiala o pruébala contra Stockfish.</h3>
                      <p className={`text-sm ${t.text2} leading-relaxed max-w-md mb-8`}>
                        Abre la explicación para recorrer las jugadas comentadas y sus variantes, o juega la posición sin ayuda. Las jugadas permanecen ocultas hasta que empieces. También puedes abrirla en Lichess para analizarla con el motor.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button onClick={startTheoryStudy} className={primaryBtn} style={{ backgroundColor: accentColor }}>
                          <IconBook /> Estudiar la posición
                        </button>
                        <button onClick={startTheoryPlay} className={ghostBtn}>
                          <IconPlay /> Jugar
                        </button>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <div className="grid gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] items-start">
                  <figure className="w-full max-w-[460px]">
                    <div className={`rounded-xl border ${t.border} ${t.bg2} p-2.5 md:p-3`}>
                      <div className="relative overflow-hidden rounded-[3px]">
                        <Chessboard
                          position={playStarted ? (playFen || startFen) : startFen}
                          boardOrientation={userColor}
                          onPieceDrop={playStarted ? handlePlayDrop : undefined}
                          onPromotionCheck={() => false}
                          {...boardProps}
                          arePiecesDraggable={playStarted}
                        />
                        {playOverlay}
                        {promotionOverlay}
                      </div>
                    </div>
                    <figcaption className="mt-3 flex items-center justify-between gap-3">
                      <span className={`flex items-center gap-2 text-xs ${t.text2}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${playStarted ? 'animate-pulse' : ''}`} style={{ backgroundColor: accentColor }} />
                        Juegan {playTurn}
                      </span>
                      {playStarted && <span className={`font-mono text-[11px] tabular-nums ${t.text3}`}>{formatClock(timer)}</span>}
                    </figcaption>
                  </figure>
                  <div className="lg:pt-2">
                    <p className={`font-mono text-[11px] ${t.text3} mb-2`}>Partida de práctica</p>
                    <h3 className="font-display text-2xl md:text-3xl leading-tight mb-3">Juegas con {startTurn}.</h3>
                    <p className={`text-sm ${t.text2} leading-relaxed max-w-md`}>
                      Stockfish responde al otro bando. Intenta convertir o defender la posición sin ayuda; al terminar, registra el resultado.
                    </p>
                    {playStarted ? (
                      <>
                        <div className="mt-8 flex items-baseline gap-3">
                          <span className={`font-mono text-5xl md:text-6xl tabular-nums ${t.text}`}>{formatClock(timer)}</span>
                          <span className={`text-xs ${t.text3}`}>tiempo</span>
                        </div>
                        <div className="mt-7 flex flex-wrap gap-2.5">
                          <button onClick={() => finishPlay('victoria')} className={resultWin}>Victoria</button>
                          <button onClick={() => finishPlay('derrota')} className={resultLoss}>Derrota</button>
                        </div>
                        <button onClick={startTheoryStudy} className={`mt-5 text-xs ${t.text3} ${t.hoverText} transition-colors ${focusRing}`}>
                          Ver la explicación
                        </button>
                      </>
                    ) : (
                      <div className="mt-8 flex flex-wrap items-center gap-3">
                        <button onClick={() => initPlay(startFen)} className={primaryBtn} style={{ backgroundColor: accentColor }}>
                          <IconPlay /> Empezar
                        </button>
                        <button onClick={startTheoryStudy} className={ghostBtn}>
                          <IconBook /> Ver la explicación
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <LibraryHeader />
              <SearchBar chs={chapters} practice={false} />
              {renderChapterList(chapters, openChapters, selectedEnding, () => {}, (title) => toggleChapter(title, false), false)}
            </>
          )
        ) : practiceSelected ? (
          <>
            <ReaderHeader
              backLabel="la práctica"
              chapterLabel={chapterLabelOf(practiceChapter, practiceChapters)}
              title={practiceSelected.title}
              onBack={closePractice}
            >
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <button onClick={() => goToPracticeEnding(-1)} disabled={practiceIdx <= 0} className={iconBtn} aria-label="Posición anterior" title="Posición anterior"><IconChevronLeft /></button>
                  <button onClick={() => goToPracticeEnding(1)} disabled={practiceIdx < 0 || practiceIdx >= flatPractice.length - 1} className={iconBtn} aria-label="Posición siguiente" title="Posición siguiente"><IconChevronRight /></button>
                </div>
                <a
                  href={`https://lichess.org/analysis/${practiceStartFen.replace(/ /g, '_')}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`${ghostBtn} self-start`}
                >
                  Lichess <IconExternal />
                </a>
              </div>
            </ReaderHeader>
            <div className="grid gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] items-start">
              <figure className="w-full max-w-[460px]">
                <div className={`rounded-xl border ${t.border} ${t.bg2} p-2.5 md:p-3`}>
                  <div className="relative overflow-hidden rounded-[3px]">
                    <Chessboard
                      position={playStarted ? (playFen || practiceStartFen) : practiceStartFen}
                      boardOrientation={playStarted ? userColor : 'white'}
                      onPieceDrop={playStarted ? handlePlayDrop : undefined}
                      onPromotionCheck={() => false}
                      {...boardProps}
                      arePiecesDraggable={playStarted}
                    />
                    {playOverlay}
                    {promotionOverlay}
                  </div>
                </div>
                <figcaption className="mt-3 flex items-center justify-between gap-3">
                  <span className={`flex items-center gap-2 text-xs ${t.text2}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${playStarted ? 'animate-pulse' : ''}`} style={{ backgroundColor: accentColor }} />
                    Juegan {practicePlayTurn}
                  </span>
                  {playStarted && <span className={`font-mono text-[11px] tabular-nums ${t.text3}`}>{formatClock(timer)}</span>}
                </figcaption>
                <div className={`mt-4 pt-4 border-t ${t.border} flex flex-wrap items-center justify-between gap-3`}>
                  {playStarted ? (
                    <>
                      <span className={`font-mono text-2xl tabular-nums ${t.text}`}>{formatClock(timer)}</span>
                      <div className="flex gap-2">
                        <button onClick={() => finishPlay('victoria')} className={resultWin}>Victoria</button>
                        <button onClick={() => finishPlay('derrota')} className={resultLoss}>Derrota</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <button onClick={() => initPlay(practiceStartFen)} className={primaryBtn} style={{ backgroundColor: accentColor }}>
                        <IconPlay /> Empezar
                      </button>
                      <span className={`text-[11px] ${t.text3}`}>Stockfish responde al otro bando</span>
                    </>
                  )}
                </div>
              </figure>
              <div className="min-w-0 lg:pt-2">
                <p className={`font-mono text-[11px] ${t.text3} mb-3`}>Enunciado</p>
                <div className={`text-sm md:text-[15px] leading-relaxed whitespace-pre-wrap ${t.text2} max-h-[26rem] overflow-y-auto pr-2`}>
                  {practiceComment ? normalizeComment(practiceComment) : 'Esta posición no incluye enunciado.'}
                </div>
                <div className={`mt-8 pt-5 border-t ${t.border} flex items-end justify-between gap-4`}>
                  <div>
                    <p className={`text-xs ${t.text3}`}>Referencia</p>
                    <p className={`text-sm mt-1 ${practiceSee ? t.text : t.text3}`}>
                      {practiceSee ? `Ending ${practiceSee} de la teoría` : 'Sin referencia directa'}
                    </p>
                  </div>
                  <a
                    href={`https://lichess.org/analysis/${practiceStartFen.replace(/ /g, '_')}`}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 text-[11px] font-mono ${t.text3} ${t.hoverText} transition-colors ${focusRing}`}
                  >
                    Analizar en Lichess <IconExternal />
                  </a>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <LibraryHeader />
            <SearchBar chs={practiceChapters} practice={true} />
            {renderChapterList(practiceChapters, practiceOpen, practiceSelected, () => {}, (title) => toggleChapter(title, true), true)}
          </>
        )}
      </main>
    </div>
  )
}
