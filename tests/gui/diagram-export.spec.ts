import { expect, test } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";

test("exports the visible diagram as SVG and PNG with a live preview", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    projectName: "Diagram example",
    files: [
      { fileName: "Parent.kt", source: "open class Parent { fun <T> echo(value: List<T>): List<T> = value; fun reset() {} }" },
      { fileName: "Child.kt", source: "class Child(val friend: Friend) : Parent()" },
      { fileName: "Friend.kt", source: "class Friend" },
      { fileName: "Main.kt", source: "fun main() {}\nfun first() {}\nfun second() {}\nfun third() {}\nfun fourth() {}" },
    ],
    cardPositions: {
      "Parent.kt": { x: 90, y: 30 }, "Child.kt": { x: 90, y: 250 },
      "Friend.kt": { x: 1480, y: 250 }, "Main.kt": { x: 90, y: 870 },
    },
  };
  await page.addInitScript(() => {
    localStorage.setItem("bluek-language", "en");
    Object.defineProperty(navigator.clipboard, "write", {
      value: async ([item]: ClipboardItem[]) => {
        const png = await item.getType("image/png");
        const bytes = new Uint8Array(await png.arrayBuffer());
        document.documentElement.dataset.copiedPng = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
      },
    });
  });
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const openExport = async () => {
    await button("Save").click();
    await expect(page.getByRole("heading", { name: "Export formats" })).toBeVisible();
    await page.getByRole("button", { name: /^Export diagram …/ }).click();
    return page.getByRole("dialog", { name: "Export diagram" });
  };
  const save = async (label: string) => {
    const [download] = await Promise.all([page.waitForEvent("download"), button(label).click()]);
    return { filename: download.suggestedFilename(), bytes: await readFile((await download.path())!) };
  };

  let dialog = await openExport();
  await expect(dialog.getByRole("img", { name: "Diagram export preview" })).toBeVisible();
  await expect(dialog.getByRole("checkbox", { name: "Include background" })).not.toBeChecked();
  const cardBackground = dialog.getByRole("combobox", { name: "Card background" });
  await expect(cardBackground).toHaveValue("original");
  const compact = await save("Save SVG");
  expect(compact.filename).toBe("Diagram example-diagram.svg");
  const cardBounds = [...compact.bytes.toString().matchAll(/<rect ([^>]+) fill="[^"]+" stroke="[^"]+"\/>/g)];
  expect(cardBounds.length).toBeGreaterThan(0);
  for (const [, bounds] of cardBounds) {
    expect(compact.bytes.toString()).toContain(`<rect ${bounds} fill="url(#uncompiled)"/>`);
  }
  expect(compact.bytes.toString()).not.toContain('fill="#faf9f4"');
  for (const mode of ["white", "transparent"]) {
    await cardBackground.selectOption(mode);
    const svg = (await save("Save SVG")).bytes.toString();
    for (const [, bounds] of cardBounds) {
      expect(svg).toContain(`<rect ${bounds} fill="${mode === "white" ? "white" : "none"}" stroke=`);
    }
    expect(svg).not.toContain('fill="url(#uncompiled)"');
    expect(svg).not.toContain('fill="#faf9f4"');
  }
  await button("Back").click();
  await expect(page.getByRole("heading", { name: "Export formats" })).toBeVisible();
  await button("Cancel").click();

  await button("Compile").click();
  await button("Expand Parent").click();
  await button("Expand Main").click();
  await button("Show full view of Main").click();
  const parentCard = page.locator('[data-uml-class="Parent"]');
  const mainCard = page.locator(".uml-functions").filter({ has: button("Main") });
  await parentCard.getByRole("button", { name: "echo<T>(value: List<T>): List<T>" }).dblclick();
  await page.keyboard.insertText(" ");
  await button("Close editor").click();
  const expandedHeaders = [];
  for (const card of [parentCard, mainCard]) {
    const header = card.locator(".uml-header");
    await expect(header).toHaveCSS("background-image", /^repeating-linear-gradient/);
    await expect(card).toHaveCSS("background-image", "none");
    const title = header.locator(".uml-title");
    await title.hover();
    await expect(title).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(title).toHaveCSS("box-shadow", /inset/);
    expandedHeaders.push((await header.boundingBox())!);
  }
  await openExport();
  const staleSvg = (await save("Save SVG")).bytes.toString();
  const hatchBounds = [...staleSvg.matchAll(/<rect [^>]+ width="([^"]+)" height="([^"]+)" fill="url\(#uncompiled\)"\/>/g)]
    .map(([, width, height]) => [Number(width), Number(height)]);
  for (const { width, height } of expandedHeaders) {
    expect(hatchBounds).toContainEqual([Number(width.toFixed(2)), Number(height.toFixed(2))]);
  }
  await button("Back").click();
  await button("Cancel").click();
  await button("Collapse Main").click();
  await button("Show full view of Parent").click();
  await button("Collapse Parent").click();

  await button("Compile").click();
  await expect(page.locator('[data-uml-class="Child"]')).toBeAttached();
  const className = page.locator('[data-uml-class="Child"] .uml-title b');
  const getClassFontSize = () => className.evaluate(element => parseFloat(getComputedStyle(element).fontSize));
  const defaultClassFontSize = await getClassFontSize();
  const defaultClassHeight = (await className.boundingBox())!.height;
  await button("Diagram options").click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  const zoom = page.getByRole("combobox", { name: "Diagram zoom" });
  await expect(zoom).toHaveValue("100");
  await zoom.selectOption("150");
  await page.keyboard.press("Escape");
  await expect(button("Expand Parent")).toHaveAttribute("aria-expanded", "false");
  await button("Expand Parent").click();
  await button("Expand Child").click();
  await button("Expand Main").click();
  const member = page.getByRole("button", { name: "echo<T>(value: List<T>): List<T>" });
  await expect(member).toHaveCSS("font-size", "18px");
  await expect.poll(getClassFontSize).toBeCloseTo(defaultClassFontSize * 1.5, 2);
  expect(Math.abs((await className.boundingBox())!.height - defaultClassHeight * 1.5)).toBeLessThanOrEqual(1);
  await expect(member).toHaveCSS("line-height", "24px");
  await expect(page.locator(".uml-relations text")).toHaveCSS("font-size", "18px");

  const inheritance = page.locator('[data-uml-relation="generalization"]');
  const expandedPath = await inheritance.getAttribute("d");
  await button("Show full view of Parent").press("Enter");
  await button("Collapse Parent").press("Enter");
  await expect(button("Expand Parent")).toHaveAttribute("aria-expanded", "false");
  await expect(member).toHaveCount(0);
  await expect(inheritance).not.toHaveAttribute("d", expandedPath!);
  await expect(button("friend: Friend")).toBeVisible();

  const functions = page.locator(".uml-functions").filter({ has: button("Main") });
  const collapseFunctions = functions.getByRole("button", { name: /^Collapse / });
  const expandFunctions = page.locator(".uml-functions").getByRole("button", { name: /^Expand / });
  await functions.getByRole("button", { name: /^Show full view of / }).click();
  await collapseFunctions.click();
  await expect(button("main()")).toHaveCount(0);
  await expect(expandFunctions).toHaveAttribute("aria-expanded", "false");

  dialog = await openExport();
  const collapsed = (await save("Save SVG")).bytes.toString();
  expect(collapsed).toContain(">Parent</text>");
  expect(collapsed).not.toContain("echo&lt;");
  expect(collapsed).not.toContain(">main()</text>");
  expect(collapsed).toContain('marker-end="url(#inheritance)"');
  await button("Cancel").click();

  await expandFunctions.click();
  await button("Expand Parent").press("Enter");
  await expect(button("Show full view of Parent")).toHaveAttribute("aria-expanded", "true");
  await expect(button("main()")).toBeVisible();
  await expect(member).toBeVisible();

  dialog = await openExport();
  const image = dialog.getByRole("img", { name: "Diagram export preview" });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(1500);
  await dialog.getByRole("checkbox", { name: "Include background" }).check();
  const uml = (await save("Save SVG")).bytes.toString();
  expect(uml).not.toContain("2 more functions");
  expect(uml).not.toContain("+2 functions");
  expect(uml).toContain('fill="#faf9f4"');
  expect(uml).toContain("echo&lt;T&gt;(value: List&lt;T&gt;): List&lt;T&gt;");
  expect(uml).toContain(">Friend</text>");
  expect(uml).toContain(">main()</text>");
  expect(uml).toContain('marker-end="url(#inheritance)"');
  expect(uml).toContain('marker-end="url(#association)"');
  expect(uml).not.toContain("foreignObject");
  expect(uml).toMatch(/font-size="18"[^>]*>echo&lt;T&gt;\(/);
  expect(uml).toMatch(/font-size="18"[^>]*>friend<\/text>/);

  await dialog.getByRole("checkbox", { name: "Friend", exact: true }).uncheck();
  await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeLessThan(1500);
  const selected = (await save("Save SVG")).bytes.toString();
  expect(selected).not.toContain(">Friend</text>");
  expect(selected).not.toContain(">friend</text>");
  expect(selected).not.toContain('marker-end="url(#association)"');
  expect(selected).toContain('marker-end="url(#inheritance)"');

  const allCards = dialog.getByRole("checkbox", { name: "Select all cards" });
  await allCards.check();
  await allCards.uncheck();
  await expect(dialog.getByText("Select at least one card.")).toBeVisible();
  await expect(image).toHaveCount(0);
  await expect(button("Copy image")).toBeDisabled();
  await expect(button("Save SVG")).toBeDisabled();
  await dialog.getByRole("checkbox", { name: "Child", exact: true }).check();
  await dialog.getByRole("checkbox", { name: "Parent", exact: true }).check();
  await expect(image).toBeVisible();

  await dialog.getByRole("checkbox", { name: "Include arrows" }).uncheck();
  await dialog.getByRole("checkbox", { name: "Include background" }).uncheck();
  const transparent = (await save("Save SVG")).bytes.toString();
  expect(transparent).not.toContain("marker-end");
  expect(transparent).not.toContain('fill="#faf9f4"');
  await dialog.getByRole("combobox", { name: "Format" }).selectOption("png");
  await dialog.getByRole("combobox", { name: "Resolution" }).selectOption("1");
  const width = await image.evaluate(img => (img as HTMLImageElement).naturalWidth);
  await page.clock.install();
  await button("Copy image").click();
  const copyStatus = dialog.getByRole("status");
  await expect(copyStatus).toHaveText("Diagram copied to the clipboard.");
  await page.clock.fastForward(3000);
  await expect(copyStatus).toHaveCount(0);
  const copied = await page.locator("html").getAttribute("data-copied-png");
  const png = await save("Save PNG");
  expect(copied).toBe(png.bytes.toString("hex"));
  expect(png.filename).toBe("Diagram example-diagram.png");
  expect(png.bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(png.bytes.readUInt32BE(16)).toBe(width);

  await page.setViewportSize({ width: 535, height: 780 });
  const cardsBox = (await dialog.getByRole("complementary").boundingBox())!;
  const previewBox = (await image.boundingBox())!;
  expect(previewBox.y).toBeGreaterThanOrEqual(cardsBox.y + cardsBox.height);
  await expect(button("Copy image")).toBeInViewport();
});

