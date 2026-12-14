import { tick, untrack } from "svelte";
import type {
  BluePlayStage,
  RuntimeEffect,
} from "../../../runtime-contract/src/index";

import { beginWindowDrag } from "../windowInteraction";

import type { StageFrame } from "../bluePlayStage";

import {
  StageAudio,
  StageRenderer,
  decorateStage,
  measureImageSizes,
  stageKeyName,
  stageDrawingKey,
} from "../bluePlayStage";

import type { ProjectResource } from "../../../runtime-contract/src/index";
type Resource = ProjectResource;

import type { ExecutionWorkspace } from "./ExecutionWorkspace.svelte";
import type { ProjectWorkspace } from "./ProjectWorkspace.svelte";
import type { WorkspaceUi } from "./WorkspaceUi.svelte";
interface BluePlayWorkspaceHost {
  session: () => Readonly<
    Pick<
      ExecutionWorkspace,
      "runtime" | "canExecute" | "resetRuntime" | "runMain"
    >
  > & {
    readonly client: Pick<
      ExecutionWorkspace["client"],
      "sendKey" | "sendClick" | "simulation"
    >;
  };
  project: () => Readonly<
    Pick<ProjectWorkspace, "library" | "runtimeResources">
  >;
  ui: () => Pick<WorkspaceUi, "error" | "status" | "viewportWidth" | "activeWindow">;
}

