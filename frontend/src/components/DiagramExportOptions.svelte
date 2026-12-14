<script lang="ts">
  import { useLanguage } from "../i18n/Language.svelte";
  import { SvelteSet } from "svelte/reactivity";
  import { diagramPng, diagramPngSize, diagramSvg, selectDiagram, type CardBackground, type DiagramExport } from "../diagramExport";
  import { downloadFile } from "../projectBrowserIO";
  import { focusOnMount } from "../uiActions";

  let { diagram, projectName, back, close }: {
    diagram?: DiagramExport;
    projectName: string;
    back: () => void;
    close: () => void;
  } = $props();
  const { t } = useLanguage();
  let format = $state<"svg" | "png">("svg");
  let scale = $state(2);
  let background = $state(false);
  let cardBackground = $state<CardBackground>("original");
  let relationships = $state(true);
  let exporting = $state(false);
  let status = $state<"savedFailed" | "copyFailed" | "copied">();
  const excluded = new SvelteSet<string>();
  const selection = $derived(diagram ? selectDiagram(diagram, excluded, relationships, cardBackground) : undefined);
  const svg = $derived(selection ? diagramSvg(selection, background) : "");
  const size = $derived(selection ? diagramPngSize(selection.bounds, scale) : undefined);
  const preview = $derived.by(() => svg ? new Blob([svg], { type: "image/svg+xml" }) : undefined);
  let previewUrl = $state("");

  $effect(() => {
    if (!preview) return;
    const url = URL.createObjectURL(preview);
    previewUrl = url;
    return () => URL.revokeObjectURL(url);
  });

  $effect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => { status = undefined; }, 3000);
    return () => window.clearTimeout(timer);
  });

  async function download() {
    if (!selection || !size || exporting) return;
    status = undefined;
    const base = projectName.trim().replace(/[<>:"/\\|?*\p{Cc}]/gu, "-") || "BlueK";
    if (format === "svg") {
      downloadFile(svg, "image/svg+xml", `${base}-diagram.svg`);
      return;
    }
    exporting = true;
    try {
      const png = await diagramPng(diagramSvg(selection, background, size), size);
      downloadFile(new Uint8Array(await png.arrayBuffer()), "image/png", `${base}-diagram.png`);
    } catch {
      status = "savedFailed";
    } finally {
      exporting = false;
    }
  }

  async function copy() {
    if (!selection || !size || exporting) return;
    status = undefined;
    exporting = true;
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        throw new Error("Image clipboard unavailable.");
      }
      // Start the write within the click gesture, including in WebKit.
      const png = diagramPng(diagramSvg(selection, background, size), size);
      await Promise.all([navigator.clipboard.write([new ClipboardItem({ "image/png": png })]), png]);
      status = "copied";
    } catch {
      status = "copyFailed";
    } finally {
      exporting = false;
    }
  }
</script>

