import { cardCenter } from "./uiParity";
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

export interface DiagramRelationship extends DiagramLink {
  kind: "generalization" | "realization" | "association";
  label: string;
}

export const associationMarker = {
  width: 10, height: 12, tip: { x: 9, y: 6 }, path: "M1 1L9 6L1 11",
};

interface LabelSize {
  width: number;
  height: number;
}

interface Port {
  point: CardPosition;
  outside: CardPosition;
  side: number;
}

interface Segment {
  start: CardPosition;
  end: CardPosition;
  horizontal: boolean;
  diagonal: boolean;
  length: number;
  low: number;
  high: number;
  axis: number;
}

interface Route {
  start: Port;
  end: Port;
  points: CardPosition[];
  segments: Segment[];
  head: DiagramBounds;
  label?: DiagramBounds;
  score: number[];
}

const cornerInset = 13;
const lane = 8;
const gapRadius = 4;
const distance = (a: CardPosition, b: CardPosition) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const right = (box: DiagramBounds) => box.left + box.width;
const bottom = (box: DiagramBounds) => box.top + box.height;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
const byScore = (a: readonly number[], b: readonly number[]) => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
};

function intersects(a: DiagramBounds, b: DiagramBounds) {
  return a.left < right(b) && b.left < right(a) && a.top < bottom(b) && b.top < bottom(a);
}

function segmentsOf(points: readonly CardPosition[]): Segment[] {
  return points.slice(1).map((end, i) => {
    const start = points[i];
    const horizontal = start.y === end.y;
    const a = horizontal ? start.x : start.y;
    const b = horizontal ? end.x : end.y;
    return { start, end, horizontal, diagonal: !horizontal && start.x !== end.x,
      length: Math.hypot(end.x - start.x, end.y - start.y), low: Math.min(a, b), high: Math.max(a, b), axis: horizontal ? start.y : start.x };
  });
}

function crossing(a: Segment, b: Segment): CardPosition | undefined {
  if (a.diagonal || b.diagonal) {
    const ax = a.end.x - a.start.x;
    const ay = a.end.y - a.start.y;
    const bx = b.end.x - b.start.x;
    const by = b.end.y - b.start.y;
    const determinant = ax * by - ay * bx;
    if (!determinant) return;
    const dx = b.start.x - a.start.x;
    const dy = b.start.y - a.start.y;
    const t = (dx * by - dy * bx) / determinant;
    const u = (dx * ay - dy * ax) / determinant;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { x: a.start.x + t * ax, y: a.start.y + t * ay };
    return;
  }
  if (a.horizontal === b.horizontal) return;
  if (b.axis < a.low || b.axis > a.high || a.axis < b.low || a.axis > b.high) return;
  return a.horizontal ? { x: b.axis, y: a.axis } : { x: a.axis, y: b.axis };
}

function simplify(points: readonly CardPosition[]) {
  const result: CardPosition[] = [];
  for (const point of points) {
    const previous = result.at(-1);
    if (previous && !distance(previous, point)) continue;
    const before = result.at(-2);
    if (previous && before && distance(before, point) === distance(before, previous) + distance(previous, point)
        && (before.x === point.x || before.y === point.y)) result.pop();
    result.push(point);
  }
  return result;
}

function cardPorts(box: DiagramBounds, other: DiagramBounds, approach: number, preferredX?: number) {
  const center = cardCenter(box);
  const target = cardCenter(other);
  return [
    { x: center.x, y: box.top, dx: 0, dy: -1, size: box.width },
    { x: right(box), y: center.y, dx: 1, dy: 0, size: box.height },
    { x: center.x, y: bottom(box), dx: 0, dy: 1, size: box.width },
    { x: box.left, y: center.y, dx: -1, dy: 0, size: box.height },
  ].map(({ x, y, dx, dy, size }, side): Port[] => {
    const limit = Math.max(0, size / 2 - cornerInset);
    const projection = dy ? target.x - x : target.y - y;
    const offsets = [0, clamp(projection, -limit, limit),
      ...[-1, 1, -2, 2, -3, 3].map(step => clamp(step * 22, -limit, limit)), -limit, limit];
    if (dy && preferredX !== undefined) offsets.push(clamp(preferredX - x, -limit, limit));
    return [...new Set(offsets)].map(offset => {
      const point = { x: x + offset * Math.abs(dy), y: y + offset * Math.abs(dx) };
      return { side, point, outside: { x: point.x + dx * approach, y: point.y + dy * approach } };
    });
  });
}

