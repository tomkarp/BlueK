import type { ClassMeta, ManifestConstructor, ProjectFile, TypeRef } from "../../runtime-contract/src/index";
import { bluePlayFunctions } from "./bluePlayApi";
import { bluePlayLibraryFiles } from "./bluePlayCards";
import { diagramPath, routeDiagramLink, routeInheritanceLink, type DiagramBounds } from "./diagramLayout";

function compactDefaultExpression(source = ""): string {
  const [firstLine, ...remainingLines] = source.split(/\r\n|[\r\n]/);
  const characters = Array.from(firstLine.trimEnd());
  const maxLength = 24;
  if (!characters.length) return "…";
  if (firstLine.startsWith('"')) {
    const openingLength = firstLine.startsWith('"""') ? 3 : 1;
    const closed = firstLine.endsWith('"'.repeat(openingLength));
    if (closed && !remainingLines.length && characters.length <= 5 + 2 * openingLength) {
      return firstLine;
    }
    const prefix = characters.slice(openingLength, openingLength + 5).join("");
    return `"${prefix}…"`;
  }
  if (characters.length <= maxLength && !remainingLines.length) return firstLine;
  return characters.slice(0, maxLength - 1).join("").trimEnd() + "…";
}

export function formatUmlParameters(parameters: ManifestConstructor["parameters"]): string {
  return parameters.map(({ name, type, hasDefault, defaultValueSource }) =>
    `${name}: ${type.displayName}${hasDefault ? ` = ${compactDefaultExpression(defaultValueSource)}` : ""}`,
  ).join(", ");
}

export interface UmlRelation {
  source: string;
  target: string;
  kind: "generalization" | "realization" | "association";
  label: string;
}

export function umlClassesByFile(classes: readonly ClassMeta[], files: readonly ProjectFile[]) {
  const fileIds = new Map(files.map((file) => [file.fileName, file.id]));
  const bluePlayIds = new Map(bluePlayLibraryFiles
    .filter((file) => file.kind === "class" && fileIds.get(file.fileName) === file.id)
    .map((file) => [file.fileName.slice(0, -3), file.id]));
  const result = new Map<string, ClassMeta[]>();
  for (const item of classes) {
    const fileId = item.kind === "functions" ? fileIds.get(item.id)
      : item.builtin ? bluePlayIds.get(item.name)
      : item.location && fileIds.get(item.location.fileName);
    if (fileId === undefined) continue;
    const group = result.get(fileId) ?? [];
    group.push(item);
    result.set(fileId, group);
  }
  const libraryFunctions = bluePlayLibraryFiles.find(file => file.kind === "functions");
  if (libraryFunctions && fileIds.get(libraryFunctions.fileName) === libraryFunctions.id) {
    result.set(libraryFunctions.id, [{
      id: libraryFunctions.id,
      name: libraryFunctions.fileName.slice(0, -3),
      kind: "functions",
      builtin: true,
      constructors: [],
      methods: bluePlayFunctions,
      properties: [],
      supertypes: [],
      typeParameters: [],
    }]);
  }
  return result;
}

export function withoutPrivateUmlElements(groups: ReadonlyMap<string, ClassMeta[]>) {
  return new Map([...groups].map(([fileId, items]) => [
    fileId,
    items.map(item => ({
      ...item,
      properties: item.properties.filter(property => property.visibility !== "private"),
      methods: item.methods.filter(method => method.visibility !== "private"),
    })),
  ]));
}

const collectionTypes = new Set([
  "Array", "Iterable", "Collection", "List", "Set", "Map",
  "MutableIterable", "MutableCollection", "MutableList", "MutableSet", "MutableMap",
]);

function associationTargets(
  type: TypeRef,
  byName: ReadonlyMap<string, ClassMeta>,
  typeParameters: readonly string[],
): string[] {
  if (typeParameters.includes(type.classifier)) return [];
  const target = byName.get(type.classifier);
  if (target) return [target.id];
  if (!collectionTypes.has(type.classifier)) return [];
  return type.arguments.flatMap((argument) => associationTargets(argument, byName, typeParameters));
}