test("remembers the diagram zoom after reloading", async ({ page }) => {
  await page.goto("/");
  const diagramOptions = page.getByRole("button", { name: "Diagram options", exact: true });
  const zoom = page.getByRole("combobox", { name: "Diagram zoom" });
  await diagramOptions.click();
  await zoom.selectOption("200");

  await page.reload();
  await diagramOptions.click();
  await expect(zoom).toHaveValue("200");
  await zoom.selectOption("100");
  await expect(zoom).toHaveValue("100");
});

test("exports live crossing gaps, markers and captions at diagram zoom", async ({ page }, testInfo) => {
  const sources = ["A", "B", "C"];
  const targets = ["X", "Y", "Z"];
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      ...sources.map(name => ({
        fileName: `${name}.kt`,
        source: `class ${name} : X, Y, Z ${name === "A" ? "{ val previous: A? = null }" : ""}`,
      })),
      ...targets.map(name => ({ fileName: `${name}.kt`, source: `interface ${name}` })),
    ],
    cardPositions: Object.fromEntries([sources, targets].flatMap((column, x) =>
      column.map((name, y) => [`${name}.kt`, { x: 100 + x * 465, y: 80 + y * 190 }]),
    )),
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Settings").click();
  await page.getByRole("checkbox", { name: "Dark mode", exact: true }).check();
  await button("Diagram").click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.keyboard.press("Escape");
  await button("Diagram options").click();
  await page.getByRole("combobox", { name: "Diagram zoom" }).selectOption("125");
  await page.keyboard.press("Escape");
  await button("Compile").click();

  const paths = page.locator("path[data-uml-relation]");
  await expect(paths).toHaveCount(10);
  const live = await paths.evaluateAll(nodes => nodes.map(node => {
    const group = node.parentElement!;
    const caption = group.querySelector("text");
    return { d: node.getAttribute("d"), target: group.getAttribute("data-diagram-target"),
      caption: caption ? { x: Number(caption.getAttribute("x")), y: Number(caption.getAttribute("y")) } : null };
  }));
  expect(live.some(({ d }) => d!.slice(1).includes(" M "))).toBe(true);
  await button("Save").click();
  await page.getByRole("button", { name: /^Export diagram …/ }).click();
  const dialog = page.getByRole("dialog", { name: "Export diagram" });
  const image = dialog.getByRole("img", { name: "Diagram export preview" });
  await expect(image).toBeVisible();
  const save = async (label: string) => {
    const [download] = await Promise.all([page.waitForEvent("download"), button(label).click()]);
    return readFile((await download.path())!);
  };
  const full = (await save("Save SVG")).toString();
  for (const { d } of live) expect(full).toContain(`d="${d}"`);
  expect(full.match(/marker-end="url\(#inheritance\)"/g)).toHaveLength(9);
  expect(full.match(/stroke-dasharray="6 4"/g)).toHaveLength(9);
  expect(full).toMatch(/font-size="15"[^>]+>previous<\/text>/);
  const caption = live.find(edge => edge.caption)!.caption!;
  const exportedCaption = full.match(/<text x="([^"]+)" y="([^"]+)" font-size="15"[^>]+>previous<\/text>/)!;
  expect(Number(exportedCaption[1])).toBeCloseTo(caption.x, 2);
  expect(Number(exportedCaption[2])).toBeCloseTo(caption.y, 2);

  await dialog.getByRole("checkbox", { name: "Z", exact: true }).uncheck();
  const selected = (await save("Save SVG")).toString();
  for (const { d, target } of live) {
    if (target === "Z") expect(selected).not.toContain(`d="${d}"`);
    else expect(selected).toContain(`d="${d}"`);
  }
  await dialog.getByRole("checkbox", { name: "Z", exact: true }).check();
  await dialog.getByRole("combobox", { name: "Format" }).selectOption("png");
  const png = await save("Save PNG");
  const screenshot = testInfo.outputPath("crossing-gaps.png");
  await writeFile(screenshot, png);
  await testInfo.attach("PNG export with crossing gaps", { path: screenshot });
  expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
});