<header>
  <h2 id="save-export-title">{t("ui.diagramExport.title")}</h2>
  <div class="actions">
    <button type="button" onclick={back}>{t("ui.transfer.back")}</button>
    <button type="button" onclick={close}>{t("ui.common.cancel")}</button>
    {#if diagram}
      <button type="button" disabled={!selection || exporting} onclick={copy}>
        {t("ui.diagramExport.copy")}
      </button>
      <button class="download" type="button" disabled={!selection || exporting} onclick={download}>
        {t("ui.diagramExport.download", [format.toUpperCase()])}
      </button>
    {/if}
  </div>
</header>

{#if diagram}
  <div class="diagram-export">
    <aside aria-labelledby="diagram-export-cards">
      <fieldset disabled={exporting}>
        <legend id="diagram-export-cards">{t("ui.diagramExport.cards")}</legend>
        <label class="check">
          <input type="checkbox" checked={!excluded.size} use:focusOnMount
            indeterminate={excluded.size > 0 && excluded.size < diagram.cards.length}
            onchange={(event) => {
              if (event.currentTarget.checked) excluded.clear();
              else for (const card of diagram.cards) excluded.add(card.id);
            }} />
          {t("ui.diagramExport.allCards")}
        </label>
        <ul class="card-list">
          {#each diagram.cards as card (card.id)}
            <li><label class="check">
              <input type="checkbox" checked={!excluded.has(card.id)} onchange={(event) => {
                if (event.currentTarget.checked) excluded.delete(card.id);
                else excluded.add(card.id);
              }} />
              {card.name}
            </label></li>
          {/each}
        </ul>
      </fieldset>
      <fieldset class="settings" disabled={exporting} aria-label={t("ui.diagramExport.settings")}>
        <label>
          {t("ui.diagramExport.format")}
          <select bind:value={format}>
            <option value="svg">{t("ui.diagramExport.svg")}</option>
            <option value="png">{t("ui.diagramExport.png")}</option>
          </select>
        </label>
        {#if format === "png" && size}
          <label>
            {t("ui.diagramExport.resolution")}
            <select bind:value={scale}>
              <option value={1}>1×</option>
              <option value={2}>2×</option>
            </select>
            <span class="dimensions">{size.width} × {size.height} px</span>
          </label>
        {/if}
        <label>
          {t("ui.diagramExport.cardBackground")}
          <select bind:value={cardBackground}>
            <option value="original">{t("ui.diagramExport.original")}</option>
            <option value="white">{t("ui.diagramExport.white")}</option>
            <option value="transparent">{t("ui.diagramExport.transparent")}</option>
          </select>
        </label>
        <label class="check"><input type="checkbox" bind:checked={background} /> {t("ui.diagramExport.background")}</label>
        <label class="check"><input type="checkbox" bind:checked={relationships} disabled={!diagram.arrows.length} /> {t("ui.diagramExport.relationships")}</label>
      </fieldset>
    </aside>
    <figure>
      <figcaption>{t("ui.diagramExport.preview")}</figcaption>
      <div class="preview" class:transparent={!background && selection}>
        {#if selection && previewUrl}
          <img src={previewUrl} alt={t("ui.diagramExport.previewImage")} />
        {:else if !selection}
          <p>{t("ui.diagramExport.noSelection")}</p>
        {/if}
      </div>
      {#if status === "copied"}<p role="status">{t("ui.diagramExport.copied")}</p>{/if}
      {#if status === "copyFailed" || status === "savedFailed"}
        <p class="dialog-error" role="alert">{t(status === "copyFailed" ? "ui.diagramExport.copyError" : "ui.diagramExport.error")}</p>
      {/if}
    </figure>
  </div>
{:else}
  <p class="empty">{t("ui.diagramExport.empty")}</p>
{/if}

<style>
  header, .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  header { justify-content: space-between; padding: 12px 18px; border-bottom: 1px solid var(--action-border); }
  h2 { margin: 0; }
  .actions button { margin: 0; padding: 7px 12px; background: var(--action-bg); border-color: var(--action-border); }
  .download:not(:disabled) { background: var(--action-hover-bg); border-color: var(--action-accent); }
  .diagram-export { display: flex; min-height: 0; min-width: 0; }
  aside { flex: 0 1 330px; min-width: 210px; overflow: auto; padding: 16px; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { margin-bottom: 12px; font-size: 1.15rem; font-weight: 700; }
  .card-list { list-style: none; margin: 8px 0 0; padding: 0; }
  .card-list li { border: 1px solid var(--action-border); border-radius: 5px; margin-block: 5px; }
  .card-list label { padding: 7px 9px; }
  .settings { display: grid; gap: 9px; margin-top: 16px; }
  .diagram-export label { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0; overflow-wrap: anywhere; }
  label.check { flex-wrap: nowrap; }
  input[type="checkbox"] { width: auto; margin: 0; padding: 0; flex: none; }
  select { font: inherit; max-width: 100%; }
  .dimensions { font-variant-numeric: tabular-nums; white-space: nowrap; }
  figure { display: flex; flex: 1; flex-direction: column; min-width: 0; overflow: auto;
    margin: 0; padding: 16px; background: #d4d7db; color: #242424; }
  figcaption { font-weight: 600; margin-bottom: 5px; }
  .preview { display: grid; flex: 1; place-items: center; min-height: 120px; overflow: hidden; }
  .preview.transparent {
    background: repeating-conic-gradient(#e9e9e9 0% 25%, #f5f5f5 0% 50%) 0 0 / 16px 16px;
  }
  img { display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: contain; }
  .empty { margin: 16px; }
  @media (max-width: 700px) {
    .diagram-export { flex-direction: column; }
    aside { flex: 0 1 auto; min-width: 0; max-height: 34dvh; }
  }
</style>
