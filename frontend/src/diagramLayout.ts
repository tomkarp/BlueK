import { cardBorderPoint, cardCenter } from "./uiParity";
import type { CardPosition } from "./uiTypes";

export interface DiagramBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DiagramLink {
  source: string;
  target: string;
}

interface LayoutCard {
  id: string;
  width: number;
  height: number;
  functions?: boolean;
}

export function arrangeDiagram(
  cards: readonly LayoutCard[],
  inheritance: readonly DiagramLink[],
  associations: readonly DiagramLink[],
  availableWidth: number,
): Record<string, CardPosition> {
  const ids = new Set(cards.map(({ id }) => id));
  const parents = new Map<string, Set<string>>();
  for (const { source, target } of inheritance) {
    if (source === target || !ids.has(source) || !ids.has(target)) continue;
    const set = parents.get(source) ?? new Set<string>();
    set.add(target);
    parents.set(source, set);
  }
  const ranks = new Map<string, number>();
  const pending = new Set<string>();
  const rank = (id: string): number => {
    const saved = ranks.get(id);
    if (saved !== undefined) return saved;
    // The compact diagram can represent source that has yet to compile.
    if (pending.has(id)) return 0;
    pending.add(id);
    const depth = Math.max(0, ...[...(parents.get(id) ?? [])].map(parent => rank(parent) + 1));
    pending.delete(id);
    ranks.set(id, depth);
    return depth;
  };
  const horizontalGap = 88;
  const verticalGap = 76;
  const left = 80;
  const right = Math.max(left + Math.max(0, ...cards.map(card => card.width)), availableWidth - 28);
  const rows: LayoutCard[][] = [];
  const parentsAndChildren = new Set([...parents].flatMap(([child, values]) => [child, ...values]));
  for (const card of cards) {
    if (parentsAndChildren.has(card.id)) (rows[rank(card.id)] ??= []).push(card);
  }
  // Fill spare row space with independent classes before introducing another row.
  // This keeps a loosely related class from pushing an entire subclass row down.
  for (const card of cards) {
    if (card.functions || parentsAndChildren.has(card.id)) continue;
    const availableRow = rows.find(row => row &&
      left + row.reduce((width, item) => width + item.width + horizontalGap, card.width) <= right);
    if (availableRow) availableRow.push(card);
    else rows.push([card]);
  }
  const functionCards = cards.filter(card => card.functions);
  if (functionCards.length) rows.push(functionCards);
  const related = new Map<string, Set<string>>();
  for (const { source, target } of associations) {
    if (source === target || !ids.has(source) || !ids.has(target)) continue;
    for (const [a, b] of [[source, target], [target, source]]) {
      const set = related.get(a) ?? new Set<string>();
      set.add(b);
      related.set(a, set);
    }
  }

  const result: Record<string, CardPosition> = {};
  let y = 0;
  const centers = new Map<string, number>();
  for (const row of rows) {
    if (!row) continue;
    // Put descendants under their parents and keep associated cards adjacent.
    const preferredX = new Map(row.map(({ id }) => {
      const neighbors = [...(parents.get(id) ?? []), ...(related.get(id) ?? [])]
        .flatMap(neighbor => centers.has(neighbor) ? [centers.get(neighbor)!] : []);
      return [id, neighbors.length ? neighbors.reduce((sum, x) => sum + x, 0) / neighbors.length : Infinity];
    }));
    const remaining = new Set(row.sort((a, b) => preferredX.get(a.id)! - preferredX.get(b.id)!));
    let x = left;
    let height = 0;
    let previous: string | undefined;
    while (remaining.size) {
      const card = (previous !== undefined
        ? [...remaining].find(candidate => related.get(previous!)?.has(candidate.id))
        : undefined) ?? remaining.values().next().value!;
      remaining.delete(card);
      if (x > left && x + card.width > right) {
        y += height + verticalGap;
        x = left;
        height = 0;
      }
      result[card.id] = { x, y };
      centers.set(card.id, x + card.width / 2);
      x += card.width + horizontalGap;
      height = Math.max(height, card.height);
      previous = card.id;
    }
    y += height + verticalGap;
  }
  return result;
}

const edgeClearance = 10;
const bendCost = 24;

function expanded(box: DiagramBounds, margin: number): DiagramBounds {
  return {
    left: box.left - margin, top: box.top - margin,
    width: box.width + 2 * margin, height: box.height + 2 * margin,
  };
}

// A slab intersection tests diagonal lines as well as the orthogonal detours.
// Boundary contact is allowed so a detour can follow the edge of a clearance box.
export function segmentCrossesBox(a: CardPosition, b: CardPosition, box: DiagramBounds): boolean {
  let first = 0;
  let last = 1;
  for (const [start, end, lower, upper] of [
    [a.x, b.x, box.left, box.left + box.width],
    [a.y, b.y, box.top, box.top + box.height],
  ]) {
    if (start === end) {
      if (start <= lower || start >= upper) return false;
      continue;
    }
    const p = (lower - start) / (end - start);
    const q = (upper - start) / (end - start);
    first = Math.max(first, Math.min(p, q));
    last = Math.min(last, Math.max(p, q));
    if (first >= last) return false;
  }
  return true;
}

type Direction = 0 | 1 | 2;
interface RouteStep {
  point: CardPosition;
  direction: Direction;
  cost: number;
  estimate: number;
  previous?: RouteStep;
}

