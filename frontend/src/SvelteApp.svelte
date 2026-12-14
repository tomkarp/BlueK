<script lang="ts">
  import { Language, provideLanguage } from "./i18n/Language.svelte";
  const language = new Language();
  provideLanguage(language);
  const { t } = language;
  import OfflineDownloadDialog from "./components/OfflineDownloadDialog.svelte";
  import TestPanel from "./components/TestPanel.svelte";
  import { TestWorkspace } from "./workspace/TestWorkspace.svelte";
  import BluePlayWindow from "./components/BluePlayWindow.svelte";
  import TerminalWindow from "./components/TerminalWindow.svelte";
  import TerminalCardFonts from "./components/TerminalCardFonts.svelte";
  import EditorWindows from "./components/EditorWindows.svelte";
  import CompilerDialog from "./components/CompilerDialog.svelte";
  import InspectorWindows from "./components/InspectorWindows.svelte";
  import CallDialogs from "./components/CallDialogs.svelte";
  import MainSelectionDialog from "./components/MainSelectionDialog.svelte";
  import NewProjectDialog from "./components/NewProjectDialog.svelte";
  import ProjectDestinationDialog from "./components/ProjectDestinationDialog.svelte";
  import ReadmeDialog from "./components/ReadmeDialog.svelte";
  import BluePlayApiDialog from "./components/BluePlayApiDialog.svelte";
  import NewClassDialog from "./components/NewClassDialog.svelte";
  import ObjectContextMenu from "./components/ObjectContextMenu.svelte";
  import type { DiagramExport } from "./diagramExport";
  import ProjectPrintDialog from "./components/ProjectPrintDialog.svelte";
  import ProjectTransferDialogs from "./components/ProjectTransferDialogs.svelte";
  import MediaDialogs from "./components/MediaDialogs.svelte";
  import SettingsDialogs from "./components/SettingsDialogs.svelte";
  import ObjectNameDialog from "./components/ObjectNameDialog.svelte";
  import AppToolbar from "./components/AppToolbar.svelte";
  import AppSidebar from "./components/AppSidebar.svelte";
  import DebuggerWindow from "./components/DebuggerWindow.svelte";
  import FeedbackDialog from "./components/FeedbackDialog.svelte";
  import { FeedbackWorkspace } from "./workspace/FeedbackWorkspace.svelte";
  import ClassDiagram from "./components/ClassDiagram.svelte";
  import ObjectBenchCodepad from "./components/ObjectBenchCodepad.svelte";
  import AppStatusBar from "./components/AppStatusBar.svelte";
  import CodepadContextMenu from "./components/CodepadContextMenu.svelte";
  import { diagramZoomLevels, WorkspaceUi } from "./workspace/WorkspaceUi.svelte";
  import { ProjectWorkspace } from "./workspace/ProjectWorkspace.svelte";
  import { EditorWorkspace } from "./workspace/EditorWorkspace.svelte";
  import { ExecutionWorkspace } from "./workspace/ExecutionWorkspace.svelte";
  import { ObjectWorkspace } from "./workspace/ObjectWorkspace.svelte";
  import { BluePlayWorkspace } from "./workspace/BluePlayWorkspace.svelte";
  import { TerminalWorkspace } from "./workspace/TerminalWorkspace.svelte";
  import { onMount, untrack } from "svelte";
  import { containClicks, focusOnMount } from "./uiActions";
  import { ProjectSourceAnalysis } from "./projectSourceAnalysis";
  import { CloudWorkspace } from "./workspace/CloudWorkspace.svelte";
  import CloudDialog from "./components/CloudDialog.svelte";
  const ui: WorkspaceUi = new WorkspaceUi();
  const sourceAnalysis = new ProjectSourceAnalysis();
  const project: ProjectWorkspace = new ProjectWorkspace({
    sourceAnalysis: () => sourceAnalysis,
    language: () => language,
    tests: () => tests,
    objects: () => objects,
    session: () => session,
    ui: () => ui,
    editor: () => editor,
  });
  const cloud = new CloudWorkspace({
    language: () => language,
    project: () => project,
  });
  const editor: EditorWorkspace = new EditorWorkspace({
    project: () => project,
    sourceAnalysis: () => sourceAnalysis,
    ui: () => ui,
    objects: () => objects,
    terminal: () => terminal,
    session: () => session,
  });
  const session: ExecutionWorkspace = new ExecutionWorkspace({
    play: () => play,
    objects: () => objects,
    ui: () => ui,
    editor: () => editor,
    project: () => project,
    terminal: () => terminal,
  });
  const objects: ObjectWorkspace = new ObjectWorkspace({
    ui: () => ui,
    session: () => session,
    play: () => play,
    editor: () => editor,
    terminal: () => terminal,
  });
  const play: BluePlayWorkspace = new BluePlayWorkspace({
    session: () => session,
    project: () => project,
    ui: () => ui,
  });
  const terminal: TerminalWorkspace = new TerminalWorkspace({
    ui: () => ui,
    session: () => session,
  });
  const tests: TestWorkspace = new TestWorkspace({
    session: () => session,
    project: () => project,
    editor: () => editor,
    objects: () => objects,
  });
  const feedback = new FeedbackWorkspace({
    project: project.projectPayload,
    context: () => ({
      diagnostics: editor.compilerDiagnostics,
      error: ui.error,
    }),
    language: () => language.locale,
  });
  const isTestFile = (
    file: import("../../runtime-contract/src/index").ProjectFile,
  ) =>
    Boolean(
      file.isTestClass ||
      file.testTarget ||
      session.classes.some((item) => item.testing?.fileName === file.fileName),
    );
  const testFileIds = $derived(
    project.files.filter(isTestFile).map((file) => file.id),
  );
  const offlineBuild = import.meta.env.VITE_BLUEK_OFFLINE === "1";
  const OFFLINE_DOWNLOAD = `${import.meta.env.BASE_URL}downloads/BlueK-offline.zip`;

  // The reason recovery data is not stored, translated at display time; a closed
  // warning stays closed until the reason changes.
  const storageWarning = $derived.by(() => {
    const warning = project.autosaveWarning;
    if (!warning || warning.reason === project.autosaveWarningDismissed)
      return "";
    if (warning.reason === "blocked")
      return t("ui.workspace.draftStorageBlocked");
    if (warning.reason === "unknown")
      return t("ui.workspace.draftStorageFailed", [warning.detail]);
    const megabytes = new Intl.NumberFormat(language.locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    // A nonempty size never reads as zero.
    const size = (chars: number) =>
      megabytes.format(chars ? Math.max(0.1, chars / 1024 / 1024) : 0);
    return t("ui.workspace.draftStorageFull", [size(warning.projectChars)]);
  });

  // Each controller owns its UI state; runtime data has one client and one snapshot.
  $effect(() =>
    untrack(() => {
      const disconnect = session.connect();
      play.connect();
      terminal.connect();
      const disconnectProject = project.connect();
      return () => {
        disconnectProject();
        disconnect();
      };
    }),
  );
  $effect(() => {
    const analyzer = sourceAnalysis;
    let alive = true;
    const stop = $effect.root(() => {
      $effect(() => {
        const files = project.files.map((file) => ({ ...file }));
        if (files.length)
          void analyzer
            .classify(files)
            .then((results) => {
              if (alive) project.applyClassifications(files, results);
            })
            .catch(() => {});
      });
    });
    return () => {
      alive = false;
      stop();
      analyzer.close();
    };
  });
  onMount(() => {
    language.restore();
    ui.restoreUiSettings();
    ui.restoreTerminalSettings();
    ui.initializeShortcuts();
    void project.initialize();
    if (!offlineBuild) void cloud.refresh();
    const vimShortcut = (event: KeyboardEvent) => {
      if (
        (event.key.toLowerCase() !== "v" && event.code !== "KeyV") ||
        !event.shiftKey ||
        (!event.metaKey && !event.ctrlKey)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      ui.setVimMode(!ui.vimMode);
    };
    const captureShortcut = (event: KeyboardEvent) => {
      const mod = (event.metaKey || event.ctrlKey) && !event.altKey;
      if (
        mod &&
        !event.shiftKey &&
        (event.key.toLowerCase() === "a" || event.code === "KeyA") &&
        ui.activeWindow === "terminal" &&
        terminal.terminalOpen &&
        !(
          document.activeElement instanceof HTMLInputElement &&
          document.activeElement.classList.contains("terminal-inline-input")
        )
      ) {
        const transcript = document.querySelector(".terminal-transcript");
        if (transcript) {
          transcript.closest("pre")?.focus();
          event.preventDefault();
          event.stopPropagation();
          document.getSelection()?.selectAllChildren(transcript);
          return;
        }
      }
      if (
        mod &&
        !event.shiftKey &&
        (event.key.toLowerCase() === "i" || event.code === "KeyI") &&
        editor.editorWindows.length > 0 &&
        !(
          document.activeElement instanceof Element &&
          document.activeElement.closest(".cm-editor")
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
        editor.formatEditor(editor.activeEditorId);
        return;
      }
      if (feedback.open) return;
      if (mod && !event.shiftKey && event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        if (session.canExecute && session.mainEntries.length)
          void session.runMain();
      } else if (
        mod &&
        (event.key.toLowerCase() === "e" || event.code === "KeyE")
      ) {
        event.preventDefault();
        event.stopPropagation();
        editor.cycleEditor(event.shiftKey ? -1 : 1);
      }
    };
    window.addEventListener("keydown", vimShortcut, true);
    window.addEventListener("keydown", captureShortcut, true);
    return () => {
      window.removeEventListener("keydown", vimShortcut, true);
      window.removeEventListener("keydown", captureShortcut, true);
    };
  });
  let classDiagram = $state<{
    autoLayout: () => void;
    collapseAll: () => void;
    captureExport: () => DiagramExport | undefined;
  }>();
  let printOpen = $state(false);
  let printReturnDialog: typeof project.toolbarDialog = null;
  const canPrint = $derived(Boolean(project.files.length || project.readme.trim() || project.resources.length));

  function openPrint() {
    printReturnDialog = project.toolbarDialog;
    project.toolbarDialog = null;
    printOpen = true;
  }

  function closePrint() {
    printOpen = false;
    project.toolbarDialog = printReturnDialog;
  }

  function escapeWindowAction(): (() => void) | null {
    if (printOpen) return closePrint;
    if (project.blueJImportChoice)
      return () => {
        project.blueJImportChoice = null;
      };
    if (feedback.open) return feedback.close;
    if (objects.inspectorError)
      return () => {
        objects.inspectorError = null;
      };
    if (session.mainDialog)
      return () => {
        session.mainDialog = null;
      };
    if (project.projectInfo)
      return () => {
        project.projectInfo = null;
      };
    if (project.readmeOpen)
      return () => {
        const content = document.querySelector<HTMLElement>(
          ".readme-editor .cm-content",
        );
        if (project.readmeHelp) project.readmeHelp = false;
        else if (content && document.activeElement === content) content.blur();
        else project.closeReadme();
      };
    if (project.bluePlayApiFile)
      return () => {
        project.bluePlayApiFile = null;
      };
    if (session.compilerDialog)
      return () => {
        session.compilerDialog = false;
      };
    if (objects.createDialog)
      return () => {
        objects.createDialog = null;
        ui.dialogError = "";
      };
    if (objects.invokeDialog)
      return () => {
        objects.invokeDialog = null;
        ui.dialogError = "";
      };
    if (objects.objectNamePrompt)
      return () => {
        objects.objectNamePrompt = null;
      };
    if (objects.resultDialog)
      return () => {
        objects.resultDialog = null;
      };
    if (
      ui.activeWindow === "inspector" &&
      objects.activeInspectorId &&
      objects.inspectorWindows.some(
        (item) => item.id === objects.activeInspectorId,
      )
    )
      return () => objects.closeInspector(objects.activeInspectorId);
    if (project.newClassOpen)
      return () => {
        project.newClassOpen = false;
      };
    if (ui.offlineDownloadOpen)
      return () => {
        ui.offlineDownloadOpen = false;
      };
    if (ui.shortcutsHelpOpen)
      return () => {
        ui.shortcutsHelpOpen = false;
      };
    if (ui.settingsNotice)
      return () => {
        ui.settingsNotice = false;
      };
    if (project.imageLibraryOpen)
      return () => {
        project.mediaErrors.image = "";
        project.imageLibraryOpen = false;
      };
    if (project.soundLibraryOpen)
      return () => {
        project.mediaErrors.sound = "";
        project.soundLibraryOpen = false;
      };
    if (cloud.open && cloud.adminOpen)
      return () => {
        cloud.adminOpen = false;
      };
    if (cloud.open)
      return () => {
        cloud.open = false;
      };
    if (project.shareLinkDialog)
      return () => {
        project.shareLinkDialog = null;
      };
    if (project.toolbarDialog)
      return () => {
        project.toolbarDialog = null;
      };
    if (project.projectDestinationDialogOpen)
      return () => project.chooseProjectDestination("cancel");
    if (project.newProjectOpen)
      return () => {
        project.newProjectOpen = false;
      };
    if (ui.activeWindow === "editor" && editor.editorWindows.length)
      return editor.closeEditor;
    if (terminal.terminalOpen)
      return () => {
        terminal.terminalOpen = false;
        terminal.terminalSplit = false;
      };
    if (editor.editorWindows.length) return editor.closeEditor;
    if (play.stageWindowOpen && !play.stageRunning) return play.closeWorld;
    if (tests.preview)
      return () => {
        tests.preview = null;
      };
    if (tests.newClass)
      return () => {
        tests.newClass = null;
      };
    if (objects.menu)
      return () => {
        objects.menu = null;
      };
    if (session.codepadMenu)
      return () => {
        session.codepadMenu = null;
      };
    return null;
  }
  function handleWindowKeydown(event: KeyboardEvent) {
    if (printOpen && event.key !== "Escape") return;
    const mod =
      (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
    if (mod && (event.key.toLowerCase() === "s" || event.code === "KeyS")) {
      event.preventDefault();
      event.stopPropagation();
      void project.saveShortcut();
      return;
    }
    if (
      (event.metaKey || event.ctrlKey) &&
      !event.altKey &&
      event.key === "#"
    ) {
      event.preventDefault();
      event.stopPropagation();
      // Cycles through the terminal's three states: closed -> window -> split -> closed.
      if (!terminal.terminalOpen) {
        terminal.terminalOpen = true;
        terminal.terminalSplit = false;
        ui.activeWindow = "terminal";
      } else if (!terminal.terminalSplit) {
        terminal.toggleTerminalSplit();
      } else {
        terminal.terminalOpen = false;
        terminal.terminalSplit = false;
      }
      return;
    }
    if (event.key === "Escape") {
      const action = escapeWindowAction();
      if (!action) return;
      // With Vim on, a bare Escape is pressed constantly to leave insert
      // mode, so closing the editor window that way needs Shift held too —
      // a plain Escape is left alone here for Vim's own keymap to handle.
      // Everything else Escape closes stays instant, Shift or not.
      if (ui.vimMode && action === editor.closeEditor && !event.shiftKey)
        return;
      action();
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (
      document.activeElement?.classList.contains("game-stage") ||
      play.stageRunning
    )
      play.stageKey(event, true);
  }

  function handleWindowKeydownCapture(event: KeyboardEvent) {
    const mod =
      (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
    if (mod && (event.key.toLowerCase() === "p" || event.code === "KeyP") && canPrint) {
      if (!printOpen || event.repeat) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) openPrint();
      }
      return;
    }
    if (printOpen) return;
    if (mod && (event.key.toLowerCase() === "k" || event.code === "KeyK")) {
      // Catch compile before CodeMirror/Vim sees the modifier key sequence.
      event.preventDefault();
      event.stopPropagation();
      if (
        project.files.length &&
        session.runtime.phase !== "compiling" &&
        session.runtime.phase !== "running" &&
        !session.inputReady
      ) {
        const restoreEditorFocus = editor.activeEditorHasFocus();
        void session.compile().finally(() => {
          if (restoreEditorFocus) editor.focusActiveEditor();
        });
      }
      return;
    }
    play.captureEditorGameKey(event);
  }

  function isProjectDropZone(event: DragEvent) {
    return (event.target as Element | null)?.closest?.(".project-dropzone");
  }

  function isExternalFileDrag(event: DragEvent) {
    return (
      Array.from(event.dataTransfer?.items ?? []).some(
        (item) => item.kind === "file",
      ) ||
      Array.from(event.dataTransfer?.types ?? []).includes("Files")
    );
  }

  function handleProjectFileDragOver(event: DragEvent) {
    if (isProjectDropZone(event) || isExternalFileDrag(event))
      event.preventDefault();
  }

  function handleProjectFileDrop(event: DragEvent) {
    if (isProjectDropZone(event) || !isExternalFileDrag(event)) return;
    event.preventDefault();
    if (!printOpen && project.canOpenProjectDrop(event)) void project.openProjectDrop(event);
  }
</script>

<svelte:window
  bind:innerWidth={ui.viewportWidth}
  onclick={() => {
    objects.menu = null;
    session.codepadMenu = null;
  }}
  onpointerdowncapture={(event) => {
    // The dialog keeps its own clicks to itself, so the help has to listen
    // before them: a click anywhere else puts it away again.
    if (
      project.readmeHelp &&
      !(event.target as HTMLElement).closest(
        ".readme-help, .readme-help-button",
      )
    )
      project.readmeHelp = false;
  }}
  onkeydowncapture={handleWindowKeydownCapture}
  onkeydown={handleWindowKeydown}
  onkeyup={(event) => play.stageKey(event, false)}
  onblur={play.releaseStageKeys}
  ondragover={handleProjectFileDragOver}
  ondrop={handleProjectFileDrop}
/>

{#snippet diagramSettings(inSettings: boolean)}
  <label class:settings-field={inSettings} class:diagram-toggle={inSettings}>
    <input type="checkbox" bind:checked={project.showInheritance} />
    <span>{t("ui.toolbar.showInheritanceArrows")}</span>
  </label>
  <label class:settings-field={inSettings} class:diagram-toggle={inSettings}>
    <input type="checkbox" bind:checked={project.showAssociations} />
    <span>{t("ui.toolbar.showAssociations")}</span>
  </label>
  <label class:settings-field={inSettings} class:diagram-toggle={inSettings}>
    <input type="checkbox" bind:checked={project.showFunctions} />
    <span>{t("ui.diagram.showFunctions")}</span>
  </label>
  <label class:settings-field={inSettings} class:diagram-toggle={inSettings}>
    <input type="checkbox" bind:checked={project.showTestClasses} />
    <span>{t("ui.diagram.showTestClasses")}</span>
  </label>
  <label class:settings-field={inSettings} class:diagram-toggle={inSettings}>
    <input type="checkbox" bind:checked={project.showPrivateElements} />
    <span>{t("ui.diagram.showPrivateElements")}</span>
  </label>
  <label class:settings-field={inSettings} class:diagram-toggle={inSettings}>
    <input type="checkbox" bind:checked={project.markDerivedProperties} />
    <span>{t("ui.diagram.markDerivedProperties")}</span>
  </label>
  <label class="diagram-limit" class:settings-field={inSettings}>
    <span>{t("ui.diagram.zoom")}</span>
    <select value={ui.diagramZoom} onchange={(event) => ui.setDiagramZoom(Number(event.currentTarget.value))}>
      {#each diagramZoomLevels as scale (scale)}
        <option value={scale}>{scale}%</option>
      {/each}
    </select>
  </label>
  <label class="diagram-limit" class:settings-field={inSettings}>
    <span>{t("ui.diagram.memberLimit")}</span>
    <input type="number" min="1" max="100" step="1" value={project.umlMemberLimit}
      onchange={(event) => {
        project.setUmlMemberLimit(event.currentTarget.valueAsNumber);
        event.currentTarget.value = String(project.umlMemberLimit);
      }}
    />
  </label>
{/snippet}

<TerminalCardFonts />

<div
  class:terminal-split={terminal.terminalOpen && terminal.terminalSplit}
  class:bluek-stage-closed={!play.stageWindowOpen}
  lang={language.locale}
  class:dark={ui.darkMode}
  class="bluek svelte-preview"
  style:--world-layer={ui.windowLayer("world")}
  style:--editor-layer={ui.windowLayer("editor")}
  style:--terminal-layer={ui.windowLayer("terminal")}
  style:--inspector-layer={ui.windowLayer("inspector")}
  style={`--editor-font-size:${ui.editorFontSize}px;--terminal-font-size:${ui.terminalFontSize}px;--terminal-split-width:${terminal.terminalSplitWidth}px;--bluek-stage-height:${play.stageHeight}px;--bluek-stage-window-width:${play.stageWindowWidth}px;${play.stagePosition ? `--bluek-stage-left:${play.stagePosition.left}px;--bluek-stage-top:${play.stagePosition.top}px;` : ""}`}
>
  <BluePlayWindow
    stage={play.stage}
    stageWindowOpen={play.stageWindowOpen}
    active={ui.activeWindow === "world" && !play.debugEditorInFront}
    raiseWorld={play.raiseWorldByPointer}
    bind:stageMaximized={play.stageMaximized}
    bind:stageCanvas={play.stageCanvas}
    bind:speed={play.speed}
    canExecute={session.canExecute}
    stageRunning={play.stageRunning}
    phase={session.runtime.phase}
    simulation={session.runtime.simulation}
    libraryId={project.library?.id || ""}
    beginStageDrag={play.beginStageDrag}
    stageClick={play.stageClick}
    resetGame={play.resetGame}
    closeWorld={play.closeWorld}
    bluePlayAction={play.bluePlayAction}
  />
  {#if !offlineBuild}<CloudDialog {cloud} />{/if}
  <AppToolbar
    cloudAvailable={!offlineBuild}
    openCloud={() => {
      void cloud.show();
    }}
    accountName={cloud.user?.username ?? ""}
    accountReady={cloud.sessionReady}
    bind:newProjectOpen={project.newProjectOpen}
    bind:toolbarDialog={project.toolbarDialog}
    files={project.files}
    libraryId={project.library?.id || ""}
    bind:imageLibraryOpen={project.imageLibraryOpen}
    bind:soundLibraryOpen={project.soundLibraryOpen}
    bind:projectName={project.projectName}
    bind:terminalOpen={terminal.terminalOpen}
    bind:terminalSplit={terminal.terminalSplit}
    bind:activeWindow={ui.activeWindow}
    {diagramSettings}
    autoLayout={() => classDiagram?.autoLayout()}
    collapseAll={() => classDiagram?.collapseAll()}
    canAutoLayout={project.displayFiles.length > 0}
    commitProjectName={project.commitProjectName}
  />
  <div class="body">
    <AppSidebar
      bind:newClassOpen={project.newClassOpen}
      bind:newClassName={project.newClassName}
      bind:newClassType={project.newClassType}
      bind:inheritanceMode={project.inheritanceMode}
      bind:inheritanceSelection={project.inheritanceSelection}
      bind:status={ui.status}
      displayFiles={project.displayFiles}
      files={project.files}
      phase={session.runtime.phase}
      inputReady={session.inputReady}
      canExecute={session.canExecute}
      mainEntries={session.mainEntries}
      compileShortcutLabel={ui.compileShortcutLabel}
      runShortcutLabel={ui.runShortcutLabel}
      exportProject={project.exportProject}
      compile={session.compile}
      recording={Boolean(tests.state?.recording)}
      openTests={() => (tests.open = true)}
      runTests={() => tests.run()}
      runMain={session.runMain}
      requestDebugPause={session.requestDebugPause}
      stopDebug={session.stopDebug}
      debugPauseRequested={session.runtime.debugPauseRequested || false}
      bind:settingsNotice={ui.settingsNotice}
      {offlineBuild}
      bind:offlineDownloadOpen={ui.offlineDownloadOpen}
      bind:shortcutsHelpOpen={ui.shortcutsHelpOpen}
      openFeedback={() => feedback.show()}
    />
    <section
      class="workspace"
      style={`--pane-split:${ui.paneSplit}%;--upper-pane:${ui.paneSplit}%;${ui.benchWidth ? `--bench-width:${ui.benchWidth}px;` : ""}`}
    >
      <div class="panels">
        <ClassDiagram
          bind:this={classDiagram}
          showFunctions={project.showFunctions}
          showPrivateElements={project.showPrivateElements}
          markDerivedProperties={project.markDerivedProperties}
          umlMemberLimit={project.umlMemberLimit}
          diagramZoom={ui.diagramZoom}
          applyAutoLayout={project.applyAutoLayout}
          showAssociations={project.showAssociations}
          classes={session.classes}
          compiledCurrent={session.runtime.phase === "ready" || session.classes.length > 0}
          documentVersion={project.documentVersion}
          revealPosition={(fileName, line, column) => editor.revealPosition(fileName, line, column, false, true)}
          {testFileIds}
          showTestClasses={project.showTestClasses}
          inheritanceMode={project.inheritanceMode}
          inheritanceSelection={project.inheritanceSelection}
          showInheritance={project.showInheritance}
          readme={project.readme}
          displayFiles={project.displayFiles}
          displayCardPositions={project.displayCardPositions}
          displayCardLayers={project.displayCardLayers}
          uncompiled={session.runtime.phase === "uncompiled"}
          bringCardToFront={project.bringCardToFront}
          selectCard={project.selectCard}
          beginCardDrag={project.beginCardDrag}
          openEditor={editor.openEditor}
          openMenu={objects.openMenu}
          isBluePlayLibraryFile={project.isBluePlayLibraryFile}
          openBluePlayApi={project.openBluePlayApi}
          openReadme={project.openReadme}
        />
      </div>
      <div
        class="pane-splitter"
        role="separator"
        aria-label={t("ui.workspace.resizeUpperAndLowerPanes")}
        onpointerdown={ui.beginPaneResize}
      ></div>
      <ObjectBenchCodepad
        bind:codepadOpen={session.codepadOpen}
        bind:benchOpen={ui.benchOpen}
        bench={objects.bench}
        benchSettings={ui.benchSettings}
        fieldInput={objects.fieldInput}
        bind:selectedObjectId={ui.selectedObjectId}
        history={session.history}
        bind:codepadMenu={session.codepadMenu}
        bind:codepad={session.codepad}
        liveObjectIds={session.runtime.liveObjectIds}
        phase={session.runtime.phase}
        inputReady={session.inputReady}
        insertBenchName={objects.insertBenchName}
        inspectObject={objects.inspectObject}
        openMenu={objects.openMenu}
        beginBenchResize={ui.beginBenchResize}
        requestObjectOnBench={objects.requestObjectOnBench}
        submitCodepad={session.submitCodepad}
        openFeedback={feedback.show}
      />
      <AppStatusBar
        selectedObjectId={ui.selectedObjectId}
        bench={objects.bench}
        benchOpen={ui.benchOpen}
        bind:terminalOpen={terminal.terminalOpen}
        terminal={terminal.terminal}
        inputReady={session.inputReady}
        bind:activeWindow={ui.activeWindow}
        programActive={session.programActive}
        phase={session.runtime.phase}
        resetRuntime={session.resetRuntime}
        defaultTestClass={tests.defaultClass}
        captureError={tests.state?.captureError || ""}
        canSaveFixture={tests.ready &&
          objects.bench.length > 0 &&
          Boolean(tests.state?.canCapture) &&
          !tests.state?.recording}
        canLoadFixture={Boolean(tests.defaultClass) && tests.canRun}
        canChooseTestClass={tests.stateClasses.length > 0}
        saveFixture={tests.saveBench}
        loadFixture={tests.loadDefaultFixture}
        chooseTestClass={tests.openDefaultClassPicker}
      />
      <EditorWindows
        editorWindows={editor.editorWindows}
        editorTabbed={editor.editorTabbed}
        editorGroup={editor.editorGroup}
        files={project.files}
        bind:activeWindow={ui.activeWindow}
        bind:activeEditorId={editor.activeEditorId}
        diagnosticsByFile={editor.diagnosticsByFile}
        diagnosticsRun={editor.diagnosticsRun}
        dialogError={ui.dialogError}
        editorFontSize={ui.editorFontSize}
        vimMode={ui.vimMode}
        darkMode={ui.darkMode}
        commentShortcutLabel={ui.commentShortcutLabel}
        formatShortcutLabel={ui.formatShortcutLabel}
        queryKotlinHelp={(fileId, source, cursor) => editor.queryKotlinHelp(fileId, source, cursor, {
          optionalParameter: t("ui.editor.optionalParameter"),
          inheritedFrom: (name) => t("ui.editor.inheritedFrom0", [name]),
        })}
        codeMirror={editor.codeMirror}
        breakpointLines={editor.linesFor}
        toggleBreakpointAt={editor.toggleBreakpointAt}
        updateBreakpoints={editor.updateBreakpoints}
        toggleBreakpoint={editor.toggleBreakpoint}
        debug={session.runtime.debug}
        editable={!session.programActive}
        closeEditor={editor.closeEditor}
        closeAllEditors={editor.closeAllEditors}
        selectEditorTab={editor.selectEditorTab}
        toggleEditorMaximized={editor.toggleEditorMaximized}
        toggleEditorWorkspaceMaximized={editor.toggleEditorWorkspaceMaximized}
        ungroupEditors={editor.ungroupEditors}
        collectEditors={editor.collectEditors}
        beginEditorDrag={editor.beginEditorDrag}
        beginEditorResize={editor.beginEditorResize}
        updateSource={project.updateSource}
        resolvePendingClassRenames={project.resolvePendingClassRenames}
        toggleEditorComments={editor.toggleEditorComments}
        formatEditor={editor.formatEditor}
        markDiagnostics={editor.markDiagnostics}
        closeFormatError={editor.closeFormatError}
        openFeedback={feedback.show}
      />
    </section>
  </div>
  {#if project.shareNotice}<div
      class="share-notice"
      role="status"
      aria-live="polite"
    >
      {language.message(project.shareNotice)}
    </div>{/if}
  {#if project.handoffPending || project.linkProblem || project.blueJExportNotice || storageWarning}
    <div class="workspace-notices">
      {#if project.handoffPending}
        <div class="project-recovery-notice" role="status" aria-live="polite">
          <span>{t("ui.handoff.waiting")}</span>
        </div>
      {/if}
      {#if project.linkProblem}
        <div class="link-problem-notice" role="alert">
          <span
            >{language.message(project.linkProblem.message)}{project.linkProblem
              .expired
              ? ` ${t("ui.transfer.shortLinkExpired")}`
              : ""}</span
          >
          <button
            aria-label={t("ui.workspace.dismissLinkProblem")}
            title={t("ui.workspace.dismiss")}
            onclick={() => (project.linkProblem = null)}>×</button
          >
        </div>
      {/if}
      {#if project.blueJExportNotice}
        <div
          class="project-recovery-notice bluej-export-notice"
          role="status"
          aria-live="polite"
        >
          <span>{project.blueJExportNotice}</span>
          <button
            aria-label={t("ui.workspace.dismissBlueJExportNotice")}
            title={t("ui.workspace.dismiss")}
            onclick={() => (project.blueJExportNotice = "")}>×</button
          >
        </div>
      {/if}
      {#if storageWarning}
        <div class="project-recovery-notice" role="status" aria-live="polite">
          <span>{storageWarning}</span>
          <button
            aria-label={t("ui.workspace.dismissStorageWarning")}
            title={t("ui.workspace.dismiss")}
            onclick={project.dismissAutosaveWarning}>×</button
          >
        </div>
      {/if}
    </div>
  {/if}
  <TerminalWindow
    bind:terminalOpen={terminal.terminalOpen}
    bind:terminalSplit={terminal.terminalSplit}
    bind:terminalMaximized={terminal.terminalMaximized}
    bind:terminalPosition={terminal.terminalPosition}
    terminalSize={terminal.terminalSize}
    terminalSplitWidth={terminal.terminalSplitWidth}
    bind:activeWindow={ui.activeWindow}
    terminal={terminal.terminal}
    inputReady={session.inputReady}
    bind:inputElement={terminal.inputElement}
    phase={session.runtime.phase}
    beginTerminalDrag={terminal.beginTerminalDrag}
    beginTerminalResize={terminal.beginTerminalResize}
    toggleTerminalMaximized={terminal.toggleTerminalMaximized}
    toggleTerminalSplit={terminal.toggleTerminalSplit}
    beginTerminalSplitResize={terminal.beginTerminalSplitResize}
    clearTerminal={terminal.clearTerminal}
    resetRuntime={session.resetRuntime}
    sendInput={terminal.sendInput}
  />
  <CompilerDialog
    bind:compilerDialog={session.compilerDialog}
    exception={session.callException}
    compilerDiagnostics={editor.compilerDiagnostics}
    error={ui.error}
    openFeedback={() => {
      session.compilerDialog = false;
      feedback.show();
    }}
  />
  <InspectorWindows
    inspectorViews={objects.inspectorViews}
    activeWindow={ui.activeWindow}
    activeInspectorId={objects.activeInspectorId}
    inspected={objects.inspected}
    bind:editingField={objects.editingField}
    bind:fieldInput={objects.fieldInput}
    bind:fieldDraft={objects.fieldDraft}
    fieldError={objects.fieldError}
    bind:inspectorError={objects.inspectorError}
    fieldProperty={objects.fieldProperty}
    canEditField={objects.canEditField}
    fieldValue={objects.fieldValue}
    inspectorType={objects.inspectorType}
    bringInspectorToFront={objects.bringInspectorToFront}
    beginInspectorDrag={objects.beginInspectorDrag}
    closeInspector={objects.closeInspector}
    saveField={objects.saveField}
    inspectFieldReference={objects.inspectFieldReference}
    beginFieldEdit={objects.beginFieldEdit}
  />
  <DebuggerWindow
    phase={session.runtime.phase}
    activeExecutionId={session.runtime.activeExecutionId}
    debugPauseRequested={session.runtime.debugPauseRequested || false}
    debugSessionActive={session.runtime.debugSessionActive || false}
    debugInspectionActive={session.runtime.debugInspectionActive || false}
    debug={session.runtime.debug}
    debugAction={session.debugAction}
    requestDebugPause={session.requestDebugPause}
    stopDebug={session.stopDebug}
    inspectObject={objects.inspectObject}
    inspection={objects.debugInspection}
    fieldProperty={objects.fieldProperty}
    fieldValue={objects.fieldValue}
    inspectFieldReference={objects.inspectFieldReference}
    onFieldError={(error) => {
      objects.inspectorError = error;
    }}
  />
  <TestPanel
    {tests}
    stop={() => session.client.stop()}
    codeMirror={editor.codeMirror}
    editorFontSize={ui.editorFontSize}
    vimMode={ui.vimMode}
    darkMode={ui.darkMode}
    commentShortcutLabel={ui.commentShortcutLabel}
    formatShortcutLabel={ui.formatShortcutLabel}
    toggleEditorComments={editor.toggleEditorComments}
    formatEditor={editor.formatEditor}
    dialogError={ui.dialogError}
    closeFormatError={editor.closeFormatError}
  />
  <CallDialogs
    recording={Boolean(tests.state?.recording)}
    assertionAvailable={Boolean(tests.state?.lastResult)}
    suggestedExpected={tests.state?.suggestedExpected || null}
    assertionError={tests.error}
    inspectorOnTop={ui.activeWindow === "inspector"}
    addAssertion={tests.assertion}
    bind:createDialog={objects.createDialog}
    bind:invokeDialog={objects.invokeDialog}
    bind:resultDialog={objects.resultDialog}
    bind:createName={objects.createName}
    bind:createArgs={objects.createArgs}
    bind:createTypeArgs={objects.createTypeArgs}
    bind:invokeArgs={objects.invokeArgs}
    bind:invokeTypeArgs={objects.invokeTypeArgs}
    dialogError={ui.dialogError}
    canExecute={session.canExecute}
    chooseConstructor={objects.chooseConstructor}
    confirmCreate={objects.confirmCreate}
    confirmInvoke={objects.confirmInvoke}
    inspectObject={objects.inspectObject}
    requestObjectOnBench={objects.requestObjectOnBench}
  />
  <MainSelectionDialog
    bind:mainDialog={session.mainDialog}
    mainEntries={session.mainEntries}
    chooseMain={session.chooseMain}
  />
  <NewProjectDialog
    bind:newProjectOpen={project.newProjectOpen}
    bind:projectInfo={project.projectInfo}
    chooseTemplate={project.chooseTemplate}
  />
  <ProjectDestinationDialog
    open={project.projectDestinationDialogOpen}
    choose={project.chooseProjectDestination}
  />
  <ReadmeDialog
    readmeOpen={project.readmeOpen}
    bind:readmeHelp={project.readmeHelp}
    bind:readme={project.readme}
    closeReadme={project.closeReadme}
  />
  <BluePlayApiDialog bind:bluePlayApiFile={project.bluePlayApiFile} />
  <NewClassDialog
    bind:newClassOpen={project.newClassOpen}
    bind:newClassName={project.newClassName}
    bind:newClassType={project.newClassType}
    error={ui.error}
    confirmNewClass={project.confirmNewClass}
  />
  <ObjectContextMenu
    {isTestFile}
    createTestClass={tests.requestCreate}
    runTests={tests.run}
    loadFixture={tests.fixture}
    saveFixture={tests.capture}
    recordTest={tests.record}
    recording={Boolean(tests.state?.recording)}
    canCapture={Boolean(tests.state?.canCapture)}
    bind:menu={objects.menu}
    classes={session.classes}
    canExecute={session.canExecute}
    phase={session.runtime.phase}
    isBluePlayLibraryFile={project.isBluePlayLibraryFile}
    openBluePlayApi={project.openBluePlayApi}
    createObject={objects.createObject}
    invokeClassMethod={objects.invokeClassMethod}
    openEditor={editor.openEditor}
    compile={session.compile}
    deleteFile={project.deleteFile}
    renameFunctionsFile={project.renameFunctionsFile}
    renameClassFile={project.renameClassFile}
    duplicateFile={project.duplicateFile}
    invokeObject={objects.invokeObject}
    inspectObject={objects.inspectObject}
    removeObject={objects.removeObject}
  />
  <OfflineDownloadDialog
    bind:open={ui.offlineDownloadOpen}
    openFeedback={() => {
      ui.offlineDownloadOpen = false;
      feedback.show();
    }}
    downloadUrl={OFFLINE_DOWNLOAD}
  />
  {#if printOpen}
    <ProjectPrintDialog
      files={project.files}
      name={project.projectName}
      readme={project.readme}
      images={project.imageResources}
      sounds={project.soundResources}
      close={closePrint}
    />
  {/if}
  <ProjectTransferDialogs
    captureDiagramExport={() => classDiagram?.captureExport()}
    projectName={project.projectName}
    {openPrint}
    {canPrint}
    {cloud}
    showNotice={project.showExportNotice}
    bind:toolbarDialog={project.toolbarDialog}
    bind:shareLinkDialog={project.shareLinkDialog}
    bind:shareCodeInput={project.shareCodeInput}
    shareCodeError={project.shareCodeError}
    bind:shareWithReadme={project.shareWithReadme}
    bind:shareWithState={project.shareWithState}
    canShareState={project.canShareState}
    defaultTestClass={project.defaultTestClass}
    readme={project.readme}
    files={project.files}
    htmlExportBlocked={session.htmlExportBlocked}
    htmlExporting={project.htmlExporting}
    bind:programAllowDownload={project.programAllowDownload}
    bind:programAllowBlueK={project.programAllowBlueK}
    bind:programShowProjectName={project.programShowProjectName}
    bluePlay={project.library?.id === "blueplay"}
    ensureProjectName={project.ensureProjectName}
    bind:programAutoRun={project.programAutoRun}
    bind:programShowControls={project.programShowControls}
    bind:programShowSpeed={project.programShowSpeed}
    shareShortProgram={project.shareShortProgram}
    openProjectDrop={project.openProjectDrop}
    bind:blueJImportChoice={project.blueJImportChoice}
    chooseBlueJProject={project.chooseBlueJProject}
    importProject={project.importProject}
    loadSharedProjectFromCode={project.loadSharedProjectFromCode}
    saveShortProject={project.saveShortProject}
    exportProject={project.exportProject}
    markProjectSaved={project.markProjectSaved}
    exportBlueJProject={project.exportBlueJProject}
    exportHtml={project.exportHtml}
    copySharedLink={project.copySharedLink}
  />
  <MediaDialogs
    bind:imageLibraryOpen={project.imageLibraryOpen}
    bind:soundLibraryOpen={project.soundLibraryOpen}
    images={project.imageResources}
    sounds={project.soundResources}
    bind:mediaErrors={project.mediaErrors}
    addMedia={project.addMedia}
    renameMedia={project.renameMedia}
    removeMedia={project.removeMedia}
    libraryId={project.library?.id || ""}
  />
  <SettingsDialogs
    {diagramSettings}
    benchSettings={ui.benchSettings}
    setBenchObjectSize={ui.setBenchObjectSize}
    setBenchAutoZoom={ui.setBenchAutoZoom}
    resetSettings={{
      general: () => {
        ui.resetAppearance();
        language.reset();
      },
      editor: ui.resetEditorSettings,
      diagram: () => {
        project.resetDiagramSettings();
        ui.resetDiagramZoom();
      },
      objectBench: ui.resetBenchSettings,
      terminal: ui.resetTerminalSettings,
    }}
    openFeedback={() => {
      ui.shortcutsHelpOpen = false;
      feedback.show();
    }}
    bind:settingsNotice={ui.settingsNotice}
    bind:shortcutsHelpOpen={ui.shortcutsHelpOpen}
    darkMode={ui.darkMode}
    setDarkMode={ui.setDarkMode}
    editorFontSize={ui.editorFontSize}
    setEditorFontSize={ui.setEditorFontSize}
    terminalFontSize={ui.terminalFontSize}
    setTerminalFontSize={ui.setTerminalFontSize}
    vimMode={ui.vimMode}
    setVimMode={ui.setVimMode}
    terminalAutoClear={ui.terminalAutoClear}
    setTerminalAutoClear={ui.setTerminalAutoClear}
    vimShortcutLabel={ui.vimShortcutLabel}
    compileShortcutLabel={ui.compileShortcutLabel}
    runShortcutLabel={ui.runShortcutLabel}
    saveShortcutLabel={ui.saveShortcutLabel}
    terminalShortcutLabel={ui.terminalShortcutLabel}
    formatShortcutLabel={ui.formatShortcutLabel}
    commentShortcutLabel={ui.commentShortcutLabel}
    editorNextShortcutLabel={ui.editorNextShortcutLabel}
    editorPrevShortcutLabel={ui.editorPrevShortcutLabel}
  />
  <ObjectNameDialog
    bind:objectNamePrompt={objects.objectNamePrompt}
    bind:objectName={objects.objectName}
    objectNameError={objects.objectNameError}
    confirmObjectOnBench={objects.confirmObjectOnBench}
  />
  <CodepadContextMenu
    bind:codepadMenu={session.codepadMenu}
    history={session.history}
    clearHistory={session.clearCodepadHistory}
  />
  <FeedbackDialog {feedback} />
  {#if project.closePromptOpen}
    <div class="modal topmost-modal" role="presentation">
      <div
        class="dialog close-project-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-project-title"
        use:containClicks
      >
        <h3 id="close-project-title">{t("ui.common.unsavedChangesTitle")}</h3>
        <p>{t("ui.common.unsavedChangesBeforeClose")}</p>
        {#if !project.projectName.trim()}
          <label>
            {t("ui.toolbar.projectName")}
            <input
              bind:value={project.projectName}
              required
              maxlength="120"
              use:focusOnMount
              aria-invalid={project.closeProjectNameRequired && !project.projectName.trim()}
              aria-describedby={project.closeProjectNameRequired ? "close-project-name-error" : undefined}
            />
          </label>
          {#if project.closeProjectNameRequired && !project.projectName.trim()}
            <p id="close-project-name-error" class="dialog-error" role="alert">
              {t("ui.transfer.projectNameRequired")}
            </p>
          {/if}
        {/if}
        <div class="dialog-actions">
          <button
            disabled={project.closePromptBusy}
            onclick={project.closeDesktopWithoutSaving}
          >{t("ui.common.closeWithoutSaving")}</button>
          <button
            disabled={project.closePromptBusy}
            onclick={project.cancelDesktopClose}
            use:focusOnMount
          >{t("ui.common.continueWorking")}</button>
          <button
            disabled={project.closePromptBusy}
            onclick={project.saveAndCloseDesktop}
          >{t("ui.common.saveAndClose")}</button>
        </div>
      </div>
    </div>
  {/if}
  {#if project.projectNamePromptOpen}
    <div class="modal topmost-modal" role="presentation">
      <div
        class="dialog close-project-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-name-title"
        use:containClicks
      >
        <form
          onsubmit={(event) => {
            event.preventDefault();
            project.confirmProjectName();
          }}
        >
          <h3 id="project-name-title">{t("ui.toolbar.projectName")}</h3>
          <p>{t("ui.transfer.whatShouldYourProjectBeCalled")}</p>
          <label>
            {t("ui.toolbar.projectName")}
            <input
              bind:value={project.projectNameDraft}
              maxlength="120"
              use:focusOnMount
              aria-invalid={project.projectNamePromptRequired && !project.projectNameDraft.trim()}
              aria-describedby={project.projectNamePromptRequired ? "project-name-error" : undefined}
            />
          </label>
          {#if project.projectNamePromptRequired && !project.projectNameDraft.trim()}
            <p id="project-name-error" class="dialog-error" role="alert">
              {t("ui.transfer.projectNameRequired")}
            </p>
          {/if}
          <div class="dialog-actions">
            <button type="button" onclick={project.cancelProjectNamePrompt}
              >{t("ui.common.cancel")}</button
            >
            <button type="submit">{t("ui.common.saveExport")}</button>
          </div>
        </form>
      </div>
    </div>
  {/if}
</div>