export class BluePlayWorkspace {
  constructor(private readonly host: BluePlayWorkspaceHost) {}
  stage: StageFrame | null = $state.raw(null);
  resourceSizes: Record<string, { width: number; height: number }> = $state({});
  stageCanvas: HTMLCanvasElement | null = $state(null);
  speed = $state(50);
  stageWindowOpen = $state(false);
  stageWindowDismissed = $state(false);
  debugEditorInFront = $state(false);
  private debugDrawingAtPause: string | null = null;
  private debugShowCount = 0;
  private focusRequest = 0;
  /** `showCount` of the last frame; a higher count means World.show() ran. */
  private shownCount = 0;
  stageMaximized = $state(false);
  stagePosition: { left: number; top: number } | null = $state(null);
  stageDrawPending = $state(false);
  stageAudio = new StageAudio();
  stageKeysDown = new Set<string>();
  stageRenderer = new StageRenderer(() => this.scheduleStageDraw());
  stageHeight = $derived.by(() => {
    return this.stage
      ? ((this.stageMaximized
          ? this.host.ui().viewportWidth * 0.9
          : Math.min(this.host.ui().viewportWidth * 0.4, 420)) *
          this.stage.height) /
          Math.max(this.stage.width, 1)
      : 0;
  });
  stageWindowWidth = $derived.by(() => {
    return this.stage
      ? Math.min(
          Math.max(320, this.host.ui().viewportWidth - 24),
          Math.max(
            600,
            (this.stage.width || 1) * (this.stage.cellSize || 1) + 4,
          ),
        )
      : 760;
  });
  stageRunning = $derived.by(() => {
    return (
      this.host.project().library?.id === "blueplay" &&
      (this.host.session().runtime.simulation === "running" ||
        this.host.session().runtime.simulation === "stopping" ||
        this.host.session().runtime.simulation === "waiting")
    );
  });
  scheduleStageDraw = () => {
    if (this.stageDrawPending) return;
    this.stageDrawPending = true;
    requestAnimationFrame(() => {
      this.stageDrawPending = false;
      this.drawStageCanvas();
    });
  };
  stageKey = (event: KeyboardEvent, pressed: boolean) => {
    // Leave application shortcuts available, including the native macOS menu.
    if (pressed && (event.metaKey || event.ctrlKey || event.altKey)) return;
    const key = stageKeyName(event.key);
    const wasPressed = this.stageKeysDown.has(key);
    // A debugger breakpoint pauses the simulation, so stageRunning becomes
    // false before the matching keyup arrives. Ignore unrelated keyups, but
    // always forward releases for keys we already sent to the runtime.
    if (!pressed && !wasPressed) return;
    // Suppress every repeat: WebKit can send default text input back to the
    // previous contenteditable selection even while the canvas has focus.
    if (!event.metaKey && !event.ctrlKey && !event.altKey) event.preventDefault();
    if (wasPressed === pressed) return;
    if (pressed) this.stageKeysDown.add(key);
    else this.stageKeysDown.delete(key);
    this.host
      .session()
      .client?.sendKey(key, pressed)
      .catch(() => undefined);
  };
  releaseStageKeys = () => {
    for (const key of this.stageKeysDown)
      this.host
        .session()
        .client?.sendKey(key, false)
        .catch(() => undefined);
    this.stageKeysDown.clear();
  };
  captureEditorGameKey = (event: KeyboardEvent) => {
    if (
      !this.stageRunning || !this.stageWindowOpen || this.debugEditorInFront ||
      event.metaKey || event.ctrlKey || event.altKey ||
      event.key === "Escape" || event.key === "Tab" ||
      !(event.target instanceof Element) ||
      !event.target.closest(".editor-dialog .cm-content")
    ) return;
    // CodeMirror/Vim consumes arrows before the bubbling window handler. A
    // running world's keys must reach the game before a background editor can
    // handle them or edit source and invalidate the runtime.
    event.stopPropagation();
    this.stageKey(event, true);
    this.activateWorld();
  };
  stageClick = (event: MouseEvent) => {
    this.activateWorld();
    const target = event.currentTarget as HTMLElement;
    target.focus();
    if (!this.stage) return;
    event.preventDefault();
    const { x, y, actorId } = this.stageRenderer.pointer(
      this.stage,
      target.getBoundingClientRect(),
      event.clientX,
      event.clientY,
    );
    this.host
      .session()
      .client?.sendClick(x, y, actorId)
      .catch(() => undefined);
  };
  bluePlayAction = (action: "step" | "start" | "stop" | "setSpeed") => {
    if (
      !this.host.session().client ||
      this.host.project().library?.id !== "blueplay" ||
      !this.stage ||
      this.host.session().runtime.phase === "faulted"
    )
      return;
    if (
      action === "step" &&
      (this.stageRunning || !this.host.session().canExecute)
    )
      return;
    if (action === "start" && this.stageRunning) return;
    if (action === "stop" && !this.stageRunning) return;
    if (
      action === "setSpeed" &&
      this.host.session().runtime.phase !== "ready" &&
      this.host.session().runtime.phase !== "waitingForInput"
    )
      return;
    if (action === "start" || action === "step") this.activateWorld();
    if (this.host.project().library?.id === "blueplay") {
      this.host
        .session()
        .client.simulation(
          action,
          action === "setSpeed" ? Number(this.speed) : undefined,
        )
        .then((result) => {
          if (result.kind === "error") {
            this.host.ui().error = result.display || "BluePlay action failed.";
            this.host.ui().status = "BluePlay error";
          } else if (action === "start") this.host.ui().status = "Running…";
          else if (action === "stop") this.host.ui().status = "Paused";
          else if (action === "step") this.host.ui().status = "Ready";
        })
        .catch((reason) => {
          this.host.ui().error =
            reason instanceof Error ? reason.message : String(reason);
          this.host.ui().status = "BluePlay error";
        });
      return;
    }
  };
  resetGame = async () => {
    if (!this.host.session().canExecute) return;
    await this.host.session().resetRuntime();
    if (
      this.host.project().library?.id !== "blueplay" &&
      this.host.session().canExecute
    )
      await this.host.session().runMain();
  };
  beginStageDrag = (event: PointerEvent) => {
    if (!this.stageMaximized)
      beginWindowDrag(
        event,
        ".stage-window",
        (position) => {
          this.stagePosition = position;
        },
        "minimum",
      );
  };
  refreshResourceSizes = async (list: Resource[]) => {
    const next = await measureImageSizes(list);
    if (JSON.stringify(next) !== JSON.stringify(this.resourceSizes))
      this.resourceSizes = next;
  };
  drawStageCanvas = () => {
    if (!this.stageCanvas || !this.stage) return;
    this.stageRenderer.draw(
      this.stageCanvas,
      this.stage,
      this.host.project().runtimeResources,
      window.devicePixelRatio,
    );
  };
  /** Keep breakpoint source visible until the world actually changes its drawing. */
  revealDebugEditor = () => {
    const frame = this.host.session().runtime.stage;
    if (!frame || !this.stageWindowOpen) return;
    this.focusRequest += 1;
    if (document.activeElement === this.stageCanvas) this.stageCanvas?.blur();
    this.debugDrawingAtPause = stageDrawingKey(frame);
    this.debugShowCount = frame.showCount;
    this.debugEditorInFront = true;
  };
  // A continuous stream of prints must not cover Pause between pointer clicks.
  private raisedDuringRun = false;
  raiseWorldByPointer = () => {
    this.raisedDuringRun = this.stageRunning;
    this.raiseWorld();
  };
  get keepWorldInFront() {
    return this.raisedDuringRun && this.stageRunning && this.host.ui().activeWindow === "world";
  }
  raiseWorld = () => {
    this.host.ui().activeWindow = "world";
    this.debugEditorInFront = false;
    this.debugDrawingAtPause = null;
  };
  activateWorld = () => {
    this.raiseWorld();
    const request = ++this.focusRequest;
    void tick().then(() => {
      if (request === this.focusRequest && this.stageWindowOpen && this.host.ui().activeWindow === "world")
        this.stageCanvas?.focus({ preventScroll: true });
    });
  };
  acceptFrame = (value: BluePlayStage) => {
    const shown = value.showCount !== this.shownCount;
    // Only compare drawing content while a debug pause has lowered the world.
    // Ordinary game frames keep the existing rendering path and keyboard focus.
    const returnToWorld = this.debugEditorInFront
      ? value.showCount !== this.debugShowCount || stageDrawingKey(value) !== this.debugDrawingAtPause
      : shown;
    this.stage = decorateStage(
      value,
      this.host.project().runtimeResources,
      this.resourceSizes,
    );
    // Repeated snapshots must not reopen a window dismissed by the user,
    // an explicit World.show() (object menu, codepad, main) does.
    if (shown) {
      this.shownCount = value.showCount;
      this.stageWindowDismissed = false;
    }
    if (!this.stageWindowDismissed) this.stageWindowOpen = true;
    this.speed = Number(value.speed) || this.speed;
    if (returnToWorld && this.stageWindowOpen) this.activateWorld();
  };
  connect = () => {
    // A running world stays visible, so that it can always be paused, also when
    // start() runs it from the codepad after the window was closed.
    $effect(() => {
      if (!this.stageRunning) {
        this.raisedDuringRun = false;
        return;
      }
      untrack(() => {
        if (!this.stage) return;
        const reopening = !this.stageWindowOpen;
        this.stageWindowDismissed = false;
        this.stageWindowOpen = true;
        if (reopening) this.activateWorld();
      });
    });
    $effect(() => {
      const resources = this.host.project().runtimeResources;
      if (resources.length)
        untrack(() => {
          void this.refreshResourceSizes(resources);
        });
      else this.resourceSizes = {};
    });
    // New frames are decorated on arrival; only measured sizes or new
    // resources require decorating the current frame again.
    $effect(() => {
      const resources = this.host.project().runtimeResources,
        sizes = this.resourceSizes;
      untrack(() => {
        const frame = this.stage;
        if (frame && Object.keys(sizes).length) {
          const refreshed = decorateStage(frame, resources, sizes);
          if (JSON.stringify(refreshed.objects) !== JSON.stringify(frame.objects))
            this.stage = refreshed;
        }
      });
    });
    $effect(() => {
      void this.stage;
      void this.stageCanvas;
      void this.host.project().runtimeResources;
      untrack(this.scheduleStageDraw);
    });
  };
  /** Closes the world window; while it runs, it must stay open to be paused. */
  closeWorld = () => {
    if (this.stageRunning) return;
    if (this.host.ui().activeWindow === "world") this.host.ui().activeWindow = null;
    this.stageWindowOpen = false;
    this.stageWindowDismissed = true;
    this.stageMaximized = false;
    this.focusRequest += 1;
  };
  clearWorld = () => {
    this.focusRequest += 1;
    this.debugEditorInFront = false;
    this.debugDrawingAtPause = null;
    this.stageAudio.stopAll();
    this.stage = null;
    this.shownCount = 0;
    if (this.host.ui().activeWindow === "world") this.host.ui().activeWindow = null;
    this.stageWindowOpen = false;
    this.stageWindowDismissed = false;
  };
  allowWorld = () => {
    this.stageWindowDismissed = false;
  };
  showWorld = () => {
    this.allowWorld();
    this.stageWindowOpen = true;
    this.activateWorld();
  };
  playEffect = (effect: RuntimeEffect) => {
    if (effect.name === "terminalBell") this.stageAudio.beep();
    else
      this.stageAudio.playResource(
        effect.path,
        this.host.project().runtimeResources,
      );
  };
}
