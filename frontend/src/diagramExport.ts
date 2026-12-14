import { associationMarker, inheritanceMarkerPath, inheritanceMarkerSize, inheritanceMarkerTip } from "./diagramLayout";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CardBackground = "original" | "white" | "transparent";

interface DiagramCard {
  id: string;
  name: string;
  box: Box;
  render: (background: CardBackground) => string;
}

interface DiagramArrow {
  source: string;
  target: string;
  boxes: Box[];
  svg: string;
}

export interface DiagramExport {
  cards: DiagramCard[];
  arrows: DiagramArrow[];
}

interface DiagramSelection {
  cards: string;
  arrows: string;
  bounds: Box;
}

const ink = "#242424";
const edgeInk = "#4a4640";
const paper = "#faf9f4";
const font = "Arial, sans-serif";
const mono = "monospace";
const escape = (text: string) => text.replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]!,
);
const n = (value: number) => Number(value.toFixed(2));
const boxAttrs = ({ x, y, width, height }: Box) =>
  `x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height)}"`;

function text(value: string, x: number, y: number, size: number, options = "") {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" dominant-baseline="central" ${options}>${escape(value)}</text>`;
}

function line(x: number, y: number, width: number, stroke: string) {
  return `<path d="M${n(x)} ${n(y)}h${n(width)}" stroke="${stroke}"/>`;
}

function cardTitle(title: Element, boxFor: (element: Element) => Box, background?: string) {
  const center = (node: Element, options = "") => {
    const box = boxFor(node);
    const backdrop = background
      ? `<rect ${boxAttrs({ ...box, x: box.x - 3, width: box.width + 6 })} fill="${background}"/>`
      : "";
    return backdrop + text(node.textContent?.trim() ?? "", box.x + box.width / 2, box.y + box.height / 2,
      parseFloat(getComputedStyle(node).fontSize), `text-anchor="middle" ${options}`);
  };
  const stereotype = title.querySelector("small");
  const name = title.querySelector("b") ?? title;
  return (stereotype ? center(stereotype) : "") + center(name, 'font-weight="700"');
}

function umlCard(card: HTMLElement, box: Box, boxFor: (element: Element) => Box, index: number, uncompiled: boolean) {
  const appearance = getComputedStyle(card);
  const border = appearance.borderTopColor;
  const clip = `card-${index}`;
  const header = card.querySelector(".uml-header")!;
  const title = header.querySelector(".uml-title")!;
  const expanded = card.dataset.umlView === "preview" || card.dataset.umlView === "full";
  const mark = uncompiled ? `<rect ${boxAttrs(expanded ? boxFor(header) : box)} fill="url(#uncompiled)"/>` : "";
  const sections = [...card.querySelectorAll<HTMLElement>(".uml-members")];
  const lists = sections.map((section, listIndex) => {
    const bounds = boxFor(section);
    const members = [...section.querySelectorAll(".uml-member")];
    const rowHeight = members.length ? boxFor(members[0]).height : 16;
    const rows = members.slice(0, Math.ceil((bounds.height - 1) / rowHeight));
    const key = `${clip}-rows-${listIndex}`;
    return line(bounds.x, bounds.y + 0.5, bounds.width, border)
      + `<clipPath id="${key}"><rect ${boxAttrs(bounds)}/></clipPath><g clip-path="url(#${key})" font-family="${mono}">`
      + rows.map((row, i) => text(row.textContent ?? "", bounds.x + 7, bounds.y + 1 + rowHeight * (i + 0.5),
        parseFloat(getComputedStyle(row).fontSize))).join("")
      + "</g>";
  }).join("");
  const original = appearance.backgroundColor;
  const originalTitle = mark + cardTitle(title, boxFor, uncompiled ? original : undefined);
  const plainTitle = uncompiled ? cardTitle(title, boxFor) : originalTitle;
  return (background: CardBackground) => {
    const fill = background === "original" ? original : background === "white" ? "white" : "none";
    return `<rect ${boxAttrs(box)} fill="${fill}" stroke="${border}"/>`
      + `<clipPath id="${clip}"><rect ${boxAttrs(box)}/></clipPath><g clip-path="url(#${clip})">`
      + (background === "original" ? originalTitle : plainTitle) + lists + "</g>";
  };
}

