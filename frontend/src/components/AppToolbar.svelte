<script lang="ts">
  import { umlFontScales } from "../workspace/WorkspaceUi.svelte";
  import { useLanguage } from "../i18n/Language.svelte";
  const language = useLanguage();
  const t = language.t;
  import type { ProjectFile } from "../../../runtime-contract/src/index";

  import type { ActiveWindow } from "../uiTypes";
  interface Props {
    cloudAvailable?: boolean;
    openCloud?: () => void;
    accountName?: string;
    accountReady?: boolean;
    newProjectOpen: boolean;
    toolbarDialog: "open" | "save" | "share" | null;
    files: ProjectFile[];
    libraryId: string;
    imageLibraryOpen: boolean;
    soundLibraryOpen: boolean;
    projectName: string;
    terminalOpen: boolean;
    terminalSplit: boolean;
    activeWindow: ActiveWindow;
    diagramView: "cards" | "uml";
    toggleDiagramView: () => void;
    showInheritance: boolean;
    showAssociations: boolean;
    showFunctions: boolean;
    showPrivateElements: boolean;
    umlFullMembers: boolean;
    umlMemberLimit: number;
    umlFontScale: number;
    setUmlFontScale: (scale: number) => void;
    autoLayout: () => void;
    setSharedDiagramPositions: (shared: boolean) => void;
    sharedDiagramPositions: boolean;
    canAutoLayout: boolean;
    showTestClasses: boolean;
    hasTestClasses: boolean;
    toggleTestClasses: () => void;
    commitProjectName: (event: KeyboardEvent) => void;
  }


  const diagramOptionsId = $props.id();
  let optionTrigger: HTMLButtonElement;
  let optionsPosition = $state({ top: 52, right: 12 });

  function positionOptions() {
    const trigger = optionTrigger.getBoundingClientRect();
    optionsPosition = {
      top: trigger.bottom,
      right: Math.max(12, Math.min(window.innerWidth - 254, window.innerWidth - trigger.right)),
    };
  }
  let {
    cloudAvailable = false,
    openCloud = () => {},
    accountName = "",
    accountReady = true,
    newProjectOpen = $bindable(),
    toolbarDialog = $bindable(),
    files,
    libraryId,
    imageLibraryOpen = $bindable(),
    soundLibraryOpen = $bindable(),
    projectName = $bindable(),
    terminalOpen = $bindable(),
    terminalSplit = $bindable(),
    activeWindow = $bindable(),
    diagramView,
    toggleDiagramView,
    showInheritance = $bindable(),
    showAssociations = $bindable(),
    showFunctions = $bindable(),
    showPrivateElements = $bindable(),
    umlFullMembers = $bindable(),
    umlMemberLimit = $bindable(),
    umlFontScale,
    setUmlFontScale,
    autoLayout,
    setSharedDiagramPositions,
    sharedDiagramPositions,
    canAutoLayout,
    showTestClasses,
    hasTestClasses,
    toggleTestClasses,
    commitProjectName,
  }: Props = $props();
</script>

