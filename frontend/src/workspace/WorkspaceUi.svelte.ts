import { untrack } from "svelte";
import type { ActiveWindow } from "../uiTypes";

export type TerminalClearTrigger = "interactive" | "codepad" | "main";
export type TerminalClearSettings = Record<TerminalClearTrigger, boolean>;
const terminalSettingsKey = "bluek-terminal-auto-clear";
const uiSettingsKey = "bluek-ui-settings";

export const diagramZoomLevels = [50, 75, 100, 125, 150, 175, 200] as const;

export const benchObjectSize = {
  width: { min: 1, max: 320, default: 144 },
  height: { min: 1, max: 180, default: 88 },
};
type BenchObjectAxis = keyof typeof benchObjectSize;
export type BenchSettings = Record<BenchObjectAxis, number> & { autoZoom: boolean };

const benchDefaults: BenchSettings = {
  width: benchObjectSize.width.default,
  height: benchObjectSize.height.default,
  autoZoom: true,
};

function normalizedBenchSize(axis: BenchObjectAxis, value: unknown): number {
  const size = benchObjectSize[axis];
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(size.min, Math.min(size.max, Math.round(value)))
    : size.default;
}

const uiDefaults = {
  diagramZoom: 100,
  editorFontSize: 16,
  terminalFontSize: 14,
  vimMode: false,
  darkMode: false,
};
const terminalClearDefaults: TerminalClearSettings = {
  interactive: false,
  codepad: false,
  main: false,
};

export class WorkspaceUi {
  dialogError = $state("");
  selectedObjectId = $state("");
  viewportWidth = $state(1280);
  private active: ActiveWindow = $state(null);
  private windowOrder = $state.raw<NonNullable<ActiveWindow>[]>([
    "world", "editor", "terminal", "inspector",
  ]);

  get activeWindow(): ActiveWindow {
    return this.active;
  }

  set activeWindow(next: ActiveWindow) {
    this.active = next;
    if (!next) return;
    const order = untrack(() => this.windowOrder);
    if (order.at(-1) !== next)
      this.windowOrder = [...order.filter((item) => item !== next), next];
  }

  windowLayer(name: NonNullable<ActiveWindow>) {
    return 20 + this.windowOrder.indexOf(name);
  }

