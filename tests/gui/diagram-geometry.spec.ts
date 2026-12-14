import { expect, test } from "@playwright/test";
import { routeDiagramRelationships, segmentCrossesBox, type DiagramBounds, type DiagramRelationship } from "../../frontend/src/diagramLayout";

const box = (left: number, top: number, width = 140, height = 100): DiagramBounds => ({ left, top, width, height });
const relation = (source: string, target: string, label = "", kind: DiagramRelationship["kind"] = "association") =>
  ({ source, target, label, kind });
const measure = (label: string) => ({ width: 9 * label.length + 6, height: 23 });
const overlaps = (a: DiagramBounds, b: DiagramBounds) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

test("mixed relationships reserve both ends, shaft lanes and measured caption space", () => {
  const cards = new Map([
    ["Base", box(310, 120)], ["Child", box(310, 355)], ["Sibling", box(560, 355)],
    ["Interface", box(560, 120)], ["Third", box(70, 355)], ["Blocker", box(470, 240, 76, 80)],
  ]);
  const edges = [
    relation("Child", "Base", "", "generalization"),
    relation("Sibling", "Base", "", "generalization"),
    relation("Third", "Base", "", "generalization"),
    relation("Child", "Interface", "", "realization"),
    relation("Child", "Base", "parentReference, alternativeParentReference"),
    relation("Base", "Child", "child"),
    relation("Child", "Child", "next"),
  ];
  const routes = routeDiagramRelationships(edges, cards, [], measure);
  expect(routes).toHaveLength(edges.length);
  expect(routeDiagramRelationships([...edges].reverse(), new Map([...cards].reverse()), [], measure)).toEqual(routes);
  const ports = new Set<string>();
  for (const [i, edge] of routes.entries()) {
    const { points, arrowhead, labelBounds } = edge;
    for (const point of [points[0], points.at(-1)!]) {
      const key = JSON.stringify(point);
      expect(ports.has(key)).toBe(false);
      ports.add(key);
    }
    const [bend, tip] = points.slice(-2);
    expect(Math.hypot(bend.x - tip.x, bend.y - tip.y)).toBeGreaterThanOrEqual(edge.kind === "association" ? 12 : 26);
    for (const card of cards.values()) {
      expect(overlaps(card, arrowhead)).toBe(false);
      if (labelBounds) expect(overlaps(card, labelBounds)).toBe(false);
    }
    if (edge.label) expect(labelBounds?.width).toBe(measure(edge.label).width);
    for (const other of routes.slice(i + 1)) {
      expect(overlaps(arrowhead, other.arrowhead)).toBe(false);
      if (labelBounds && other.labelBounds) expect(overlaps(labelBounds, other.labelBounds)).toBe(false);
    }
    for (const other of routes) {
      for (let j = 1; j < other.points.length; j++) {
        const a = other.points[j - 1];
        const b = other.points[j];
        if (other !== edge) expect(segmentCrossesBox(a, b, arrowhead)).toBe(false);
        if (labelBounds) expect(segmentCrossesBox(a, b, labelBounds)).toBe(false);
        if (other === edge) continue;
        for (let k = 1; k < points.length; k++) {
          const c = points[k - 1];
          const d = points[k];
          if (a.x === b.x && b.x === c.x && c.x === d.x) {
            expect(Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y))).toBeGreaterThanOrEqual(Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)));
          }
          if (a.y === b.y && b.y === c.y && c.y === d.y) {
            expect(Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x))).toBeGreaterThanOrEqual(Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)));
          }
        }
      }
    }
  }
});

test("coincident and nearly touching cards still produce visible routes", () => {
  const cards = new Map([["A", box(100, 100)], ["B", box(100, 100)], ["C", box(242, 100)]]);
  const routes = routeDiagramRelationships([
    relation("A", "B", "peer"),
    relation("B", "A", "owner"),
    relation("A", "C", "", "generalization"),
  ], cards, [], measure);
  expect(routes).toHaveLength(3);
  for (const edge of routes) {
    expect(edge.points.length).toBeGreaterThan(2);
    expect(edge.points.some(({ x, y }) => x < 100 || x > 382 || y < 100 || y > 200)).toBe(true);
  }
});