export function umlRelations(classes: readonly ClassMeta[], showAssociations: boolean): UmlRelation[] {
  const classNodes = classes.filter((item) => item.kind !== "functions");
  const byName = new Map(classNodes.map((item) => [item.name, item]));
  return classNodes.flatMap((item) => {
    const edges: UmlRelation[] = item.supertypes.flatMap((type) => {
      const parent = byName.get(type.classifier);
      if (!parent) return [];
      return [{
        source: item.id,
        target: parent.id,
        kind: parent.kind === "interface" && item.kind !== "interface" ? "realization" : "generalization",
        label: "",
      }];
    });
    if (!showAssociations) return edges;
    const labelsByTarget = new Map<string, string[]>();
    for (const property of item.properties) {
      if (property.inheritedFrom || property.generated) continue;
      for (const target of new Set(associationTargets(property.type, byName, item.typeParameters))) {
        const labels = labelsByTarget.get(target) ?? [];
        labels.push(property.name);
        labelsByTarget.set(target, labels);
      }
    }
    for (const [target, labels] of labelsByTarget) {
      edges.push({ source: item.id, target, kind: "association", label: labels.join(", ") });
    }
    return edges;
  });
}

export function measureUmlRelations(layer: HTMLElement, relations: readonly UmlRelation[], labelScale: number) {
  const origin = layer.getBoundingClientRect();
  const relativeBounds = (element: HTMLElement): DiagramBounds => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left - origin.left,
      top: rect.top - origin.top,
      width: rect.width,
      height: rect.height,
    };
  };
  const bounds = new Map<string, DiagramBounds & { zIndex: number }>();
  for (const card of layer.querySelectorAll<HTMLElement>("[data-uml-class], [data-diagram-fallback]")) {
    if (getComputedStyle(card).visibility === "hidden") continue;
    const file = card.closest<HTMLElement>(".classcard");
    bounds.set((card.dataset.umlClass ?? card.dataset.diagramFile)!, {
      ...relativeBounds(card),
      zIndex: Number(file?.style.zIndex ?? 0),
    });
  }
  const obstacles = [...layer.querySelectorAll<HTMLElement>(".uml-functions[data-diagram-item], .readme-card")].map(relativeBounds);
  const allBounds = [...bounds.values(), ...obstacles];
  const measured: Array<UmlRelation & { path: string; x: number; y: number; zIndex: number }> = [];
  const arrowheads = new Map<DiagramBounds, DiagramBounds[]>();
  for (const relation of relations) {
    const from = bounds.get(relation.source);
    const to = bounds.get(relation.target);
    if (!from || !to) continue;
    const others = allBounds.filter(box => box !== from && box !== to);
    const separate = relation.kind === "association" && relations.some(edge =>
      edge !== relation && (
        edge.source === relation.source && edge.target === relation.target ||
        edge.source === relation.target && edge.target === relation.source
      ),
    );
    const points = relation.kind === "association"
      ? routeDiagramLink(from, to, others, separate)
      : routeInheritanceLink(from, to, others, arrowheads);
    if (!points) continue;
    const segments = points.slice(1).map((end, index) => {
      const start = points[index];
      return { start, end, length: Math.hypot(end.x - start.x, end.y - start.y) };
    }).sort((a, b) => b.length - a.length);
    const candidates = segments.flatMap(({ start, end }) => [0.5, 0.65, 0.35].map(t => ({
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t + (start.y === end.y || start.x !== end.x ? -5 : 0),
    })));
    const halfWidth = relation.label.length * 3.6 * labelScale;
    const labelPosition = candidates.find(({ x, y }) => allBounds.every(card =>
      x + halfWidth < card.left || x - halfWidth > card.left + card.width ||
      y < card.top || y - 14 * labelScale > card.top + card.height,
    )) ?? candidates[0];
    measured.push({ ...relation, path: diagramPath(points), ...labelPosition, zIndex: Math.max(from.zIndex, to.zIndex) });
  }
  return measured;
}