function arrowBox(port: Port, depth: number, halfWidth: number, from?: CardPosition): DiagramBounds {
  if (from) {
    const tip = port.point;
    const length = Math.hypot(from.x - tip.x, from.y - tip.y);
    const dx = (from.x - tip.x) / length;
    const dy = (from.y - tip.y) / length;
    const x = tip.x + depth * dx;
    const y = tip.y + depth * dy;
    const left = Math.min(tip.x, x - halfWidth * Math.abs(dy));
    const top = Math.min(tip.y, y - halfWidth * Math.abs(dx));
    return { left, top, width: Math.max(tip.x, x + halfWidth * Math.abs(dy)) - left,
      height: Math.max(tip.y, y + halfWidth * Math.abs(dx)) - top };
  }
  const { point: { x, y }, side } = port;
  return side % 2
    ? { left: side === 3 ? x - depth : x, top: y - halfWidth, width: depth, height: 2 * halfWidth }
    : { left: x - halfWidth, top: side === 0 ? y - depth : y, width: 2 * halfWidth, height: depth };
}

function labelFor(
  segments: Segment[],
  size: LabelSize,
  obstacles: readonly DiagramBounds[],
  foreign: readonly Segment[],
  minY: number,
) {
  let best: { box: DiagramBounds; score: number[] } | undefined;
  let distanceToTip = 0;
  const shaftGap = associationMarker.tip.y + 2;
  for (let i = segments.length - 1; i >= 0; i--) {
    const { start, end, horizontal, length } = segments[i];
    const span = horizontal ? size.width : size.height;
    const inset = Math.min(0.5, (span / 2 + 5) / length);
    // Start near the target, with room for the label between the tip and
    // the preceding bend. Earlier segments remain available in tight layouts.
    for (const t of new Set([1 - inset, 0.5, 0.3, 0.7])) {
      const x = start.x + (end.x - start.x) * t;
      const y = start.y + (end.y - start.y) * t;
      for (const side of [-1, 1]) {
        const box = {
          left: x - size.width / 2 + (horizontal ? 0 : side * (size.width / 2 + shaftGap)),
          top: y - size.height / 2 + (horizontal ? side * (size.height / 2 + shaftGap) : 0),
          ...size,
        };
        if (box.left < 0 || box.top < minY) continue;
        const collisions = obstacles.filter(other => intersects(box, other)).length
          + segments.filter(line => segmentCrossesBox(line.start, line.end, box)).length
          + foreign.filter(line => segmentCrossesBox(line.start, line.end, box)).length;
        const overhang = Math.max(0, span - 2 * Math.min(t, 1 - t) * length);
        const proximity = distanceToTip + (1 - t) * length;
        // Use the nearest horizontal shelf above the shaft when available.
        // Leave the side of a short final drop free for adjacent captions.
        // Above the first row the caption fits beside the arrow, with
        // too little space for another line of text above the shaft.
        const besideTopArrow = !horizontal && !distanceToTip && start.y < 0 && end.y === 0;
        const placement = horizontal ? (side === -1 ? 0 : 14) : besideTopArrow ? 0 : 26;
        const score = [collisions, overhang + placement + 0.25 * proximity];
        if (!best || byScore(score, best.score) < 0) best = { box, score };
      }
    }
    distanceToTip += length;
    if (best?.score[0] === 0 && best.score[1] <= 0.25 * distanceToTip) break;
  }
  return best;
}

