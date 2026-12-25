import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Background, Controls, Handle, MarkerType, MiniMap, Position, ReactFlow, useReactFlow, ReactFlowProvider, type Edge, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowLeft, LocateFixed, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { Poster } from '../components/AnimeCard';

type Rel = 'MAIN' | 'SEQUEL' | 'PREQUEL' | 'MOVIE' | 'SPIN_OFF' | 'OVA_SPECIAL' | 'ALTERNATIVE';
type Order = 'release' | 'chronological' | 'recommended';
interface Entry { malId: number; pageId: number | null; title: string; image: string | null; year: number | null; mediaType: string | null; relationship: Rel; order: Record<Order, number>; note: string | null; metadataSource: string }
interface Resp {
  franchise: { slug: string; name: string; description: string | null }; entries: Entry[];
  edges: Array<{ from: number; to: number; type: Rel; explanation: string | null }>;
  orderNotes: Record<Order, string> | null; dataNote: string;
}

// Each relationship has a distinct colour AND a text label + dash pattern, so meaning never relies on colour alone.
const REL: Record<Rel, { label: string; color: string; dash?: string }> = {
  MAIN: { label: 'Main series', color: '#e05252' },
  SEQUEL: { label: 'Sequel', color: '#e8b04a' },
  PREQUEL: { label: 'Prequel', color: '#d98ad9' },
  MOVIE: { label: 'Movie', color: '#5cb3ff', dash: '6 4' },
  SPIN_OFF: { label: 'Spin-off', color: '#4cc38a', dash: '2 4' },
  OVA_SPECIAL: { label: 'OVA / special', color: '#b39ddb', dash: '8 3 2 3' },
  ALTERNATIVE: { label: 'Alternative version', color: '#9aa7b5', dash: '10 5' },
};
const ORDER_LABEL: Record<Order, string> = { release: 'Release order', chronological: 'Chronological', recommended: 'Recommended' };

interface NodeData extends Record<string, unknown> { entry: Entry; step: number; dim: boolean; selected: boolean }

function AnimeNode({ data }: NodeProps<Node<NodeData>>) {
  const { entry: e, step, dim, selected } = data;
  const r = REL[e.relationship];
  return (
    <div className={`w-52 overflow-hidden rounded-xl border-2 bg-surface shadow-lg transition ${dim ? 'opacity-30' : ''} ${selected ? 'scale-105' : 'hover:scale-[1.03]'}`} style={{ borderColor: selected ? 'var(--brand-light)' : r.color }}>
      <Handle type="target" position={Position.Left} className="!bg-muted" />
      <div className="flex gap-2 p-2">
        <div className="w-14 shrink-0 overflow-hidden rounded aspect-[2/3]"><Poster src={e.image} title={e.title} className="size-full" /></div>
        <div className="min-w-0">
          <p className="text-[10px] font-bold" style={{ color: r.color }}>#{step} · {r.label}</p>
          <p className="line-clamp-3 text-xs font-semibold leading-tight">{e.title}</p>
          <p className="mt-1 text-[10px] text-muted">{[e.mediaType?.toUpperCase().replace('_', ' '), e.year].filter(Boolean).join(' · ') || 'Details unavailable'}</p>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-muted" />
    </div>
  );
}
const nodeTypes = { anime: AnimeNode };

