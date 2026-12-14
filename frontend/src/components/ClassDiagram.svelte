<script lang="ts">
  import { useLanguage } from "../i18n/Language.svelte";
  const language = useLanguage();
  const t = language.t;
  import { untrack } from "svelte";
  import { arrangeDiagram, associationMarker, inheritanceMarkerPath, inheritanceMarkerSize, inheritanceMarkerTip } from "../diagramLayout";
  import { captureDiagram } from "../diagramExport";
  import { compactInheritanceLinks } from "../classDiagramInteraction";
  import { formatUmlParameters, measureUmlRelations, umlClassesByFile, umlRelations, withoutPrivateUmlElements, type UmlRelation } from "../umlModel";
  import type { ClassMeta, ProjectFile, SourceLocation } from "../../../runtime-contract/src/index";

  import type { BenchObject } from "../uiTypes";
  import type { CardPosition } from "../uiTypes";
  interface Props {
    showAssociations: boolean;
    showFunctions: boolean;
    showPrivateElements: boolean;
    markDerivedProperties: boolean;
    umlMemberLimit: number;
    diagramZoom: number;
    applyAutoLayout: (positions: Record<string, CardPosition>) => void;
    classes: readonly ClassMeta[];
    compiledCurrent: boolean;
    documentVersion: number;
    revealPosition: (fileName: string, line: number, column: number) => Promise<void>;
    testFileIds?: string[];
    showTestClasses?: boolean;
    inheritanceMode: boolean;
    inheritanceSelection: string;
    showInheritance: boolean;
    readme: string;
    displayFiles: ProjectFile[];
    displayCardPositions: CardPosition[];
    displayCardLayers: number[];
    uncompiled: boolean;
    bringCardToFront: (file: ProjectFile) => void;
    selectCard: (file: ProjectFile, index: number) => void;
    beginCardDrag: (
      event: PointerEvent,
      file: ProjectFile,
    ) => void;
    openEditor: (file?: ProjectFile) => void;
    openMenu: (
      event: MouseEvent,
      file?: ProjectFile,
      object?: BenchObject,
    ) => void;
    isBluePlayLibraryFile: (file: ProjectFile) => boolean;
    openBluePlayApi: (file: ProjectFile) => void;
    openReadme: () => void;
  }

  let {
    showAssociations,
    showFunctions,
    showPrivateElements,
    markDerivedProperties,
    umlMemberLimit,
    diagramZoom,
    applyAutoLayout,
    classes,
    compiledCurrent,
    documentVersion,
    revealPosition,
    testFileIds = [],
    showTestClasses = true,
    inheritanceMode,
    inheritanceSelection,
    showInheritance,
    readme,
    displayFiles,
    displayCardPositions,
    displayCardLayers,
    uncompiled,
    bringCardToFront,
    selectCard,
    beginCardDrag,
    openEditor,
    openMenu,
    isBluePlayLibraryFile,
    openBluePlayApi,
    openReadme,
  }: Props = $props();
  const markerId = $props.id();
  const uncompiledDescriptionId = `${markerId}-uncompiled`;
  const diagramScale = $derived(diagramZoom / 100);
  type CardView = "collapsed" | "preview" | "full";
  const nextView = { collapsed: "preview", preview: "full", full: "collapsed" } as const;
  const viewAction = {
    collapsed: "ui.diagram.expandItem",
    preview: "ui.diagram.showFullItem",
    full: "ui.diagram.collapseItem",
  } as const;

  // Keep card views scoped to the current document.
  const emptyDetails = { version: -1, views: new Map<string, CardView>() };
  let diagramDetails = $state.raw(emptyDetails);
  const currentDetails = $derived(diagramDetails.version === documentVersion ? diagramDetails : emptyDetails);

  function cycleView(id: string, view: CardView) {
    const views = new Map(currentDetails.views);
    const next = nextView[view];
    if (next === "collapsed") views.delete(id);
    else views.set(id, next);
    diagramDetails = { ...currentDetails, version: documentVersion, views };
  }

  export function collapseAll() {
    diagramDetails = { ...currentDetails, version: documentVersion, views: new Map() };
  }

  let cardLayer = $state<HTMLDivElement>();
  // Keep the last compiled projection for this document when the worker is invalidated.
  let compiled = $state.raw<{ version: number; groups: Map<string, ClassMeta[]> }>();
  $effect(() => {
    const currentClasses = classes;
    if (compiledCurrent) {
      compiled = untrack(() => ({
        version: documentVersion,
        groups: umlClassesByFile(currentClasses, displayFiles),
      }));
    }
  });
  const compiledGroups = $derived(compiled?.version === documentVersion ? compiled.groups : undefined);
  const hasClassCards = $derived(displayFiles.some(file =>
    (showTestClasses || !testFileIds.includes(file.id)) &&
    (compiledGroups?.get(file.id)?.some(item => item.kind !== "functions") ?? file.kind === "class"),
  ));
  const groups = $derived(!showPrivateElements && compiledGroups
    ? withoutPrivateUmlElements(compiledGroups)
    : compiledGroups);
  const visibleUmlClasses = $derived(displayFiles.flatMap((file) =>
    showTestClasses || !testFileIds.includes(file.id) ? groups?.get(file.id) ?? [] : [],
  ));
  const inferredLinks = $derived(compactInheritanceLinks(displayFiles).filter(({ source, target }) =>
    !compiledGroups?.has(source) || !compiledGroups.has(target),
  ));
  const relations = $derived.by(() => {
    const edges = umlRelations(visibleUmlClasses, showAssociations)
      .filter(edge => showInheritance || edge.kind === "association");
    if (!showInheritance || !inferredLinks.length) return edges;
    const endpointByFile = new Map(displayFiles.flatMap(file => {
      if (!showTestClasses && testFileIds.includes(file.id)) return [];
      if (!compiledGroups?.has(file.id)) return [[file.id, file.id] as const];
      const item = groups?.get(file.id)?.find(item => item.name === file.fileName.slice(0, -3));
      return item && item.kind !== "functions" ? [[file.id, item.id] as const] : [];
    }));
    return edges.concat(inferredLinks.flatMap(({ source, target }): UmlRelation[] => {
      const from = endpointByFile.get(source);
      const to = endpointByFile.get(target);
      return from && to ? [{ source: from, target: to, kind: "generalization", label: "" }] : [];
    }));
  });

  function measureLayout(layer: HTMLDivElement) {
    const elements = [...layer.querySelectorAll<HTMLElement>(".classcard[data-diagram-file]")]
      .filter(element => getComputedStyle(element).visibility !== "hidden");
    const filesById = new Map(displayFiles.map(file => [file.id, file]));
    const owners = new Map(elements.map(element => {
      const file = filesById.get(element.dataset.diagramFile!)!;
      const owner = displayFiles.find(candidate => candidate.fileName === file.testTarget);
      return [file.id, owner?.id ?? file.id];
    }));
    const independent = elements.filter(element => owners.get(element.dataset.diagramFile!) === element.dataset.diagramFile);
    const cards = independent.map(element => {
      const id = element.dataset.diagramFile!;
      const rect = element.getBoundingClientRect();
      let width = rect.width;
      let height = rect.height;
      for (const attached of elements) {
        if (attached === element || owners.get(attached.dataset.diagramFile!) !== id) continue;
        const bounds = attached.getBoundingClientRect();
        width = Math.max(width, 30 + bounds.width);
        height = Math.max(height, bounds.height);
      }
      const items = groups?.get(id);
      const functions = items ? items.every(item => item.kind === "functions") : filesById.get(id)?.kind === "functions";
      return { id, width, height, functions };
    });
    const fileForClass = new Map<string, string>();
    for (const [fileId, items] of groups ?? []) {
      for (const item of items) fileForClass.set(item.id, owners.get(fileId) ?? fileId);
    }
    const links = umlRelations(visibleUmlClasses, true).flatMap(edge => {
      const source = fileForClass.get(edge.source);
      const target = fileForClass.get(edge.target);
      return source && target ? [{ ...edge, source, target }] : [];
    });
    const inheritance = links.filter(edge => edge.kind !== "association");
    return arrangeDiagram(cards, [...inheritance, ...inferredLinks],
      links.filter(edge => edge.kind === "association"), layer.parentElement?.clientWidth ?? 900);
  }

  export function captureExport() {
    return cardLayer ? captureDiagram(cardLayer) : undefined;
  }

  export function autoLayout() {
    if (!cardLayer) return;
    applyAutoLayout(measureLayout(cardLayer));
    cardLayer.parentElement?.scrollTo(0, 0);
  }

  let measured = $state.raw<ReturnType<typeof measureUmlRelations>>([]);
  $effect(() => {
    if (!cardLayer || !relations.length) {
      measured = [];
      return;
    }
    const layer = cardLayer;
    const edges = relations;
    const scale = diagramScale;
    // Moving a card changes its position without necessarily resizing it.
    void displayCardPositions;
    void displayCardLayers;
    void showFunctions;
    const measure = () => { measured = measureUmlRelations(layer, edges, scale); };
    measure();
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    for (const card of layer.querySelectorAll(".classcard, [data-diagram-item]")) observer.observe(card);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  });

  function visibilityPrefix(member: { visibility: string; explicitPublic?: boolean }) {
    if (member.visibility === "private") return "− ";
    if (member.visibility === "protected") return "# ";
    if (member.visibility === "internal") return "~ ";
    return member.explicitPublic ? "+ " : "";
  }

  function jump(location: SourceLocation | undefined, file: ProjectFile) {
    if (isBluePlayLibraryFile(file)) {
      openBluePlayApi(file);
    } else if (location && compiledCurrent) {
      void revealPosition(location.fileName, location.line, location.column);
    } else {
      openEditor(file);
    }
  }
