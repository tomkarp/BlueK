<script lang="ts">
  import { useLanguage } from "../i18n/Language.svelte";
  const language = useLanguage();
  const t = language.t;
  import type {
    ProjectFile,
    RuntimeSnapshot,
    RuntimeValue,
  } from "../../../runtime-contract/src/index";

  import type { BenchObject, HistoryEntry, CodepadMenu } from "../uiTypes";
  import type { BenchSettings } from "../workspace/WorkspaceUi.svelte";
  import { codepadIsDisabled } from "../uiParity";
  import {
    codepadResultValue,
    codepadResultType,
  } from "../codepadPresentation";
  interface Props {
    codepadOpen: boolean;
    bench: BenchObject[];
    benchSettings: BenchSettings;
    fieldInput: HTMLInputElement | null;
    selectedObjectId: string;
    history: HistoryEntry[];
    codepadMenu: CodepadMenu | null;
    codepad: string;
    liveObjectIds: string[];
    phase: RuntimeSnapshot["phase"];
    inputReady: boolean;
    insertBenchName: (name: string) => void;
    inspectObject: (object: BenchObject) => Promise<void>;
    openMenu: (
      event: MouseEvent,
      file?: ProjectFile,
      object?: BenchObject,
    ) => void;
    beginBenchResize: (event: PointerEvent) => void;
    benchOpen: boolean;
    requestObjectOnBench: (value: RuntimeValue) => void;
    submitCodepad: (event: KeyboardEvent) => void;
    openFeedback: (context: import("../feedbackApi").FeedbackContext) => void;
  }

  let {
    codepadOpen = $bindable(),
    bench,
    benchSettings,
    fieldInput,
    selectedObjectId = $bindable(),
    history,
    codepadMenu = $bindable(),
    codepad = $bindable(),
    liveObjectIds,
    phase,
    inputReady,
    insertBenchName,
    inspectObject,
    openMenu,
    beginBenchResize,
    benchOpen = $bindable(),
    requestObjectOnBench,
    submitCodepad,
    openFeedback,
  }: Props = $props();
  const minZoomPercent = 50;
  const itemGap = 20;
  const itemPadding = 12;
  let benchWidth = $state(0);
  let benchHeight = $state(0);

  let benchOrder = $state<string[]>([]);
  let draggedKey = $state<string>();
  let insertionIndex = $state<number>();
  const liveCards = $derived(new Map(
    bench.map((object) => [JSON.stringify([object.name, object.objectId]), object]),
  ));
  const orderedCards = $derived.by(() => {
    const keys = new Set(liveCards.keys());
    const ordered = benchOrder.filter((key) => keys.delete(key));
    return [...ordered, ...keys].map((key) => ({ key, object: liveCards.get(key)! }));
  });

  const draggedIndex = $derived(orderedCards.findIndex(({ key }) => key === draggedKey));
  const previewOrder = $derived.by(() => {
    if (insertionIndex === undefined || draggedIndex < 0) return undefined;
    const order = orderedCards.map((_, index) => index);
    order.splice(draggedIndex, 1);
    order.splice(insertionIndex, 0, draggedIndex);
    return order;
  });
  const previewRanks = $derived(previewOrder && new Map(
    previewOrder.map((index, rank) => [index, rank]),
  ));

  $effect(() => {
    const remaining = benchOrder.filter((key) => liveCards.has(key));
    if (remaining.length !== benchOrder.length) benchOrder = remaining;
  });

  let pointerDrag: { id: number; key: string; x: number; y: number } | undefined;

  function prepareObjectDrag(event: PointerEvent, key: string) {
    if (fieldInput || event.button !== 0 || !event.isPrimary || event.pointerType === "touch") return;
    pointerDrag = { id: event.pointerId, key, x: event.clientX, y: event.clientY };
  }

  function endObjectDrag() {
    pointerDrag = undefined;
    draggedKey = undefined;
    insertionIndex = undefined;
  }

  function findBenchInsertion(event: PointerEvent & { currentTarget: HTMLDivElement }): number | undefined {
    if (draggedIndex < 0) return;

    const container = event.currentTarget.getBoundingClientRect();
    const viewport = event.currentTarget.parentElement!.getBoundingClientRect();
    if (event.clientX < container.left || event.clientX >= container.right ||
        event.clientY < Math.max(container.top, viewport.top) ||
        event.clientY >= Math.min(container.bottom, viewport.bottom)) return;

    let gap: number | undefined;
    let closestDistance = Infinity;
    const cards = event.currentTarget.querySelectorAll(".object");
    // Use visual slots so moving a card in the preview cannot shift the target.
    for (let slot = 0; slot < cards.length; slot++) {
      const bounds = cards[previewOrder?.[slot] ?? slot].getBoundingClientRect();
      if (event.clientX >= bounds.left && event.clientX < bounds.right &&
          event.clientY >= bounds.top && event.clientY < bounds.bottom) {
        const midpoint = bounds.left + bounds.width / 2;
        gap = slot + Number(event.clientX >= midpoint);
        break;
      }
      const verticalDistance = Math.max(bounds.top - event.clientY, event.clientY - bounds.bottom, 0);
      for (const [left, insertion] of [
        [bounds.left - itemGap / 2, slot],
        [bounds.right + itemGap / 2, slot + 1],
      ]) {
        const distance = (left - event.clientX) ** 2 + verticalDistance ** 2;
        if (distance < closestDistance) {
          closestDistance = distance;
          gap = insertion;
        }
      }
    }
    return gap === undefined ? undefined : gap - Number(draggedIndex < gap);
  }

  function moveObjectDrag(event: PointerEvent & { currentTarget: HTMLDivElement }) {
    if (event.pointerId !== pointerDrag?.id) return;
    if (fieldInput || !(event.buttons & 1)) {
      endObjectDrag();
      return;
    }
    if (!draggedKey) {
      if (Math.hypot(event.clientX - pointerDrag.x, event.clientY - pointerDrag.y) < 5) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      draggedKey = pointerDrag.key;
    }
    insertionIndex = findBenchInsertion(event);
  }

  function dropObject(event: PointerEvent & { currentTarget: HTMLDivElement }) {
    if (event.pointerId !== pointerDrag?.id) return;
    const targetIndex = fieldInput ? undefined : findBenchInsertion(event);
    if (targetIndex !== undefined && draggedIndex !== targetIndex) {
      const order = orderedCards.map(({ key }) => key);
      const [moved] = order.splice(draggedIndex, 1);
      order.splice(targetIndex, 0, moved);
      benchOrder = order;
    }
    endObjectDrag();
  }

  const objectScale = $derived.by(() => {
    if (!benchSettings.autoZoom || !bench.length || !benchWidth || !benchHeight) return 1;
    const availableWidth = benchWidth - 2 * itemPadding;
    const availableHeight = benchHeight - 2 * itemPadding;
    function fits(scale: number) {
      const width = benchSettings.width * scale;
      const height = benchSettings.height * scale;
      const columns = Math.floor((availableWidth + itemGap) / (width + itemGap));
      const rows = Math.floor((availableHeight + itemGap) / (height + itemGap));
      return columns > 0 && rows > 0 && columns * rows >= bench.length;
    }
    if (fits(1)) return 1;
    if (!fits(minZoomPercent / 100)) return minZoomPercent / 100;

    // Find the largest scale (in whole percentages) that fits the visible grid.
    let low = minZoomPercent;
    let high = 100;
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (fits(mid / 100)) low = mid;
      else high = mid;
    }
    return low / 100;
  });
  const objectWidth = $derived(benchSettings.width * objectScale);
  const objectHeight = $derived(benchSettings.height * objectScale);

  function preventDefault<E extends Event>(handler: (event: E) => unknown) {
    return (event: E) => {
      event.preventDefault();
      return handler(event);
    };
  }
  function stopPropagation<E extends Event>(handler: (event: E) => unknown) {
    return (event: E) => {
      event.stopPropagation();
      return handler(event);
    };
  }
