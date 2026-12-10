import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Chess } from 'chess.js'
import { useAuth } from '../lib/auth'
import {
  fetchRepertoire, createOpening, fetchOpeningTree, addOpeningNodes,
  renameOpening, deleteOpening, updateNodeAnnotation, updateNodeShapes,
  Opening, OpeningNode, OpeningTree, ImportNode
} from '../lib/api'
import { Chessboard } from 'react-chessboard'
import PuzzleBoard from '../components/Board/PuzzleBoard'
import type { Arrow } from 'react-chessboard/dist/chessboard/types'

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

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

function FolderIcon({ open = false, size = 18 }: { open?: boolean; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    'aria-hidden': true,
  } as const
  return open
    ? (
      <svg {...common}>
        <path d="M3 6.5C3 5.1 4.1 4 5.5 4h3.2c.5 0 1 .2 1.3.6l1.7 2.2c.3.4.8.6 1.3.6h6c1.1 0 2 .9 2 2v.6H3V6.5Z" fill="currentColor" opacity="0.55"/>
        <path d="M3 10h18v7.5c0 1.4-1.1 2.5-2.5 2.5h-13C4.1 20 3 18.9 3 17.5V10Z" fill="currentColor"/>
      </svg>
    )
    : (
      <svg {...common}>
        <path d="M3 6.5C3 5.1 4.1 4 5.5 4h3.2c.5 0 1 .2 1.3.6l1.7 2.2c.3.4.8.6 1.3.6h6c1.1 0 2 .9 2 2v8c0 1.4-1.1 2.5-2.5 2.5h-13C4.1 20 3 18.9 3 17.5V6.5Z" fill="currentColor"/>
      </svg>
    )
}

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14"/>
      <path d="M5 12h14"/>
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  )
}

function ArrowLeftIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5"/>
      <path d="m11 18-6-6 6-6"/>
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

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7"/>
      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7Z"/>
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5"/>
    </svg>
  )
}

const SYMBOL_COLORS: Record<string, string> = {
  '★': '#27ae60',
  '!!': '#00BCD4',
  '!':  '#2196F3',
  '!?': '#9C27B0',
  '?!': '#FF9800',
  '?':  '#F44336',
  '??': '#B71C1C',
}

const errorSound = typeof Audio !== 'undefined' ? new Audio('/sounds/error.mp3') : null
const correctSound = typeof Audio !== 'undefined' ? new Audio('/sounds/correct.mp3') : null
if (errorSound) errorSound.preload = 'auto'
if (correctSound) correctSound.preload = 'auto'

const PIECE_SYMBOLS: Record<string, string> = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞',
}

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

// Estilo de casilla resaltada: anillo octagonal estilo Lichess
// Fondo sólido del color indicado, con un octágono recortado en el centro
function octagonHighlight(color: string): React.CSSProperties {
  // SVG 100x100: rectángulo exterior (toda la casilla) con un octágono interior recortado
  // usando fill-rule evenodd para crear el "hueco" central
  const c = 50   // center
  const r = 35   // radio del octágono (tamaño del hueco)
  const d = r * Math.cos(Math.PI / 8) // distancia al lado plano
  const oct = [
    `${c - d},${c - r}`, `${c + d},${c - r}`,
    `${c + r},${c - d}`, `${c + r},${c + d}`,
    `${c + d},${c + r}`, `${c - d},${c + r}`,
    `${c - r},${c + d}`, `${c - r},${c - d}`,
  ].join(' ')
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path fill='${encodeURIComponent(color)}' fill-rule='evenodd' d='M0,0 H100 V100 H0 Z M${oct} Z'/></svg>`
  return {
    backgroundImage: `url("data:image/svg+xml,${svg}")`,
    backgroundSize: '100% 100%',
  }
}

// Carpetas virtuales: el nombre guardado es "Carpeta / Apertura".
// Se acepta cualquier espaciado alrededor de la barra (incluido ninguno).
function splitOpeningName(name: string): { folder: string | null; title: string } {
  const trimmed = name.trim()
  const match = trimmed.match(/^\s*(.*?)\s*\/\s*(.*)$/)
  if (!match) return { folder: null, title: trimmed }
  const folder = match[1].trim()
  const title = match[2].trim()
  if (!folder || !title) return { folder: null, title: trimmed.replace(/^\s*\/\s*/, '') }
  return { folder, title }
}

function composeOpeningName(folder: string, title: string): string {
  const cleanFolder = folder.trim().replace(/\s*\/\s*$/, '').trim()
  const cleanTitle = title.trim().replace(/^\s*\/\s*/, '').trim()
  return cleanFolder ? `${cleanFolder} / ${cleanTitle}` : cleanTitle
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Resuelve los campos Carpeta + Nombre a un único nombre guardado.
// - Carpeta vacía + nombre con "/" (con o sin espacios) → se separa solo.
// - Carpeta con "/" incluida → se separa; el resto completa en nombre si está vacío.
// - Nombre que ya empieza por "Carpeta/" → no se duplica la carpeta.
function resolveOpeningName(folderRaw: string, titleRaw: string): { folder: string; title: string; full: string } {
  let folder = folderRaw.trim()
  let title = titleRaw.trim()

  if (folder && folder.includes('/')) {
    const parsed = splitOpeningName(folder)
    folder = parsed.folder || ''
    if (!title && parsed.title !== folder) title = parsed.title
  }
  if (!folder && title.includes('/')) {
    const parsed = splitOpeningName(title)
    folder = parsed.folder || ''
    title = parsed.title
  }
  title = title.replace(/^\s*\/\s*/, '').trim()
  if (folder && title) {
    const duplicate = new RegExp(`^${escapeRegExp(folder)}\\s*/\\s*`, 'i')
    title = title.replace(duplicate, '').trim()
  }
  folder = folder.replace(/\s*\/\s*$/, '').trim()
  return { folder, title, full: composeOpeningName(folder, title) }
}

type Screen = 'repertoire' | 'opening' | 'train' | 'practice'
type Color = 'white' | 'black'

// ─── HELPERS ──────────────────────────────────────────────────────────────────

// Parsear PGN con variantes en árbol de nodos
// NAG → símbolo del panel de anotaciones
const NAG_TO_SYMBOL: Record<number, string> = {
  1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!',
  10: '=', 13: '∞', 14: '±', 15: '∓', 16: '⩲', 17: '⩱',
  18: '+−', 19: '+-', 20: '-+',
}

interface ParseResult {
  nodes: ImportNode[]
  annotationMap: Map<string, { text: string; symbol: string }>
}

function parsePgnToNodes(pgn: string, _repertoireColor: Color): ParseResult {
  let tempIdCounter = 0
  function nextId() { return `n${tempIdCounter++}` }

  const dedupeMap = new Map<string, string>()
  const nodes: ImportNode[] = []
  const annotationMap = new Map<string, { text: string; symbol: string }>()

  // Tokeniza preservando {comentarios} y NAGs $N como tokens especiales
  function tokenizeGame(text: string): string[] {
    const tokens: string[] = []
    let i = 0
    let buf = ''
    function flushBuf() {
      if (buf.trim()) { tokens.push(...buf.trim().split(/\s+/).filter(Boolean)); buf = '' }
    }
    while (i < text.length) {
      const ch = text[i]
      if (ch === '{') {
        flushBuf()
        let comment = ''
        i++
        while (i < text.length && text[i] !== '}') { comment += text[i]; i++ }
        const cleaned = comment
          .replace(/\[%csl[^\]]*\]/g, '')
          .replace(/\[%cal[^\]]*\]/g, '')
          .replace(/_[JTN]/g, '')
          .trim()
        if (cleaned) tokens.push(`{${cleaned}}`)
      } else if (ch === '(' || ch === ')') {
        flushBuf(); tokens.push(ch)
      } else { buf += ch }
      i++
    }
    flushBuf()
    return tokens
  }

  const nodeMap = new Map<string, { parentTempId: string | null; parentFen: string }>()

  function parseVariation(
    tokens: string[],
    idx: number,
    parentTempId: string | null,
    game: Chess,
    orderIndex: number
  ): { idx: number; lastId: string | null } {
    let lastId = parentTempId
    let firstMove = true
    let variantCount = 0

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
        variantCount++
        const result = parseVariation(tokens, idx + 1, parentOfLast, new Chess(fenForBranch), variantCount)
        idx = result.idx + 1
        continue
      }

      // Comentario → asociar texto al nodo lastId
      if (token.startsWith('{') && token.endsWith('}')) {
        if (lastId !== null) {
          const text = token.slice(1, -1).trim()
          const existing = annotationMap.get(lastId) ?? { text: '', symbol: '' }
          annotationMap.set(lastId, { ...existing, text: existing.text ? `${existing.text}\n${text}` : text })
        }
        idx++; continue
      }

      // NAG ($N) → símbolo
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

      if (/^\d+\.\.\.?\.?/.test(token) || ['*', '1-0', '0-1', '1/2-1/2'].includes(token)) {
        idx++; continue
      }

      // Movimiento SAN — extraer sufijo de anotación si lo tiene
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
            nodes.push({
              tempId: id,
              parentTempId: lastId,
              move: moveResult.san,
              fen,
              moveNumber: parseInt(game.fen().split(' ')[5]),
              color: moveResult.color === 'w' ? 'white' : 'black',
              orderIndex: thisOrder,
            })
          }
          if (sanSuffix) {
            const existing = annotationMap.get(id) ?? { text: '', symbol: '' }
            if (!existing.symbol) annotationMap.set(id, { ...existing, symbol: sanSuffix })
          }
          lastId = id
          firstMove = false
          variantCount = 0
        }
      } catch {}
      idx++
    }
    return { idx, lastId }
  }

  const games = pgn
    .replace(/\r\n/g, '\n')
    .split(/(?=\[Event )/)
    .map(s => s.trim())
    .filter(Boolean)

  for (const gameText of games) {
    // Solo quitar headers, conservar comentarios y NAGs
    const cleaned = gameText.replace(/\[[^\]]*\]/g, '').trim()
    if (!cleaned || cleaned === '*') continue
    const tokens = tokenizeGame(cleaned)
    parseVariation(tokens, 0, null, new Chess(), 0)
  }

  return { nodes, annotationMap }
}

// Construir árbol jerárquico desde lista plana
interface TreeNode extends OpeningNode {
  children: TreeNode[]
}

function buildTree(nodes: OpeningNode[]): TreeNode[] {
  const map = new Map<number, TreeNode>()
  const roots: TreeNode[] = []
  for (const n of nodes) {
    map.set(n.id, { ...n, children: [] })
  }
  for (const n of nodes) {
    const node = map.get(n.id)!
    if (n.parentId === null) {
      roots.push(node)
    } else {
      const parent = map.get(n.parentId)
      if (parent) parent.children.push(node)
    }
  }
  // Ordenar hijos por orderIndex
  function sortChildren(node: TreeNode) {
    node.children.sort((a, b) => a.orderIndex - b.orderIndex)
    node.children.forEach(sortChildren)
  }
  roots.sort((a, b) => a.orderIndex - b.orderIndex)
  roots.forEach(sortChildren)
  return roots
}

// Obtener línea desde raíz hasta un nodo
function getLineToNode(nodes: OpeningNode[], targetId: number): OpeningNode[] {
  const map = new Map<number, OpeningNode>()
  for (const n of nodes) map.set(n.id, n)
  const line: OpeningNode[] = []
  let current = map.get(targetId)
  while (current) {
    line.unshift(current)
    current = current.parentId !== null ? map.get(current.parentId) : undefined
  }
  return line
}

// Renderizar movimiento con ícono de pieza
function MoveChip({ move, active, onClick }: { move: string; active?: boolean; onClick?: () => void }) {
  const piece = move.match(/^([KQRBN])/)?.[1]
  const symbol = piece ? PIECE_SYMBOLS[piece] : null
  const text = piece ? move.slice(1) : move

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-sm font-mono font-semibold transition-all select-none ${
        active
          ? 'bg-[#D4A017] text-white shadow-md scale-105'
          : 'bg-[#1C1C28] text-[#B8B5AC] hover:bg-[#2A2A3A] hover:text-[#E8E6E0]'
      }`}
    >
      {symbol && <span className="text-base leading-none">{symbol}</span>}
      <span>{text}</span>
    </button>
  )
}

// ─── TRIE CANVAS (interactive pan/zoom) ──────────────────────────────────────

const N_W = 112, N_H = 38, H_GAP = 32, V_GAP = 58

function subtreeH(node: TreeNode): number {
  if (node.children.length === 0) return N_H
  return node.children.reduce(
    (sum, child, i) => sum + subtreeH(child) + (i > 0 ? V_GAP : 0), 0
  )
}

function computeLayout(roots: TreeNode[]) {
  const pos = new Map<number, { x: number; y: number }>()
  function place(node: TreeNode, x: number, y: number) {
    pos.set(node.id, { x, y })
    let cumY = y
    for (let i = 0; i < node.children.length; i++) {
      place(node.children[i], x + N_W + H_GAP, cumY)
      cumY += subtreeH(node.children[i]) + V_GAP
    }
  }
  let y = 0
  for (const root of roots) {
    place(root, 0, y)
    y += subtreeH(root) + V_GAP * 2
  }
  return pos
}