function findRoute(
  relation: DiagramRelationship,
  source: DiagramBounds,
  target: DiagramBounds,
  cards: readonly DiagramBounds[],
  others: readonly Route[],
  size: LabelSize | undefined,
  previous: Route | undefined,
  associationMinY: number,
): Route {
  const inheritance = relation.kind !== "association";
  const minY = inheritance ? 0 : associationMinY;
  const approach = inheritance ? inheritanceTriangleSize + 6 : associationMarker.tip.x + 3;
  const halfWidth = inheritance ? inheritanceTriangleHalfSize + 1 : associationMarker.tip.y;
  const depth = inheritance ? inheritanceTriangleSize + 1 : associationMarker.tip.x;
  const foreign = others.flatMap(route => route.segments);
  const heads = others.map(route => route.head);
  const labels = others.flatMap(route => route.label ? [route.label] : []);
  const labelMargins = labels.map(box => ({
    left: box.left - 6, top: box.top - 6, width: box.width + 12, height: box.height + 12,
  }));
  const occupied = others.flatMap(route => [route.points[0], route.points.at(-1)!]);
  const lowerChild = inheritance && bottom(target) <= source.top;
  const upperChild = inheritance && bottom(source) <= target.top;
  const preferredSource = lowerChild ? 0 : upperChild ? 2 : undefined;
  const preferredTarget = lowerChild ? 2 : upperChild ? 0 : undefined;
  const sourceCenter = cardCenter(source);
  const targetCenter = cardCenter(target);
  const centerOffset = targetCenter.x - sourceCenter.x;
  // Follow the line between card centers on a staggered hierarchy.
  // Leave room for the grid to center cards of different widths.
  const staggered = preferredSource !== undefined && Math.abs(centerOffset) > cardGridSize / 2;
  const slope = staggered
    ? clamp(centerOffset / Math.abs(targetCenter.y - sourceCenter.y), -1.5, 1.5)
    : 0;
  const sourceX = sourceCenter.x + source.height / 2 * slope;
  const targetX = targetCenter.x - target.height / 2 * slope;
  const sourceSides = cardPorts(source, target, lane, staggered ? sourceX : undefined);
  const targetSides = cardPorts(target, source, approach, staggered ? targetX : undefined);
  const headObstacles = cards.filter(card => card !== target).concat(heads);
  const cardMargins = cards.filter(card => card !== source && card !== target).map(card => ({
    left: card.left - 4, top: card.top - 4, width: card.width + 8, height: card.height + 8,
  }));
  const nearPort = (port: Port) => occupied.filter(point => distance(point, port.point) < 14).length;
  const hit = (line: Segment, box: DiagramBounds) => segmentCrossesBox(line.start, line.end, box);
  let best: Route | undefined;
  const seen = new Set<string>();

  function consider(raw: readonly CardPosition[], start: Port, end: Port, head: DiagramBounds) {
    if (raw.some(point => point.x < 0 || point.y < minY)) return;
    const points = simplify(raw);
    if (points.length < 2) return;
    const segments = segmentsOf(points);
    const length = segments.reduce((total, line) => total + line.length, 0);
    // Give association bends enough weight to resist small changes in
    // caption distance when a simple route remains clear.
    const bendCost = inheritance ? 24 : 40;
    const travelCost = length + bendCost * (segments.length - 1)
      + (preferredSource !== undefined && start.side !== preferredSource ? 56 : 0)
      + (preferredTarget !== undefined && end.side !== preferredTarget ? 56 : 0)
      + (staggered
        ? 1.25 * (Math.abs(start.point.x - sourceX) + Math.abs(end.point.x - targetX))
        : segments[0].diagonal ? 12 : 0)
      + 0.15 * (distance(start.point, sourceSides[start.side][0].point) + distance(end.point, targetSides[end.side][0].point));
    if (best && byScore([0, 0, 0, 0, 0, 0, travelCost], best.score) >= 0) return;
    const key = points.map(({ x, y }) => `${x},${y}`).join(" ");
    if (seen.has(key)) return;
    seen.add(key);
    // Reject paths that reverse at a bend or meet themselves.
    if (segments.some((line, i) => segments.slice(0, i).some((other, j) =>
      line.horizontal === other.horizontal
        ? line.axis === other.axis && Math.max(line.low, other.low) < Math.min(line.high, other.high)
        : j < i - 1 && crossing(line, other)))) return;
    const last = segments.at(-1)!;
    const headClashes = headObstacles.filter(box => intersects(box, head)).length
      + foreign.filter(line => hit(line, head)).length
      + segments.slice(0, -1).filter(line => hit(line, head)).length
      + Number(last.length < approach);
    let cardClashes = 0;
    let ambiguous = nearPort(start) + nearPort(end);
    let nearCards = 0;
    let parallels = 0;
    let crossings = 0;
    for (const line of segments) {
      cardClashes += cards.filter(box => hit(line, box)).length;
      nearCards += cardMargins.filter(box => hit(line, box)).length;
      ambiguous += heads.filter(box => hit(line, box)).length;
      for (const other of foreign) {
        if (!line.diagonal && !other.diagonal && line.horizontal === other.horizontal) {
          const overlap = Math.min(line.high, other.high) - Math.max(line.low, other.low);
          const separation = Math.abs(line.axis - other.axis);
          if (overlap >= 0 && !separation) ambiguous++;
          else if (overlap > 0 && separation < lane) parallels += overlap * (lane - separation) / lane;
        } else {
          const point = crossing(line, other);
          if (!point) continue;
          if ([line.start, line.end, other.start, other.end].some(end => distance(point, end) < 10)) ambiguous++;
          else crossings++;
        }
      }
    }
    const priority = [cardClashes + headClashes, ambiguous, nearCards];
    if (best && byScore(priority, best.score.slice(0, priority.length)) > 0) return;
    const caption = size && labelFor(segments, size, [...cards, ...heads, ...labelMargins, head], foreign, minY);
    const labelClashes = (caption?.score[0] ?? Number(Boolean(size)))
      + segments.reduce((count, line) => count + labels.filter(box => hit(line, box)).length, 0);
    const score = [...priority, labelClashes, parallels, crossings, travelCost + (caption?.score[1] ?? 0) * 2];
    if (!best || byScore(score, best.score) < 0) best = { start, end, points, segments, head, label: caption?.box, score };
  }

  // Local channels skirt cards, labels and parallel shafts. Include outer
  // channels for loops and for approaches blocked on their preferred side.
  const outer = [...cards, ...heads, ...labels];
  const guide = [...outer].sort((a, b) => distance(cardCenter(a), cardCenter(source)) + distance(cardCenter(a), cardCenter(target))
    - distance(cardCenter(b), cardCenter(source)) - distance(cardCenter(b), cardCenter(target))).slice(0, 10);
  const xs = [Math.max(0, Math.min(...outer.map(box => box.left)) - approach - lane),
    Math.max(...outer.map(right)) + approach + lane];
  const ys = [Math.max(minY, Math.min(...outer.map(box => box.top)) - approach - lane),
    Math.max(...outer.map(bottom)) + approach + lane];
  const outerXs = [...xs];
  const outerYs = [...ys];
  for (const box of guide) {
    xs.push(Math.max(0, box.left - lane), right(box) + lane);
    ys.push(Math.max(0, box.top - lane), bottom(box) + lane);
  }
  for (const line of foreign.slice(0, 24)) {
    const coordinates = line.horizontal ? ys : xs;
    coordinates.push(Math.max(0, line.axis - lane), line.axis + lane);
  }
  if (size) ys.push(Math.max(0, Math.min(source.top, target.top) - size.height - 6),
    Math.max(bottom(source), bottom(target)) + size.height + 6);

  if (previous) consider(previous.points, previous.start, previous.end, previous.head);

  // The outer loop remains a candidate even when cards overlap and all
  // other paths would need to cross an occupied card interior.
  const fallbackStart = sourceSides[1][0];
  const fallbackEnd = targetSides[2][0];
  const outerRight = outerXs[1];
  const outerBottom = outerYs[1];
  consider([fallbackStart.point, { x: outerRight, y: fallbackStart.point.y },
    { x: outerRight, y: outerBottom }, { x: fallbackEnd.point.x, y: outerBottom }, fallbackEnd.point],
    fallbackStart, fallbackEnd, arrowBox(fallbackEnd, depth, halfWidth));

  // Solve the shared span of facing edges explicitly. Independent port
  // samples can miss a shared coordinate even when the cards overlap in projection.
  for (const [sourceSide, targetSide] of [[0, 2], [1, 3], [2, 0], [3, 1]]) {
    const starts = sourceSides[sourceSide];
    const ends = targetSides[targetSide];
    const axis = sourceSide % 2 ? "y" : "x";
    const low = Math.max(Math.min(...starts.map(port => port.point[axis])), Math.min(...ends.map(port => port.point[axis])));
    const high = Math.min(Math.max(...starts.map(port => port.point[axis])), Math.max(...ends.map(port => port.point[axis])));
    const separation = sourceSide === 0 ? source.top - bottom(target)
      : sourceSide === 1 ? target.left - right(source)
      : sourceSide === 2 ? target.top - bottom(source) : source.left - right(target);
    if (low <= high && separation >= approach) {
      const align = (port: Port, coordinate: number): Port => ({
        ...port, point: { ...port.point, [axis]: coordinate }, outside: { ...port.outside, [axis]: coordinate },
      });
      const coordinates = [...new Set([(low + high) / 2, ...[...starts, ...ends].map(port => clamp(port.point[axis], low, high))])];
      for (const coordinate of coordinates) {
        const start = align(starts[0], coordinate);
        const end = align(ends[0], coordinate);
        consider([start.point, end.point], start, end, arrowBox(end, depth, halfWidth));
      }
    }
  }

  // A vertically separated hierarchy can fan out from the supertype's
  // horizontal edge. Keep diagonal tips shallow enough to clear that edge.
  if (preferredSource !== undefined && preferredTarget !== undefined) {
    const gap = lowerChild ? source.top - bottom(target) : target.top - bottom(source);
    if (gap >= approach) {
      for (const start of sourceSides[preferredSource]) for (const end of targetSides[preferredTarget]) {
        const offset = Math.abs(start.point.x - end.point.x);
        if (!offset || offset > 1.5 * gap) continue;
        consider([start.point, end.point], start, end, arrowBox(end, depth, halfWidth, start.point));
      }
    }
  }

  const usedXs = [...new Set(xs)];
  const usedYs = [...new Set(ys)];
  const sidePairs = sourceSides.flatMap(starts => targetSides.map(ends => ({ starts, ends })))
    .sort((a, b) => distance(a.starts[0].point, a.ends[0].point) - distance(b.starts[0].point, b.ends[0].point));
  for (const { starts, ends } of sidePairs) {
    const pairs = starts.flatMap(start => ends.flatMap(end => {
      if (distance(start.point, end.point) < 1) return [];
      const head = arrowBox(end, depth, halfWidth);
      const cost = [headObstacles.filter(box => intersects(box, head)).length,
        nearPort(start) + nearPort(end),
        distance(start.outside, end.outside) + 0.5 * (distance(start.point, starts[0].point) + distance(end.point, ends[0].point))];
      return [{ start, end, head, cost }];
    })).sort((a, b) => byScore(a.cost, b.cost));
    for (const { start, end, head } of pairs.slice(0, 5)) {
      const a = start.outside;
      const b = end.outside;
      const route = (...middle: CardPosition[]) => consider([start.point, a, ...middle, b, end.point], start, end, head);
      // A facing pair can use the entire gap as its straight approach.
      if ((start.point.x === end.point.x || start.point.y === end.point.y) &&
          distance(start.point, end.point) === distance(start.point, b) + distance(b, end.point) &&
          distance(start.point, end.point) === distance(start.point, a) + distance(a, end.point)) {
        consider([start.point, end.point], start, end, head);
      }
      route({ x: a.x, y: b.y });
      route({ x: b.x, y: a.y });
      for (const x of [...usedXs, (a.x + b.x) / 2]) route({ x, y: a.y }, { x, y: b.y });
      for (const y of [...usedYs, (a.y + b.y) / 2]) route({ x: a.x, y }, { x: b.x, y });
      for (const x of outerXs) for (const y of outerYs) {
        route({ x, y: a.y }, { x, y }, { x: b.x, y });
        route({ x: a.x, y }, { x, y }, { x, y: b.y });
      }
    }
  }

  return best!;
}