</script>

<div class="canvas">
  {#if uncompiled}
    <span id={uncompiledDescriptionId} hidden>{t("ui.diagram.uncompiledCard")}</span>
  {/if}
  {#if inheritanceMode}<div
      class="inheritance-mode-hint"
      role="status"
      aria-live="polite"
    >
      {inheritanceSelection
        ? t("ui.diagram.nowSelectItsSuperclass")
        : t("ui.diagram.selectASubclassThenItsSuperclass")}
    </div>{/if}
  {#if compiledGroups && !compiledCurrent && !inheritanceMode}
    <p class="uml-status" role="status">{t("ui.diagram.umlStale")}</p>
  {/if}
  <div class="cards" bind:this={cardLayer} style:--diagram-scale={diagramScale}>
    {#if measured.length}
      <svg class="uml-relations" aria-hidden="true" width="0" height="0">
        <defs>
          <marker id={`${markerId}-triangle`} viewBox={`0 0 ${inheritanceMarkerSize} ${inheritanceMarkerSize}`}
            refX={inheritanceMarkerTip.x} refY={inheritanceMarkerTip.y}
            markerWidth={inheritanceMarkerSize} markerHeight={inheritanceMarkerSize} markerUnits="userSpaceOnUse" orient="auto">
            <path class="uml-triangle" d={inheritanceMarkerPath} />
          </marker>
          <marker id={`${markerId}-arrow`} viewBox={`0 0 ${associationMarker.width} ${associationMarker.height}`}
            refX={associationMarker.tip.x} refY={associationMarker.tip.y}
            markerWidth={associationMarker.width} markerHeight={associationMarker.height} markerUnits="userSpaceOnUse" orient="auto">
            <path d={associationMarker.path} />
          </marker>
        </defs>
      </svg>
      {#each measured as edge (JSON.stringify([edge.source, edge.target, edge.kind]))}
        <svg class={["uml-relations", { "inheritance-edge": edge.kind === "generalization" }]} aria-hidden="true"
          style:z-index={edge.kind === "generalization" ? edge.zIndex : undefined}>
          <g data-diagram-source={edge.source} data-diagram-target={edge.target}>
            <path
              class={{
                "inheritance-shaft": edge.kind === "generalization",
                realization: edge.kind === "realization",
                association: edge.kind === "association",
              }}
              data-uml-relation={edge.kind}
              d={edge.path}
              marker-end={`url(#${markerId}-${edge.kind === "association" ? "arrow" : "triangle"})`}
            />
            {#if edge.label}<text x={edge.x} y={edge.y} dominant-baseline="central">{edge.label}</text>{/if}
          </g>
        </svg>
      {/each}
    {/if}
    <div
      role="button"
      tabindex="0"
      class:written={Boolean(readme.trim())}
      class="readme-card"
      aria-label="README.md"
      title={t("ui.diagram.rEADMEMdDescribeThisProject")}
      onclick={openReadme}
      onkeydown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openReadme();
        }
      }}
    >
      <svg viewBox="0 0 24 30" aria-hidden="true"
        ><path class="readme-sheet" d="M1.5 1.5h13l8 8v19h-21z" /><path
          class="readme-fold"
          d="M14.5 1.5l8 8h-8z"
        /><path
          class="readme-text"
          d="M5.5 13h13M5.5 16.5h13M5.5 20h13M5.5 23.5h8"
        /></svg
      >
    </div>
    {#each displayFiles as file, index (file.id)}
      {@const position = displayCardPositions[index]}
      {@const items = groups?.get(file.id)?.filter(item => showFunctions || item.kind !== "functions")}
      {#if items?.length && (showTestClasses || !testFileIds.includes(file.id))}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (The card's buttons also dispatch clicks from the keyboard.) -->
        <div
          onclick={(event) => {
            if (!(event.target instanceof Element && event.target.closest(".uml-title"))) {
              bringCardToFront(file);
            }
          }}
          class="classcard uml-file"
          data-diagram-file={file.id}
          aria-label={file.fileName.slice(0, -3)}
          class:uncompiled
          class:test-card={testFileIds.includes(file.id)}
          class:inheritance-selected={inheritanceSelection === file.id}
          style:left={`${position.x}px`}
          style:top={`${position.y}px`}
          style:--card-left={`${position.x}px`}
          style:--card-top={`${position.y}px`}
          style:z-index={displayCardLayers[index]}
        >
          {#each items as item (item.id)}
            {@const properties = item.properties.filter((property) => !property.inheritedFrom && !property.generated)}
            {@const methods = item.methods.filter((method) => !method.inheritedFrom && !method.autoGenerated)}
            {@const constructors = item.constructors.filter((constructor) => constructor.parameters.length > 0)}
            {@const operationCount = constructors.length + methods.length}
            {@const functions = item.kind === "functions"}
            {@const itemKey = JSON.stringify([file.id, item.id])}
            {@const view = currentDetails.views.get(itemKey) ?? "collapsed"}
            {@const viewLabel = t(viewAction[view], [item.name])}
            {@const moreProperties = properties.length - umlMemberLimit}
            {@const moreOperations = operationCount - umlMemberLimit}
            {@const hiddenMembers = view === "preview" ? [
              moreProperties > 0 && t(moreProperties === 1 ? "ui.diagram.oneMoreProperty" : "ui.diagram.moreProperties", [moreProperties]),
              moreOperations > 0 && t(functions
                ? moreOperations === 1 ? "ui.diagram.oneMoreFunction" : "ui.diagram.moreFunctions"
                : moreOperations === 1 ? "ui.diagram.oneMoreMethod" : "ui.diagram.moreMethods", [moreOperations]),
            ].filter(Boolean).join(" · ") : ""}
            <article data-diagram-item={item.id} data-uml-class={functions ? undefined : item.id} class:uml-functions={functions} data-uml-view={view}>
              <header class="uml-header">
                <button class="uml-title" type="button" aria-label={item.name}
                  aria-describedby={uncompiled ? uncompiledDescriptionId : undefined}
                  onpointerdown={(event) => {
                    // Dragging uses the file card's shared project coordinates.
                    if (!inheritanceMode) beginCardDrag(event, file);
                  }}
                  disabled={inheritanceMode && (
                    (item.kind !== "class" && item.kind !== "abstract") ||
                    file.fileName !== `${item.name}.kt` ||
                    (!inheritanceSelection && Boolean(item.builtin))
                  )}
                  onclick={() => selectCard(file, index)}
                  ondblclick={() => { if (!inheritanceMode) jump(item.location, file); }}
                  onkeydown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      if (inheritanceMode) event.currentTarget.click();
                      else jump(item.location, file);
                    }
                  }}
                  oncontextmenu={(event) => openMenu(event, file)}
                >
                  {#if item.kind !== "class" && (!functions || hasClassCards)}<small>«{item.kind}»</small>{/if}
                  <b>{item.name}{item.typeParameters.length ? `<${item.typeParameters.join(", ")}>` : ""}</b>
                </button>
                {#if !functions || properties.length || methods.length}
                  <button class="uml-collapse" type="button" aria-expanded={view !== "collapsed"}
                    aria-label={viewLabel}
                    title={hiddenMembers ? `${hiddenMembers} · ${viewLabel}` : viewLabel} onclick={() => cycleView(itemKey, view)}>
                  </button>
                {/if}
              </header>
              {#if view !== "collapsed"}
                {#if !functions || properties.length}
                  <div class="uml-members" style:--uml-visible-rows={umlMemberLimit}>
                    {#each properties as property (property.id)}
                      {@render member(`${visibilityPrefix(property)}${markDerivedProperties && property.getter ? "/" : ""}${property.name}: ${property.type.displayName}`, file, property.location)}
                    {/each}
                  </div>
                {/if}
                {#if !functions || operationCount}
                  <div class="uml-members" style:--uml-visible-rows={umlMemberLimit}>
                    {#each constructors as constructor (constructor.id)}
                      {@const parameters = formatUmlParameters(constructor.parameters)}
                      {@render member(`${item.name}(${parameters})`, file, item.location)}
                    {/each}
                    {#each methods as method (method.id)}
                      {@const typeParameters = method.typeParameters?.length ? `<${method.typeParameters.join(", ")}>` : ""}
                      {@const parameters = formatUmlParameters(method.parameters)}
                      {@const returns = method.returnType.displayName === "Unit" ? "" : `: ${method.returnType.displayName}`}
                      {@render member(`${visibilityPrefix(method)}${method.name}${typeParameters}(${parameters})${returns}`, file, method.location)}
                    {/each}
                  </div>
                {/if}
              {/if}
            </article>
          {/each}
        </div>
      {:else if !compiledGroups?.has(file.id) && (showFunctions || file.kind !== "functions")}
        <div
          role="button"
          aria-label={file.fileName.replace(".kt", "")}
          aria-describedby={uncompiled ? uncompiledDescriptionId : undefined}
          aria-hidden={!showTestClasses && testFileIds.includes(file.id)}
          tabindex={!showTestClasses && testFileIds.includes(file.id) ? -1 : 0}
          class:test-card={testFileIds.includes(file.id)}
          class:hidden-test-card={!showTestClasses &&
            testFileIds.includes(file.id)}
          class:attached-test={Boolean(file.testTarget)}
          class:uncompiled
          class:inheritance-selected={inheritanceSelection === file.id}
          class="classcard uml-file"
          data-diagram-file={file.id}
          data-diagram-fallback
          style={`left:${position.x}px;top:${position.y}px;z-index:${displayCardLayers[index]};--card-left:${position.x}px;--card-top:${position.y}px`}
          onpointerdown={(event) => {
            if (!inheritanceMode) beginCardDrag(event, file);
          }}
          onclick={() => selectCard(file, index)}
          ondblclick={() => {
            if (inheritanceMode) return;
            if (isBluePlayLibraryFile(file)) openBluePlayApi(file);
            else openEditor(file);
          }}
          oncontextmenu={(event) => openMenu(event, file)}
          onkeydown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              selectCard(file, index);
            }
          }}
        >
          <article class:uml-functions={file.kind === "functions"}>
            <header class="uml-header">
              <div class="uml-title">
                {#if file.kind === "functions" && hasClassCards}<small>«functions»</small>{/if}
                <b>{file.fileName.slice(0, -3)}</b>
              </div>
            </header>
          </article>
        </div>
      {/if}
    {/each}
  </div>
</div>


{#snippet member(label: string, file: ProjectFile, location?: SourceLocation)}
  <button type="button" class="uml-member" title={label}
    onclick={(event) => { if (!inheritanceMode && event.detail === 0) jump(location, file); }}
    ondblclick={() => { if (!inheritanceMode) jump(location, file); }}
  >{label}</button>
{/snippet}
