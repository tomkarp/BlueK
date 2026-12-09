<script lang="ts">
  import { useLanguage } from "../i18n/Language.svelte";
  import { diagramPngSize, diagramSvg, downloadDiagramPng, type DiagramExport } from "../diagramExport";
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
  let background = $state(true);
  let relationships = $state(true);
  let exporting = $state(false);
  let failed = $state(false);
  const svg = $derived(diagram ? diagramSvg(diagram, background, relationships) : "");
  const size = $derived(diagram ? diagramPngSize(diagram.bounds, scale) : undefined);
  let previewUrl = $state("");

  $effect(() => {
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    previewUrl = url;
    return () => URL.revokeObjectURL(url);
  });

  async function download() {
    if (!diagram || !svg || !size || exporting) return;
    failed = false;
    const base = projectName.trim().replace(/[<>:"/\\|?*\p{Cc}]/gu, "-") || "BlueK";
    if (format === "svg") {
      downloadFile(svg, "image/svg+xml", `${base}-diagram.svg`);
      return;
    }

    exporting = true;
    const raster = diagramSvg(diagram, background, relationships, size);
    const url = URL.createObjectURL(new Blob([raster], { type: "image/svg+xml" }));
    try {
      await downloadDiagramPng(url, size, `${base}-diagram.png`);
    } catch {
      failed = true;
    } finally {
      URL.revokeObjectURL(url);
      exporting = false;
    }
  }
</script>

<div class="export-dialog-content">
{#if diagram}
  <div class="diagram-export">
    <fieldset disabled={exporting}>
      <label>
        {t("ui.diagramExport.format")}
        <select bind:value={format} use:focusOnMount>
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
      <label class="check"><input type="checkbox" bind:checked={background} /> {t("ui.diagramExport.background")}</label>
      <label class="check"><input type="checkbox" bind:checked={relationships} disabled={!diagram.arrows} /> {t("ui.diagramExport.relationships")}</label>
    </fieldset>
    <figure>
      <figcaption>{t("ui.diagramExport.preview")}</figcaption>
      <div class="preview" class:transparent={!background}>
        {#if previewUrl}<img src={previewUrl} alt={t("ui.diagramExport.previewImage")} />{/if}
      </div>
    </figure>
    {#if failed}<p class="dialog-error" role="alert">{t("ui.diagramExport.error")}</p>{/if}
  </div>
{:else}
  <p>{t("ui.diagramExport.empty")}</p>
{/if}
</div>
<div class="dialog-actions">
  <button type="button" onclick={back}>{t("ui.transfer.back")}</button>
  <button type="button" onclick={close}>{t("ui.common.cancel")}</button>
  {#if diagram}
    <button class="download" type="button" disabled={exporting} onclick={download}>
      {t("ui.diagramExport.download", [format.toUpperCase()])}
    </button>
  {/if}
</div>

<style>
  .diagram-export { display: grid; gap: 12px; }
  fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; border: 0; padding: 0; margin: 0; min-width: 0; }
  .diagram-export label { display: inline-flex; align-items: center; gap: 6px; margin: 0; }
  .diagram-export input[type="checkbox"] { width: auto; margin: 0; padding: 0; flex: none; }
  select { font: inherit; max-width: 100%; }
  .dimensions { font-variant-numeric: tabular-nums; white-space: nowrap; }
  figure { margin: 0; min-width: 0; }
  figcaption { font-weight: 600; margin-bottom: 5px; }
  .preview {
    display: grid;
    place-items: center;
    min-height: 120px;
    height: min(40vh, 360px);
    border: 1px solid #999;
    border-radius: 6px;
    overflow: hidden;
    background: #e8e8e8;
  }
  .preview.transparent {
    background: repeating-conic-gradient(#e9e9e9 0% 25%, #f5f5f5 0% 50%) 0 0 / 16px 16px;
  }
  img { display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: contain; }
  .download { font-weight: 600; }
  @media (max-width: 540px) {
    .preview { height: min(32vh, 260px); }
  }
</style>