// Only shorten a small final sidestep after all routes and labels are fixed.
function straightenAssociation(route: Route, target: DiagramBounds, cards: DiagramBounds[], routes: Route[]) {
  if (route.segments.length < 3) return;
  const [shaft, step, last] = route.segments.slice(-3);
  if (step.length > lane || shaft.horizontal !== last.horizontal || step.horizontal === last.horizontal) return;
  const axis = last.horizontal ? "x" : "y";
  if ((shaft.end[axis] - shaft.start[axis]) * (last.end[axis] - last.start[axis]) <= 0) return;
  const low = last.horizontal ? target.top : target.left;
  const high = last.horizontal ? bottom(target) : right(target);
  if (shaft.axis < low + cornerInset || shaft.axis > high - cornerInset) return;

  const point = { ...shaft.end, [axis]: last.end[axis] };
  const end = { ...route.end, point, outside: { ...point, [axis]: route.end.outside[axis] } };
  const head = arrowBox(end, associationMarker.tip.x, associationMarker.tip.y);
  const corridor = {
    left: Math.min(shaft.end.x, point.x) - lane, top: Math.min(shaft.end.y, point.y) - lane,
    width: Math.abs(shaft.end.x - point.x) + 2 * lane, height: Math.abs(shaft.end.y - point.y) + 2 * lane,
  };
  if (cards.some(card => card !== target && intersects(card, corridor))) return;
  const blocked = (line: Segment) => segmentCrossesBox(line.start, line.end, corridor);
  if (route.segments.slice(0, -3).some(blocked)) return;
  for (const other of routes) {
    if (other.label && intersects(other.label, corridor)) return;
    if (other === route) continue;
    if (intersects(other.head, corridor) || other.segments.some(blocked)) return;
    if ([other.start, other.end].some(port => distance(point, port.point) < 14)) return;
    // Merging segments can change the gaps drawn at existing crossings.
    if (other.segments.some(line => route.segments.slice(-3).some(part => crossing(part, line)))) return;
  }
  route.end = end;
  route.head = head;
  route.points = [...route.points.slice(0, -3), point];
  route.segments = segmentsOf(route.points);
}

