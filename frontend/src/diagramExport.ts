import { downloadFile } from "./projectBrowserIO";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DiagramExport {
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
        summary.x + 7, summary.y + summary.height / 2, 11) : "")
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
  const cardBoxes: Box[] = [];
  const cards = files.flatMap(file => {
    const articles = [...file.querySelectorAll<HTMLElement>(":scope > article")];
    return (articles.length ? articles : [file]).map(card => {
      const box = relativeBox(card, origin);
      const index = cardBoxes.push(box);
      return articles.length
        ? umlCard(card, box, origin, index, file.classList.contains("test-card"))
        : compactCard(card, box, origin, index);
    });
  });
  if (!cards.length) return undefined;

  const arrowBoxes: Box[] = [];
  const arrows = [...layer.parentElement!.querySelectorAll<SVGSVGElement>(".uml-relations, .inheritance-edge")]
    .map(svg => {
      const offset = relativeBox(svg, origin);
      const paths = [...svg.querySelectorAll<SVGPathElement>(":scope > path")].map(path => {
        const d = path.getAttribute("d");
        if (!d) return "";
        const box = path.getBBox();
        arrowBoxes.push({ x: box.x + offset.x, y: box.y + offset.y, width: box.width, height: box.height });
        const association = path.classList.contains("association");
        const dashed = path.classList.contains("realization");
        return `<path d="${escape(d)}" stroke="${edgeInk}" fill="none" stroke-width="${association ? 1.2 : 1.5}" ${dashed ? 'stroke-dasharray="6 4"' : ""} marker-end="url(#${association ? "association" : "inheritance"})"/>`;
      });
      const labels = [...svg.querySelectorAll("text")].map(label => {
        arrowBoxes.push(relativeBox(label, origin));
        return text(label.textContent ?? "", Number(label.getAttribute("x")), Number(label.getAttribute("y")) - 8,
          12, `font-family="${mono}" text-anchor="middle" stroke="${paper}" stroke-width="3" paint-order="stroke"`);
      });
      return `<g transform="translate(${n(offset.x)} ${n(offset.y)})">${paths.join("")}${labels.join("")}</g>`;
    });
  const boxes = [...cardBoxes, ...arrowBoxes];
  const x = Math.floor(Math.min(...boxes.map(box => box.x))) - 24;
  const y = Math.floor(Math.min(...boxes.map(box => box.y))) - 24;
  const right = Math.ceil(Math.max(...boxes.map(box => box.x + box.width))) + 24;
  const bottom = Math.ceil(Math.max(...boxes.map(box => box.y + box.height))) + 24;
  return { cards: cards.join(""), arrows: arrows.join(""), bounds: { x, y, width: right - x, height: bottom - y } };
}

export function diagramSvg(diagram: DiagramExport, background: boolean, relationships: boolean, size: Pick<Box, "width" | "height"> = diagram.bounds) {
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
  </defs>${background ? `<rect ${boxAttrs(diagram.bounds)} fill="${paper}"/>` : ""}${relationships ? diagram.arrows : ""}${diagram.cards}</svg>`;
}

export function diagramPngSize({ width, height }: Box, scale: number) {
  // Bound memory use for projects with very large or widely spaced cards.
  const safeScale = Math.min(scale, 8192 / Math.max(width, height), Math.sqrt(16_000_000 / width / height));
  return { width: Math.max(1, Math.floor(width * safeScale)), height: Math.max(1, Math.floor(height * safeScale)) };
}

export async function downloadDiagramPng(url: string, size: { width: number; height: number }, fileName: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable.");
  context.drawImage(image, 0, 0, size.width, size.height);
  const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!png) throw new Error("PNG encoding failed.");
  downloadFile(new Uint8Array(await png.arrayBuffer()), "image/png", fileName);
}
