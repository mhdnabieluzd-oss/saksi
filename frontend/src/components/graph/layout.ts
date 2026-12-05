import type { Graph, GraphNode } from "@/lib/types";

export const NODE_W = 184;
export const NODE_H = 56;
const COL_W = 228;
const ROW_H = 92;
const MAX_COLS = 8;

export interface Point {
  x: number;
  y: number;
}

const timeOf = (node: GraphNode): number => {
  const time = node.first_seen ? Date.parse(node.first_seen) : NaN;
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
};

const KIND_ORDER: Record<string, number> = {
  ip: 0,
  domain: 1,
  host: 2,
  user: 3,
  process: 4,
  file: 5,
};
const RISK_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3, none: 4 };

const byEntity = (a: GraphNode, b: GraphNode): number => {
  const kind = (KIND_ORDER[a.kind] ?? 9) - (KIND_ORDER[b.kind] ?? 9);
  if (kind !== 0) return kind;
  const risk = (RISK_ORDER[a.risk] ?? 9) - (RISK_ORDER[b.risk] ?? 9);
  if (risk !== 0) return risk;
  const ta = timeOf(a);
  const tb = timeOf(b);
  if (ta !== tb) return ta < tb ? -1 : 1;
  return a.label.localeCompare(b.label);
};

/**
 * Readable grid layout for large SIEM graphs.
 *
 * A host-per-column layout gives a 60-host SIEM case 60 columns. React Flow then fits a graph
 * thousands of pixels wide at a tiny zoom, which looks like an empty map. A bounded grid keeps
 * every entity legible while still grouping IPs, hosts, users and processes together.
 */
export function layoutGraph(graph: Graph): Map<string, Point> {
  const sorted = [...graph.nodes].sort(byEntity);
  const cols = Math.min(MAX_COLS, Math.max(2, Math.ceil(Math.sqrt(sorted.length * 1.25))));
  const positions = new Map<string, Point>();
  sorted.forEach((node, index) => {
    positions.set(node.id, {
      x: (index % cols) * COL_W,
      y: Math.floor(index / cols) * ROW_H,
    });
  });
  return positions;
}
