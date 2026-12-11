import { cardBorderPoint, cardCenter } from "./uiParity";
import type { CardPosition } from "./uiTypes";

export const cardGridSize = 20;
const inheritanceTriangleSize = 20;
const inheritanceTriangleHalfSize = inheritanceTriangleSize / 2;
export const inheritanceMarkerSize = inheritanceTriangleSize + 2;
export const inheritanceMarkerTip = { x: inheritanceTriangleSize + 1, y: inheritanceMarkerSize / 2 };
export const inheritanceMarkerPath = `M1 1 L${inheritanceMarkerTip.x} ${inheritanceMarkerTip.y} L1 ${inheritanceMarkerTip.x} Z`;

export function snapCardCoordinate(coordinate: number): number {
  return Math.max(0, Math.round(coordinate / cardGridSize) * cardGridSize);
}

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
  const horizontalGap = 52;
  const verticalGap = 48;
  const left = 80;
  const right = availableWidth - 28;
  const familyCards = new Set([...parents].flatMap(([child, values]) => [child, ...values]));
  const children = new Map<string, LayoutCard[]>();
  const roots: LayoutCard[] = [];
  for (const card of cards) {
    if (!familyCards.has(card.id)) continue;
    // Use one parent for horizontal alignment, but rank below every parent.
    // Ignoring links that do not advance rank also breaks invalid source cycles.
    let parent: string | undefined;
    for (const candidate of parents.get(card.id) ?? []) {
      if (rank(candidate) >= rank(card.id)) continue;
      if (parent === undefined || rank(candidate) > rank(parent)) parent = candidate;
    }
    if (parent === undefined) {
      roots.push(card);
    } else {
      const siblings = children.get(parent) ?? [];
      siblings.push(card);
      children.set(parent, siblings);
    }
  }

  const familyWidths = new Map<string, number>();
  function branchWidth(card: LayoutCard): number {
    const descendants = children.get(card.id) ?? [];
    const descendantsWidth = descendants.reduce((width, child) => width + branchWidth(child), 0)
      + horizontalGap * Math.max(0, descendants.length - 1);
    const width = Math.max(card.width, descendantsWidth);
    familyWidths.set(card.id, width);
    return width;
  }

  const rows: Array<Array<{ card: LayoutCard; x: number }>> = [];
  function placeBranch(card: LayoutCard, x: number, firstRow: number) {
    const width = familyWidths.get(card.id)!;
    const row = rows[firstRow + rank(card.id)] ??= [];
    row.push({ card, x: snapCardCoordinate(x + (width - card.width) / 2) });
    const descendants = children.get(card.id) ?? [];
    const descendantsWidth = descendants.reduce((total, child) => total + familyWidths.get(child.id)!, 0)
      + horizontalGap * Math.max(0, descendants.length - 1);
    let next = x + (width - descendantsWidth) / 2;
    for (const child of descendants) {
      placeBranch(child, next, firstRow);
      next += familyWidths.get(child.id)! + horizontalGap;
    }
  }

  // Wrap whole trees together. Multiple supertypes can link different
  // trees, so those hierarchies share one set of rows.
  const canWrapFamilies = [...parents.values()].every(values => values.size === 1)
    && roots.every(root => rank(root.id) === 0);
  let firstRow = 0;
  let nextRoot = left;
  for (const root of roots) {
    const width = branchWidth(root);
    if (canWrapFamilies && nextRoot > left && nextRoot + width > right) {
      firstRow = rows.length;
      nextRoot = left;
    }
    placeBranch(root, nextRoot, firstRow);
    nextRoot += width + horizontalGap;
  }

  const related = new Map<string, Set<string>>();
  for (const { source, target } of associations) {
    if (source === target || !ids.has(source) || !ids.has(target)) continue;
    for (const [a, b] of [[source, target], [target, source]]) {
      const set = related.get(a) ?? new Set<string>();
      set.add(b);
      related.set(a, set);
    }
  }

  function placeLooseCards(looseCards: LayoutCard[], firstRow: number) {
    const remaining = new Set(looseCards);
    let previous: LayoutCard | undefined;
    while (remaining.size) {
      const card = (previous && [...remaining].find(candidate => related.get(previous!.id)?.has(candidate.id)))
        ?? remaining.values().next().value!;
      remaining.delete(card);
      let index = firstRow;
      while (true) {
        const row = rows[index] ??= [];
        const edge = row.reduce((edge, entry) => Math.max(edge, entry.x + entry.card.width + horizontalGap), left);
        const x = snapCardCoordinate(edge);
        if (!row.length || x + card.width <= right) {
          row.push({ card, x });
          break;
        }
        index++;
      }
      previous = card;
    }
  }

  placeLooseCards(cards.filter(card => !card.functions && !familyCards.has(card.id)), 0);
  placeLooseCards(cards.filter(card => card.functions && !familyCards.has(card.id)), rows.length);

  const result: Record<string, CardPosition> = {};
  let y = 0;
  for (const row of rows) {
    if (!row?.length) continue;
    for (const { card, x } of row) result[card.id] = { x, y };
    y = snapCardCoordinate(y + Math.max(...row.map(({ card }) => card.height)) + verticalGap);
  }
  return result;
}

