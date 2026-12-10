interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DiagramCard {
  id: string;
  name: string;
  box: Box;
  svg: string;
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

function relativeBox(element: Element, origin: DOMRect | Box): Box {
  const box = element.getBoundingClientRect();
  return { x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height };
}

function text(value: string, x: number, y: number, size: number, options = "") {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" dominant-baseline="central" ${options}>${escape(value)}</text>`;
}

function line(x: number, y: number, width: number, stroke: string) {
  return `<path d="M${n(x)} ${n(y)}h${n(width)}" stroke="${stroke}"/>`;
}

function cardTitle(title: Element, origin: DOMRect) {
  const center = (node: Element, options = "") => {
    const box = relativeBox(node, origin);
    return text(node.textContent?.trim() ?? "", box.x + box.width / 2, box.y + box.height / 2,
      parseFloat(getComputedStyle(node).fontSize), `text-anchor="middle" ${options}`);
  };
  const stereotype = title.querySelector("small");
  const name = title.querySelector("b, strong") ?? title;
  return (stereotype ? center(stereotype) : "") + center(name, 'font-weight="700"');
}

function umlCard(card: HTMLElement, box: Box, origin: DOMRect, index: number, test: boolean) {
  const functions = card.classList.contains("uml-functions");
  const fill = functions ? "#edf0f2" : test ? "#e7f2db" : "#fff3da";
  const border = functions ? "#626a73" : test ? "#356035" : "#6c5135";
  const clip = `card-${index}`;
  const title = card.querySelector(".uml-title")!;
  const sections = [...card.querySelectorAll<HTMLElement>(".uml-members")];
  const lists = sections.map((section, listIndex) => {
    const bounds = relativeBox(section, origin);
    const members = [...section.querySelectorAll(".uml-member")];
    const rowHeight = members[0]?.getBoundingClientRect().height || 16;
    const rows = members.slice(0, Math.ceil((bounds.height - 1) / rowHeight));
    const key = `${clip}-rows-${listIndex}`;
    return line(bounds.x, bounds.y + 0.5, bounds.width, border)
      + `<clipPath id="${key}"><rect ${boxAttrs(bounds)}/></clipPath><g clip-path="url(#${key})" font-family="${mono}">`
      + rows.map((row, i) => text(row.textContent ?? "", bounds.x + 7, bounds.y + 1 + rowHeight * (i + 0.5),
        parseFloat(getComputedStyle(row).fontSize))).join("")
      + "</g>";
  }).join("");
  const disclosures = card.querySelector(".uml-member-disclosures");
  const summary = disclosures && relativeBox(disclosures, origin);
  return `<rect ${boxAttrs(box)} fill="${fill}" stroke="${border}" ${functions ? 'stroke-dasharray="3 3"' : ""}/>`
    + `<clipPath id="${clip}"><rect ${boxAttrs(box)}/></clipPath><g clip-path="url(#${clip})">`
    + cardTitle(title, origin) + lists
    + (summary ? line(summary.x, summary.y, summary.width, "#b8aa94")
      + text([...disclosures!.children].map(node => node.textContent?.trim()).join("   "),
        summary.x + 7, summary.y + summary.height / 2, parseFloat(getComputedStyle(disclosures!.children[0]!).fontSize)) : "")
    + "</g>";
}

function compactCard(card: HTMLElement, box: Box, origin: DOMRect, index: number) {
  const test = card.classList.contains("test-card");
  const fill = test ? "#c9e6aa" : "#f5c889";
  const header = card.querySelector(".card-header")!;
  const body = relativeBox(card.querySelector(".card-body")!, origin);
  const clip = `card-${index}`;
  return `<rect ${boxAttrs(box)} rx="10" fill="${fill}" stroke="${ink}" stroke-width="2"/>`
    + `<clipPath id="${clip}"><rect ${boxAttrs(box)} rx="10"/></clipPath><g clip-path="url(#${clip})">`
    + (card.classList.contains("uncompiled") ? `<rect ${boxAttrs(body)} fill="url(#uncompiled)"/>` : "")
    + line(box.x, body.y, box.width, ink) + cardTitle(header, origin) + "</g>";
}

// Reuse the live geometry and routed paths. Build native SVG so the same
// preview can be downloaded as a vector or rasterized without HTML in SVG.
export function captureDiagram(layer: HTMLElement): DiagramExport | undefined {
  const origin = layer.getBoundingClientRect();
  const files = [...layer.querySelectorAll<HTMLElement>(":scope > .classcard")]
    .filter(card => getComputedStyle(card).visibility === "visible")
    .sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex));
  let index = 0;
  const cards = files.flatMap(file => {
    const articles = [...file.querySelectorAll<HTMLElement>(":scope > article")];
    return (articles.length ? articles : [file]).map(card => {
      const box = relativeBox(card, origin);
      const id = (card.dataset.diagramItem ?? file.dataset.diagramFile)!;
      const name = card.querySelector(".uml-title b, .card-header strong")?.textContent?.trim() ?? id;
      index++;
      const svg = articles.length
        ? umlCard(card, box, origin, index, file.classList.contains("test-card"))
        : compactCard(card, box, origin, index);
      return { id, name, box, svg };
    });
  });
  if (!cards.length) return undefined;

  const arrows = [...layer.parentElement!.querySelectorAll<SVGElement>("[data-diagram-source]")]
    .flatMap(group => {
      const path = group.querySelector<SVGPathElement>(":scope > path");
      const d = path?.getAttribute("d");
      if (!path || !d) return [];
      const offset = relativeBox(group.closest("svg")!, origin);
      const bounds = path.getBBox();
      const boxes = [{ x: bounds.x + offset.x, y: bounds.y + offset.y, width: bounds.width, height: bounds.height }];
      const association = path.classList.contains("association");
      const dashed = path.classList.contains("realization");
      const line = `<path d="${escape(d)}" stroke="${edgeInk}" fill="none" stroke-width="${association ? 1.2 : 1.5}" ${dashed ? 'stroke-dasharray="6 4"' : ""} marker-end="url(#${association ? "association" : "inheritance"})"/>`;
      const label = group.querySelector("text");
      if (label) boxes.push(relativeBox(label, origin));
      const labelSize = label ? parseFloat(getComputedStyle(label).fontSize) : 0;
      const caption = label ? text(label.textContent ?? "", Number(label.getAttribute("x")), Number(label.getAttribute("y")) - labelSize * 2 / 3,
        labelSize, `font-family="${mono}" text-anchor="middle" stroke="${paper}" stroke-width="3" paint-order="stroke"`) : "";
      const svg = `<g transform="translate(${n(offset.x)} ${n(offset.y)})">${line}${caption}</g>`;
      return [{ source: group.dataset.diagramSource!, target: group.dataset.diagramTarget!, boxes, svg }];
    });
  return { cards, arrows };
}

export function selectDiagram(diagram: DiagramExport, excluded: ReadonlySet<string>, relationships: boolean): DiagramSelection | undefined {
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
  return { cards: cards.map(card => card.svg).join(""), arrows: arrows.map(arrow => arrow.svg).join(""),
    bounds: { x, y, width: right - x, height: bottom - y } };
}

export function diagramSvg(diagram: DiagramSelection, background: boolean, size: Pick<Box, "width" | "height"> = diagram.bounds) {
  const { x, y, width, height } = diagram.bounds;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${x} ${y} ${width} ${height}" fill="${ink}" font-family="${font}">
  <defs>
    <pattern id="uncompiled" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <path d="M0 0v13" stroke="#847f76" stroke-width="4"/>
    </pattern>
    <marker id="inheritance" viewBox="0 0 14 14" refX="13" refY="7" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto">
      <path d="M1 1L13 7L1 13Z" stroke="${edgeInk}" fill="${background ? paper : "white"}"/>
    </marker>
    <marker id="association" viewBox="0 0 10 12" refX="9" refY="6" markerWidth="10" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto">
      <path d="M1 1L9 6L1 11" stroke="${edgeInk}" fill="none"/>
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