test("crossing shafts leave a short gap with no extra arrow approach", () => {
  const sources = ["A", "B", "C"];
  const targets = ["X", "Y", "Z"];
  const cards = new Map([
    ...sources.map((id, i) => [id, box(90, 50 + 155 * i)] as const),
    ...targets.map((id, i) => [id, box(470, 50 + 155 * i)] as const),
  ]);
  const edges = sources.flatMap(source => targets.map(target => relation(source, target, "", "realization")));
  const routes = routeDiagramRelationships(edges, cards, [], measure);
  const gaps = routes.flatMap(route => [...route.path.matchAll(/L ([\d.]+) ([\d.]+) M ([\d.]+) ([\d.]+)/g)]);
  expect(gaps.length).toBeGreaterThan(0);
  for (const [, x, y, nextX, nextY] of gaps) {
    expect(Math.hypot(Number(x) - Number(nextX), Number(y) - Number(nextY))).toBeCloseTo(8);
  }
  for (const route of routes) {
    const [start, end] = route.points.slice(-2);
    expect(route.path.endsWith(`L ${end.x} ${end.y}`)).toBe(true);
    expect(Math.hypot(start.x - end.x, start.y - end.y)).toBeGreaterThanOrEqual(26);
  }
});

test("a long property name starts near the target on a clear association", () => {
  const cards = new Map([["Source", box(100, 100)], ["Target", box(840, 100)]]);
  const [route] = routeDiagramRelationships([
    relation("Source", "Target", "longPropertyName, anotherLongPropertyName"),
  ], cards, [], measure);
  const caption = route.labelBounds!;
  const tip = route.points.at(-1)!;
  expect(route.points).toHaveLength(2);
  expect(tip.x - caption.left - caption.width).toBeCloseTo(5);
  expect(overlaps(caption, route.arrowhead)).toBe(false);
});

test("the upper BluePlay association keeps its top approach and caption while Image moves sideways", () => {
  const cards = new Map([
    ["World", box(110, 135, 200, 84)], ["Actor", box(470, 135, 200, 84)], ["Image", box(830, 135, 200, 84)],
    ["MyWorld", box(110, 275, 200, 84)], ["Dog", box(470, 335, 200, 84)],
  ]);
  const edges = [
    relation("Actor", "World", "world"),
    relation("Actor", "Image", "image"),
    relation("World", "Image", "background"),
    relation("Dog", "Actor", "", "generalization"),
    relation("MyWorld", "World", "", "generalization"),
  ];
  for (const x of [790, 810, 830]) {
    cards.set("Image", box(x, 135, 200, 84));
    const routes = routeDiagramRelationships(edges, cards, [], label => ({ width: 7.2 * label.length + 6, height: 20 }));
    const background = routes.find(route => route.label === "background")!;
    const image = routes.find(route => route.label === "image")!;
    const upper = background.labelBounds!;
    const lower = image.labelBounds!;
    const [bend, tip] = background.points.slice(-2);
    expect(background.points).toHaveLength(4);
    expect(tip.y).toBe(135);
    expect(bend.x).toBe(tip.x);
    expect(bend.y).toBeLessThan(tip.y);
    expect(upper.top + upper.height).toBeLessThan(Math.min(...background.points.map(point => point.y)));
    expect(lower.top - upper.top - upper.height).toBeGreaterThanOrEqual(10);
  }
});

test("World background continues straight down beside the intervening cards", () => {
  const cards = new Map([
    ["World", box(100, 0, 200, 84)], ["MyWorld", box(100, 140, 200, 84)],
    ["Functions", box(100, 280, 200, 84)], ["Image", box(40, 420, 200, 84)],
  ]);
  const edges = [relation("MyWorld", "World", "", "generalization"), relation("World", "Image", "background")];
  const [parent, background] = routeDiagramRelationships(edges, cards, [], measure);
  expect(parent.points).toEqual([{ x: 200, y: 140 }, { x: 200, y: 84 }]);
  expect(background.points).toEqual([{ x: 100, y: 71 }, { x: 92, y: 71 }, { x: 92, y: 420 }]);
  expect(background.arrowhead.left + background.arrowhead.width / 2).toBe(92);
  expect(overlaps(background.arrowhead, background.labelBounds!)).toBe(false);

  const obstacle = box(82, 412, 6, 8);
  const [sameParent, detour] = routeDiagramRelationships(edges, cards, [obstacle], measure);
  expect(sameParent).toEqual(parent);
  expect(overlaps(detour.arrowhead, obstacle)).toBe(false);
  expect(detour.points.at(-1)?.x).toBe(96);
});
