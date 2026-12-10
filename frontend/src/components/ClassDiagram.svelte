<script lang="ts">
  import { useLanguage } from "../i18n/Language.svelte";
  const language = useLanguage();
  const t = language.t;
  import { untrack } from "svelte";
  import { arrangeDiagram } from "../diagramLayout";
  import { captureDiagram } from "../diagramExport";
  import { compactInheritanceLinks } from "../classDiagramInteraction";
  import { measureUmlRelations, umlClassesByFile, umlRelations, withoutPrivateUmlElements } from "../umlModel";
  import type { ClassMeta, ProjectFile, SourceLocation } from "../../../runtime-contract/src/index";

  import type { BenchObject } from "../uiTypes";
  import type { CardPosition, InheritanceEdge } from "../uiTypes";
  interface Props {
    diagramView: "cards" | "uml";
    showAssociations: boolean;
    showFunctions: boolean;
    showPrivateElements: boolean;
    umlFullMembers: boolean;
    umlMemberLimit: number;
    umlFontScale: number;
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
    inheritanceEdges: InheritanceEdge[];
    readme: string;
    displayFiles: ProjectFile[];
    displayCardPositions: CardPosition[];
    displayCardLayers: number[];
    uncompiled: boolean;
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
    diagramView,
    showAssociations,
    showFunctions,
    showPrivateElements,
    umlFullMembers,
    umlMemberLimit,
    umlFontScale,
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
    inheritanceEdges,
    readme,
    displayFiles,
    displayCardPositions,
    displayCardLayers,
    uncompiled,
    selectCard,
    beginCardDrag,
    openEditor,
    openMenu,
    isBluePlayLibraryFile,
    openBluePlayApi,
    openReadme,
  }: Props = $props();
  const markerId = $props.id();
  // Detail visibility belongs to the current document and is independent of card layout.
  let diagramDetails = $state.raw({ version: -1, ids: new Set<string>() });

  function toggleDetail(id: string) {
    const ids = new Set(diagramDetails.version === documentVersion ? diagramDetails.ids : []);
    if (!ids.delete(id)) ids.add(id);
    diagramDetails = { version: documentVersion, ids };
  }

  function detailToggled(id: string) {
    return diagramDetails.version === documentVersion && diagramDetails.ids.has(id);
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
  const groups = $derived(diagramView === "uml" && !showPrivateElements && compiledGroups
    ? withoutPrivateUmlElements(compiledGroups)
    : compiledGroups);
  const visibleUmlClasses = $derived(displayFiles.flatMap((file) =>
    showTestClasses || !testFileIds.includes(file.id) ? groups?.get(file.id) ?? [] : [],
  ));
  const relations = $derived(umlRelations(visibleUmlClasses, showAssociations)
    .filter(edge => showInheritance || edge.kind === "association"));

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
      const functions = diagramView === "uml"
        ? Boolean(groups?.get(id)?.every(item => item.kind === "functions"))
        : filesById.get(id)?.kind === "functions";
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
    const compactLinks = diagramView === "cards" ? compactInheritanceLinks(displayFiles) : [];
    return arrangeDiagram(cards, [...inheritance, ...compactLinks],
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

  const expandedMemberRows = $derived(Math.max(7, umlMemberLimit + 1));
  let measured = $state.raw<ReturnType<typeof measureUmlRelations>>([]);
  $effect(() => {
    if (diagramView !== "uml" || !cardLayer) return;
    const layer = cardLayer;
    const edges = relations;
    // Moving a card changes its position without necessarily resizing it.
    void displayCardPositions;
    const measure = () => { measured = measureUmlRelations(layer, edges); };
    const observer = new ResizeObserver(measure);
    for (const card of layer.querySelectorAll(".classcard, [data-diagram-item]")) observer.observe(card);
    measure();
    return () => observer.disconnect();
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
  {#if inheritanceMode}<div
      class="inheritance-mode-hint"
      role="status"
      aria-live="polite"
    >
      {inheritanceSelection
        ? t("ui.diagram.nowSelectItsSuperclass")
        : t("ui.diagram.selectASubclassThenItsSuperclass")}
    </div>{/if}
  {#if diagramView === "cards" && showInheritance}
    {#each inheritanceEdges.filter((edge) => showTestClasses || (!testFileIds.includes(edge.id) && !testFileIds.includes(edge.parentId))) as edge, index (edge.id)}
      <svg
        class="inheritance-edge"
        data-diagram-source={edge.id}
        data-diagram-target={edge.parentId}
        aria-hidden="true"
        style={`z-index:${Math.max(displayCardLayers[displayFiles.findIndex((file) => file.id === edge.id)] ?? edge.zIndex, displayCardLayers[displayFiles.findIndex((file) => file.id === edge.parentId)] ?? edge.zIndex)}`}
        ><defs
          ><marker
            id={`svelte-inheritance-arrow-${index}`}
            viewBox="0 0 14 14"
            refX="12"
            refY="7"
            markerWidth="14"
            markerHeight="14"
            markerUnits="userSpaceOnUse"
            orient="auto"><path d="M 0 0 L 12 7 L 0 14 Z" /></marker
          ></defs
        ><path
          class="inheritance-shaft"
          d={edge.path}
          marker-end={`url(#svelte-inheritance-arrow-${index})`}
        /></svg
      >
    {/each}
  {/if}
  {#if diagramView === "uml"}
    {#if !groups || !compiledCurrent || !visibleUmlClasses.length}
      <p class="uml-status" role="status">
        {t(!groups ? "ui.diagram.umlNeedsCompile"
          : !compiledCurrent ? "ui.diagram.umlStale"
          : groups.size ? "ui.diagram.umlHiddenClasses" : "ui.diagram.umlNoClasses")}
      </p>
    {/if}
  {/if}
  <div class="cards" bind:this={cardLayer} style:--uml-font-scale={umlFontScale / 100}>
    {#if diagramView === "uml" && measured.length}
      <svg class="uml-relations" aria-hidden="true">
        <defs>
          <marker id={`${markerId}-triangle`} viewBox="0 0 14 14" refX="13" refY="7"
            markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto">
            <path class="uml-triangle" d="M1 1 L13 7 L1 13 Z" />
          </marker>
          <marker id={`${markerId}-arrow`} viewBox="0 0 10 12" refX="9" refY="6"
            markerWidth="10" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M1 1 L9 6 L1 11" />
          </marker>
        </defs>
        {#each measured as edge (`${edge.source}:${edge.target}:${edge.kind}`)}
          <g data-diagram-source={edge.source} data-diagram-target={edge.target}>
            <path
              class:realization={edge.kind === "realization"}
              class:association={edge.kind === "association"}
              data-uml-relation={edge.kind}
              d={edge.path}
              marker-end={`url(#${markerId}-${edge.kind === "association" ? "arrow" : "triangle"})`}
            />
            {#if edge.label}<text x={edge.x} y={edge.y} dy="-0.35em">{edge.label}</text>{/if}
          </g>
        {/each}
      </svg>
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
      {#if diagramView === "uml"}
        {@const items = groups?.get(file.id)?.filter(item => showFunctions || item.kind !== "functions")}
        {#if items?.length && (showTestClasses || !testFileIds.includes(file.id))}
          <div
            class="classcard uml-file"
            class:uml-full={umlFullMembers}
            data-diagram-file={file.id}
            class:test-card={testFileIds.includes(file.id)}
            class:inheritance-selected={inheritanceSelection === file.id}
            style:left={`${position.x}px`}
            style:top={`${position.y}px`}
            style:z-index={displayCardLayers[index]}
          >
            {#each items as item (item.id)}
              {@const properties = item.properties.filter((property) => !property.inheritedFrom && !property.generated)}
              {@const methods = item.methods.filter((method) => !method.inheritedFrom && !method.autoGenerated)}
              {@const functions = item.kind === "functions"}
              {@const propertyKey = JSON.stringify([file.id, item.id, "properties"])}
              {@const methodKey = JSON.stringify([file.id, item.id, "methods"])}
              {@const propertiesExpanded = detailToggled(propertyKey)}
              {@const methodsExpanded = detailToggled(methodKey)}
              {@const collapseKey = JSON.stringify([file.id, item.id, "collapsed"])}
              {@const collapsed = detailToggled(collapseKey)}
              {@const collapseLabel = t(collapsed ? "ui.diagram.expandItem" : "ui.diagram.collapseItem", [item.name])}
              <article data-diagram-item={item.id} data-uml-class={functions ? undefined : item.id} class:uml-functions={functions}>
                <header class="uml-header">
                  <button class="uml-title" type="button"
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
                    {#if item.kind !== "class"}<small>«{item.kind}»</small>{/if}
                    <b>{item.name}{item.typeParameters.length ? `<${item.typeParameters.join(", ")}>` : ""}</b>
                  </button>
                  <button class="uml-collapse" type="button" aria-expanded={!collapsed}
                    aria-label={collapseLabel} title={collapseLabel} onclick={() => toggleDetail(collapseKey)}>
                    <span aria-hidden="true">{collapsed ? "+" : "−"}</span>
                  </button>
                </header>
                {#if !collapsed}
                  {#if !functions || properties.length}
                    <div class="uml-members" style:--uml-visible-rows={propertiesExpanded ? expandedMemberRows : umlMemberLimit}>
                      {#each properties as property (property.id)}
                        {@render member(`${visibilityPrefix(property)}${property.name}: ${property.type.displayName}`, file, property.location)}
                      {/each}
                    </div>
                  {/if}
                  {#if !functions || methods.length}
                    <div class="uml-members" style:--uml-visible-rows={methodsExpanded ? expandedMemberRows : umlMemberLimit}>
                      {#each methods as method (method.id)}
                        {@const parameters = method.parameters.map((parameter) => `${parameter.name}: ${parameter.type.displayName}`).join(", ")}
                        {@const returns = method.returnType.displayName === "Unit" ? "" : `: ${method.returnType.displayName}`}
                        {@render member(`${visibilityPrefix(method)}${method.name}(${parameters})${returns}`, file, method.location)}
                      {/each}
                    </div>
                  {/if}
                  {#if !functions && !umlFullMembers && (properties.length > umlMemberLimit || methods.length > umlMemberLimit)}
                    <div class="uml-member-disclosures">
                      {#if properties.length > umlMemberLimit}
                        {@render moreMembers(propertyKey, propertiesExpanded, properties.length - umlMemberLimit, "properties")}
                      {/if}
                      {#if methods.length > umlMemberLimit}
                        {@render moreMembers(methodKey, methodsExpanded, methods.length - umlMemberLimit, "methods")}
                      {/if}
                    </div>
                  {/if}
                {/if}
              </article>
            {/each}
          </div>
        {/if}
      {:else}
      <div
        role="button"
        aria-label={file.fileName.replace(".kt", "")}
        aria-hidden={!showTestClasses && testFileIds.includes(file.id)}
        tabindex={!showTestClasses && testFileIds.includes(file.id) ? -1 : 0}
        class:test-card={testFileIds.includes(file.id)}
        class:hidden-test-card={!showTestClasses &&
          testFileIds.includes(file.id)}
        class:attached-test={Boolean(file.testTarget)}
        class:uncompiled
        class:inheritance-selected={inheritanceSelection === file.id}
        class="classcard"
        data-diagram-file={file.id}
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
        <div class="card-header">
          {#if file.kind === "functions"}<small>«functions»</small>{/if}<strong
            >{file.fileName.replace(".kt", "")}</strong
          >
        </div>
        <div class="card-body"></div>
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

{#snippet moreMembers(id: string, expanded: boolean, remaining: number, kind: "properties" | "methods")}
  {@const label = t(kind === "properties"
    ? expanded ? "ui.diagram.showFewerProperties" : "ui.diagram.showMoreProperties"
    : expanded ? "ui.diagram.showFewerMethods" : "ui.diagram.showMoreMethods", expanded ? [] : [remaining])}
  <button type="button" class="uml-member-disclosure"
    aria-expanded={expanded}
    aria-label={label}
    title={label}
    onclick={() => toggleDetail(id)}
  >{expanded ? "−" : `+${remaining}`} {t(kind === "properties" ? "ui.diagram.properties" : "ui.diagram.methods")}</button>
{/snippet}