// Reuse the live geometry and routed paths. Build native SVG so the same
// preview can be downloaded as a vector or rasterized without HTML in SVG.
export function captureDiagram(layer: HTMLElement): DiagramExport | undefined {
  const origin = layer.getBoundingClientRect();
  const boxFor = (element: Element): Box => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.x - origin.x,
      y: rect.y - origin.y,
      width: rect.width,
      height: rect.height,
    };
  };
  const files = [...layer.querySelectorAll<HTMLElement>(":scope > .classcard")]
    .filter(card => getComputedStyle(card).visibility === "visible")
    .sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex));
  let index = 0;
  const cards = files.flatMap(file =>
    [...file.querySelectorAll<HTMLElement>(":scope > article")].map(card => {
      const box = boxFor(card);
      const id = (card.dataset.diagramItem ?? file.dataset.diagramFile)!;
      const name = card.querySelector(".uml-title b")?.textContent?.trim() ?? id;
      const render = umlCard(card, box, boxFor, ++index, file.classList.contains("uncompiled"));
      return { id, name, box, render };
    }),
  );
  if (!cards.length) return undefined;

  const arrows = [...layer.parentElement!.querySelectorAll<SVGElement>("[data-diagram-source]")]
    .flatMap(group => {
      const path = group.querySelector<SVGPathElement>(":scope > path");
      const d = path?.getAttribute("d");
      if (!path || !d) return [];
      const offset = boxFor(group.closest("svg")!);
      const bounds = path.getBBox();
      const boxes = [{ x: bounds.x + offset.x, y: bounds.y + offset.y, width: bounds.width, height: bounds.height }];
      const association = path.classList.contains("association");
      const dashed = path.classList.contains("realization");
      const line = `<path d="${escape(d)}" stroke="${edgeInk}" fill="none" stroke-width="${association ? 1.2 : 1.5}" ${dashed ? 'stroke-dasharray="6 4"' : ""} marker-end="url(#${association ? "association" : "inheritance"})"/>`;
      const label = group.querySelector("text");
      if (label) boxes.push(boxFor(label));
      const labelSize = label ? parseFloat(getComputedStyle(label).fontSize) : 0;
      const caption = label ? text(label.textContent ?? "", Number(label.getAttribute("x")), Number(label.getAttribute("y")),
        labelSize, `font-family="${mono}" text-anchor="middle" stroke="${paper}" stroke-width="4" paint-order="stroke"`) : "";
      const svg = `<g transform="translate(${n(offset.x)} ${n(offset.y)})">${line}${caption}</g>`;
      return [{ source: group.dataset.diagramSource!, target: group.dataset.diagramTarget!, boxes, svg }];
    });
  return { cards, arrows };
}

export function selectDiagram(diagram: DiagramExport, excluded: ReadonlySet<string>, relationships: boolean,
  cardBackground: CardBackground = "original"): DiagramSelection | undefined {
  const cards = diagram.cards.filter(card => !excluded.has(card.id));
  if (!cards.length) return undefined;
  const included = new Set(cards.map(card => card.id));
  const arrows = relationships
    ? diagram.arrows.filter(arrow => included.has(arrow.source) && included.has(arrow.target))
    : [];
  const boxes = [...cards.map(card => card.box), ...arrows.flatMap(arrow => arrow.boxes)];
  const x = Math.floor(Math.min(...boxes.map(box => box.x))) - 24;
  const y = Math.floor(Math.min(...boxes.map(box => box.y))) - 24;
  const right = Math.ceil(Math.max(...boxes.map(box => box.x + box.width))) + 24;
  const bottom = Math.ceil(Math.max(...boxes.map(box => box.y + box.height))) + 24;
  return { cards: cards.map(card => card.render(cardBackground)).join(""), arrows: arrows.map(arrow => arrow.svg).join(""),
    bounds: { x, y, width: right - x, height: bottom - y } };
}

export function diagramSvg(diagram: DiagramSelection, background: boolean, size: Pick<Box, "width" | "height"> = diagram.bounds) {
  const { x, y, width, height } = diagram.bounds;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${x} ${y} ${width} ${height}" fill="${ink}" font-family="${font}">
  <defs>
    <pattern id="uncompiled" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <path d="M1 0v10" stroke="#242424" stroke-opacity=".24" stroke-width="2"/>
    </pattern>
    <marker id="inheritance" viewBox="0 0 ${inheritanceMarkerSize} ${inheritanceMarkerSize}" refX="${inheritanceMarkerTip.x}" refY="${inheritanceMarkerTip.y}" markerWidth="${inheritanceMarkerSize}" markerHeight="${inheritanceMarkerSize}" markerUnits="userSpaceOnUse" orient="auto">
      <path d="${inheritanceMarkerPath}" stroke="${edgeInk}" stroke-width="1.5" fill="${background ? paper : "white"}"/>
    </marker>
    <marker id="association" viewBox="0 0 ${associationMarker.width} ${associationMarker.height}" refX="${associationMarker.tip.x}" refY="${associationMarker.tip.y}" markerWidth="${associationMarker.width}" markerHeight="${associationMarker.height}" markerUnits="userSpaceOnUse" orient="auto">
      <path d="${associationMarker.path}" stroke="${edgeInk}" stroke-width="1.5" fill="none"/>
    </marker>
  </defs>${background ? `<rect ${boxAttrs(diagram.bounds)} fill="${paper}"/>` : ""}${diagram.arrows}${diagram.cards}</svg>`;
}

export function diagramPngSize({ width, height }: Box, scale: number) {
  // Bound memory use for projects with very large or widely spaced cards.
  const safeScale = Math.min(scale, 8192 / Math.max(width, height), Math.sqrt(16_000_000 / width / height));
  return { width: Math.max(1, Math.floor(width * safeScale)), height: Math.max(1, Math.floor(height * safeScale)) };
}

export async function diagramPng(svg: string, size: { width: number; height: number }) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable.");
    context.drawImage(image, 0, 0, size.width, size.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(png => {
      if (png) resolve(png);
      else reject(new Error("PNG encoding failed."));
    }, "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