function pathWithGaps(route: Route, overpasses: readonly Segment[], underpasses: readonly Segment[]) {
  const commands = [`M ${route.points[0].x} ${route.points[0].y}`];
  for (const line of route.segments) {
    const dx = (line.end.x - line.start.x) / line.length;
    const dy = (line.end.y - line.start.y) / line.length;
    const position = (point: CardPosition) => (point.x - line.start.x) * dx + (point.y - line.start.y) * dy;
    const at = (value: number) => `${line.start.x + value * dx} ${line.start.y + value * dy}`;
    const cuts = overpasses.flatMap(other => {
      const point = crossing(line, other);
      if (!point || [line.start, line.end, other.start, other.end].some(end => distance(point, end) < 10)) return [];
      if (line.end === route.points.at(-1) && distance(point, line.end) < Math.max(route.head.width, route.head.height) + gapRadius + 2) return [];
      if (underpasses.some(other => {
        const nearby = crossing(line, other);
        return nearby && distance(nearby, point) < 2 * gapRadius;
      })) return [];
      return [position(point)];
    }).sort((a, b) => a - b);
    let previous = -Infinity;
    for (const cut of cuts) {
      if (cut - previous < 2 * gapRadius + 2) continue;
      commands.push(`L ${at(cut - gapRadius)}`, `M ${at(cut + gapRadius)}`);
      previous = cut;
    }
    commands.push(`L ${line.end.x} ${line.end.y}`);
  }
  return commands.join(" ");
}

