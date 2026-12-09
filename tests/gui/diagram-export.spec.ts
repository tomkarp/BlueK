import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("exports the visible diagram as SVG and PNG with a live preview", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    projectName: "Diagram example",
    files: [
      { fileName: "Parent.kt", source: "open class Parent { fun echo(value: List<Int>): List<Int> = value }" },
      { fileName: "Child.kt", source: "class Child(val friend: Friend) : Parent()" },
      { fileName: "Friend.kt", source: "class Friend" },
      { fileName: "Main.kt", source: "fun main() {}" },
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
  const compact = await save("Save SVG");
  expect(compact.filename).toBe("Diagram example-diagram.svg");
  expect(compact.bytes.toString()).toContain('fill="url(#uncompiled)"');
  expect(compact.bytes.toString()).not.toContain('fill="#faf9f4"');
  await button("Back").click();
  await expect(page.getByRole("heading", { name: "Export formats" })).toBeVisible();
  await button("Cancel").click();

  await button("Diagram view").click();
  dialog = await openExport();
  await expect(dialog.getByText(/There are no visible cards/)).toBeVisible();
  await button("Cancel").click();
  await button("Compile").click();
  await expect(page.locator('[data-uml-class="Child"]')).toBeAttached();
  await button("Diagram options").click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.keyboard.press("Escape");

  dialog = await openExport();
  const image = dialog.getByRole("img", { name: "Diagram export preview" });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(1500);
  await dialog.getByRole("checkbox", { name: "Include background" }).check();
  const uml = (await save("Save SVG")).bytes.toString();
  expect(uml).toContain('fill="#faf9f4"');
  expect(uml).toContain("echo(value: List&lt;Int&gt;): List&lt;Int&gt;");
  expect(uml).toContain(">Friend</text>");
  expect(uml).toContain(">main()</text>");
  expect(uml).toContain('marker-end="url(#inheritance)"');
  expect(uml).toContain('marker-end="url(#association)"');
  expect(uml).not.toContain("foreignObject");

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