const edgeClearance = 10;
const bendCost = 24;
// Keep the full triangle clear of the last bend.
const inheritanceArrowApproach = inheritanceTriangleSize + 6;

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

function ports(box: DiagramBounds, clearance: number, offset = 0, toward?: CardPosition) {
  const { x, y } = cardCenter(box);
  const coordinates = (center: number, size: number, projection?: number) => {
    if (projection === undefined) return [center + offset];
    const range = Math.max(0, size / 2 - 10);
    const projected = Math.max(center - range, Math.min(center + range, projection));
    return [...new Set([center, projected, ...[-40, -20, 20, 40]
      .filter(delta => Math.abs(delta) <= range).map(delta => center + delta)])];
  };
  const xs = coordinates(x, box.width, toward?.x);
  const ys = coordinates(y, box.height, toward?.y);
  return [
    ...xs.map(x => ({ x, y: box.top, dx: 0, dy: -1 })),
    ...ys.map(y => ({ x: box.left + box.width, y, dx: 1, dy: 0 })),
    ...xs.map(x => ({ x, y: box.top + box.height, dx: 0, dy: 1 })),
    ...ys.map(y => ({ x: box.left, y, dx: -1, dy: 0 })),
  ].map(({ x, y, dx, dy }) => ({
    dy,
    boundary: { x, y },
    outside: { x: x + dx * clearance, y: y + dy * clearance },
  }));
}