<div class="toolbar">
  <button
    class="toolbar-main-action"
    onclick={() => (newProjectOpen = true)}
    aria-label={t("ui.toolbar.newProject")}
    title={t("ui.toolbar.newProject")}
  >
    <span class="toolbar-action-icon" aria-hidden="true"
      ><svg viewBox="0 0 24 24"
        ><path d="M5 2.5h10l4 4V21.5H5z" /><path d="M15 2.5v4h4" /></svg
      ></span
    ><span>{t("ui.toolbar.newProject")}</span>
  </button>
  <button
    class="toolbar-main-action"
    onclick={() => (toolbarDialog = "open")}
    aria-label={t("ui.common.openImport")}
    title={t("ui.common.openImport")}
  >
    <span class="toolbar-action-icon" aria-hidden="true"
      ><svg viewBox="0 0 24 24"><path d="M6 19h12M12 16V5M9 8l3-3 3 3" /></svg
      ></span
    ><span>{t("ui.common.openImport")}</span>
  </button>
  <button
    class="toolbar-main-action"
    onclick={() => (toolbarDialog = "save")}
    aria-label={t("ui.common.saveExport")}
    title={t("ui.common.saveExport")}
  >
    <span class="toolbar-action-icon" aria-hidden="true"
      ><svg viewBox="0 0 24 24"><path d="M6 5h12M12 8v11M9 16l3 3 3-3" /></svg
      ></span
    ><span>{t("ui.common.saveExport")}</span>
  </button>
  {#if cloudAvailable}<button
      class="toolbar-main-action"
      disabled={!files.length}
      aria-label={t("ui.transfer.share")}
      title={t("ui.transfer.share")}
      onclick={() => (toolbarDialog = "share")}
      ><span class="toolbar-action-icon" aria-hidden="true"
        ><svg viewBox="0 0 24 24"
          ><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle
            cx="18"
            cy="19"
            r="3"
          /><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" /></svg
        ></span
      ><span>{t("ui.transfer.share")}</span></button
    >{/if}
  {#if libraryId === "blueplay"}
    <button
      class="toolbar-icon-button media-tool-button"
      onclick={() => (imageLibraryOpen = true)}
      aria-label={t("ui.common.images")}
      title={t("ui.common.images")}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"
        ><rect x="3" y="3" width="18" height="18" rx="2" /><circle
          cx="8.5"
          cy="8.5"
          r="1.5"
        /><path d="m21 15-5-5L5 21" /></svg
      >
    </button>
    <button
      class="toolbar-icon-button media-tool-button"
      onclick={() => (soundLibraryOpen = true)}
      aria-label={t("ui.toolbar.audio")}
      title={t("ui.toolbar.audio")}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"
        ><path d="M3 10v4h4l5 4V6l-5 4H3Z" /><path
          d="M16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11"
        /></svg
      >
    </button>
  {/if}
  <input
    class="project-title"
    aria-label={t("ui.toolbar.projectName")}
    placeholder={t("ui.common.untitledProject")}
    bind:value={projectName}
    onkeydown={commitProjectName}
  />
  <div class="toolbar-options">
    <div class="diagram-switch">
      <button
        class:active={diagramView === "uml"}
        class="toolbar-icon-button diagram-view-button"
        onclick={toggleDiagramView}
        aria-pressed={diagramView === "uml"}
        aria-label={t("ui.toolbar.diagramView")}
        title={`${t("ui.toolbar.diagramView")} · ${t(diagramView === "uml" ? "ui.toolbar.umlView" : "ui.toolbar.classCards")}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="7" y="2.5" width="10" height="6" rx="1" />
          <rect x="3" y="16" width="7" height="5.5" rx="1" />
          <rect x="14" y="16" width="7" height="5.5" rx="1" />
          <path d="M12 8.5v4H6.5V16m5.5-3.5h5.5V16" />
        </svg>
      </button>
      <button type="button" class="toolbar-icon-button diagram-options-button"
        bind:this={optionTrigger}
        aria-label={t("ui.diagram.options")}
        title={t("ui.diagram.options")}
        popovertarget={diagramOptionsId}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4 4.5-4Z" /></svg>
      </button>
    </div>
    <div id={diagramOptionsId} popover class="diagram-options"
      style:top={`${optionsPosition.top}px`}
      style:right={`${optionsPosition.right}px`}
      onbeforetoggle={(event) => { if (event.newState === "open") positionOptions(); }}
    >
      <label><input type="checkbox" bind:checked={showInheritance} /> {t("ui.toolbar.showInheritanceArrows")}</label>
      {#if diagramView === "uml"}
        <label><input type="checkbox" bind:checked={showAssociations} /> {t("ui.toolbar.showAssociations")}</label>
        <label><input type="checkbox" bind:checked={showFunctions} /> {t("ui.diagram.showFunctions")}</label>
        <label><input type="checkbox" bind:checked={showPrivateElements} /> {t("ui.diagram.showPrivateElements")}</label>
        <label class="diagram-limit">
          {t("ui.diagram.fontSize")}
          <select value={umlFontScale} onchange={(event) => setUmlFontScale(Number(event.currentTarget.value))}>
            {#each umlFontScales as scale (scale)}
              <option value={scale}>{scale}%</option>
            {/each}
          </select>
        </label>
        <fieldset>
          <legend>{t("ui.diagram.detailLevel")}</legend>
          <div class="diagram-detail-options">
            <label><input type="radio" bind:group={umlFullMembers} value={false} /> {t("ui.diagram.preview")}</label>
            <label><input type="radio" bind:group={umlFullMembers} value={true} /> {t("ui.diagram.fullView")}</label>
          </div>
          <label class="diagram-limit">
            {t("ui.diagram.memberLimit")}
            <input type="number" min="1" max="100" step="1" value={umlMemberLimit}
              disabled={umlFullMembers}
              onchange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                umlMemberLimit = Number.isFinite(value) ? Math.min(100, Math.max(1, Math.round(value))) : 3;
                event.currentTarget.value = String(umlMemberLimit);
              }}
            />
          </label>
        </fieldset>
        <label><input type="checkbox" checked={sharedDiagramPositions}
          onchange={(event) => setSharedDiagramPositions(event.currentTarget.checked)}
        /> {t("ui.diagram.sharePositions")}</label>
      {/if}
      <div class="diagram-layout-actions">
        <button type="button" disabled={!canAutoLayout} popovertarget={diagramOptionsId}
          popovertargetaction="hide" onclick={autoLayout}>{t("ui.diagram.autoLayout")}</button>
      </div>
    </div>
    <button
      class:active={hasTestClasses && showTestClasses}
      class="toolbar-icon-button test-classes-button"
      onclick={toggleTestClasses}
      disabled={!hasTestClasses}
      aria-label={showTestClasses
        ? t("ui.toolbar.hideTestClasses")
        : t("ui.toolbar.showTestClasses")}
      title={showTestClasses
        ? t("ui.toolbar.hideTestClasses")
        : t("ui.toolbar.showTestClasses")}
    >
      <svg class="test-classes-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 3h11l4 4v14H3z" />
        <path d="M14 3v4h4" />
        <path class="test-check-row-one" d="m6 11 1.5 1.5L10 10" />
        <path class="test-check-row-two" d="m6 16 1.5 1.5L10 15" />
      </svg>
    </button>
  </div>
  <button
    class:active={terminalOpen}
    class="toolbar-icon-button terminal-toolbar-button"
    onclick={() => {
      terminalOpen = !terminalOpen;
      if (terminalOpen) activeWindow = "terminal";
      if (!terminalOpen) terminalSplit = false;
    }}
    aria-label={terminalOpen
      ? t("ui.toolbar.hideTerminal")
      : t("ui.toolbar.showTerminal")}
    title={terminalOpen
      ? t("ui.toolbar.hideTerminal")
      : t("ui.toolbar.showTerminal")}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"
      ><rect x="2.5" y="3" width="19" height="18" rx="2" /><path
        d="M6 9l3 3-3 3M11 15h5"
      /></svg
    >
  </button>
  {#if cloudAvailable}<div class="toolbar-account">
      <button
        class="toolbar-main-action toolbar-account-button"
        disabled={!accountReady}
        aria-label={!accountReady
          ? t("ui.cloud.checkingAccount")
          : t(accountName ? "ui.cloud.title" : "ui.cloud.login")}
        title={!accountReady
          ? t("ui.cloud.checkingAccount")
          : accountName
            ? t("ui.cloud.signedIn", [accountName])
            : t("ui.cloud.login")}
        onclick={openCloud}
        ><span class="toolbar-action-icon" aria-hidden="true"
          ><svg viewBox="0 0 24 24"
            ><circle cx="12" cy="7" r="4" /><path
              d="M4 22v-4a8 8 0 0 1 16 0v4"
            /></svg
          ></span
        ><span
          >{!accountReady
            ? t("ui.cloud.checkingAccount")
            : t(accountName ? "ui.cloud.title" : "ui.cloud.login")}</span
        ></button
      >
    </div>{/if}
</div>