export function routeDiagramRelationships<T extends DiagramRelationship>(
  relations: readonly T[],
  bounds: ReadonlyMap<string, DiagramBounds>,
  obstacles: readonly DiagramBounds[],
  measureLabel: (label: string) => LabelSize,
  topPadding = 0,
) {
  const compare = (a: string, b: string) => a < b ? -1 : Number(a > b);
  const edges = relations.filter(edge => bounds.has(edge.source) && bounds.has(edge.target))
    .sort((a, b) => Number(a.kind === "association") - Number(b.kind === "association")
      || compare(a.source, b.source) || compare(a.target, b.target) || compare(a.kind, b.kind));
  const cards = [...bounds].sort(([a], [b]) => compare(a, b)).map(([, box]) => box).concat(obstacles);
  const sizes = edges.map(edge => edge.label ? measureLabel(edge.label) : undefined);
  const routes: Route[] = [];
  // Reserve one lane between the outermost association and the canvas border.
  const associationMinY = Math.min(0, lane - topPadding);
  const calculate = (edge: T, i: number) => findRoute(edge, bounds.get(edge.source)!, bounds.get(edge.target)!,
    cards, routes.filter((_, j) => i !== j), sizes[i], routes[i], associationMinY);
  edges.forEach((edge, i) => routes.push(calculate(edge, i)));
  // A second pass gives the initial routes a chance to move around later
  // shafts, markers and captions. Keep the relation order fixed for gaps.
  if (routes.some(route => route.score.slice(0, -1).some(Boolean))) {
    for (let i = 0; i < edges.length; i++) routes[i] = calculate(edges[i], i);
  }
  edges.forEach((edge, i) => {
    if (edge.kind === "association") straightenAssociation(routes[i], bounds.get(edge.target)!, cards, routes);
  });
  return edges.map((edge, i) => {
    const route = routes[i];
    const caption = route.label;
    const point = route.points[Math.floor(route.points.length / 2)];
    return {
      ...edge,
      points: route.points,
      arrowhead: route.head,
      labelBounds: caption,
      x: caption ? caption.left + caption.width / 2 : point.x,
      y: caption ? caption.top + caption.height / 2 : Math.max(0, point.y - 14),
      path: pathWithGaps(route, routes.slice(0, i).flatMap(other => other.segments),
        routes.slice(i + 1).flatMap(other => other.segments)),
    };
  });
}