function orthogonalRoute(
  start: CardPosition,
  end: CardPosition,
  boxes: readonly DiagramBounds[],
): CardPosition[] | undefined {
  const xs = [...new Set([start.x, end.x, ...boxes.flatMap(box => [box.left, box.left + box.width])])].sort((a, b) => a - b);
  const ys = [...new Set([start.y, end.y, ...boxes.flatMap(box => [box.top, box.top + box.height])])].sort((a, b) => a - b);
  const distance = (point: CardPosition) => Math.abs(point.x - end.x) + Math.abs(point.y - end.y);
  const queue: RouteStep[] = [{ point: start, direction: 0, cost: 0, estimate: distance(start) }];
  const best = new Map<string, number>();
  while (queue.length) {
    let cheapest = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].estimate < queue[cheapest].estimate) cheapest = i;
    }
    const [step] = queue.splice(cheapest, 1);
    const { point, direction } = step;
    const key = `${point.x},${point.y},${direction}`;
    if ((best.get(key) ?? Infinity) <= step.cost) continue;
    best.set(key, step.cost);
    if (point.x === end.x && point.y === end.y) {
      const path: CardPosition[] = [];
      for (let cursor: RouteStep | undefined = step; cursor; cursor = cursor.previous) path.push(cursor.point);
      return path.reverse();
    }
    const x = xs.indexOf(point.x);
    const y = ys.indexOf(point.y);
    for (const [nextX, nextY, nextDirection] of [
      [xs[x - 1], point.y, 1], [xs[x + 1], point.y, 1],
      [point.x, ys[y - 1], 2], [point.x, ys[y + 1], 2],
    ] as const) {
      if (nextX === undefined || nextY === undefined || nextX < 0 || nextY < 0) continue;
      const next = { x: nextX, y: nextY };
      if (boxes.some(box => segmentCrossesBox(point, next, box))) continue;
      const cost = step.cost + Math.abs(point.x - nextX) + Math.abs(point.y - nextY) +
        (direction && direction !== nextDirection ? bendCost : 0);
      if ((best.get(`${nextX},${nextY},${nextDirection}`) ?? Infinity) <= cost) continue;
      queue.push({ point: next, direction: nextDirection, cost, estimate: cost + distance(next), previous: step });
    }
  }
}

function ports(box: DiagramBounds, clearance: number, offset = 0) {
  const { x, y } = cardCenter(box);
  return [
    { x: x + offset, y: box.top, dx: 0, dy: -1 },
    { x: box.left + box.width, y: y + offset, dx: 1, dy: 0 },
    { x: x + offset, y: box.top + box.height, dx: 0, dy: 1 },
    { x: box.left, y: y + offset, dx: -1, dy: 0 },
  ].map(({ x, y, dx, dy }) => ({
    boundary: { x, y },
    outside: { x: x + dx * clearance, y: y + dy * clearance },
  }));
}

export function routeDiagramLink(
  source: DiagramBounds,
  target: DiagramBounds,
  obstacles: readonly DiagramBounds[],
  separate = false,
  clearance = edgeClearance,
): CardPosition[] | undefined {
  const same = source === target;
  const a = cardCenter(source);
  const b = cardCenter(target);
  const clear = (points: readonly CardPosition[], boxes: readonly DiagramBounds[]) =>
    points.every((point, index) => !index || !boxes.some(box => segmentCrossesBox(points[index - 1], point, box)));
  const others = obstacles.map(box => expanded(box, clearance));
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (!same && length) {
    const bend = separate ? Math.min(42, length / 4) : 0;
    const middle = { x: (a.x + b.x) / 2 - (b.y - a.y) / length * bend,
      y: (a.y + b.y) / 2 + (b.x - a.x) / length * bend };
    const start = cardBorderPoint(source, a, middle);
    const end = cardBorderPoint(target, b, middle);
    const line = separate ? [start, middle, end] : [start, end];
    if (clear(line, others) && clear(line, [expanded(source, -.01), expanded(target, -.01)])) return line;
  }
  if (same) {
    const x = source.left + source.width;
    const y = source.top + source.height;
    const loop = [{ x, y: y - 14 }, { x: x + 24, y: y - 14 }, { x: x + 24, y: y + 20 },
      { x: x - 14, y: y + 20 }, { x: x - 14, y }];
    if (clear(loop, others)) return loop;
  }

  const choices = ports(source, clearance, separate ? -6 : 0).flatMap((start, index) =>
    ports(target, clearance, separate ? 6 : 0).flatMap((end, targetIndex) => {
      if (same && index === targetIndex) return [];
      if (start.outside.x < 0 || start.outside.y < 0 || end.outside.x < 0 || end.outside.y < 0) return [];
      if (!clear([start.boundary, start.outside], others) || !clear([end.outside, end.boundary], others)) return [];
      if (!same && (!clear([start.boundary, start.outside], [target]) || !clear([end.outside, end.boundary], [source]))) return [];
      return [{ start, end, cost: Math.abs(start.outside.x - end.outside.x) + Math.abs(start.outside.y - end.outside.y) }];
    }),
  ).sort((a, b) => a.cost - b.cost);
  const boxes = [...others, expanded(source, clearance), ...(same ? [] : [expanded(target, clearance)])];
  for (const { start, end } of choices) {
    const path = orthogonalRoute(start.outside, end.outside, boxes);
    if (!path) continue;
    const points = [start.boundary, ...path, end.boundary];
    return points.filter((point, i) => {
      if (i === 0 || i === points.length - 1) return true;
      const a = points[i - 1];
      const b = points[i + 1];
      return !(a.x === point.x && point.x === b.x || a.y === point.y && point.y === b.y);
    });
  }
  if (clearance === edgeClearance) return routeDiagramLink(source, target, obstacles, separate, 2);
}

export function diagramPath(points: readonly CardPosition[]) {
  return points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
}