function flatAll(nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap(n => [n, ...flatAll(n.children)])
}

function TrieCanvas({
  roots, selectedId, onSelect, t, accentColor, dark, collapsed, onToggleCollapse, onExpandAll, annotations, focusId = null, pathOnlyIds = null
}: {
  roots: TreeNode[]
  selectedId: number | null
  onSelect: (node: TreeNode) => void
  t: Record<string, string>
  accentColor: string
  dark: boolean
  collapsed: Set<number>
  onToggleCollapse: (id: number) => void
  onExpandAll: () => void
  annotations: Record<number, { text: string; symbol: string }>
  focusId?: number | null
  pathOnlyIds?: Set<number> | null
}) {
  const [offset, setOffset] = useState({ x: 60, y: 60 })
  const [scale, setScale] = useState(1)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 })
  const canvasRef = useRef<HTMLDivElement>(null)

  const positions = useMemo(() => {
    // Build a filtered tree respecting collapsed state (and path-only focus after search jumps)
    function filterTree(nodes: TreeNode[]): TreeNode[] {
      return nodes
        .filter(n => !pathOnlyIds || pathOnlyIds.has(n.id))
        .map(n => ({
          ...n,
          children: collapsed.has(n.id) ? [] : filterTree(n.children)
        }))
    }
    return computeLayout(filterTree(roots))
  }, [roots, collapsed, pathOnlyIds])
  const allNodes = useMemo(() => {
    function flatFiltered(nodes: TreeNode[]): TreeNode[] {
      return nodes.flatMap(n => {
        if (pathOnlyIds && !pathOnlyIds.has(n.id)) return []
        return [n, ...(collapsed.has(n.id) ? [] : flatFiltered(n.children))]
      })
    }
    return flatFiltered(roots)
  }, [roots, collapsed, pathOnlyIds])

  useEffect(() => {
    if (focusId == null) return
    const p = positions.get(focusId)
    const el = canvasRef.current
    if (!p || !el) return
    const rect = el.getBoundingClientRect()
    setOffset({
      x: rect.width / 2 - (p.x + N_W / 2) * scale,
      y: rect.height / 2 - (p.y + N_H / 2) * scale,
    })
    // Centrar solo cuando cambia el nodo enfocado o el layout (p. ej. al expandir ancestros)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, positions])

  let maxX = 0, maxY = 0
  for (const { x, y } of positions.values()) {
    maxX = Math.max(maxX, x + N_W)
    maxY = Math.max(maxY, y + N_H)
  }
  const svgW = maxX + 120
  const svgH = maxY + 120

  const chipBg     = dark ? '#18182A' : '#E8E3DA'
  const chipBorder = dark ? '#38385A' : '#C4BBAA'
  const edgeColor  = dark ? '#38385A' : '#C4BBAA'

  const edges: Array<{ from: {x:number,y:number}; to: {x:number,y:number}; isMain: boolean }> = []
  for (const node of allNodes) {
    const pp = positions.get(node.id)
    if (!pp) continue
    node.children.forEach((child, i) => {
      const cp = positions.get(child.id)
      if (!cp) return
      edges.push({
        from: { x: pp.x + N_W, y: pp.y + N_H / 2 },
        to:   { x: cp.x,       y: cp.y + N_H / 2 },
        isMain: i === 0,
      })
    })
  }

  function onWheel(e: React.WheelEvent) {
    e.preventDefault()
    setScale(s => Math.min(3, Math.max(0.25, s * (e.deltaY > 0 ? 0.9 : 1.1))))
  }
  function onMouseDown(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest('[data-node]')) return
    setDragging(true)
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }
  function onMouseMove(e: React.MouseEvent) {
    if (!dragging) return
    setOffset({ x: dragStart.current.ox + e.clientX - dragStart.current.x, y: dragStart.current.oy + e.clientY - dragStart.current.y })
  }
  function onMouseUp() { setDragging(false) }

  if (roots.length === 0) return (
    <div className={`flex-1 flex items-center justify-center flex-col gap-3 ${t.text3}`}>
      <p className="text-sm">Sin movimientos. Usa «Agregar línea» para empezar.</p>
    </div>
  )

  return (
    <div
      ref={canvasRef}
      className="flex-1 relative overflow-hidden"
      style={{ cursor: dragging ? 'grabbing' : 'grab', userSelect: 'none', minHeight: 0 }}
      onWheel={onWheel}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <div style={{ position: 'absolute', transform: `translate(${offset.x}px,${offset.y}px) scale(${scale})`, transformOrigin: '0 0', width: svgW, height: svgH }}>
        {/* Edges */}
        <svg style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }} width={svgW} height={svgH}>
          {edges.map((e, i) => {
            const cx1 = e.from.x + 24, cy1 = e.from.y
            const cx2 = e.to.x - 24,   cy2 = e.to.y
            return (
              <path
                key={i}
                d={`M${e.from.x},${e.from.y} C${cx1},${cy1} ${cx2},${cy2} ${e.to.x},${e.to.y}`}
                stroke={edgeColor}
                strokeWidth={e.isMain ? 2 : 1.5}
                fill="none"
                strokeDasharray={e.isMain ? undefined : '5 3'}
                opacity={e.isMain ? 0.9 : 0.6}
              />
            )
          })}
        </svg>

        {/* Nodes */}
        {allNodes.map(node => {
          const p = positions.get(node.id)
          if (!p) return null
          const isSel = node.id === selectedId
          const hasChildren = node.children.length > 0
          const pieceKey = node.move.match(/^([KQRBN])/)?.[1]
          // Use white symbols for white moves, black symbols for black moves
          const sym = pieceKey
            ? (node.color === 'white' ? PIECE_SYMBOLS[pieceKey] : PIECE_SYMBOLS[pieceKey.toLowerCase()])
            : null
          const txt = pieceKey ? node.move.slice(1) : node.move
          const numLabel = node.color === 'white' ? `${node.moveNumber}.` : null
          const textColor = isSel ? (dark ? '#000' : '#fff') : (dark ? '#C8C5BC' : '#3A3630')
          return (
            <div
              key={node.id}
              style={{ position: 'absolute', left: p.x, top: p.y, width: N_W + (hasChildren ? 18 : 0) }}
            >
              <div
                data-node="true"
                onClick={() => onSelect(node)}
                style={{
                  width: N_W, height: N_H,
                  backgroundColor: isSel ? accentColor : chipBg,
                  border: `1.5px solid ${isSel ? accentColor : chipBorder}`,
                  borderRadius: 24, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: 2, cursor: 'pointer',
                  padding: '0 10px',
                  boxShadow: isSel ? `0 0 0 3px ${accentColor}44, 0 2px 12px ${accentColor}55` : '0 1px 4px rgba(0,0,0,0.35)',
                  transition: 'box-shadow 0.15s',
                }}
              >
                {/* Move number — only for white */}
                {numLabel && (
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11, color: isSel ? (dark ? '#00000088' : '#ffffff88') : (dark ? '#7A776E' : '#8A8478'), whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {numLabel}
                  </span>
                )}
                {/* Piece symbol (same position as in standard notation: after number) */}
                {sym && (
                  <span style={{ fontSize: 15, lineHeight: 1, color: textColor, flexShrink: 0 }}>
                    {sym}
                  </span>
                )}
                {/* Rest of move text */}
                <span style={{
                  fontFamily: 'monospace', fontWeight: 700, fontSize: 13,
                  color: textColor, letterSpacing: 0.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {txt}
                </span>
              </div>
              {/* Annotation symbol badge */}
              {(() => {
                const annData = annotations[node.id] ?? null
                return annData?.symbol ? (
                  <div style={{
                    position: 'absolute', top: -8, right: hasChildren ? 22 : 2,
                    backgroundColor: accentColor, color: dark ? '#000' : '#fff',
                    borderRadius: 99, minWidth: 20, height: 20, padding: '0 4px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 800, zIndex: 3,
                    boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                  }}>
                    {annData.symbol}
                  </div>
                ) : null
              })()}
              {/* Collapse/expand button */}
              {hasChildren && (
                <div
                  data-node="true"
                  onClick={() => onToggleCollapse(node.id)}
                  style={{
                    position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)',
                    width: 18, height: 18, borderRadius: '50%',
                    backgroundColor: dark ? '#38385A' : '#C4BBAA',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', fontSize: 11, fontWeight: 700, color: dark ? '#E0DDD4' : '#2A2620',
                    zIndex: 2,
                  }}
                >
                  {collapsed.has(node.id) ? '+' : '−'}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Controls */}
      <div style={{ position: 'absolute', bottom: 16, left: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {[
          { label: '+', action: () => setScale(s => Math.min(3, s * 1.2)) },
          { label: '−', action: () => setScale(s => Math.max(0.25, s / 1.2)) },
          { label: '⊡', action: () => { setScale(1); setOffset({ x: 60, y: 60 }) } },
        ].map(b => (
          <button key={b.label} onClick={b.action}
            className={`w-8 h-8 rounded-lg ${t.bg3} ${t.border} border font-bold ${t.text2} flex items-center justify-center text-sm transition-all hover:scale-110`}
          >{b.label}</button>
        ))}
        {collapsed.size > 0 && (
          <button
            onClick={onExpandAll}
            className={`px-2 h-8 rounded-lg ${t.bg3} ${t.border} border font-semibold ${t.text2} flex items-center justify-center text-xs transition-all hover:scale-105 whitespace-nowrap`}
            title="Mostrar todo el árbol"
          >
            ⊞ Todo
          </button>
        )}
      </div>
    </div>
  )
}

// ─── ICONS ────────────────────────────────────────────────────────────────────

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

// Convierte coordenadas pixel a casilla del tablero
function getBoardSquare(x: number, y: number, boardWidth: number, orientation: 'white' | 'black'): string | null {
  const sq = Math.floor(boardWidth / 8)
  const fileIdx = Math.floor(x / sq)
  const rankIdx = Math.floor(y / sq)
  if (fileIdx < 0 || fileIdx > 7 || rankIdx < 0 || rankIdx > 7) return null
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  if (orientation === 'white') {
    return files[fileIdx] + (8 - rankIdx)
  } else {
    return files[7 - fileIdx] + (rankIdx + 1)
  }
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function Openings() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [dark, setDark] = useState(true)

  // Navigation state
  const [color, setColor] = useState<Color>('white')
  const [screen, setScreen] = useState<Screen>('repertoire')
  const [openings, setOpenings] = useState<Opening[]>([])
  const [repertoireId, setRepertoireId] = useState<number | null>(null)
  const [activeOpening, setActiveOpening] = useState<OpeningTree | null>(null)

  // Tree state
  const [treeRoots, setTreeRoots] = useState<TreeNode[]>([])
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)
  const [selectedFen, setSelectedFen] = useState(INITIAL_FEN)
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set())
  const [focusNodeId, setFocusNodeId] = useState<number | null>(null)

  // Training state
  const [trainLine, setTrainLine] = useState<OpeningNode[]>([])
  const [trainStep, setTrainStep] = useState(0)
  const [trainHintSquare, setTrainHintSquare] = useState<string | null>(null)
  const [annotations, setAnnotations] = useState<Record<number, { text: string; symbol: string }>>({})
  // shapes: por nodeId, lista de [from, to, color] para flechas (from !== to) o casillas marcadas (from === to)
  const [shapes, setShapes] = useState<Record<number, [string, string, string][]>>({})
  const [deletingShape, setDeletingShape] = useState<{ nodeId: number; idx: number; x: number; y: number } | null>(null)
  const [drawingArrow, setDrawingArrow] = useState<{ from: string } | null>(null)
  const drawBoardRef = useRef<HTMLDivElement | null>(null)
  const [practiceIdx, setPracticeIdx] = useState(0)
  const [practiceLine, setPracticeLine] = useState<OpeningNode[]>([])
  const [practiceCopied, setPracticeCopied] = useState(false)
  const [trainGame, setTrainGame] = useState<Chess | null>(null)
  const [trainDone, setTrainDone] = useState(false)
  const [trainErrors, setTrainErrors] = useState(0)
  const [waitingRival, setWaitingRival] = useState(false)

  // Import / create state
  const [showImport, setShowImport] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [importFolder, setImportFolder] = useState('')
  const [importTitle, setImportTitle] = useState('')
  const [importFocusFolder, setImportFocusFolder] = useState(false)
  const [importPgn, setImportPgn] = useState('')
  const [importMode, setImportMode] = useState<'manual' | 'pgn'>('pgn')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  // Multi-event PGN
  const [multiEvents, setMultiEvents] = useState<{ name: string; pgn: string }[]>([])
  // Folders
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null)
  const [renameFolderValue, setRenameFolderValue] = useState('')

  // Add lines state
  const [addingLines, setAddingLines] = useState(false)
  const [addGame, setAddGame] = useState<Chess | null>(null)
  const [addMoves, setAddMoves] = useState<ImportNode[]>([])
  const [addParentId, setAddParentId] = useState<number | null>(null)

  // Rename / delete
  const [renamingId, setRenamingId] = useState<number | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [loading, setLoading] = useState(false)

  const rivalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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
    loadRepertoire(color)
  }, [user, color])

  function detectMultiEvent(pgn: string): { name: string; pgn: string }[] {
    const parts = pgn.replace(/\r\n/g, '\n').split(/(?=\[Event )/).map(s => s.trim()).filter(Boolean)
    if (parts.length <= 1) return []
    return parts.map(part => {
      const chapterMatch = part.match(/\[ChapterName "([^"]+)"\]/)
      const eventMatch   = part.match(/\[Event "([^"]+)"\]/)
      const raw = chapterMatch?.[1] ?? eventMatch?.[1] ?? 'Capítulo'
      const name = raw.includes(': ') ? raw.split(': ').slice(1).join(': ') : raw
      return { name, pgn: part }
    })
  }

  function toggleFolder(name: string) {
    setExpandedFolders(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  function resetImportForm() {
    setImportFolder('')
    setImportTitle('')
    setImportPgn('')
    setImportError(null)
    setMultiEvents([])
    setImportFocusFolder(false)
  }

  function openCreateOpening(focusFolder: boolean, folder = '') {
    resetImportForm()
    setImportFolder(folder)
    setImportFocusFolder(focusFolder)
    setImportMode(focusFolder || folder ? 'manual' : 'pgn')
    setShowImport(true)
    if (folder) setExpandedFolders(prev => new Set(prev).add(folder))
  }

  async function deleteFolder(folderName: string, items: typeof openings) {
    if (!confirm(`¿Eliminar la carpeta "${folderName}" y sus ${items.length} apertura${items.length !== 1 ? 's' : ''}?`)) return
    await Promise.all(items.map(op => deleteOpening(op.id)))
    setExpandedFolders(prev => { const next = new Set(prev); next.delete(folderName); return next })
    await loadRepertoire(color)
  }

  async function renameFolder(oldName: string, newName: string, items: typeof openings) {
    if (!newName.trim() || newName === oldName) { setRenamingFolder(null); return }
    await Promise.all(items.map(op => {
      const { title } = splitOpeningName(op.name)
      return renameOpening(op.id, composeOpeningName(newName, title))
    }))
    setExpandedFolders(prev => {
      const next = new Set(prev)
      next.delete(oldName)
      next.add(newName.trim())
      return next
    })
    setRenamingFolder(null)
    await loadRepertoire(color)
  }

  async function loadRepertoire(c: Color) {
    setLoading(true)
    try {
      const data = await fetchRepertoire(c)
      setOpenings(data.openings)
      setRepertoireId(data.repertoireId)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function loadOpening(id: number) {
    setLoading(true)
    try {
      const data = await fetchOpeningTree(id)
      setActiveOpening(data)
      const roots = buildTree(data.nodes)
      setTreeRoots(roots)
      setSelectedNodeId(null)
      setSelectedFen(INITIAL_FEN)
      // Cargar anotaciones y shapes desde los nodos
      const loadedAnnotations: Record<number, { text: string; symbol: string }> = {}
      const loadedShapes: Record<number, [string, string, string][]> = {}
      for (const n of data.nodes) {
        if (n.annotationText || n.annotationSymbol) {
          loadedAnnotations[n.id] = {
            text: n.annotationText || '',
            symbol: n.annotationSymbol || '',
          }
        }
        if (n.shapes) {
          try {
            const parsed = JSON.parse(n.shapes)
            if (Array.isArray(parsed) && parsed.length > 0) loadedShapes[n.id] = parsed
          } catch {}
        }
      }
      setAnnotations(loadedAnnotations)
      setShapes(loadedShapes)
      // Colapsar nodos con moveNumber > 3 al abrir
      const initialCollapsed = new Set<number>()
      function collapseDeep(nodes: TreeNode[]) {
        for (const n of nodes) {
          if (n.moveNumber >= 3 && n.children.length > 0) {
            initialCollapsed.add(n.id)
          } else {
            collapseDeep(n.children)
          }
        }
      }
      collapseDeep(roots)
      setCollapsed(initialCollapsed)
      setFocusNodeId(null)
      setScreen('opening')
      return data
    } catch (e) { console.error(e); return null }
    finally { setLoading(false) }
  }

  function handleSelectNode(node: TreeNode) {
    setFocusNodeId(null)
    setSelectedNodeId(node.id)
    setSelectedFen(node.fen)
  }

  const saveAnnotationToDb = useCallback(async (nodeId: number, text: string, symbol: string) => {
    try {
      await updateNodeAnnotation(nodeId, text, symbol)
    } catch (e) { console.error('Failed to save annotation', e) }
  }, [])

  const saveShapesToDb = useCallback(async (nodeId: number, newShapes: [string, string, string][]) => {
    try {
      await updateNodeShapes(nodeId, newShapes)
    } catch (e) { console.error('Failed to save shapes', e) }
  }, [])

  function toggleCollapse(id: number) {
    setFocusNodeId(null)
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        // Expandir: mostrar solo 2 niveles más, colapsar el resto
        next.delete(id)
        // Encontrar el nodo en el árbol
        function findNode(nodes: TreeNode[]): TreeNode | null {
          for (const n of nodes) {
            if (n.id === id) return n
            const found = findNode(n.children)
            if (found) return found
          }
          return null
        }
        function collapseAfterDepth(nodes: TreeNode[], depth: number) {
          for (const n of nodes) {
            if (depth >= 2) {
              if (n.children.length > 0) next.add(n.id)
            } else {
              next.delete(n.id)
              collapseAfterDepth(n.children, depth + 1)
            }
          }
        }
        const node = findNode(treeRoots)
        if (node) collapseAfterDepth(node.children, 0)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // ── IMPORT PGN ──────────────────────────────────────────────────────────────
  async function handleImport() {
    if (!importPgn.trim()) { setImportError('PGN es requerido'); return }
    if (multiEvents.length === 0) {
      const events = detectMultiEvent(importPgn)
      if (events.length > 1) { setMultiEvents(events); return }
    }
    const resolvedImport = resolveOpeningName(importFolder, importTitle)
    if (!resolvedImport.title && multiEvents.length === 0) {
      setImportError('Escribe el nombre de la apertura'); return
    }
    setImporting(true); setImportError(null)
    try {
      async function importOne(name: string, pgn: string) {
        const { nodes, annotationMap } = parsePgnToNodes(pgn, color)
        if (nodes.length === 0) return
        const created = await createOpening({ color, name: name.trim(), nodes })
        if (annotationMap.size > 0 && created?.openingId) {
          try {
            const tree = await fetchOpeningTree(created.openingId)
            const fenToRealId = new Map<string, number>()
            for (const n of tree.nodes) fenToRealId.set(n.fen, n.id)
            const saves: Promise<void>[] = []
            for (const imp of nodes) {
              if (!annotationMap.has(imp.tempId)) continue
              const realId = fenToRealId.get(imp.fen)
              if (realId == null) continue
              const ann = annotationMap.get(imp.tempId)!
              if (ann.text || ann.symbol) saves.push(updateNodeAnnotation(realId, ann.text, ann.symbol))
            }
            await Promise.allSettled(saves)
          } catch (e) { console.error('Error guardando anotaciones', e) }
        }
      }
      if (multiEvents.length > 0) {
        for (const ev of multiEvents) {
          if (!ev.name.trim()) continue
          const evTitle = splitOpeningName(ev.name).title || ev.name.trim()
          await importOne(composeOpeningName(resolvedImport.folder, evTitle), ev.pgn)
        }
        setMultiEvents([])
      } else {
        await importOne(resolvedImport.full, importPgn)
      }
      resetImportForm(); setShowImport(false)
      if (resolvedImport.folder) setExpandedFolders(prev => new Set(prev).add(resolvedImport.folder))
      await loadRepertoire(color)
    } catch (e: unknown) {
      setImportError((e as Error).message || 'Error al importar')
    } finally { setImporting(false) }
  }

  // ── ADD LINES ───────────────────────────────────────────────────────────────
  function startAddLines() {
    if (!activeOpening || !selectedNodeId) return
    const node = activeOpening.nodes.find(n => n.id === selectedNodeId)
    const game = new Chess()
    if (node) {
      game.load(node.fen)
      setAddParentId(selectedNodeId)
    } else {
      setAddParentId(null)
    }
    setAddGame(game)
    setAddMoves([])
    setAddingLines(true)
  }

  async function handleAddLineMove(move: string) {
    if (!addGame || !activeOpening) return
    try {
      const result = addGame.move(move)
      if (!result) return
      const newGame = new Chess()
      newGame.load(addGame.fen())
      const tempId = `new_${Date.now()}_${Math.random()}`
      const lastMove = addMoves[addMoves.length - 1]
      const newNode: ImportNode = {
        tempId,
        parentTempId: lastMove ? lastMove.tempId : null,
        move: result.san,
        fen: addGame.fen(),
        moveNumber: parseInt(addGame.fen().split(' ')[5]),
        color: result.color === 'w' ? 'white' : 'black',
        orderIndex: 0,
      }
      setAddMoves(prev => [...prev, newNode])
      setAddGame(new Chess(addGame.fen()))
    } catch {}
  }

  async function saveAddedLines() {
    if (!activeOpening || addMoves.length === 0) return
    setLoading(true)
    try {
      // Ajustar parentTempId del primer nodo al nodo real
      const adjusted = addMoves.map((n, i) => ({
        ...n,
        parentTempId: i === 0 ? null : n.parentTempId,
      }))
      // El primer nodo apunta al nodo seleccionado real
      if (adjusted[0] && addParentId !== null) {
        adjusted[0] = { ...adjusted[0], parentTempId: String(addParentId) }
      }
      await addOpeningNodes(activeOpening.id, adjusted)
      setAddingLines(false)
      setAddMoves([])
      await loadOpening(activeOpening.id)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  // ── TRAIN ───────────────────────────────────────────────────────────────────
  function startTraining(targetNodeId: number) {
    if (!activeOpening) return
    const line = getLineToNode(activeOpening.nodes, targetNodeId)
    if (line.length === 0) return

    const game = new Chess()
    setTrainLine(line)
    setTrainStep(0)
    setTrainGame(game)
    setTrainDone(false)
    setTrainErrors(0)
    setWaitingRival(false)
    setTrainHintSquare(null)
    setScreen('train')
  }

  // Keyboard navigation for practice
  useEffect(() => {
    if (screen !== 'practice') return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') setPracticeIdx(i => Math.min(practiceLine.length - 1, i + 1))
      if (e.key === 'ArrowLeft')  setPracticeIdx(i => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [screen, practiceLine.length])

  function startPractice(targetNodeId: number) {
    if (!activeOpening) return
    const line = getLineToNode(activeOpening.nodes, targetNodeId)
    if (line.length === 0) return
    setPracticeLine(line)
    setPracticeIdx(0)
    setScreen('practice')
  }

  // Avanzar al siguiente paso del entrenamiento
  const advanceTrainStep = useCallback((currentStep: number, currentGame: Chess, line: OpeningNode[]) => {
    const nextStep = currentStep + 1
    if (nextStep >= line.length) {
      // Esperar 3 segundos para que el usuario vea la posición final
      setTimeout(() => setTrainDone(true), 3000)
      return
    }
    const nextNode = line[nextStep]
    // Si el siguiente movimiento es del rival, lo hacemos automáticamente
    if (nextNode.color !== color) {
      setWaitingRival(true)
      rivalTimerRef.current = setTimeout(() => {
        try {
          const g = new Chess(currentGame.fen())
          g.move(nextNode.move)
          setTrainGame(g)
          setTrainStep(nextStep)
          setWaitingRival(false)
          // Recursivo — podría haber varios movimientos del rival seguidos
          advanceTrainStep(nextStep, g, line)
        } catch {}
      }, 600)
    } else {
      setTrainStep(nextStep)
    }
  }, [color])

  useEffect(() => {
    return () => { if (rivalTimerRef.current) clearTimeout(rivalTimerRef.current) }
  }, [])

  // Cuando empieza el entrenamiento, hacer los primeros movimientos del rival si corresponde
  useEffect(() => {
    if (screen !== 'train' || !trainGame || trainLine.length === 0 || trainStep !== 0) return
    const firstNode = trainLine[0]
    if (firstNode.color !== color) {
      advanceTrainStep(-1, trainGame, trainLine)
    }
  }, [screen, trainLine])

  function handleTrainSolved() {
    if (!trainGame) return
    const currentNode = trainLine[trainStep]
    try {
      const g = new Chess(trainGame.fen())
      g.move(currentNode.move)
      setTrainGame(g)
      if (correctSound) { correctSound.currentTime = 0; correctSound.play().catch(() => {}) }
      advanceTrainStep(trainStep, g, trainLine)
    } catch {}
  }

  function showTrainHint() {
    if (!trainGame || !trainLine[trainStep]) return
    const expectedSan = trainLine[trainStep].move
    const g = new Chess(trainGame.fen())
    try {
      const m = g.move(expectedSan)
      if (m) { setTrainHintSquare(m.from); setTimeout(() => setTrainHintSquare(null), 1500) }
    } catch {}
  }

  function handleTrainError() {
    setTrainErrors(e => e + 1)
    if (errorSound) { errorSound.currentTime = 0; errorSound.play().catch(() => {}) }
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
  const iconBtn = `inline-flex h-9 w-9 items-center justify-center rounded-lg border ${t.border} ${t.text3} ${t.hoverText} ${t.hoverBg} transition-colors disabled:opacity-50 ${t.ring}`
  const ghostIconBtn = `inline-flex h-8 w-8 items-center justify-center rounded-full ${t.text3} ${t.hoverText} transition-colors ${dark ? 'hover:bg-[#1C1C28]' : 'hover:bg-[#E2DBD0]'} ${t.ring}`
  const dangerIconBtn = `inline-flex h-8 w-8 items-center justify-center rounded-full ${t.text3} transition-colors hover:bg-red-500/10 hover:text-red-400 ${t.ring}`
  const existingFolders = [...new Set(openings.map(op => splitOpeningName(op.name).folder).filter(Boolean))] as string[]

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
          <p className={`font-mono text-[10px] ${t.text3}`}>Aperturas · tu repertorio</p>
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

  // ── TRAIN SCREEN ─────────────────────────────────────────────────────────────
  // ── PRACTICE SCREEN ──────────────────────────────────────────────────────
  if (screen === 'practice') {
    const node = practiceLine[practiceIdx] ?? null
    const fen  = node ? node.fen : INITIAL_FEN
    const ann  = node ? (annotations[node.id] ?? { text: '', symbol: '' }) : { text: '', symbol: '' }

    const SYMBOLS = [
      { sym: '★',  label: 'Mejor movimiento' },
      { sym: '!!', label: 'Brillante' },
      { sym: '!',  label: 'Buen movimiento' },
      { sym: '!?', label: 'Interesante' },
      { sym: '?!', label: 'Dudoso' },
      { sym: '?',  label: 'Error' },
      { sym: '??', label: 'Error grave' },
      { sym: '∞',  label: 'Poco claro' },
      { sym: '=',  label: 'Igual' },
      { sym: '±',  label: 'Blancas mejor' },
      { sym: '∓',  label: 'Negras mejor' },
      { sym: '⊕',  label: 'Con compensación' },
      { sym: '□',  label: 'Único movimiento' },
    ]

    function saveSymbol(sym: string) {
      if (!node) return
      const newSymbol = annotations[node.id]?.symbol === sym ? '' : sym
      const currentText = annotations[node.id]?.text ?? ''
      setAnnotations(prev => ({
        ...prev,
        [node.id]: { text: currentText, symbol: newSymbol }
      }))
      saveAnnotationToDb(node.id, currentText, newSymbol)
    }

    function saveText(text: string) {
      if (!node) return
      const currentSymbol = annotations[node.id]?.symbol ?? ''
      setAnnotations(prev => ({
        ...prev,
        [node.id]: { symbol: currentSymbol, text }
      }))
      saveAnnotationToDb(node.id, text, currentSymbol)
    }

    return (
      <div className={`min-h-screen ${t.bg} ${t.text} transition-colors duration-300 flex flex-col`}>
        <Nav />

        <div className="flex-1 flex flex-col px-6 pt-6 pb-6 gap-4 max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setScreen('opening')} className={`flex items-center gap-2 text-sm ${t.text3} hover:${t.text} transition-colors`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                Volver
              </button>
              <div className={`w-px h-4 ${t.borderLight}`} />
              <h2 className={`text-xl font-bold ${t.text}`}>{activeOpening?.name} · Práctica</h2>
            </div>
            <p className={`text-sm ${t.text3}`}>
              {practiceIdx + 1} / {practiceLine.length}
            </p>
          </div>

          {/* Main 3-column layout */}
          <div className="flex gap-4 flex-1 min-h-0">

            {/* LEFT — Símbolos de anotación */}
            <div className={`w-52 flex-shrink-0 rounded-xl ${t.bg2} ${t.border} border overflow-hidden flex flex-col`}>
              <div className={`px-4 py-3 border-b ${t.border}`}>
                <p className={`text-xs uppercase tracking-widest ${t.text3} font-semibold`}>Símbolo</p>
              </div>
              <div className="p-3 flex flex-col gap-1.5 overflow-y-auto">
                {SYMBOLS.map(({ sym, label }) => {
                  const isActive = ann.symbol === sym
                  return (
                    <button
                      key={sym}
                      onClick={() => saveSymbol(sym)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left"
                      style={{
                        backgroundColor: isActive ? `${SYMBOL_COLORS[sym] || accentColor}22` : 'transparent',
                        border: `1.5px solid ${isActive ? (SYMBOL_COLORS[sym] || accentColor) : 'transparent'}`,
                        color: isActive ? (SYMBOL_COLORS[sym] || accentColor) : undefined,
                      }}
                    >
                      <span className="text-lg font-bold w-6 text-center flex-shrink-0">{sym}</span>
                      <span className={`text-xs ${isActive ? '' : t.text3}`}>{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* CENTER — Tablero + navegación */}
            <div className="flex-1 flex flex-col items-center gap-4 min-w-0">
              {/* Board */}
              <div
                ref={drawBoardRef}
                style={{ position: 'relative', userSelect: 'none' }}
                onContextMenu={e => e.preventDefault()}
                onMouseDown={e => {
                  if (e.button !== 2 || !node || !drawBoardRef.current) return
                  e.preventDefault()
                  const rect = drawBoardRef.current.getBoundingClientRect()
                  const sq = getBoardSquare(e.clientX - rect.left, e.clientY - rect.top, 440, color)
                  if (sq) setDrawingArrow({ from: sq })
                }}
                onMouseUp={e => {
                  if (e.button !== 2 || !node || !drawBoardRef.current) return
                  e.preventDefault()
                  if (!drawingArrow) return
                  const rect = drawBoardRef.current.getBoundingClientRect()
                  const sq = getBoardSquare(e.clientX - rect.left, e.clientY - rect.top, 440, color)
                  if (!sq) { setDrawingArrow(null); return }
                  const existing = shapes[node.id] || []
                  if (drawingArrow.from === sq) {
                    // Clic derecho sin arrastrar = toggle highlight de casilla
                    const idx = existing.findIndex(s => s[0] === s[1] && s[0] === sq)
                    const updated = idx >= 0
                      ? existing.filter((_, i) => i !== idx)
                      : [...existing, [sq, sq, '#ffdd00'] as [string, string, string]]
                    setShapes(prev => ({ ...prev, [node.id]: updated }))
                    saveShapesToDb(node.id, updated)
                  } else {
                    // Arrastró = flecha
                    const key = `${drawingArrow.from}-${sq}`
                    const idx = existing.findIndex(s => s[0] !== s[1] && s[0] === drawingArrow.from && s[1] === sq)
                    const updated = idx >= 0
                      ? existing.filter((_, i) => i !== idx) // toggle off
                      : [...existing, [drawingArrow.from, sq, '#ff4444'] as [string, string, string]]
                    setShapes(prev => ({ ...prev, [node.id]: updated }))
                    saveShapesToDb(node.id, updated)
                  }
                  setDrawingArrow(null)
                }}
              >
                <Chessboard
                  id="practice-board"
                  boardWidth={440}
                  position={fen}
                  boardOrientation={color}
                  arePiecesDraggable={false}
                  customDarkSquareStyle={{ backgroundColor: '#b58863' }}
                  customLightSquareStyle={{ backgroundColor: '#f0d9b5' }}
                  animationDuration={200}
                  areArrowsAllowed={false}
                  customArrows={(node ? shapes[node.id] || [] : []).filter(s => s[0] !== s[1]) as Arrow[]}
                  customSquareStyles={Object.fromEntries(
                    (node ? shapes[node.id] || [] : [])
                      .filter(s => s[0] === s[1])
                      .map(s => [s[0], octagonHighlight(s[2])])
                  )}
                />
              </div>
              <div style={{ position: 'relative' }}>
                {/* Symbol badge overlay — sobre la pieza movida */}
                {ann.symbol && node && (() => {
                  // Extraer casilla destino del movimiento SAN
                  // SAN examples: e4, Nf3, Bxd5, O-O, O-O-O, exd5, Qh5+, Nf3#
                  const boardWidth = 440
                  const squareSize = boardWidth / 8
                  const files = ['a','b','c','d','e','f','g','h']
                  let destSquare: string | null = null
                  const san = node.move.replace(/[+#!?]/g, '')
                  if (san === 'O-O') destSquare = color === 'white' ? 'g1' : 'g8'
                  else if (san === 'O-O-O') destSquare = color === 'white' ? 'c1' : 'c8'
                  else {
                    const m = san.match(/([a-h][1-8])$/)
                    if (m) destSquare = m[1]
                  }
                  if (!destSquare) return null
                  const file = destSquare[0]
                  const rank = parseInt(destSquare[1])
                  let fileIdx = files.indexOf(file)
                  let rankIdx = 8 - rank
                  if (color === 'black') { fileIdx = 7 - fileIdx; rankIdx = 7 - rankIdx }
                  const left = fileIdx * squareSize + squareSize - 16
                  const top = rankIdx * squareSize + 2
                  return (
                    <div style={{
                      position: 'absolute',
                      left, top,
                      backgroundColor: SYMBOL_COLORS[ann.symbol] || accentColor, color: '#fff',
                      borderRadius: 99, width: 22, height: 22,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, boxShadow: '0 1px 4px rgba(0,0,0,0.5)',
                      pointerEvents: 'none', zIndex: 10,
                    }}>
                      {ann.symbol}
                    </div>
                  )
                })()}
              </div>

              {/* Move info */}
              <div className="flex items-center gap-2">
                {node && (
                  <span className={`text-sm font-mono font-bold px-3 py-1.5 rounded-lg ${t.bg2} ${t.border} border`}>
                    {node.color === 'white' ? `${node.moveNumber}. ` : `${node.moveNumber}... `}
                    {node.move}
                    {ann.symbol && <span className="ml-1.5 text-base font-bold" style={{ color: SYMBOL_COLORS[ann.symbol] || accentColor }}>{ann.symbol}</span>}
                  </span>
                )}
              </div>

              {/* Navigation */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setPracticeIdx(i => Math.max(0, i - 1))}
                  disabled={practiceIdx === 0}
                  className={`w-12 h-12 rounded-xl border ${t.border} flex items-center justify-center text-xl font-bold disabled:opacity-30 hover:scale-105 transition-all ${t.bg2} ${t.text2}`}
                >‹</button>
                <span className={`text-sm ${t.text3} w-24 text-center`}>
                  {practiceIdx + 1} / {practiceLine.length}
                </span>
                <button
                  onClick={() => setPracticeIdx(i => Math.min(practiceLine.length - 1, i + 1))}
                  disabled={practiceIdx >= practiceLine.length - 1}
                  className={`w-12 h-12 rounded-xl border ${t.border} flex items-center justify-center text-xl font-bold disabled:opacity-30 hover:scale-105 transition-all ${t.bg2} ${t.text2}`}
                >›</button>
              </div>
              <p className={`text-xs ${t.text3}`}>También puedes usar ← → del teclado</p>

              {/* Lichess button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={() => {
                    const fenUrl = (node ? node.fen : INITIAL_FEN).replace(/ /g, '_')
                    window.open(`https://lichess.org/analysis/${fenUrl}?color=${color}`, '_blank', 'noopener,noreferrer')
                    try {
                      const g = new Chess()
                      for (let i = 0; i <= practiceIdx && i < practiceLine.length; i++) g.move(practiceLine[i].move)
                      navigator.clipboard.writeText(g.pgn()).then(() => {
                        setPracticeCopied(true); setTimeout(() => setPracticeCopied(false), 2500)
                      }).catch(() => {})
                    } catch {}
                  }}
                  className="px-5 py-2.5 rounded-xl text-white text-sm font-bold transition-all hover:opacity-90 hover:scale-105"
                  style={{ backgroundColor: '#629924' }}
                >
                  ♞ Abrir en Lichess
                </button>
                {practiceCopied && <p className="text-xs font-semibold" style={{ color: '#629924' }}>✓ PGN copiado al portapapeles</p>}
              </div>
            </div>

            {/* RIGHT — Anotación de texto */}
            <div className={`w-64 flex-shrink-0 rounded-xl ${t.bg2} ${t.border} border overflow-hidden flex flex-col`}>
              <div className={`px-4 py-3 border-b ${t.border}`}>
                <p className={`text-xs uppercase tracking-widest ${t.text3} font-semibold`}>Ideas de la posición</p>
              </div>
              <textarea
                value={ann.text}
                onChange={e => saveText(e.target.value)}
                placeholder="Escribe tus ideas, planes, amenazas..."
                className={`flex-1 px-4 py-3 text-sm leading-relaxed resize-none focus:outline-none bg-transparent ${t.text2}`}
                style={{ fontFamily: 'inherit' }}
              />
              {/* Mini line navigator */}
              <div className={`border-t ${t.border} px-4 py-3`}>
                <p className={`text-xs uppercase tracking-widest ${t.text3} font-semibold mb-2`}>Línea</p>
                <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
                  {practiceLine.map((n, i) => {
                    const a = annotations[n.id]
                    return (
                      <button
                        key={n.id}
                        onClick={() => setPracticeIdx(i)}
                        className="px-2 py-1 rounded text-xs font-mono font-bold transition-all"
                        style={{
                          backgroundColor: i === practiceIdx ? accentColor : (dark ? '#1C1C28' : '#E2DBD0'),
                          color: i === practiceIdx ? '#000' : undefined,
                        }}
                      >
                        {n.color === 'white' ? `${n.moveNumber}.` : ''}{n.move}
                        {a?.symbol && <span className="ml-0.5">{a.symbol}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (screen === 'train') {
    const currentNode = trainLine[trainStep]
    const progress = trainLine.length > 0 ? (trainStep / trainLine.length) * 100 : 0

    if (trainDone) {
      return (
        <div className={`min-h-screen ${t.bg} flex items-center justify-center px-6`}>
          <div className={`w-full max-w-md text-center rounded-2xl ${t.bg2} ${t.border} border p-10`}>
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ backgroundColor: '#27ae60' }}>
              <CheckIcon />
            </span>
            <h2 className={`font-display text-3xl ${t.text} mb-2`}>Línea completada.</h2>
            <p className={`text-sm ${t.text3} mb-2`}>{trainLine.length} movimientos · {trainErrors} error{trainErrors !== 1 ? 'es' : ''}</p>
            <div className="flex gap-3 mt-8">
              <button
                onClick={() => { setTrainStep(0); setTrainGame(new Chess()); setTrainDone(false); setTrainErrors(0); setTrainHintSquare(null); setWaitingRival(false); setScreen('train') }}
                className="flex-1 py-3 rounded-xl font-bold text-sm text-white"
                style={{ backgroundColor: accentColor }}
              >
                Repetir
              </button>
              <button
                onClick={() => setScreen('opening')}
                className={`flex-1 py-3 rounded-xl font-bold text-sm ${t.bg3} ${t.border} border ${t.text}`}
              >
                Volver
              </button>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className={`min-h-screen ${t.bg} flex flex-col`}>
        {/* HUD */}
        <div className={`${t.bg2} ${t.border} border-b sticky top-0 z-40`}>
          <div className="max-w-5xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className={`text-xs uppercase tracking-widest ${t.text3} mb-0.5`}>{activeOpening?.name}</p>
                <p className={`text-lg font-bold ${t.text}`}>
                  {waitingRival ? 'Rival pensando...' : `Movimiento ${trainStep + 1} / ${trainLine.length}`}
                </p>
              </div>
              <div className="flex items-center gap-4">
                {trainErrors > 0 && (
                  <span className="text-sm px-3 py-1 rounded-full bg-red-500 bg-opacity-20 text-red-400 font-semibold">
                    {trainErrors} error{trainErrors !== 1 ? 'es' : ''}
                  </span>
                )}
                <button
                  onClick={() => setScreen('opening')}
                  className={`px-4 py-2 rounded-lg ${t.bg3} ${t.border} border text-sm font-semibold ${t.text3}`}
                >
                  Salir
                </button>
              </div>
            </div>
            <div className={`h-1 ${dark ? 'bg-[#1F1F2E]' : 'bg-[#E5DFD5]'} rounded-full overflow-hidden`}>
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, backgroundColor: accentColor }} />
            </div>
          </div>
        </div>

        {/* Board — directo con Chessboard, sin remount */}
        <div className="flex-1 flex items-center justify-center pt-8 px-6 pb-8">
          <div className="w-full max-w-[520px] flex flex-col items-center gap-4">
            {trainGame && (() => {
              const wrongFlashActive = false // handled via boxShadow state
              const hintStyles: Record<string, React.CSSProperties> = {}
              if (trainHintSquare) {
                hintStyles[trainHintSquare] = octagonHighlight(accentColor)
              }
              return (
                <div style={{ position: 'relative' }}>
                  <Chessboard
                    id="training-board"
                    boardWidth={460}
                    position={trainGame.fen()}
                    boardOrientation={color}
                    arePiecesDraggable={!waitingRival && !trainDone}
                    animationDuration={waitingRival ? 400 : 150}
                    customSquareStyles={{
                      ...hintStyles,
                      ...Object.fromEntries(
                        (currentNode ? shapes[currentNode.id] || [] : [])
                          .filter(s => s[0] === s[1])
                          .map(s => [s[0], octagonHighlight(s[2])])
                      )
                    }}
                    customArrows={(currentNode ? shapes[currentNode.id] || [] : []).filter(s => s[0] !== s[1]) as Arrow[]}
                    customBoardStyle={{
                      borderRadius: 8,
                      boxShadow: waitingRival ? 'none' : 'none',
                    }}
                    customDarkSquareStyle={{ backgroundColor: '#b58863' }}
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5' }}
                    onPieceDrop={(from, to) => {
                      if (waitingRival || trainDone || !currentNode) return false
                      const g = new Chess(trainGame.fen())
                      let expected: ReturnType<typeof g.move> | null = null
                      try { expected = g.move(currentNode.move) } catch { return false }
                      if (!expected) return false
                      if (expected.from === from && expected.to === to) {
                        handleTrainSolved()
                        return true
                      } else {
                        handleTrainError()
                        return false
                      }
                    }}
                  />
                  {waitingRival && (
                    <div style={{ position: 'absolute', inset: 0, borderRadius: 8, pointerEvents: 'none', backgroundColor: 'rgba(0,0,0,0.08)' }} />
                  )}
                  {/* Símbolo de anotación sobre la pieza movida en modo memoria */}
                  {(() => {
                    // Mostrar el símbolo del último movimiento hecho:
                    // - si estamos esperando rival: el movimiento que acabo de hacer (trainStep - 1 antes del avance) = trainStep actual antes de que el rival mueva
                    // - si el rival acaba de mover: trainStep apunta al siguiente mío, el último movido fue trainStep - 1
                    const lastMovedIdx = waitingRival ? trainStep : trainStep - 1
                    const prevNode = lastMovedIdx >= 0 ? trainLine[lastMovedIdx] : null
                    if (!prevNode) return null
                    const annSymbol = annotations[prevNode.id]?.symbol
                    if (!annSymbol) return null
                    const boardWidth = 460
                    const squareSize = boardWidth / 8
                    const files = ['a','b','c','d','e','f','g','h']
                    const san = prevNode.move.replace(/[+#!?★]/g, '')
                    let destSquare: string | null = null
                    if (san === 'O-O') destSquare = prevNode.color === 'white' ? 'g1' : 'g8'
                    else if (san === 'O-O-O') destSquare = prevNode.color === 'white' ? 'c1' : 'c8'
                    else { const m = san.match(/([a-h][1-8])$/); if (m) destSquare = m[1] }
                    if (!destSquare) return null
                    let fileIdx = files.indexOf(destSquare[0])
                    let rankIdx = 8 - parseInt(destSquare[1])
                    if (color === 'black') { fileIdx = 7 - fileIdx; rankIdx = 7 - rankIdx }
                    return (
                      <div style={{
                        position: 'absolute',
                        left: fileIdx * squareSize + squareSize - 16,
                        top: rankIdx * squareSize + 2,
                        backgroundColor: SYMBOL_COLORS[annSymbol] || accentColor,
                        color: '#fff',
                        borderRadius: 99, width: 22, height: 22,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 700, boxShadow: '0 1px 4px rgba(0,0,0,0.5)',
                        pointerEvents: 'none', zIndex: 10,
                      }}>
                        {annSymbol}
                      </div>
                    )
                  })()}
                </div>
              )
            })()}
            {/* Pista */}
            <div className="flex items-center gap-3">
              <button
                onClick={showTrainHint}
                disabled={waitingRival || trainDone}
                className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all disabled:opacity-40 hover:scale-105 ${t.bg3} ${t.border} ${t.text2}`}
              >
                Pista
              </button>
              {waitingRival && (
                <span className={`text-sm ${t.text3}`}>Rival jugando...</span>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── OPENING SCREEN (árbol) ────────────────────────────────────────────────────
  if (screen === 'opening' && activeOpening) {
    const selectedNode = activeOpening.nodes.find(n => n.id === selectedNodeId)
    const focusPathIds = focusNodeId != null
      ? new Set(getLineToNode(activeOpening.nodes, focusNodeId).map(n => n.id))
      : null

    return (
      <div className={`min-h-screen ${t.bg} flex flex-col`}>
        <Nav />

        <div className="max-w-7xl mx-auto w-full px-6 py-8 flex-1">
          {/* Header */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <button
                onClick={() => setScreen('repertoire')}
                className={`inline-flex shrink-0 items-center gap-2 text-sm font-medium transition-colors ${t.text3} ${t.hoverText} ${t.ring}`}
              >
                <ArrowLeftIcon />
                Repertorio
              </button>
              <span className={`h-4 w-px ${t.track}`} />
              <div className="min-w-0">
                {splitOpeningName(activeOpening.name).folder && (
                  <p className={`truncate font-mono text-[10px] ${t.text3}`}>{splitOpeningName(activeOpening.name).folder}</p>
                )}
                <h2 className={`truncate font-display text-3xl leading-tight ${t.text}`}>{splitOpeningName(activeOpening.name).title}</h2>
              </div>
              <span className={`shrink-0 rounded-full border ${t.border} ${t.bg3} px-2.5 py-1 font-mono text-[10px] ${t.text3}`}>
                {color === 'white' ? 'Blancas' : 'Negras'}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {selectedNodeId && (
                <>
                  <button onClick={() => startTraining(selectedNodeId)} className={ghostBtn}>
                    De memoria
                  </button>
                  <button onClick={() => startPractice(selectedNodeId)} className={primaryBtn}>
                    <PlayIcon />
                    Practicar
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Layout: trie (principal) + tablero derecha */}
          <div className="flex gap-4 h-[calc(100vh-260px)]">

            {/* Trie canvas — panel principal */}
            <div className={`flex-1 rounded-xl ${t.bg2} ${t.border} border overflow-hidden flex flex-col min-w-0`}>
              <div className={`px-5 py-3 border-b ${t.border} flex items-center justify-between flex-shrink-0`}>
                <div>
                  <p className={`text-xs uppercase tracking-widest ${t.text3} font-semibold`}>Árbol de variantes</p>
                  <p className={`text-xs ${t.text3} mt-0.5`}>{activeOpening.nodes.length} mov · arrastra para navegar · scroll para zoom</p>
                </div>
                <button
                  onClick={() => {
                    const game = new Chess()
                    if (selectedNodeId) {
                      const node = activeOpening.nodes.find(n => n.id === selectedNodeId)
                      if (node) { game.load(node.fen); setAddParentId(selectedNodeId) }
                      else setAddParentId(null)
                    } else setAddParentId(null)
                    setAddGame(game); setAddMoves([]); setAddingLines(true)
                  }}
                  className={primaryBtn}
                >
                  <PlusIcon />
                  Agregar línea
                </button>
              </div>
              <TrieCanvas
                roots={treeRoots}
                selectedId={selectedNodeId}
                onSelect={handleSelectNode}
                t={t}
                accentColor={accentColor}
                dark={dark}
                collapsed={collapsed}
                onToggleCollapse={toggleCollapse}
                onExpandAll={() => setCollapsed(new Set())}
                annotations={annotations}
                focusId={focusNodeId}
                pathOnlyIds={focusPathIds}
              />
            </div>

            {/* Panel derecho — tablero pequeño */}
            <div className="w-72 flex-shrink-0 flex flex-col gap-3">
              <div className={`rounded-xl ${t.bg2} ${t.border} border overflow-hidden`}>
                <StaticBoard fen={selectedFen} size={272} dark={dark} orientation={color} />
              </div>
              {selectedNode ? (
                <>
                  <div className={`rounded-xl ${t.bg2} ${t.border} border p-4`}>
                    <p className={`text-xs uppercase tracking-widest ${t.text3} mb-1`}>Seleccionado</p>
                    <p className={`text-base font-bold font-mono ${t.text}`}>{selectedNode.move}</p>
                    <p className={`text-xs ${t.text3} mt-0.5 mb-3`}>Mov. {selectedNode.moveNumber} · {selectedNode.color === 'white' ? 'Blancas' : 'Negras'}</p>
                    <div className="flex gap-2">
                      <button onClick={() => startTraining(selectedNode.id)} className={`${ghostBtn} flex-1`}>
                        De memoria
                      </button>
                      <button onClick={() => startPractice(selectedNode.id)} className={`${primaryBtn} flex-1`}>
                        <PlayIcon />
                        Practicar
                      </button>
                    </div>
                  </div>
                  {/* Cuadro de ideas / anotación */}
                  <div className={`rounded-xl ${t.bg2} ${t.border} border overflow-hidden`}>
                    <div className={`px-4 py-2.5 border-b ${t.border}`}>
                      <p className={`text-xs uppercase tracking-widest ${t.text3}`}>Ideas de la posición</p>
                    </div>
                    <textarea
                      value={annotations[selectedNode.id]?.text ?? ''}
                      onChange={e => {
                        const newText = e.target.value
                        setAnnotations(prev => ({ ...prev, [selectedNode.id]: { ...prev[selectedNode.id], symbol: prev[selectedNode.id]?.symbol ?? '', text: newText } }))
                        saveAnnotationToDb(selectedNode.id, newText, annotations[selectedNode.id]?.symbol ?? '')
                      }}
                      placeholder="Escribe tus ideas, planes y conceptos clave..."
                      rows={4}
                      className={`w-full px-4 py-3 text-sm leading-relaxed resize-none focus:outline-none ${t.text2} bg-transparent`}
                      style={{ fontFamily: 'inherit' }}
                    />
                  </div>
                </>
              ) : (
                <div className={`rounded-xl ${t.bg2} ${t.border} border p-4 text-center`}>
                  <p className={`text-xs ${t.text3}`}>Haz clic en un nodo del árbol para ver la posición</p>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Panel agregar líneas — tablero interactivo */}
        {addingLines && addGame && (
          <div className="fixed inset-0 z-50 flex" style={{ backgroundColor: 'rgba(0,0,0,0.75)' }}>
            <div className="m-auto flex gap-6 items-start max-w-5xl w-full px-4">

              {/* Tablero interactivo */}
              <div className={`rounded-2xl ${t.bg2} ${t.border} border overflow-hidden flex-shrink-0`}>
                <div className={`px-5 py-4 border-b ${t.border}`}>
                  <p className={`text-xs uppercase tracking-widest ${t.text3} font-semibold`}>Mueve las piezas para agregar jugadas</p>
                </div>
                <div className="p-4">
                  <Chessboard
                    id="add-lines-board"
                    boardWidth={420}
                    position={addGame.fen()}
                    boardOrientation={color}
                    arePiecesDraggable={true}
                    onPieceDrop={(from, to) => {
                      try {
                        const g = new Chess()
                        g.load(addGame.fen())
                        const result = g.move({ from, to, promotion: 'q' })
                        if (!result) return false
                        const tempId = `new_${Date.now()}_${Math.random()}`
                        const lastMove = addMoves[addMoves.length - 1]
                        const newNode: ImportNode = {
                          tempId,
                          parentTempId: lastMove ? lastMove.tempId : null,
                          move: result.san,
                          fen: g.fen(),
                          moveNumber: parseInt(addGame.fen().split(' ')[5]),
                          color: result.color === 'w' ? 'white' : 'black',
                          orderIndex: 0,
                        }
                        setAddMoves(prev => [...prev, newNode])
                        setAddGame(g)
                        return true
                      } catch { return false }
                    }}
                    customDarkSquareStyle={{ backgroundColor: '#b58863' }}
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5' }}
                  />
                </div>
              </div>

              {/* Panel derecho: movimientos + botones */}
              <div className={`rounded-2xl ${t.bg2} ${t.border} border flex flex-col flex-shrink-0 w-64`}>
                <div className={`px-5 py-4 border-b ${t.border}`}>
                  <p className={`text-xs uppercase tracking-widest ${t.text3} font-semibold`}>Línea</p>
                </div>

                <div className="p-4 flex-1 min-h-[80px]">
                  {addMoves.length === 0 ? (
                    <p className={`text-sm ${t.text3}`}>Mueve una pieza para empezar...</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {addMoves.map((m, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg text-sm font-mono font-bold"
                          style={{ backgroundColor: dark ? '#1C1C28' : '#E2DBD0', color: dark ? '#B8B5AC' : '#4A4640' }}
                        >
                          {m.color === 'white' ? `${m.moveNumber}.` : ''}{m.move}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`p-4 border-t ${t.border} flex flex-col gap-2`}>
                  {addMoves.length > 0 && (
                    <button
                      onClick={() => {
                        if (addMoves.length === 0) return
                        const prev = addMoves[addMoves.length - 2]
                        const fen = prev ? prev.fen : (addParentId
                          ? activeOpening?.nodes.find(n => n.id === addParentId)?.fen ?? INITIAL_FEN
                          : INITIAL_FEN)
                        const g = new Chess()
                        g.load(fen)
                        setAddGame(g)
                        setAddMoves(ms => ms.slice(0, -1))
                      }}
                      className={`w-full py-2.5 rounded-xl text-sm font-bold border ${t.border} ${t.text2} transition-all hover:${t.text}`}
                    >
                      ↩ Deshacer
                    </button>
                  )}
                  <button
                    onClick={saveAddedLines}
                    disabled={addMoves.length === 0 || loading}
                    className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 transition-all hover:opacity-90"
                    style={{ backgroundColor: accentColor }}
                  >
                    {loading ? 'Guardando...' : '✓ Guardar línea'}
                  </button>
                  <button
                    onClick={() => { setAddingLines(false); setAddMoves([]) }}
                    className={`w-full py-2.5 rounded-xl text-sm font-bold ${t.bg3} ${t.border} border ${t.text}`}
                  >
                    Cancelar
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    )
  }

  // ── REPERTOIRE SCREEN ─────────────────────────────────────────────────────────
  return (
    <div className={`flex min-h-screen flex-col ${t.bg} ${t.text} transition-colors duration-300`}>
      <Nav />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-6 py-14 md:py-20">
          <section>
            <p className={`font-mono text-[11px] ${t.text3}`}>Repertorio de aperturas</p>
            <h1 className={`mt-5 font-display text-6xl leading-[0.92] tracking-[-0.02em] sm:text-7xl md:text-8xl ${t.text}`}>
              Aperturas.
            </h1>
            <p className={`mt-7 max-w-2xl text-base leading-relaxed md:text-lg ${t.text2}`}>
              Organiza tu repertorio por carpetas, añade líneas jugando en el tablero o importa PGN.
            </p>

            <div className={`mt-8 inline-flex rounded-lg border ${t.border} ${t.bg2} p-1`} role="tablist" aria-label="Color del repertorio">
              {(['white', 'black'] as Color[]).map(c => (
                <button
                  key={c}
                  role="tab"
                  aria-selected={color === c}
                  onClick={() => setColor(c)}
                  className={`rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${t.ring} ${color === c ? `${t.accentBg} ${t.accentInk}` : `${t.text2} ${t.hoverText}`}`}
                >
                  {c === 'white' ? 'Blancas' : 'Negras'}
                </button>
              ))}
            </div>
          </section>

          <div className={`mt-12 flex flex-wrap items-center justify-between gap-4 border-b ${t.border} pb-3`}>
            <p className={`font-mono text-[11px] tabular-nums ${t.text3}`}>
              {openings.length} {openings.length === 1 ? 'apertura' : 'aperturas'} · {color === 'white' ? 'Blancas' : 'Negras'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setShowSearch(true)} className={ghostBtn}>
                <SearchIcon />
                Buscar posición
              </button>
              <button onClick={() => openCreateOpening(true)} className={ghostBtn}>
                <FolderIcon size={15} />
                Nueva carpeta
              </button>
              <button onClick={() => openCreateOpening(false)} className={primaryBtn}>
                <PlusIcon />
                Nueva apertura
              </button>
            </div>
          </div>

        {/* Lista de aperturas */}
        {loading ? (
          <div className={`mt-10 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
            <p className={`font-mono text-[11px] ${t.text3}`}>Cargando repertorio…</p>
          </div>
        ) : openings.length === 0 ? (
          <div className={`mt-10 rounded-xl border ${t.border} ${t.bg2} px-6 py-16 text-center`}>
            <p className={`font-display text-3xl ${t.text}`}>Aún no hay aperturas.</p>
            <p className={`mx-auto mt-3 max-w-md text-sm leading-relaxed ${t.text2}`}>
              Crea tu primera apertura vacía o impórtala desde un PGN. La carpeta es opcional.
            </p>
            <button onClick={() => openCreateOpening(false)} className={`${primaryBtn} mt-6`}>
              <PlusIcon />
              Nueva apertura
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {(() => {
              const folders = new Map<string, typeof openings>()
              const standalone: typeof openings = []
              for (const op of openings) {
                const { folder } = splitOpeningName(op.name)
                if (folder) {
                  if (!folders.has(folder)) folders.set(folder, [])
                  folders.get(folder)!.push(op)
                } else {
                  standalone.push(op)
                }
              }
              function OpeningRow({ op }: { op: typeof openings[0] }) {
                const { title: displayName } = splitOpeningName(op.name)
                return (
                  <div className={`flex items-center justify-between gap-4 px-5 py-3.5 transition-colors ${t.hoverBg}`}>
                    {renamingId === op.id ? (
                      <input autoFocus value={renameValue}
                        onChange={e => setRenameValue(e.target.value)}
                        onKeyDown={async e => {
                          if (e.key === 'Enter') { await renameOpening(op.id, renameValue); setRenamingId(null); await loadRepertoire(color) }
                          if (e.key === 'Escape') setRenamingId(null)
                        }}
                        className={`min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                      />
                    ) : (
                      <button onClick={() => loadOpening(op.id)} className={`group min-w-0 flex-1 text-left ${t.ring}`}>
                        <span className={`block truncate text-[15px] font-medium leading-snug ${t.text}`}>{displayName}</span>
                        <span className={`mt-0.5 block font-mono text-[10px] ${t.text3}`}>
                          Creada {new Date(op.createdAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </button>
                    )}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button onClick={() => { setRenamingId(op.id); setRenameValue(op.name) }}
                        className={ghostIconBtn} title="Renombrar" aria-label="Renombrar apertura"><PencilIcon /></button>
                      <button onClick={async () => { if (confirm(`¿Eliminar "${op.name}"?`)) { await deleteOpening(op.id); await loadRepertoire(color) } }}
                        className={dangerIconBtn} title="Eliminar" aria-label="Eliminar apertura"><TrashIcon /></button>
                      <button onClick={() => loadOpening(op.id)} className={`${primaryBtn} ml-1 px-4 py-2 text-xs`}>
                        Abrir
                        <ArrowRightIcon />
                      </button>
                    </div>
                  </div>
                )
              }
              return (
                <>
                  {[...folders.entries()].map(([folderName, items]) => {
                    const isOpen = expandedFolders.has(folderName)
                    return (
                      <div key={folderName} className={`overflow-hidden rounded-xl border ${t.border} ${t.bg2}`}>
                        {renamingFolder === folderName ? (
                          <div className="flex items-center gap-3 px-5 py-4">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${accentColor}14`, color: accentColor }}><FolderIcon open size={18} /></span>
                            <input
                              autoFocus
                              value={renameFolderValue}
                              onChange={e => setRenameFolderValue(e.target.value)}
                              onKeyDown={async e => {
                                if (e.key === 'Enter') await renameFolder(folderName, renameFolderValue, items)
                                if (e.key === 'Escape') setRenamingFolder(null)
                              }}
                              className={`min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                            />
                            <button onClick={() => renameFolder(folderName, renameFolderValue, items)} className={`${primaryBtn} px-4 py-2 text-xs`}>
                              Guardar
                            </button>
                            <button onClick={() => setRenamingFolder(null)} className={`${ghostBtn} px-4 py-2 text-xs`}>
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 px-5 py-4">
                            <button onClick={() => toggleFolder(folderName)} className={`flex min-w-0 flex-1 items-center gap-3 text-left ${t.ring}`}>
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${accentColor}14`, color: accentColor }}><FolderIcon open={isOpen} size={19} /></span>
                              <span className={`min-w-0 flex-1 truncate font-display text-xl leading-tight ${t.text}`}>{folderName}</span>
                              <span className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums" style={{ backgroundColor: `${accentColor}14`, color: accentColor }}>{items.length} {items.length === 1 ? 'apertura' : 'aperturas'}</span>
                              <span className={`shrink-0 transition-transform ${t.text3} ${isOpen ? 'rotate-180' : ''}`}><ChevronDownIcon /></span>
                            </button>
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                onClick={() => { setRenamingFolder(folderName); setRenameFolderValue(folderName) }}
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${t.border} ${t.bg3} ${t.text2} ${t.hoverText} ${t.ring}`}
                                title="Renombrar carpeta"
                                aria-label="Renombrar carpeta"
                              ><PencilIcon /></button>
                              <button
                                onClick={() => deleteFolder(folderName, items)}
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/5 text-red-400 transition-colors hover:bg-red-500/15 ${t.ring}`}
                                title="Eliminar carpeta y todo su contenido"
                                aria-label="Eliminar carpeta"
                              ><TrashIcon /></button>
                            </div>
                          </div>
                        )}
                        {isOpen && (
                          <div style={{ borderTop: `1px solid ${dark ? '#1E1E2C' : '#E7DFCE'}` }}>
                            <div>
                              {items.map((op, i) => (
                                <div key={op.id} style={i > 0 ? { borderTop: `1px solid ${dark ? '#1E1E2C' : '#E7DFCE'}` } : undefined}>
                                  <OpeningRow op={op} />
                                </div>
                              ))}
                            </div>
                            <div className={`border-t ${t.border} p-3`}>
                              <button
                                onClick={() => openCreateOpening(false, folderName)}
                                className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-2.5 text-xs font-medium transition-colors ${t.border} ${t.text3} ${t.hoverText} ${t.ring}`}
                              >
                                <PlusIcon />
                                Añadir apertura a «{folderName}»
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                  {standalone.length > 0 && (
                    <div className={`overflow-hidden rounded-xl border ${t.border} ${t.bg2}`}>
                      <div className={`flex items-center gap-3 border-b ${t.border} px-5 py-4`}>
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentColor }} />
                        <p className={`flex-1 font-display text-lg leading-tight ${t.text}`}>Sin carpeta</p>
                        <span className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums" style={{ backgroundColor: `${accentColor}14`, color: accentColor }}>
                          {standalone.length} {standalone.length === 1 ? 'apertura' : 'aperturas'}
                        </span>
                      </div>
                      <div>
                        {standalone.map((op, i) => (
                          <div key={op.id} style={i > 0 ? { borderTop: `1px solid ${dark ? '#1E1E2C' : '#E7DFCE'}` } : undefined}>
                            <OpeningRow op={op} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )
            })()}
          </div>
        )}
        </div>
      </main>

      {/* Modal importar PGN */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6">
          <div className={`max-h-full w-full max-w-2xl overflow-y-auto rounded-xl border ${t.border} ${t.bg2} ${t.text} p-6 md:p-8`}>
            <p className={`font-mono text-[10px] ${t.text3}`}>Repertorio · {color === 'white' ? 'Blancas' : 'Negras'}</p>
            <h3 className={`mt-2 font-display text-3xl leading-tight ${t.text}`}>
              {importFocusFolder ? 'Nueva carpeta y apertura.' : 'Nueva apertura.'}
            </h3>
            <p className={`mt-2 text-sm leading-relaxed ${t.text2}`}>
              {importFocusFolder
                ? 'Escribe la carpeta y el nombre de la primera apertura. La carpeta se crea con ella.'
                : 'La carpeta es opcional: déjala en blanco para crearla sin carpeta.'}
            </p>

            {/* Tabs: Manual / PGN */}
            <div className={`mt-6 inline-flex w-full rounded-lg border ${t.border} ${t.bg} p-1 sm:w-auto`} role="tablist" aria-label="Modo de creación">
              {(['manual', 'pgn'] as const).map(m => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={importMode === m}
                  onClick={() => setImportMode(m)}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors sm:flex-none ${t.ring} ${importMode === m ? `${t.accentBg} ${t.accentInk}` : `${t.text2} ${t.hoverText}`}`}
                >
                  {m === 'manual' ? <PencilIcon /> : <FolderIcon size={15} />}
                  {m === 'manual' ? 'Crear manualmente' : 'Importar PGN'}
                </button>
              ))}
            </div>

            {multiEvents.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className={`text-sm font-bold ${t.text}`}>
                    Se detectaron <span style={{ color: accentColor }}>{multiEvents.length} capítulos</span>. Edita los nombres:
                  </p>
                  <button onClick={() => setMultiEvents([])} className={`text-xs ${t.text3} underline`}>← Atrás</button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {multiEvents.map((ev, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className={`text-xs ${t.text3} w-5 text-right flex-shrink-0`}>{i + 1}.</span>
                      <input type="text" value={ev.name}
                        onChange={e => setMultiEvents(prev => prev.map((x, j) => j === i ? { ...x, name: e.target.value } : x))}
                        className={`flex-1 px-3 py-2 rounded-lg border text-sm font-semibold ${t.inputBg} ${t.border} focus:outline-none`}
                      />
                    </div>
                  ))}
                </div>
                <p className={`text-xs leading-relaxed ${t.text3}`}>
                  Si rellenaste el campo Carpeta arriba, se aplicará a todos los capítulos. No necesitas escribir la barra aquí.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <datalist id="opening-folders">
                  {existingFolders.map(folder => <option key={folder} value={folder} />)}
                </datalist>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="opening-folder" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Carpeta <span className={t.text3}>(opcional)</span></label>
                    <input
                      id="opening-folder"
                      autoFocus={importFocusFolder}
                      type="text"
                      value={importFolder}
                      onChange={e => setImportFolder(e.target.value)}
                      placeholder="ej. Londres"
                      list="opening-folders"
                      autoComplete="off"
                      className={`w-full rounded-lg border px-4 py-3 text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                    />
                    <p className={`mt-2 text-xs leading-relaxed ${t.text3}`}>Nueva o existente. Sin espacios especiales.</p>
                  </div>
                  <div>
                    <label htmlFor="opening-title" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Nombre de la apertura</label>
                    <input
                      id="opening-title"
                      autoFocus={!importFocusFolder}
                      type="text"
                      value={importTitle}
                      onChange={e => setImportTitle(e.target.value)}
                      placeholder="ej. Sistema clásico"
                      autoComplete="off"
                      className={`w-full rounded-lg border px-4 py-3 text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                    />
                    <p className={`mt-2 text-xs leading-relaxed ${t.text3}`}>Solo el nombre, sin la carpeta.</p>
                  </div>
                </div>
                {resolveOpeningName(importFolder, importTitle).title && (
                  <p className={`rounded-lg border ${t.border} ${t.bg3} px-4 py-3 font-mono text-xs ${t.text3}`}>
                    Se creará como: <span className={t.text}>{resolveOpeningName(importFolder, importTitle).full}</span>
                  </p>
                )}
                <p className={`text-xs leading-relaxed ${t.text3}`}>
                  Atajo: también aceptamos <code className="font-mono">Carpeta/Apertura</code>, <code className="font-mono">Carpeta /Apertura</code> o <code className="font-mono">Carpeta/ Apertura</code> escritos en el campo Nombre.
                </p>
                {importMode === 'manual' ? (
                  <div className={`rounded-lg border ${t.border} ${t.bg3} px-5 py-4`}>
                    <p className={`text-sm ${t.text2} leading-relaxed`}>Se creará una apertura vacía. Podrás añadir jugadas directamente desde el tablero interactivo.</p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label htmlFor="opening-pgn" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Pegar PGN</label>
                      <textarea id="opening-pgn" value={importPgn} onChange={e => setImportPgn(e.target.value)}
                        placeholder="1.d4 d5 2.Bf4 Nf6 3.e3 e6 (3...c5 4.c3) *"
                        rows={6} className={`w-full resize-none rounded-lg border px-4 py-3 font-mono text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                      />
                    </div>
                    <div>
                      <label className={`mb-2 block font-mono text-[10px] ${t.text3}`}>O cargar archivo .pgn</label>
                      <input ref={fileInputRef} type="file" accept=".pgn,text/plain" className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          const reader = new FileReader()
                          reader.onload = ev => { setImportPgn(ev.target?.result as string ?? ''); if (!importTitle.trim()) setImportTitle(file.name.replace(/\.pgn$/i, '')) }
                          reader.readAsText(file); e.target.value = ''
                        }}
                      />
                      <button onClick={() => fileInputRef.current?.click()}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-3 text-sm font-medium transition-colors ${t.border} ${t.text3} ${t.hoverText} ${t.ring}`}>
                        <FolderIcon size={16} />
                        Seleccionar archivo .pgn
                      </button>
                      {importPgn && <p className={`mt-2 font-mono text-[11px] ${t.accentText}`}>PGN cargado ({importPgn.length} caracteres)</p>}
                    </div>
                  </>
                )}
              </div>
            )}

            {importError && (
              <div className="mt-4 px-4 py-3 rounded-xl border text-sm font-semibold" style={{ backgroundColor: 'rgba(231,76,60,0.08)', borderColor: 'rgba(231,76,60,0.3)', color: '#E74C3C' }}>
                {importError}
              </div>
            )}

            <div className={`mt-6 flex flex-col gap-3 border-t ${t.border} pt-6 sm:flex-row`}>
              <button
                onClick={importMode === 'manual' ? async () => {
                  const resolved = resolveOpeningName(importFolder, importTitle)
                  if (!resolved.title) { setImportError('Escribe el nombre de la apertura'); return }
                  setImporting(true); setImportError(null)
                  try {
                    const result = await createOpening({ color, name: resolved.full, nodes: [] })
                    resetImportForm(); setShowImport(false)
                    if (resolved.folder) setExpandedFolders(prev => new Set(prev).add(resolved.folder))
                    await loadRepertoire(color)
                    await loadOpening(result.openingId)
                    const game = new Chess()
                    setAddParentId(null); setAddGame(game); setAddMoves([]); setAddingLines(true)
                  } catch (e: unknown) { setImportError((e as Error).message) }
                  finally { setImporting(false) }
                } : handleImport}
                disabled={importing}
                className={`${primaryBtn} w-full sm:flex-1`}
              >
                {importing ? 'Guardando…' : importMode === 'manual' ? 'Crear apertura' : multiEvents.length > 0 ? `Importar ${multiEvents.length} aperturas` : 'Importar'}
              </button>
              <button
                onClick={() => { setShowImport(false); resetImportForm() }}
                className={`${ghostBtn} w-full sm:flex-1`}
              >Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {showSearch && (
        <PositionSearch
          color={color}
          openings={openings}
          existingFolders={existingFolders}
          dark={dark}
          t={t}
          accentColor={accentColor}
          onClose={() => setShowSearch(false)}
          onOpenMatch={async (match) => {
            setShowSearch(false)
            const tree = await loadOpening(match.openingId)
            if (tree) {
              const ancestors = getLineToNode(tree.nodes, match.nodeId).slice(0, -1)
              const ancestorIds = new Set(ancestors.map(n => n.id))
              const branchIds: number[] = []
              function collectBranches(nodes: TreeNode[]) {
                for (const n of nodes) {
                  if (n.children.length > 0) branchIds.push(n.id)
                  collectBranches(n.children)
                }
              }
              collectBranches(buildTree(tree.nodes))
              setCollapsed(new Set(branchIds.filter(id => !ancestorIds.has(id))))
            }
            setSelectedNodeId(match.nodeId)
            setSelectedFen(match.fen)
            setFocusNodeId(match.nodeId)
          }}
        />
      )}

      <SiteFooter />
    </div>
  )
}

// ─── POSITION SEARCH ──────────────────────────────────────────────────────────

type BoardSquare = string | null

function fenToBoard(fen: string): BoardSquare[][] {
  const placement = fen.split(' ')[0] || ''
  const rows = placement.split('/')
  const board: BoardSquare[][] = []
  for (let r = 0; r < 8; r++) {
    const row: BoardSquare[] = []
    const rankStr = rows[r] || ''
    for (const ch of rankStr) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < Number(ch); i++) row.push(null)
      } else {
        row.push(`${ch === ch.toUpperCase() ? 'w' : 'b'}${ch.toUpperCase()}`)
      }
    }
    while (row.length < 8) row.push(null)
    board.push(row.slice(0, 8))
  }
  return board
}

function boardToPlacement(board: BoardSquare[][]): string {
  return board.map(row => {
    let out = ''
    let empty = 0
    for (const sq of row) {
      if (!sq) { empty++; continue }
      if (empty) { out += String(empty); empty = 0 }
      const type = sq[1]
      out += sq[0] === 'w' ? type : type.toLowerCase()
    }
    if (empty) out += String(empty)
    return out
  }).join('/')
}

function placementOfFen(fen: string): string {
  return fen.split(' ')[0] || ''
}

function squareToCoords(square: string): { row: number; col: number } | null {
  const col = 'abcdefgh'.indexOf(square[0])
  const rank = Number(square[1])
  if (col < 0 || !rank) return null
  return { row: 8 - rank, col }
}

function formatNodeLine(nodes: OpeningNode[]): string {
  const parts: string[] = []
  nodes.forEach((n, i) => {
    if (n.color === 'white') parts.push(`${n.moveNumber}. ${n.move}`)
    else if (i === 0 || nodes[i - 1].color === 'black') parts.push(`${n.moveNumber}… ${n.move}`)
    else parts.push(n.move)
  })
  return parts.join(' ')
}

interface SearchMatch {
  openingId: number
  openingName: string
  folder: string | null
  title: string
  nodeId: number
  fen: string
  moveNumber: number
  move: string
  line: string
}

type SearchScope = 'all' | 'folder' | 'opening'
type SearchTool = 'move' | 'erase' | BoardSquare

function PositionSearch({ color, openings, existingFolders, dark, t, accentColor, onClose, onOpenMatch }: {
  color: Color
  openings: Opening[]
  existingFolders: string[]
  dark: boolean
  t: Record<string, string>
  accentColor: string
  onClose: () => void
  onOpenMatch: (match: SearchMatch) => void
}) {
  const [board, setBoard] = useState<BoardSquare[][]>(() => fenToBoard(INITIAL_FEN))
  const [tool, setTool] = useState<SearchTool>('move')
  const [turn, setTurn] = useState<'white' | 'black'>(color)
  const [view, setView] = useState<'white' | 'black'>('white')
  const [scope, setScope] = useState<SearchScope>('all')
  const [folder, setFolder] = useState('')
  const [openingId, setOpeningId] = useState('')
  const [boardSize, setBoardSize] = useState(440)
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(0)
  const [totalCandidates, setTotalCandidates] = useState(0)
  const [matches, setMatches] = useState<SearchMatch[] | null>(null)
  const [searchError, setSearchError] = useState<string | null>(null)
  const treeCacheRef = useRef(new Map<number, OpeningTree>())

  useEffect(() => {
    const update = () => setBoardSize(Math.max(260, Math.min(440, window.innerWidth - 96)))
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  const placement = boardToPlacement(board)
  const fen = `${placement} ${turn === 'white' ? 'w' : 'b'} - - 0 1`
  const candidates = scope === 'opening'
    ? openings.filter(op => String(op.id) === openingId)
    : scope === 'folder'
      ? openings.filter(op => splitOpeningName(op.name).folder === folder)
      : openings

  function setSquare(square: string, value: BoardSquare) {
    const coords = squareToCoords(square)
    if (!coords) return
    setBoard(prev => prev.map((row, r) => r === coords.row
      ? row.map((sq, c) => c === coords.col ? value : sq)
      : row))
  }

  function handleSquareClick(square: string) {
    if (tool === 'move') return
    setSquare(square, tool === 'erase' ? null : tool)
  }

  function handleDrop(sourceSquare: string, targetSquare: string): boolean {
    if (tool !== 'move') return false
    const from = squareToCoords(sourceSquare)
    const to = squareToCoords(targetSquare)
    if (!from || !to) return false
    setBoard(prev => {
      const piece = prev[from.row][from.col]
      if (!piece) return prev
      return prev.map((row, r) => row.map((sq, c) => {
        if (r === from.row && c === from.col) return null
        if (r === to.row && c === to.col) return piece
        return sq
      }))
    })
    return true
  }

  async function runSearch() {
    if (scope === 'folder' && !folder) { setSearchError('Elige una carpeta'); return }
    if (scope === 'opening' && !openingId) { setSearchError('Elige una apertura'); return }
    setSearching(true)
    setSearchError(null)
    setMatches(null)
    setSearched(0)
    setTotalCandidates(candidates.length)
    const found: SearchMatch[] = []
    try {
      for (let i = 0; i < candidates.length; i++) {
        const op = candidates[i]
        let tree = treeCacheRef.current.get(op.id)
        if (!tree) {
          tree = await fetchOpeningTree(op.id)
          treeCacheRef.current.set(op.id, tree)
        }
        const { folder: opFolder, title: opTitle } = splitOpeningName(op.name)
        for (const node of tree.nodes) {
          if (placementOfFen(node.fen) === placement) {
            found.push({
              openingId: op.id,
              openingName: op.name,
              folder: opFolder,
              title: opTitle,
              nodeId: node.id,
              fen: node.fen,
              moveNumber: node.moveNumber,
              move: node.move,
              line: formatNodeLine(getLineToNode(tree.nodes, node.id)),
            })
          }
        }
        setSearched(i + 1)
      }
      setMatches(found)
    } catch {
      setSearchError('No se pudieron cargar las variantes para buscar. Inténtalo de nuevo.')
    } finally {
      setSearching(false)
    }
  }

  const palette: { code: string; label: string }[] = [
    ...['K', 'Q', 'R', 'B', 'N', 'P'].map(p => ({ code: `w${p}`, label: `Blanca ${p}` })),
    ...['K', 'Q', 'R', 'B', 'N', 'P'].map(p => ({ code: `b${p}`, label: `Negra ${p}` })),
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6" role="dialog" aria-modal="true" aria-label="Buscar posición en el repertorio">
      <div className={`max-h-full w-full max-w-5xl overflow-y-auto rounded-xl border ${t.border} ${t.bg2} ${t.text} p-6 md:p-8`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={`font-mono text-[10px] ${t.text3}`}>Buscador · {color === 'white' ? 'Blancas' : 'Negras'}</p>
            <h3 className={`mt-2 font-display text-3xl leading-tight ${t.text}`}>Buscar una posición.</h3>
            <p className={`mt-2 max-w-xl text-sm leading-relaxed ${t.text2}`}>
              Coloca la posición en el tablero y te digo si está en tus variantes y dónde.
            </p>
          </div>
          <button onClick={onClose} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${t.border} ${t.text3} ${t.hoverText} ${t.ring}`} aria-label="Cerrar buscador">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
          <div>
            <div className="board-shadow overflow-hidden rounded-sm">
              <Chessboard
                id="position-search-board"
                boardWidth={boardSize}
                position={fen}
                boardOrientation={view}
                arePiecesDraggable={tool === 'move'}
                onPieceDrop={handleDrop}
                onSquareClick={handleSquareClick}
                customDarkSquareStyle={{ backgroundColor: '#b58863' }}
                customLightSquareStyle={{ backgroundColor: '#f0d9b5' }}
                customBoardStyle={{ borderRadius: '2px', maxWidth: '100%' }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button onClick={() => setTool('move')} className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${t.ring} ${tool === 'move' ? `${t.accentBg} ${t.accentInk} border-transparent` : `${t.border} ${t.text2} ${t.hoverText}`}`}>
                Mover
              </button>
              <button onClick={() => setTool('erase')} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${t.ring} ${tool === 'erase' ? `${t.accentBg} ${t.accentInk} border-transparent` : `${t.border} ${t.text2} ${t.hoverText}`}`}>
                <TrashIcon /> Borrar
              </button>
              <button onClick={() => setBoard(fenToBoard(INITIAL_FEN))} className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${t.border} ${t.text2} ${t.hoverText} ${t.ring}`}>
                Inicial
              </button>
              <button onClick={() => setBoard(Array.from({ length: 8 }, () => Array(8).fill(null)))} className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${t.border} ${t.text2} ${t.hoverText} ${t.ring}`}>
                Vaciar
              </button>
              <span className="mx-1 hidden h-4 w-px sm:block" style={{ backgroundColor: dark ? '#252535' : '#D4CABF' }} />
              <span className={`font-mono text-[10px] ${t.text3}`}>Turno</span>
              {(['white', 'black'] as const).map(c => (
                <button key={c} onClick={() => setTurn(c)} className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${t.ring} ${turn === c ? `${t.accentBg} ${t.accentInk} border-transparent` : `${t.border} ${t.text2} ${t.hoverText}`}`}>
                  {c === 'white' ? 'Blancas' : 'Negras'}
                </button>
              ))}
              <span className="mx-1 hidden h-4 w-px sm:block" style={{ backgroundColor: dark ? '#252535' : '#D4CABF' }} />
              <span className={`font-mono text-[10px] ${t.text3}`}>Vista</span>
              {(['white', 'black'] as const).map(c => (
                <button key={c} onClick={() => setView(c)} aria-pressed={view === c} className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${t.ring} ${view === c ? `${t.accentBg} ${t.accentInk} border-transparent` : `${t.border} ${t.text2} ${t.hoverText}`}`}>
                  {c === 'white' ? 'Blancas' : 'Negras'}
                </button>
              ))}
            </div>

            <div className={`mt-4 rounded-lg border ${t.border} ${t.bg3} p-3`}>
              <p className={`font-mono text-[10px] ${t.text3}`}>Piezas · elige una y haz clic en una casilla</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {palette.map(piece => (
                  <button
                    key={piece.code}
                    type="button"
                    onClick={() => setTool(prev => prev === piece.code ? 'move' : piece.code)}
                    aria-label={`Colocar ${piece.label}`}
                    aria-pressed={tool === piece.code}
                    className={`h-9 w-9 rounded-lg border p-1 transition-colors ${t.ring} ${tool === piece.code ? 'border-transparent' : `${t.border} ${t.hoverBg}`}`}
                    style={tool === piece.code ? { backgroundColor: accentColor } : undefined}
                  >
                    <img src={`/pieces/${piece.code}.svg`} alt="" className="pointer-events-none h-full w-full" draggable={false} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <p className={`font-mono text-[10px] ${t.text3}`}>Dónde buscar</p>
            <div className={`mt-3 inline-flex w-full rounded-lg border ${t.border} ${t.bg} p-1 sm:w-auto`} role="tablist" aria-label="Ámbito de búsqueda">
              {([
                { id: 'all', label: 'Todo el repertorio' },
                { id: 'folder', label: 'Una carpeta' },
                { id: 'opening', label: 'Una apertura' },
              ] as { id: SearchScope; label: string }[]).map(option => (
                <button
                  key={option.id}
                  role="tab"
                  aria-selected={scope === option.id}
                  onClick={() => { setScope(option.id); setMatches(null); setSearchError(null) }}
                  className={`flex-1 rounded-md px-3 py-2.5 text-xs font-medium transition-colors sm:flex-none ${t.ring} ${scope === option.id ? `${t.accentBg} ${t.accentInk}` : `${t.text2} ${t.hoverText}`}`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {scope === 'folder' && (
              <div className="mt-4">
                <label htmlFor="search-folder" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Carpeta</label>
                <select
                  id="search-folder"
                  value={folder}
                  onChange={e => setFolder(e.target.value)}
                  style={{ colorScheme: dark ? 'dark' : 'light' }}
                  className={`w-full rounded-lg border px-4 py-3 text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                >
                  <option value="">Elige una carpeta…</option>
                  {existingFolders.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            )}

            {scope === 'opening' && (
              <div className="mt-4">
                <label htmlFor="search-opening" className={`mb-2 block font-mono text-[10px] ${t.text3}`}>Apertura</label>
                <select
                  id="search-opening"
                  value={openingId}
                  onChange={e => setOpeningId(e.target.value)}
                  style={{ colorScheme: dark ? 'dark' : 'light' }}
                  className={`w-full rounded-lg border px-4 py-3 text-sm focus:outline-none ${t.inputBg} ${t.ring}`}
                >
                  <option value="">Elige una apertura…</option>
                  {openings.map(op => <option key={op.id} value={op.id}>{op.name}</option>)}
                </select>
              </div>
            )}

            <p className={`mt-3 font-mono text-[10px] tabular-nums ${t.text3}`}>
              {searching
                ? `Buscando en ${searched}/${totalCandidates} aperturas…`
                : `${candidates.length} ${candidates.length === 1 ? 'apertura a revisar' : 'aperturas a revisar'}`}
            </p>

            <button
              onClick={runSearch}
              disabled={searching || candidates.length === 0}
              className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-opacity disabled:opacity-50 ${t.ring}`}
              style={{ backgroundColor: accentColor, color: dark ? '#0A0A0F' : '#F5F0E8' }}
            >
              <SearchIcon />
              {searching ? 'Buscando…' : 'Buscar esta posición'}
            </button>

            {searchError && (
              <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-400" role="alert">
                {searchError}
              </div>
            )}

            {matches !== null && !searching && (
              <div className="mt-6">
                {matches.length > 0 ? (
                  <>
                    <p className={`font-display text-2xl ${t.text}`}>
                      Está en tus variantes <span style={{ color: accentColor }}>({matches.length})</span>
                    </p>
                    <div className={`mt-4 overflow-hidden rounded-xl border ${t.border} ${t.bg}`}>
                      {matches.map((match, i) => (
                        <button
                          key={`${match.openingId}-${match.nodeId}`}
                          onClick={() => onOpenMatch(match)}
                          className={`flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors ${t.ring} ${t.hoverBg} ${i < matches.length - 1 ? `border-b ${t.border}` : ''}`}
                        >
                          <span className="min-w-0">
                            {match.folder && <span className={`block font-mono text-[10px] ${t.text3}`}>{match.folder}</span>}
                            <span className={`block truncate font-display text-xl leading-tight ${t.text}`}>{match.title}</span>
                            <span className={`mt-1 block truncate font-mono text-[11px] ${t.text2}`}>{match.line}</span>
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px]" style={{ color: accentColor }}>
                            Ir <ArrowRightIcon />
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className={`rounded-xl border ${t.border} ${t.bg} px-5 py-6`}>
                    <p className={`font-display text-2xl ${t.text}`}>No está en tus variantes.</p>
                    <p className={`mt-2 text-sm leading-relaxed ${t.text2}`}>
                      Revisa la colocación de las piezas o amplía el ámbito de búsqueda e inténtalo de nuevo.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── STATIC BOARD ─────────────────────────────────────────────────────────────

function StaticBoard({ fen, size, dark, orientation = 'white' }: { fen: string; size: number; dark: boolean; orientation?: 'white' | 'black' }) {
  const squareSize = size / 8
  const game = new Chess()
  try { game.load(fen) } catch {}
  let board = game.board()
  if (orientation === 'black') {
    board = [...board].reverse().map(row => [...row].reverse())
  }

  const pieceImages: Record<string, string> = {
    wK: '/pieces/wK.svg', wQ: '/pieces/wQ.svg', wR: '/pieces/wR.svg',
    wB: '/pieces/wB.svg', wN: '/pieces/wN.svg', wP: '/pieces/wP.svg',
    bK: '/pieces/bK.svg', bQ: '/pieces/bQ.svg', bR: '/pieces/bR.svg',
    bB: '/pieces/bB.svg', bN: '/pieces/bN.svg', bP: '/pieces/bP.svg',
  }

  return (
    <div style={{ width: size, height: size, display: 'grid', gridTemplateColumns: `repeat(8, ${squareSize}px)`, borderRadius: 8, overflow: 'hidden' }}>
      {board.map((row, rankIdx) =>
        row.map((square, fileIdx) => {
          const isDark = (rankIdx + fileIdx) % 2 === 1
          const key = square ? `${square.color}${square.type.toUpperCase()}` : null
          return (
            <div
              key={`${rankIdx}-${fileIdx}`}
              style={{ width: squareSize, height: squareSize, backgroundColor: isDark ? '#b58863' : '#f0d9b5', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {key && (
                <img src={pieceImages[key]} alt={key} style={{ width: squareSize * 0.85, height: squareSize * 0.85 }} />
              )}
            </div>
          )
        })
      )}
    </div>
  )
}
