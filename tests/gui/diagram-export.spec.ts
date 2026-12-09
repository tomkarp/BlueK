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
  await page.addInitScript(() => localStorage.setItem("bluek-language", "en"));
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
  const compact = await save("Save SVG");
  expect(compact.filename).toBe("Diagram example-diagram.svg");
  expect(compact.bytes.toString()).toContain('fill="url(#uncompiled)"');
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
  const uml = (await save("Save SVG")).bytes.toString();
  expect(uml).toContain("echo(value: List&lt;Int&gt;): List&lt;Int&gt;");
  expect(uml).toContain(">Friend</text>");
  expect(uml).toContain(">main()</text>");
  expect(uml).toContain('marker-end="url(#inheritance)"');
  expect(uml).toContain('marker-end="url(#association)"');
  expect(uml).not.toContain("foreignObject");

  await dialog.getByRole("checkbox", { name: "Include arrows" }).uncheck();
  await dialog.getByRole("checkbox", { name: "Include background" }).uncheck();
  const transparent = (await save("Save SVG")).bytes.toString();
  expect(transparent).not.toContain("marker-end");
  expect(transparent).not.toContain('fill="#faf9f4"');
  await dialog.getByRole("combobox", { name: "Format" }).selectOption("png");
  await dialog.getByRole("combobox", { name: "Resolution" }).selectOption("1");
  const width = await image.evaluate(img => (img as HTMLImageElement).naturalWidth);
  const png = await save("Save PNG");
  expect(png.filename).toBe("Diagram example-diagram.png");
  expect(png.bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(png.bytes.readUInt32BE(16)).toBe(width);
});