  status = $state("Ready");
  error = $state("");
  paneSplit = $state(66);
  benchWidth: number | null = $state(null);
  benchOpen = $state(true);
  benchSettings = $state({ ...benchDefaults });
  setBenchObjectSize = (axis: BenchObjectAxis, value: number) => {
    this.benchSettings[axis] = normalizedBenchSize(axis, value);
    this.saveUiSettings();
    return this.benchSettings[axis];
  };
  setBenchAutoZoom = (enabled: boolean) => {
    this.benchSettings.autoZoom = enabled;
    this.saveUiSettings();
  };
  resetBenchSettings = () => {
    this.benchSettings = { ...benchDefaults };
    this.saveUiSettings();
  };
  settingsNotice = $state(false);
  diagramZoom = $state(uiDefaults.diagramZoom);
  editorFontSize = $state(uiDefaults.editorFontSize);
  terminalFontSize = $state(uiDefaults.terminalFontSize);
  vimMode = $state(uiDefaults.vimMode);
  darkMode = $state(uiDefaults.darkMode);
  terminalAutoClear = $state({ ...terminalClearDefaults });
  resetTerminalSettings = () => {
    this.terminalFontSize = uiDefaults.terminalFontSize;
    this.terminalAutoClear = { ...terminalClearDefaults };
    this.saveUiSettings();
    this.saveTerminalSettings();
  };
  resetEditorSettings = () => {
    this.editorFontSize = uiDefaults.editorFontSize;
    if (this.vimMode === uiDefaults.vimMode) this.saveUiSettings();
    else this.setVimMode(uiDefaults.vimMode);
  };
  resetDiagramZoom = () => this.setDiagramZoom(uiDefaults.diagramZoom);
  resetAppearance = () => this.setDarkMode(uiDefaults.darkMode);
  restoreTerminalSettings = () => {
    try {
      const saved: unknown = JSON.parse(
        window.localStorage.getItem(terminalSettingsKey) || "null",
      );
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;
      const values = saved as Record<string, unknown>;
      this.terminalAutoClear = {
        interactive: values.interactive === true,
        codepad: values.codepad === true,
        main: values.main === true,
      };
    } catch {
      // Blocked or invalid storage leaves the default settings available.
    }
  };
  setTerminalAutoClear = (trigger: TerminalClearTrigger, enabled: boolean) => {
    this.terminalAutoClear = { ...this.terminalAutoClear, [trigger]: enabled };
    this.saveTerminalSettings();
  };
  private saveTerminalSettings = () => {
    try {
      window.localStorage.setItem(
        terminalSettingsKey,
        JSON.stringify(this.terminalAutoClear),
      );
    } catch {
      // Settings still work for this page when persistence is unavailable.
    }
  };
  restoreUiSettings = () => {
    try {
      const saved: unknown = JSON.parse(
        window.localStorage.getItem(uiSettingsKey) || "null",
      );
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;
      const values = saved as Record<string, unknown>;
      this.benchSettings = {
        width: normalizedBenchSize("width", values.benchObjectWidth),
        height: normalizedBenchSize("height", values.benchObjectHeight),
        autoZoom: typeof values.benchAutoZoom === "boolean"
          ? values.benchAutoZoom
          : benchDefaults.autoZoom,
      };
      this.darkMode = values.darkMode === true;
      this.diagramZoom = diagramZoomLevels.find(scale => scale === values.diagramZoom) ?? uiDefaults.diagramZoom;
      this.vimMode = values.vimMode === true;
      this.editorFontSize =
        typeof values.editorFontSize === "number" &&
        Number.isInteger(values.editorFontSize) &&
        values.editorFontSize >= 10 &&
        values.editorFontSize <= 30
          ? values.editorFontSize
          : uiDefaults.editorFontSize;
      this.terminalFontSize =
        typeof values.terminalFontSize === "number" &&
        Number.isInteger(values.terminalFontSize) &&
        values.terminalFontSize >= 10 &&
        values.terminalFontSize <= 30
          ? values.terminalFontSize
          : uiDefaults.terminalFontSize;
    } catch {
      // Blocked or invalid storage leaves the default settings available.
    }
  };
  private saveUiSettings = () => {
    try {
      window.localStorage.setItem(
        uiSettingsKey,
        JSON.stringify({
          benchObjectWidth: this.benchSettings.width,
          benchObjectHeight: this.benchSettings.height,
          benchAutoZoom: this.benchSettings.autoZoom,
          darkMode: this.darkMode,
          diagramZoom: this.diagramZoom,
          vimMode: this.vimMode,
          editorFontSize: this.editorFontSize,
          terminalFontSize: this.terminalFontSize,
        }),
      );
    } catch {
      // Settings still work for this page when persistence is unavailable.
    }
  };
  setDarkMode = (enabled: boolean) => {
    this.darkMode = enabled;
    this.saveUiSettings();
  };
  setDiagramZoom = (scale: number) => {
    this.diagramZoom = scale;
    this.saveUiSettings();
  };
  setEditorFontSize = (size: number) => {
    if (!Number.isInteger(size) || size < 10 || size > 30) return;
    this.editorFontSize = size;
    this.saveUiSettings();
  };
  setTerminalFontSize = (size: number) => {
    if (!Number.isInteger(size) || size < 10 || size > 30) return;
    this.terminalFontSize = size;
    this.saveUiSettings();
  };
  shortcutsHelpOpen = $state(false);
  offlineDownloadOpen = $state(false);
  formatShortcutLabel = $state("Ctrl+I");
  commentShortcutLabel = $state("Ctrl+/");
  vimShortcutLabel = $state("Ctrl+Shift+V");
  compileShortcutLabel = $state("Ctrl+K");
  saveShortcutLabel = $state("Ctrl+S");
  terminalShortcutLabel = $state("Ctrl+#");
  runShortcutLabel = $state("Ctrl+Enter");
  editorNextShortcutLabel = $state("Ctrl+E");
  editorPrevShortcutLabel = $state("Ctrl+Shift+E");
  beginPaneResize = (event: PointerEvent) => {
    const start = event.clientY,
      initial = this.paneSplit;
    const move = (next: PointerEvent) => {
      this.paneSplit = Math.max(
        20,
        Math.min(
          82,
          initial +
            ((next.clientY - start) / Math.max(window.innerHeight, 1)) * 100,
        ),
      );
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    event.preventDefault();
  };
  beginBenchResize = (event: PointerEvent) => {
    const benchElement = document.querySelector<HTMLElement>(".lower .bench"),
      measuredWidth = benchElement?.getBoundingClientRect().width;
    const start = event.clientX,
      initial = this.benchWidth ?? measuredWidth ?? 260;
    const move = (next: PointerEvent) => {
      this.benchWidth = Math.max(
        120,
        Math.min(window.innerWidth * 0.65, initial + next.clientX - start),
      );
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    event.preventDefault();
  };
  setVimMode = (enabled: boolean) => {
    if (enabled === this.vimMode) return;
    this.vimMode = enabled;
    this.saveUiSettings();
    this.status = enabled ? "Vim mode on" : "Vim mode off";
  };
  initializeShortcuts = () => {
    const mod = /Mac/i.test(navigator.platform) ? "Cmd" : "Ctrl";
    this.formatShortcutLabel = mod + "+I";
    this.commentShortcutLabel = mod + "+/";
    this.vimShortcutLabel = mod + "+Shift+V";
    this.compileShortcutLabel = mod + "+K";
    this.saveShortcutLabel = mod + "+S";
    this.terminalShortcutLabel = mod + "+#";
    this.runShortcutLabel = mod + "+Enter";
    this.editorNextShortcutLabel = mod + "+E";
    this.editorPrevShortcutLabel = mod + "+Shift+E";
  };
}