export function routeDiagramLink(
  source: DiagramBounds,
  target: DiagramBounds,
  obstacles: readonly DiagramBounds[],
  separate = false,
  minTargetApproach = 0,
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
    const cardBodies = [expanded(source, -.01), expanded(target, -.01)];
    const canUse = (line: readonly CardPosition[]) => {
      const [approach, tip] = line.slice(-2);
      return Math.hypot(tip.x - approach.x, tip.y - approach.y) >= minTargetApproach &&
        clear(line, others) && clear(line, cardBodies);
    };
    // The nearest grid position can leave the centers of differently sized
    // cards up to half a grid step apart. Align their connection points.
    if (!separate) {
      const verticalGap = Math.max(source.top, target.top) -
        Math.min(source.top + source.height, target.top + target.height);
      const horizontalGap = Math.max(source.left, target.left) -
        Math.min(source.left + source.width, target.left + target.width);
      const tolerance = cardGridSize / 2;
      if (verticalGap > 0 && Math.abs(a.x - b.x) <= tolerance) {
        const x = (a.x + b.x) / 2;
        const line = [
          { x, y: a.y < b.y ? source.top + source.height : source.top },
          { x, y: a.y < b.y ? target.top : target.top + target.height },
        ];
        if (canUse(line)) return line;
      }
      if (horizontalGap > 0 && Math.abs(a.y - b.y) <= tolerance) {
        const y = (a.y + b.y) / 2;
        const line = [
          { x: a.x < b.x ? source.left + source.width : source.left, y },
          { x: a.x < b.x ? target.left : target.left + target.width, y },
        ];
        if (canUse(line)) return line;
      }
    }
    const bend = separate ? Math.min(42, length / 4) : 0;
    const middle = { x: (a.x + b.x) / 2 - (b.y - a.y) / length * bend,
      y: (a.y + b.y) / 2 + (b.x - a.x) / length * bend };
    const start = cardBorderPoint(source, a, middle);
    const end = cardBorderPoint(target, b, middle);
    const line = separate ? [start, middle, end] : [start, end];
    if (canUse(line)) return line;
  }
  if (same) {
    const x = source.left + source.width;
    const y = source.top + source.height;
    const loop = [{ x, y: y - 14 }, { x: x + 24, y: y - 14 }, { x: x + 24, y: y + 20 },
      { x: x - 14, y: y + 20 }, { x: x - 14, y }];
    if (clear(loop, others)) return loop;
  }

  const targetClearance = Math.max(clearance, minTargetApproach);
  const inheritance = minTargetApproach > 0;
  const preferredExit = inheritance && target.top + target.height <= source.top ? -1 : 0;
  const choices = ports(source, clearance, separate ? -6 : 0).flatMap((start, index) =>
    ports(target, targetClearance, separate ? 6 : 0, inheritance ? a : undefined).flatMap((end, targetIndex) => {
      if (same && index === targetIndex) return [];
      if (start.outside.x < 0 || start.outside.y < 0 || end.outside.x < 0 || end.outside.y < 0) return [];
      if (!clear([start.boundary, start.outside], others) || !clear([end.outside, end.boundary], others)) return [];
      if (!same && (!clear([start.boundary, start.outside], [target]) || !clear([end.outside, end.boundary], [source]))) return [];
      const penalty = preferredExit && start.dy !== preferredExit ? bendCost * 2 : 0;
      const cost = Math.abs(start.outside.x - end.outside.x) + Math.abs(start.outside.y - end.outside.y) + penalty;
      return [{ start, end, cost }];
    }),
  ).sort((a, b) => a.cost - b.cost);
  const boxes = [...others, expanded(source, clearance), ...(same ? [] : [expanded(target, targetClearance)])];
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
  if (clearance === edgeClearance) return routeDiagramLink(source, target, obstacles, separate, minTargetApproach, 2);
}

export function routeInheritanceLink(
  source: DiagramBounds,
  target: DiagramBounds,
  obstacles: readonly DiagramBounds[],
  arrowheads: Map<DiagramBounds, DiagramBounds[]>,
): CardPosition[] | undefined {
  const reserved = arrowheads.get(target) ?? [];
  const points = routeDiagramLink(source, target, [...obstacles, ...reserved], false, inheritanceArrowApproach)
    // Keep the relationship visible when tightly packed cards leave no separate approach.
    ?? (reserved.length ? routeDiagramLink(source, target, obstacles, false, inheritanceArrowApproach) : undefined);
  if (!points) return;
  const [approach, tip] = points.slice(-2);
  const length = Math.hypot(tip.x - approach.x, tip.y - approach.y);
  if (!length) return;
  const dx = (tip.x - approach.x) / length;
  const dy = (tip.y - approach.y) / length;
  const base = { x: tip.x - inheritanceTriangleSize * dx, y: tip.y - inheritanceTriangleSize * dy };
  const halfWidth = inheritanceTriangleHalfSize + 1;
  const xs = [tip.x, base.x - halfWidth * dy, base.x + halfWidth * dy];
  const ys = [tip.y, base.y - halfWidth * dx, base.y + halfWidth * dx];
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  // Keep the next shaft clear of this triangle, with room for its own marker.
  reserved.push(expanded({ left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top }, halfWidth + 1));
  arrowheads.set(target, reserved);
  return points;
}

export function diagramPath(points: readonly CardPosition[]) {
  return points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
}