</script>

<svelte:window onkeydown={(event) => { if (draggedKey && event.key === "Escape") endObjectDrag(); }} />

<div
  class:codepad-collapsed={!codepadOpen}
  class:bench-collapsed={!benchOpen}
  class="lower"
>
  <section class="bench" class:bench-picking={Boolean(fieldInput)} class:auto-zoom={benchSettings.autoZoom}
    bind:clientWidth={benchWidth} bind:clientHeight={benchHeight}
  >
    <div class="bench-items" role="presentation"
      onpointermove={moveObjectDrag}
      onpointerup={dropObject}
      onpointercancel={endObjectDrag}
      onlostpointercapture={endObjectDrag}
      onpointerleave={() => { if (!draggedKey) endObjectDrag(); }}
      style:gap={`${itemGap}px`}
      style:padding={`${itemPadding}px`}
      style:--object-width={`${objectWidth}px`}
      style:--object-height={`${objectHeight}px`}
      style:--object-font-size={`${Math.max(12, Math.round(16 * objectScale))}px`}
    >
      {#each orderedCards as { key, object }, index (key)}
        <div
          role="button"
          tabindex="0"
          class:selected={selectedObjectId === object.objectId}
          class="object"
          class:dragging={draggedKey === key}
          style:order={previewRanks?.get(index)}
          onpointerdown={(event) => prepareObjectDrag(event, key)}
          title={fieldInput
            ? t("ui.codepad.insert0", [object.name])
            : `${object.name}: ${object.className}`}
          onmousedown={(event) => fieldInput && event.preventDefault()}
          onclick={(event) => {
            // Like BlueJ's call dialogs: while a field is edited, a
            // click inserts the object's name instead of selecting it.
            if (!fieldInput) selectedObjectId = object.objectId;
            else if (event.detail <= 1) insertBenchName(object.name);
          }}
          ondblclick={() => !fieldInput && inspectObject(object)}
          onkeydown={(event) => event.key === "Enter" && inspectObject(object)}
          oncontextmenu={(event) => {
            selectedObjectId = object.objectId;
            openMenu(event, undefined, object);
          }}
        >
          <span>{object.name}:</span><span class="bench-object-class-name"
            >{object.className}</span
          >
        </div>
      {/each}
    </div>
  </section>
  <button
    class="pane-toggle-left"
    aria-label={benchOpen
      ? t("ui.codepad.collapseCodepad")
      : t("ui.codepad.expandObjectBench")}
    onclick={() => {
      if (benchOpen) codepadOpen = !codepadOpen;
      else benchOpen = true;
    }}>›</button
  >
  <div
    class="bench-codepad-splitter"
    role="separator"
    aria-label={t("ui.codepad.resizeObjectBenchAndCodepad")}
    onpointerdown={beginBenchResize}
  ></div>
  <button
    class="pane-toggle-right"
    aria-label={codepadOpen
      ? t("ui.codepad.collapseObjectBench")
      : t("ui.codepad.expandCodepad")}
    onclick={() => {
      if (codepadOpen) benchOpen = !benchOpen;
      else codepadOpen = true;
    }}>‹</button
  >
  {#if codepadOpen}
    <section class="codepad">
      <div
        class="codepad-history"
        role="log"
        aria-label={t("ui.codepad.codepadHistory")}
        oncontextmenu={stopPropagation(
          preventDefault(
            (event: MouseEvent) =>
              (codepadMenu = { x: event.clientX, y: event.clientY }),
          ),
        )}
      >
        {#each history as entry (entry)}
          <div
            class="codepad-entry"
            role="group"
            oncontextmenu={stopPropagation(
              preventDefault(
                (event: MouseEvent) =>
                  (codepadMenu = {
                    x: event.clientX,
                    y: event.clientY,
                    text: entry.code,
                  }),
              ),
            )}
          >
            <div>{entry.code}</div>
            {#if entry.objectResult || entry.objectId}
              <button
                class="codepad-object-result svelte-codepad-object-result"
                disabled={!entry.objectId ||
                  !liveObjectIds.includes(entry.objectId)}
                onclick={() =>
                  entry.objectId &&
                  requestObjectOnBench({
                    kind: "object",
                    objectId: entry.objectId,
                    className: entry.className || "Object",
                    name: entry.name,
                  })}
                aria-label={t("ui.codepad.get0OnObjectBench", [
                  entry.className || "object",
                ])}
              >
                <span class="codepad-object-icon" aria-hidden="true"
                ></span><span class="codepad-object-label"
                  >{#if entry.result}<span
                      class="codepad-result-value"
                      title={entry.result}
                      >{codepadResultValue(entry.result)}</span
                    ><span class="codepad-result-type"
                      >{codepadResultType(entry.result)}</span
                    >{:else}<span class="codepad-object-placeholder"
                      >{t("ui.codepad.object")}</span
                    ><span> : {entry.className}</span>{/if}</span
                >
              </button>
            {:else if entry.error}<div class="codepad-error">
                {entry.error}
                {#if !entry.sourceError}<button
                    class="feedback-inline-button"
                    onclick={() =>
                      openFeedback({ error: entry.error, code: entry.code })}
                    >{t("ui.feedback.title")}</button
                  >{/if}
              </div>
            {:else if entry.result}<div class="codepad-result">
                <span class="codepad-value-icon" aria-hidden="true"></span><span
                  class="codepad-result-value"
                  title={entry.result}>{codepadResultValue(entry.result)}</span
                ><span class="codepad-result-type"
                  >{codepadResultType(entry.result)}</span
                >
              </div>{/if}
          </div>
        {/each}
      </div>
      <textarea
        aria-label={t("ui.codepad.codepadInput")}
        rows="1"
        bind:value={codepad}
        onkeydown={submitCodepad}
        disabled={codepadIsDisabled(phase, inputReady)}
      ></textarea>
    </section>
  {/if}
</div>