function Map({ data }: { data: Resp }) {
  const nav = useNavigate();
  const flow = useReactFlow();
  const [order, setOrder] = useState<Order>('release');
  const [selected, setSelected] = useState<number | null>(null);
  const [find, setFind] = useState('');
  const term = find.trim().toLowerCase();

  const sorted = useMemo(() => [...data.entries].sort((a, b) => a.order[order] - b.order[order]), [data.entries, order]);
  const matches = (e: Entry) => !term || e.title.toLowerCase().includes(term);

  // Layout: entries flow left-to-right in the chosen order, alternating rows so edges stay legible.
  const nodes: Node<NodeData>[] = sorted.map((e, i) => ({
    id: String(e.malId), type: 'anime', position: { x: i * 270, y: (i % 2) * 150 },
    data: { entry: e, step: i + 1, dim: !matches(e), selected: selected === e.malId },
  }));
  const edges: Edge[] = data.edges.map((ed) => ({
    id: `${ed.from}-${ed.to}`, source: String(ed.from), target: String(ed.to), label: REL[ed.type].label, animated: false,
    markerEnd: { type: MarkerType.ArrowClosed, color: REL[ed.type].color },
    style: { stroke: REL[ed.type].color, strokeWidth: selected && (selected === ed.from || selected === ed.to) ? 4 : 2, strokeDasharray: REL[ed.type].dash, opacity: selected && selected !== ed.from && selected !== ed.to ? 0.25 : 1 },
    labelStyle: { fontSize: 10, fill: 'var(--text-2)' }, labelBgStyle: { fill: 'var(--surface)' },
  }));

  const current = data.entries.find((e) => e.malId === selected);
  const edgeInfo = data.edges.filter((e) => e.from === selected || e.to === selected);
  const titleOf = (id: number) => data.entries.find((e) => e.malId === id)?.title ?? String(id);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <div role="radiogroup" aria-label="Viewing order" className="flex flex-wrap gap-2">
            {(Object.keys(ORDER_LABEL) as Order[]).map((o) => <button key={o} role="radio" aria-checked={order === o} className={`btn !min-h-11 text-sm ${order === o ? 'btn-primary' : ''}`} onClick={() => setOrder(o)}>{ORDER_LABEL[o]}</button>)}
          </div>
          <div className="field w-64"><label htmlFor="fs" className="sr-only">Search within franchise</label>
            <div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden /><input id="fs" type="search" className="!pl-9" placeholder="Search this franchise" value={find} onChange={(e) => setFind(e.target.value)} /></div></div>
          <button className="btn" onClick={() => flow.fitView({ duration: 400, padding: 0.2 })}><LocateFixed size={16} aria-hidden /> Reset view</button>
        </div>
        {data.orderNotes && <p className="mb-3 rounded-lg bg-surface-2 p-3 text-sm" role="note"><strong>{ORDER_LABEL[order]}:</strong> {data.orderNotes[order]}</p>}

        {/* Desktop/tablet: interactive map (drag to pan, scroll/pinch to zoom). */}
        <div className="hidden h-[520px] overflow-hidden rounded-2xl border border-line sm:block" aria-label="Interactive franchise map">
          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.2 }} minZoom={0.2} maxZoom={2}
            nodesConnectable={false} onNodeClick={(_, n) => setSelected(Number(n.id))} onEdgeClick={(_, ed) => setSelected(Number(ed.source))} onPaneClick={() => setSelected(null)} proOptions={{ hideAttribution: true }}>
            <Background /><Controls showInteractive={false} /><MiniMap pannable zoomable className="!hidden md:!block" />
          </ReactFlow>
        </div>

        {/* Mobile alternative: an ordered, tappable list with the same information. */}
        <ol className="space-y-2 sm:hidden" aria-label="Viewing order list">
          {sorted.map((e, i) => (
            <li key={e.malId}><button onClick={() => setSelected(e.malId)} className={`card flex w-full items-center gap-3 p-3 text-left ${!matches(e) ? 'opacity-40' : ''} ${selected === e.malId ? 'border-main' : ''}`}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-main text-sm font-bold text-white">{i + 1}</span>
              <span className="w-10 shrink-0 overflow-hidden rounded aspect-[2/3]"><Poster src={e.image} title={e.title} className="size-full" /></span>
              <span className="min-w-0"><span className="line-clamp-2 text-sm font-semibold">{e.title}</span><span className="text-xs" style={{ color: REL[e.relationship].color }}>{REL[e.relationship].label}</span> <span className="text-xs text-muted">{e.year ?? ''}</span></span>
            </button></li>))}
        </ol>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Legend">
          {(Object.keys(REL) as Rel[]).map((k) => (<li key={k} className="flex items-center gap-2"><svg width="28" height="6" aria-hidden><line x1="0" y1="3" x2="28" y2="3" stroke={REL[k].color} strokeWidth="3" strokeDasharray={REL[k].dash} /></svg>{REL[k].label}</li>))}
        </ul>
      </div>

      <aside aria-label="Selected entry" className="card h-fit p-4 lg:sticky lg:top-24">
        {current ? (
          <div>
            <div className="flex items-start justify-between gap-2"><h2 className="text-lg">{current.title}</h2><button className="btn btn-ghost !min-h-9 !w-9 !p-0" onClick={() => setSelected(null)} aria-label="Close details"><X size={16} aria-hidden /></button></div>
            <div className="mx-auto my-3 w-32 overflow-hidden rounded-lg aspect-[2/3]"><Poster src={current.image} title={current.title} className="size-full" /></div>
            <p className="text-sm"><strong style={{ color: REL[current.relationship].color }}>{REL[current.relationship].label}</strong>{current.year ? ` · ${current.year}` : ''}{current.mediaType ? ` · ${current.mediaType.toUpperCase().replace('_', ' ')}` : ''}</p>
            <p className="mt-1 text-xs text-muted">Position: release #{current.order.release} · chronological #{current.order.chronological} · recommended #{current.order.recommended}</p>
            {current.note && <p className="mt-2 text-sm">{current.note}</p>}
            {edgeInfo.length > 0 && <div className="mt-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Connections</p><ul className="mt-1 space-y-1 text-sm">{edgeInfo.map((e) => <li key={`${e.from}-${e.to}`}><button className="text-left text-link underline" onClick={() => setSelected(e.from === current.malId ? e.to : e.from)}>{e.from === current.malId ? `→ ${titleOf(e.to)}` : `← ${titleOf(e.from)}`}</button> <span className="text-muted">({REL[e.type].label}){e.explanation ? `: ${e.explanation}` : ''}</span></li>)}</ul></div>}
            <button className="btn btn-primary mt-4 w-full" disabled={!current.pageId} onClick={() => nav(`/anime/${current.pageId}`)}>Open anime page</button>
            {current.metadataSource === 'unavailable' && <p className="mt-2 text-xs text-warning">This entry couldn't be confirmed on MyAnimeList, so no artwork or page is linked.</p>}
          </div>
        ) : (
          <div className="text-sm text-muted"><p className="font-semibold text-text">Select an entry</p><p className="mt-1">Click a node on the map (or tap an item in the list) to see how it connects to the rest of the franchise.</p></div>
        )}
      </aside>
    </div>
  );
}

export default function UniverseFranchise() {
  const { slug } = useParams();
  const q = useQuery({ queryKey: ['franchise', slug], queryFn: () => api<Resp>(`/franchises/${slug}`) });
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
      <Link to="/universe" className="inline-flex min-h-11 items-center gap-1 text-sm text-link"><ArrowLeft size={16} aria-hidden /> All franchises</Link>
      {q.isPending ? <div className="skeleton mt-3 h-[520px]" aria-hidden />
        : q.isError ? <div role="alert" className="card mt-4 p-8 text-center"><p className="font-semibold">Couldn't load this franchise</p><p className="text-sm text-muted">{(q.error as Error).message}</p><Link to="/universe" className="btn mt-3">Back to franchises</Link></div>
        : (<>
            <h1 className="mt-1 text-3xl">{q.data.franchise.name}</h1>
            <p className="prose-line mb-4 mt-1 text-text-2">{q.data.franchise.description}</p>
            <ReactFlowProvider><Map data={q.data} /></ReactFlowProvider>
            <p className="mt-4 text-xs text-muted">{q.data.dataNote}</p>
          </>)}
    </div>
  );
}
