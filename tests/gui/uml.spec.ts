import { expect, test, type Locator } from "@playwright/test";

async function expectBentInheritanceApproach(inheritancePath: Locator) {
  const approach = await inheritancePath.evaluate(path => {
    const points = path.getAttribute("d")!.split(/[ML] /).slice(1)
      .map(point => point.trim().split(" ").map(Number));
    const [beforeBend, bend, tip] = points.slice(-3);
    return {
      bent: points.length > 2 && (beforeBend[0] === bend[0]) !== (bend[0] === tip[0]),
      length: Math.hypot(tip[0] - bend[0], tip[1] - bend[1]),
    };
  });
  expect(approach.bent).toBe(true);
  expect(approach.length).toBeGreaterThanOrEqual(18);
}

test("the unified diagram derives relationships and editor links from the compiled project", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      { fileName: "Helpers.kt", source: "private fun helper() {}" },
      { fileName: "Named.kt", source: "interface Named { fun title(): String }" },
      { fileName: "Customer.kt", source: "class Customer(val name: String)" },
      { fileName: "Base.kt", source: "open class Base(val customer: Customer)" },
      {
        fileName: "Order.kt",
        source: [
          "open class Order(customer: Customer, private val contacts: List<Customer>) : Base(customer), Named {",
          "    public val previous: Order? = null",
          "    protected fun revise() {}",
          "    public fun <T> updateCustomerRecords(records: List<T>, replacement: T) {}",
          '    override fun title(): String = "Order"',
          "    private fun recordContact() {}",
          "}",
        ].join("\n"),
      },
    ],
    cardPositions: {
      "Helpers.kt": { x: 850, y: 240 },
      "Named.kt": { x: 70, y: 25 },
      "Customer.kt": { x: 710, y: 25 },
      "Base.kt": { x: 70, y: 225 },
      "Order.kt": { x: 380, y: 160 },
    },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const orderFileCard = button("Order");
  await expect(orderFileCard).toBeVisible();
  const originalPosition = await orderFileCard.evaluate((element) => {
    const { left, top } = (element as HTMLElement).style;
    return { left, top };
  });
  await expect(button("Inheritance")).toBeEnabled();
  await button("Compile").click();

  const order = page.locator('[data-uml-class="Order"]');
  const customer = page.locator('[data-uml-class="Customer"]');
  await expect(button("Expand Order")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".uml-members")).toHaveCount(0);
  const orderWidth = () => order.evaluate(card => card.getBoundingClientRect().width);
  const collapsedWidth = await orderWidth();
  await expect(order.locator(".uml-header")).toHaveCSS("height", "82px");
  await button("Expand Order").click();
  await button("Expand Customer").click();
  expect(await orderWidth()).toBe(collapsedWidth);
  await expect(order).toHaveCSS("background-color", "rgb(246, 217, 170)");
  await expect(order.locator(".uml-header")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(order.locator(".uml-header")).toHaveCSS("height", "48px");
  const customerSections = customer.locator(".uml-members");
  await expect(customerSections).toHaveCount(2);
  await expect(customerSections.first()).toHaveText("name: String");
  await expect(customerSections.last()).toHaveText("Customer(name: String)");
  await expect(customerSections.last()).toHaveCSS("height", "17px");

  await expect(order).toBeVisible();
  await expect(order).toHaveCSS("border-radius", "0px");
  expect(await order.evaluate((element) => {
    const { left, top } = (element.parentElement as HTMLElement).style;
    return { left, top };
  })).toEqual(originalPosition);
  const privateProperty = order.getByRole("button", { name: "− contacts: List<Customer>", exact: true });
  const privateMethod = order.getByRole("button", { name: "− recordContact()", exact: true });
  const privateFunction = page.locator(".uml-functions").getByRole("button", { name: "− helper()", exact: true });
  await expect(privateProperty).toHaveCount(0);
  await expect(privateMethod).toHaveCount(0);
  await expect(button("Helpers")).toBeVisible();
  await expect(button("Expand Helpers")).toHaveCount(0);
  await expect(order.getByRole("button", { name: "+ previous: Order?", exact: true })).toBeVisible();
  await expect(order.getByRole("button", { name: "# revise()", exact: true })).toBeVisible();
  const longMethod = order.getByRole("button", { name: "+ updateCustomerRecords<T>(records: List<T>, replacement: T)", exact: true });
  await expect(longMethod).toBeVisible();
  await expect(longMethod).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(longMethod).toHaveCSS("white-space", "nowrap");
  const longSection = order.locator(".uml-members").last();
  const overflows = () => longSection.evaluate(el => el.scrollWidth > el.clientWidth);
  expect(await overflows()).toBe(true);
  const orderChevron = order.locator(".uml-collapse");
  const chevronPosition = (await orderChevron.boundingBox())!;
  const cardPosition = (await order.boundingBox())!;
  expect(chevronPosition.x - cardPosition.x).toBeLessThan(10);
  await button("Show full view of Order").click();
  await expect(order.locator(".uml-header")).toHaveCSS("height", "48px");
  expect(await orderChevron.boundingBox()).toEqual(chevronPosition);
  await expect(customerSections.last()).toHaveCSS("max-height", "49px");
  await button("Diagram options").click();
  await expect.poll(orderWidth).toBeGreaterThan(collapsedWidth);
  const nameOffset = await order.locator(".uml-title b").evaluate(name => {
    const range = document.createRange();
    range.selectNodeContents(name);
    const text = range.getBoundingClientRect();
    const card = name.closest("article")!.getBoundingClientRect();
    return Math.abs(text.x + text.width / 2 - (card.x + card.width / 2));
  });
  expect(nameOffset).toBeLessThan(1);
  await expect.poll(overflows).toBe(false);
  await expect(privateMethod).toHaveCount(0);
  const privateElements = page.getByRole("checkbox", { name: "Show private elements" });
  await expect(privateElements).not.toBeChecked();
  await privateElements.check();
  await page.keyboard.press("Escape");
  await button("Expand Helpers").click();
  await expect(privateProperty).toBeVisible();
  await expect(privateMethod).toBeVisible();
  await expect(privateFunction).toBeVisible();
  await button("Diagram options").click();
  await privateElements.uncheck();
  await expect(privateProperty).toHaveCount(0);
  await expect(privateMethod).toHaveCount(0);
  await expect(button("Helpers")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Collapse Order").click();
  await button("Expand Order").click();
  await expect(order.getByRole("button", { name: "customer: Customer", exact: true })).toHaveCount(0);
  await expect(page.locator('[data-uml-relation="generalization"]')).toHaveCount(1);
  await expect(page.locator('[data-uml-relation="realization"]')).toHaveCount(1);
  await expect(page.locator('[data-uml-relation="association"]')).toHaveCount(0);
  await button("Settings").click();
  await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Diagram", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Show inheritance arrows" })).toBeChecked();
  const associations = page.getByRole("checkbox", { name: "Show associations" });
  await expect(associations).not.toBeChecked();
  await associations.check();
  await page.keyboard.press("Escape");
  await expect(page.locator(".uml-relations text")).toHaveText(["customer", "previous"]);
  await button("Diagram options").click();
  await privateElements.check();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-uml-relation="association"]')).toHaveCount(3);
  await expect(page.locator(".uml-relations text")).toHaveText(["customer", "contacts", "previous"]);
  const associationPaths = page.locator('[data-uml-relation="association"]');
  const self = page.locator('[data-diagram-source="Order"][data-diagram-target="Order"] [data-uml-relation="association"]');
  await expect(self).toHaveAttribute("d", /L [^A-Za-z]+ L /);
  const starts = await associationPaths.evaluateAll(paths => paths.map(path => path.getAttribute("d")!.split(" L ")[0]));
  expect(new Set(starts).size).toBe(3);

  const titleBounds = (await order.getByRole("button", { name: "Order", exact: true }).boundingBox())!;
  const realization = page.locator('[data-uml-relation="realization"]');
  const originalPath = await realization.getAttribute("d");
  const x = titleBounds.x + titleBounds.width / 2;
  const y = titleBounds.y + titleBounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 20, { steps: 4 });
  await page.mouse.up();
  await expect(realization).not.toHaveAttribute("d", originalPath!);
  const movedLeft = await order.evaluate((element) => element.parentElement!.style.left);
  expect(parseFloat(movedLeft)).toBe(parseFloat(originalPosition.left) + 40);

  await button("Settings").click();
  await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Diagram", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Show inheritance arrows" })).toBeChecked();
  await page.getByRole("checkbox", { name: "Show associations" }).uncheck();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-uml-relation="association"]')).toHaveCount(0);
  await expect(page.locator('[data-uml-relation="realization"]')).toHaveCount(1);

  await order.getByRole("button", { name: "title(): String" }).dblclick();
  await expect(page.locator(".editor-dialog .cm-activeLine")).toContainText("override fun title");
  await page.keyboard.insertText("?");
  await expect(order).toHaveCSS("background-image", "none");
  await expect(order.locator(".uml-header")).toHaveCSS("background-image", /^repeating-linear-gradient/);
  await expect(page.getByRole("status").filter({ hasText: "Showing the last successful compilation." })).toBeVisible();
  await expect(order).toBeVisible();
  await button("Compile").click();
  await expect(page.locator(".editor-diagnostics")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Showing the last successful compilation." })).toBeVisible();
  await expect(order).toBeVisible();

  await expect(page.locator(".uml-file").filter({ has: order })).toHaveCSS("left", movedLeft);
});

test("BluePlay UML shows standard classes and links project subclasses to them", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    library: { id: "blueplay", version: 1 },
    files: [
      { fileName: "Sprite.kt", source: "class Sprite : Actor() { val icon: Image? = null }" },
      { fileName: "Scene.kt", source: "class Scene : World(600, 400, 1) {}" },
      { fileName: "Main.kt", source: 'fun main() {}\nfun <T> announcement(value: T): T = value' },
    ],
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  await expect(page.getByRole("button", { name: "Sprite", exact: true })).toBeVisible();
  const options = page.getByRole("button", { name: "Diagram options", exact: true });
  const diagramZoom = page.getByRole("combobox", { name: "Diagram zoom" });
  const libraryTitle = page.locator('.classcard[aria-label="BluePlayFunctions"] .uml-title');
  const width = (name: string) => page.locator(`.classcard[aria-label="${name}"]`)
    .evaluate(card => card.getBoundingClientRect().width);
  const libraryNameFits = () => libraryTitle.evaluate(title => {
    const name = document.createRange();
    name.selectNodeContents(title.querySelector("b")!);
    const box = title.getBoundingClientRect();
    const text = name.getBoundingClientRect();
    return name.getClientRects().length === 1 && text.left >= box.left && text.right <= box.right;
  });
  await options.click();
  await diagramZoom.selectOption("200");
  await page.keyboard.press("Escape");
  await expect.poll(libraryNameFits).toBe(true);
  expect(await width("BluePlayFunctions")).toBe(await width("World"));

  await page.getByRole("button", { name: "Compile", exact: true }).click();
  const expandLibrary = page.getByRole("button", { name: "Expand BluePlayFunctions", exact: true });
  await expect(expandLibrary).toBeVisible();
  await expect.poll(libraryNameFits).toBe(true);
  expect(await width("BluePlayFunctions")).toBe(await width("World"));
  await expandLibrary.click();
  await expect.poll(libraryNameFits).toBe(true);
  await page.getByRole("button", { name: "Show full view of BluePlayFunctions", exact: true }).click();
  await expect.poll(libraryNameFits).toBe(true);
  await options.click();
  await diagramZoom.selectOption("100");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Collapse BluePlayFunctions", exact: true }).click();

  const layer = page.locator(".canvas");
  for (const name of ["World", "Actor", "Image", "Sprite"]) {
    await expect(layer.locator(`[data-uml-class="${name}"]`)).toHaveCount(1);
  }
  await expect(layer.locator('[data-uml-relation="generalization"]')).toHaveCount(2);
  const position = (name: string) => layer.getByRole("button", { name, exact: true })
    .evaluate(el => (el.closest(".uml-file") as HTMLElement).style.top);
  await page.getByRole("button", { name: "Diagram options", exact: true }).click();
  await page.getByRole("button", { name: "Arrange diagram", exact: true }).click();
  expect(await position("World")).toBe("0px");
  expect(parseFloat(await position("Main"))).toBeGreaterThan(parseFloat(await position("Sprite")));
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Diagram", exact: true }).click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.keyboard.press("Escape");
  await expect(layer.locator(".uml-relations text").getByText("icon", { exact: true })).toBeAttached();
  for (const name of ["BluePlayFunctions", "Actor", "Main", "World", "Image"]) {
    await layer.getByRole("button", { name: `Expand ${name}`, exact: true }).click();
  }
  for (const [name, count] of [["World", 1], ["Image", 3], ["Actor", 0]] as const) {
    const card = layer.locator(`[data-uml-class="${name}"]`);
    await expect(card.getByRole("button", { name: new RegExp(`^${name}\\(.+\\)$`) })).toHaveCount(count);
    await expect(card.getByRole("button", { name: `${name}()`, exact: true })).toHaveCount(0);
  }
  const world = layer.locator('[data-uml-class="World"]');
  await expect(world.getByRole("button", { name: "getObjects<T : Actor>(): List<T>", exact: true }))
    .toHaveAttribute("title", "getObjects<T : Actor>(): List<T>");
  const functionList = layer.locator(".uml-functions").filter({ hasText: "BluePlayFunctions" }).locator(".uml-members");
  await expect(functionList).toHaveCSS("max-height", "49px");
  await page.getByRole("button", { name: "Diagram options", exact: true }).click();
  const previewRows = page.getByRole("spinbutton", { name: "Preview rows per section" });
  await previewRows.fill("2");
  await previewRows.press("Tab");
  await expect(functionList).toHaveCSS("max-height", "33px");
  await page.keyboard.press("Escape");
  const remainingFunctions = await functionList.locator(".uml-member").count() - 2;
  const fullFunctionView = layer.getByRole("button", { name: "Show full view of BluePlayFunctions", exact: true });
  await expect(fullFunctionView).toHaveAttribute("title", `${remainingFunctions} more functions · Show full view of BluePlayFunctions`);
  await expect(fullFunctionView).toHaveAccessibleDescription(`${remainingFunctions} more functions · Show full view of BluePlayFunctions`);
  await fullFunctionView.press("Enter");
  await expect(layer.getByRole("button", { name: "Collapse BluePlayFunctions", exact: true }))
    .toHaveAttribute("title", "Collapse BluePlayFunctions");
  await layer.getByRole("button", { name: "Show full view of Actor", exact: true }).click();
  await expect(functionList).toHaveCSS("max-height", "none");
  const actor = layer.locator('[data-uml-class="Actor"]');
  const actorMethods = actor.locator(".uml-members").last();
  await expect(actorMethods.locator(".uml-member")).toHaveCount(10);
  await expect.poll(() => actorMethods.evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
  await layer.getByRole("button", { name: "Collapse Actor", exact: true }).click();
  const apiFunction = layer.getByRole("button", { name: /^playSound\(/ }).first();
  await expect(apiFunction).toBeVisible();
  await apiFunction.press("Enter");
  await expect(page.getByRole("dialog", { name: /BluePlayFunctions/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await layer.getByRole("button", { name: "announcement<T>(value: T): T", exact: true }).dblclick();
  await expect(page.locator(".editor-dialog .cm-activeLine")).toContainText("fun <T> announcement");
  await page.keyboard.press("Escape");
  await layer.getByRole("button", { name: "World", exact: true }).dblclick();
  await expect(page.getByRole("dialog", { name: /World/ })).toBeVisible();
});


test("auto-layout centers subclasses below wider parents and distributes siblings", async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 1000 });
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      { fileName: "SingleParent.kt", source: "open class SingleParent { fun methodWithAVeryLongSignature(firstArgument: String, secondArgument: String) {} }" },
      { fileName: "SingleChild.kt", source: "class SingleChild : SingleParent()" },
      { fileName: "SiblingParent.kt", source: "open class SiblingParent {}" },
      { fileName: "FirstChild.kt", source: "class FirstChild : SiblingParent()" },
      { fileName: "SecondChild.kt", source: "class SecondChild : SiblingParent()" },
    ],
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(button("SingleParent")).toBeVisible();
  const arrange = async () => {
    await button("Diagram options").click();
    await button("Arrange diagram").click();
  };
  const center = ({ x, width }: { x: number; width: number }) => x + width / 2;
  for (const compiled of [false, true]) {
    if (compiled) {
      await button("Compile").click();
      await button("Expand SingleParent").click();
      await button("Show full view of SingleParent").click();
    }
    await arrange();
    const positions = await page.locator(".classcard[data-diagram-file]").evaluateAll(cards =>
      cards.map(card => {
        const { left, top } = (card as HTMLElement).style;
        return [parseFloat(left), parseFloat(top)];
      }),
    );
    expect(positions).toHaveLength(5);
    for (const [x, y] of positions) {
      expect(x % 20).toBe(0);
      expect(y % 20).toBe(0);
    }
    const bounds = async (name: string) => (await (compiled
      ? page.locator(`[data-uml-class="${name}"]`)
      : button(name)).boundingBox())!;
    const parent = await bounds("SingleParent");
    const child = await bounds("SingleChild");
    const siblingParent = await bounds("SiblingParent");
    const first = await bounds("FirstChild");
    const second = await bounds("SecondChild");
    if (compiled) {
      expect(parent.width).toBeGreaterThan(child.width);
      expect(Math.abs(center(child) - center(parent))).toBeGreaterThan(0);
      const arrow = page.locator('[data-diagram-source="SingleChild"][data-diagram-target="SingleParent"] path');
      await expect(arrow).toHaveAttribute("d", /^M ([\d.]+) [\d.]+ L \1 [\d.]+$/);
    }
    expect(Math.abs(center(child) - center(parent))).toBeLessThanOrEqual(20);
    expect(child.y - (parent.y + parent.height)).toBeGreaterThan(0);
    expect(child.y - (parent.y + parent.height)).toBeLessThan(76);
    expect(first.y).toBe(second.y);
    expect(first.y).toBeGreaterThan(siblingParent.y + siblingParent.height);
    expect(Math.abs((first.x + second.x + second.width) / 2 - center(siblingParent))).toBeLessThanOrEqual(20);
    expect(second.x - (first.x + first.width)).toBeGreaterThan(0);
    expect(second.x - (first.x + first.width)).toBeLessThan(88);
    expect(child.x + child.width).toBeLessThan(first.x);
  }
});

test("inheritance arrows detour when the grid gap is shorter than the arrowhead", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      { fileName: "Parent.kt", source: "open class Parent" },
      { fileName: "Child.kt", source: "class Child : Parent()" },
    ],
    cardPositions: { "Parent.kt": { x: 200, y: 40 }, "Child.kt": { x: 200, y: 160 } },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Compile").click();
  const arrow = page.locator('path[data-uml-relation="generalization"]');
  await expect(arrow).toHaveAttribute("d", /^M ([\d.]+) [\d.]+ L \1 [\d.]+$/);

  const title = (await button("Child").boundingBox())!;
  const x = title.x + title.width / 2;
  const y = title.y + title.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 20, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('.classcard[aria-label="Child"]')).toHaveCSS("top", "140px");
  await expect(arrow).toHaveAttribute("d", /^M (?:[\d.]+ ){2}(?:L [\d.]+ [\d.]+ ){1,}L [\d.]+ [\d.]+$/);
  const path = (await arrow.getAttribute("d"))!;
  const [approachX, approachY, tipX, tipY] = path.match(/\d+(?:\.\d+)?/g)!.slice(-4).map(Number);
  expect(Math.hypot(tipX - approachX, tipY - approachY)).toBeGreaterThanOrEqual(26);
});

test("inheritance detours leave the top of a lower class and use distinct arrowheads", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      { fileName: "Parent.kt", source: "open class Parent {}" },
      { fileName: "Dog.kt", source: "class Dog : Parent()" },
      { fileName: "A.kt", source: "class A : Parent()" },
    ],
    cardPositions: { "Parent.kt": { x: 200, y: 40 }, "Dog.kt": { x: 200, y: 160 }, "A.kt": { x: 320, y: 260 } },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  await page.getByRole("button", { name: "Compile", exact: true }).click();
  await expect(page.locator('[data-uml-class="A"]')).toBeVisible();
  const edges = page.locator('path[data-uml-relation="generalization"]');
  await expect(edges).toHaveCount(2);
  const geometry = await edges.evaluateAll(elements => {
    const lowerClass = document.querySelector('[data-uml-class="A"]')!.getBoundingClientRect();
    const blocker = document.querySelector('[data-uml-class="Dog"]')!.getBoundingClientRect();
    return elements.map(element => {
      const path = element as SVGPathElement;
      const length = path.getTotalLength();
      const matrix = path.getScreenCTM()!;
      const point = (distance: number) => path.getPointAtLength(distance).matrixTransform(matrix);
      let crossesDog = false;
      for (let distance = 1; distance < length; distance++) {
        const { x, y } = point(distance);
        if (x > blocker.left && x < blocker.right && y > blocker.top && y < blocker.bottom) crossesDog = true;
      }
      return {
        exitsTopOfA: Math.abs(point(0).y - lowerClass.top) < 1 && point(1).y < point(0).y,
        crossesDog,
        tip: { x: point(length).x, y: point(length).y },
      };
    });
  });
  expect(geometry.filter(edge => edge.exitsTopOfA)).toHaveLength(1);
  expect(geometry.every(edge => !edge.crossesDog)).toBe(true);
  const [first, second] = geometry;
  expect(Math.hypot(first.tip.x - second.tip.x, first.tip.y - second.tip.y)).toBeGreaterThanOrEqual(16);
});

test("the inheritance tool edits Kotlin from UML and recompiling draws the new arrow", async ({ page }) => {
  const project = { format: "bluek-project", version: 1, files: [
    { fileName: "Parent.kt", source: "open class Parent {}" },
    { fileName: "Child.kt", source: "class Child {}" },
  ] };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Compile").click();
  await expect(page.locator('[data-uml-class="Child"]')).toBeVisible();
  await button("Inheritance").click();
  await expect(button("Inheritance")).toHaveAttribute("aria-pressed", "true");
  await button("Child").click();
  await expect(page.locator(".uml-file.inheritance-selected")).toContainText("Child");
  await button("Parent").click();
  await expect(button("Inheritance")).toHaveAttribute("aria-pressed", "false");
  await button("Compile").click();
  await expect(page.locator('[data-uml-relation="generalization"]')).toHaveCount(1);
  await button("Child").dblclick();
  await expect(page.locator(".editor-dialog .cm-content")).toContainText("class Child : Parent()");
});

test("diagram options control member previews, functions and saved obstacle-aware layout", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    projectName: "Diagram options",
    files: [
      { fileName: "Parent.kt", source: "open class Parent {}" },
      { fileName: "Child.kt", source: "class Child : Parent() {}" },
      { fileName: "Blocker.kt", source: "class Blocker(val first: Int, val second: Int, val third: Int, val fourth: Int, val fifth: Int, val sixth: Int, val seventh: Int, val eighth: Int, val ninth: Int, val tenth: Int) { fun firstMethod() {}; fun secondMethod() {}; fun thirdMethod() {}; fun fourthMethod() {}; fun fifthMethod() {}; fun sixthMethod() {}; fun seventhMethod() {}; fun eighthMethod() {}; fun ninthMethod() {}; fun tenthMethod() {} }" },
      { fileName: "Target.kt", source: "class Target {}" },
      { fileName: "Source.kt", source: "class Source(val link: Target? = null)" },
      { fileName: "Main.kt", source: "fun main() {}" },
    ],
    cardPositions: {
      "Parent.kt": { x: 440, y: 30 }, "Child.kt": { x: 440, y: 350 },
      "Blocker.kt": { x: 440, y: 170 }, "Target.kt": { x: 780, y: 180 },
      "Source.kt": { x: 100, y: 180 }, "Main.kt": { x: 100, y: 30 },
    },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const options = button("Diagram options");
  const inheritance = page.getByRole("checkbox", { name: "Show inheritance arrows" });
  await expect(page.locator(".inheritance-edge")).toHaveCount(1);
  await expectBentInheritanceApproach(page.locator(".inheritance-shaft"));
  await options.click();
  await expect(inheritance).toHaveCSS("opacity", "1");
  await inheritance.uncheck();
  await page.keyboard.press("Escape");
  await expect(page.locator(".inheritance-edge")).toHaveCount(0);
  await options.click();
  await inheritance.check();
  await page.keyboard.press("Escape");

  await button("Compile").click();
  await button("Expand Blocker").click();
  const blocker = page.locator('[data-uml-class="Blocker"]');
  const blockerProperties = blocker.locator(".uml-members").first();
  const blockerMethods = blocker.locator(".uml-members").nth(1);
  await expect(blockerProperties).toHaveCSS("max-height", "49px");
  await blockerProperties.hover();
  await page.mouse.wheel(0, 160);
  await expect.poll(() => blockerProperties.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  expect(await blockerMethods.evaluate(element => element.scrollTop)).toBe(0);
  await blockerMethods.hover();
  await page.mouse.wheel(0, 160);
  await expect.poll(() => blockerMethods.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await expect(button("Show full view of Blocker")).toHaveAttribute("title",
    "7 more properties · 8 more methods · Show full view of Blocker");
  await options.click();
  const previewRows = page.getByRole("spinbutton", { name: "Preview rows per section" });
  await previewRows.fill("1");
  await previewRows.press("Tab");
  await expect(blockerMethods).toHaveCSS("max-height", "17px");
  await expect(page.getByRole("radio", { name: "Full view", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await button("Show full view of Blocker").press("Enter");
  for (const [section, count] of [[blockerProperties, 10], [blockerMethods, 11]] as const) {
    await expect(section.locator(".uml-member")).toHaveCount(count);
    await expect.poll(() => section.evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
  }
  await button("Collapse Blocker").click();
  await expect(blocker.locator(".uml-members")).toHaveCount(0);
  await button("Expand Blocker").click();
  await expect(blockerMethods).toHaveCSS("max-height", "17px");
  await options.click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.getByRole("checkbox", { name: "Show functions" }).uncheck();
  await expect(page.locator(".uml-functions")).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Show functions" }).check();
  await expect(page.locator(".uml-functions")).toHaveCSS("border-top-style", "solid");
  await page.keyboard.press("Escape");

  const edges = page.locator("path[data-uml-relation]");
  await expect(edges).toHaveCount(2);
  // Both original lines would run directly through Blocker. Sample the painted paths in viewport coordinates.
  const obstacleCrossings = () => edges.evaluateAll((paths) => {
    const obstacle = document.querySelector('[data-uml-class="Blocker"]')!.getBoundingClientRect();
    return paths.map(element => {
      const path = element as SVGPathElement;
      const matrix = path.getScreenCTM()!;
      for (let distance = 0; distance <= path.getTotalLength(); distance += 1) {
        const { x, y } = path.getPointAtLength(distance).matrixTransform(matrix);
        if (x > obstacle.left && x < obstacle.right && y > obstacle.top && y < obstacle.bottom) return true;
      }
      return false;
    });
  });
  expect(await obstacleCrossings()).toEqual([false, false]);

  await expectBentInheritanceApproach(page.locator('path[data-uml-relation="generalization"]'));


  const positions = () => page.locator(".uml-file").evaluateAll((cards) =>
    Object.fromEntries(cards.map(card => {
      const name = card.querySelector(".uml-title b")!.textContent;
      const { left, top } = (card as HTMLElement).style;
      return [`${name}.kt`, { x: parseFloat(left), y: parseFloat(top) }];
    })),
  );
  const original = await positions();
  await options.click();
  await button("Arrange diagram").click();
  const arranged = await positions();
  expect(arranged).not.toEqual(original);
  const parent = (await page.locator('[data-uml-class="Parent"]').boundingBox())!;
  const child = (await page.locator('[data-uml-class="Child"]').boundingBox())!;
  expect(child.y).toBeGreaterThan(parent.y + parent.height);
  const overlap = await page.locator(".uml-file").evaluateAll((cards) => {
    const boxes = cards.map(card => card.getBoundingClientRect());
    return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
      a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
    ));
  });
  expect(overlap).toBe(false);
  await expect(edges).toHaveCount(2);
  expect(await obstacleCrossings()).toEqual([false, false]);

  await button("Save").click();
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 8000 }),
    page.getByRole("button", { name: /^Save BlueK project file/ }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const saved = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  expect(saved.cardPositions).toEqual(arranged);
  expect(saved.umlCardPositions).toBeUndefined();

  await options.click();
  await inheritance.uncheck();
  await expect(page.locator('[data-uml-relation="generalization"]')).toHaveCount(0);
  await expect(page.locator('[data-uml-relation="association"]')).toHaveCount(1);
  await inheritance.check();
  await page.keyboard.press("Escape");
  expect(await positions()).toEqual(arranged);

  const reopened = await page.context().newPage();
  await reopened.goto("/#bluek=p1." + Buffer.from(JSON.stringify(saved)).toString("base64url"));
  await reopened.getByRole("button", { name: "Compile", exact: true }).click();
  const reopenedParent = reopened.locator('.uml-file').filter({ has: reopened.locator('[data-uml-class="Parent"]') });
  await expect(reopenedParent).toHaveCSS("left", `${arranged["Parent.kt"].x}px`);
  await expect(reopenedParent).toHaveCSS("top", `${arranged["Parent.kt"].y}px`);
});

test("cards are visible before compile and collapse all preserves the shared layout", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      { fileName: "Example.kt", source: "class Example(val value: Int = 1) { fun readValue() = value }" },
      { fileName: "Main.kt", source: "fun main() {}" },
    ],
    cardPositions: { "Example.kt": { x: 80, y: 40 }, "Main.kt": { x: 360, y: 40 } },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const example = page.locator('.classcard[aria-label="Example"]');
  const main = page.locator('.classcard[aria-label="Main"]');
  await expect(example).toBeVisible();
  await expect(main).toBeVisible();
  await expect(main.locator(".uml-title small")).toHaveText("«functions»");
  await expect(example.locator("article")).toHaveCSS("background-color", "rgb(246, 217, 170)");
  await expect(example).toHaveClass(/\buncompiled\b/);
  await expect(example).toHaveAccessibleDescription("Compilation required");
  await expect(example.locator("article")).toHaveCSS("background-image", /^repeating-linear-gradient/);
  await expect(example.locator(".uml-title b")).toHaveCSS("background-color", "rgb(246, 217, 170)");
  await example.locator(".uml-title").hover();
  await expect(example.locator(".uml-title")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(button("Expand Example")).toHaveCount(0);

  const bounds = (await example.boundingBox())!;
  expect(bounds.height).toBeGreaterThanOrEqual(60);
  const mainBounds = (await main.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + 20;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 40, { steps: 6 });
  await page.mouse.up();
  await expect(example).toHaveCSS("left", "120px");
  await expect(example).toHaveCSS("top", "80px");

  await button("Compile").click();
  await expect(button("Expand Example")).toHaveAttribute("aria-expanded", "false");
  await expect(button("Expand Main")).toHaveAttribute("aria-expanded", "false");
  await expect(example).toHaveCSS("left", "120px");
  await expect(example).toHaveCSS("top", "80px");
  await expect(main).toHaveCSS("left", "360px");
  await expect(example).not.toHaveClass(/\buncompiled\b/);
  await expect(example.locator("article")).toHaveCSS("background-image", "none");
  await expect(example.locator("article")).toHaveCSS("background-color", "rgb(246, 217, 170)");
  expect((await example.boundingBox())!.width).toBe(bounds.width);
  expect((await example.boundingBox())!.height).toBe(bounds.height);
  expect((await main.boundingBox())!.width).toBe(mainBounds.width);
  expect((await main.boundingBox())!.height).toBe(mainBounds.height);
  await expect(page.locator(".uml-member")).toHaveCount(0);

  const cardZIndex = async (card: typeof example) =>
    Number(await card.evaluate(element => getComputedStyle(element).zIndex));
  await button("Main").click();
  expect(await cardZIndex(main)).toBeGreaterThan(await cardZIndex(example));
  await button("Expand Example").click();
  expect(await cardZIndex(example)).toBeGreaterThan(await cardZIndex(main));
  await expect(button("value: Int")).toBeVisible();
  await expect(button("main()")).toHaveCount(0);
  await button("Expand Main").press("Enter");
  expect(await cardZIndex(main)).toBeGreaterThan(await cardZIndex(example));
  await expect(button("main()")).toBeVisible();
  await button("value: Int").click();
  expect(await cardZIndex(example)).toBeGreaterThan(await cardZIndex(main));
  await button("main()").click();
  expect(await cardZIndex(main)).toBeGreaterThan(await cardZIndex(example));
  await button("readValue(): Int").click();
  expect(await cardZIndex(example)).toBeGreaterThan(await cardZIndex(main));
  await button("Diagram options").click();
  await button("Collapse all").click();
  await expect(button("Expand Example")).toHaveAttribute("aria-expanded", "false");
  await expect(button("Expand Main")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".uml-member")).toHaveCount(0);
  await expect(example).toHaveCSS("left", "120px");
  await expect(example).toHaveCSS("top", "80px");
  await expect(main).toHaveCSS("left", "360px");
  await button("Expand Main").click();
  await expect(button("main()")).toBeVisible();
  await expect(button("value: Int")).toHaveCount(0);

  const zoom = page.getByRole("combobox", { name: "Diagram zoom" });
  const readme = page.locator(".readme-card");
  const readmeBounds = await readme.boundingBox();
  const collapsedBounds = (await example.boundingBox())!;
  const title = example.locator(".uml-title");
  const titleSize = () => title.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const defaultTitleSize = await titleSize();
  await button("Diagram options").click();
  await zoom.selectOption("150");
  await page.keyboard.press("Escape");
  const zoomed = (await example.boundingBox())!;
  expect(zoomed.width).toBeGreaterThan(collapsedBounds.width);
  expect(zoomed.width).toBeLessThan(collapsedBounds.width * 1.5);
  expect(zoomed.height).toBeGreaterThan(collapsedBounds.height);
  expect(zoomed.x).toBe(collapsedBounds.x);
  expect(zoomed.y).toBe(collapsedBounds.y);
  expect(await readme.boundingBox()).toEqual(readmeBounds);
  await expect.poll(titleSize).toBeCloseTo(defaultTitleSize * 1.5);
  const zoomedX = zoomed.x + zoomed.width / 2;
  const zoomedY = zoomed.y + zoomed.height / 2;
  await page.mouse.move(zoomedX, zoomedY);
  await page.mouse.down();
  await page.mouse.move(zoomedX + 40, zoomedY + 20, { steps: 6 });
  await page.mouse.up();
  await expect(example).toHaveCSS("left", "160px");
  await expect(example).toHaveCSS("top", "100px");

  await button("Diagram options").click();
  await zoom.selectOption("50");
  await page.keyboard.press("Escape");
  const zoomedOut = (await example.boundingBox())!;
  expect(zoomedOut.width).toBeLessThan(collapsedBounds.width);
  expect(zoomedOut.width).toBeGreaterThan(collapsedBounds.width / 2);
  expect(await readme.boundingBox()).toEqual(readmeBounds);
  await expect(example).toHaveCSS("left", "160px");
  await expect(example).toHaveCSS("top", "100px");
});

test("expanded UML signatures abbreviate long defaults and omit property initializers", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      { fileName: "Example.kt", source: 'class Example(val size: Int = -1) { fun tuwas(a: Int, b: String = "Hallo") {} }' },
      { fileName: "Main.kt", source: 'fun main() {}\nfun total(value: Int = (1 + 2)) = value\nfun label(text: String = "Hallo!") {}' },
    ],
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Compile").click();
  await button("Expand Example").click();
  await button("Expand Main").click();
  await expect(button("size: Int")).toBeVisible();
  await expect(button("Example(size: Int = -1)")).toBeVisible();
  await expect(button('tuwas(a: Int, b: String = "Hallo")')).toBeVisible();
  await expect(button("total(value: Int = (1 + 2)): Int")).toBeVisible();
  await expect(button('label(text: String = "Hallo…")')).toBeVisible();
});

test("a functions-only diagram uses plain titles and solid borders", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [{ fileName: "Main.kt", source: "fun main() {}" }],
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const card = page.locator('.classcard[aria-label="Main"] .uml-functions');
  await expect(card).toBeVisible();
  await expect(card.locator(".uml-title")).toHaveText("Main");
  await expect(card).toHaveCSS("border-top-style", "solid");

  await page.getByRole("button", { name: "Compile", exact: true }).click();
  const expand = page.getByRole("button", { name: "Expand Main", exact: true });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expect(card.locator(".uml-title")).toHaveText("Main");
  await expect(card).toHaveCSS("border-top-style", "solid");
  const { width: collapsedWidth, height: collapsedHeight } = (await card.boundingBox())!;
  await expect(card.locator(".uml-header")).toHaveCSS("height", "82px");
  const chevron = card.locator(".uml-collapse");
  const chevronBounds = await chevron.boundingBox();
  await expand.click();
  await expect(card.getByRole("button", { name: "main()", exact: true })).toBeVisible();
  expect((await card.boundingBox())!.width).toBe(collapsedWidth);
  expect((await card.boundingBox())!.height).toBe(collapsedHeight);
  await expect(card).toHaveCSS("background-color", "rgb(230, 236, 239)");
  await expect(card.locator(".uml-header")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(card.locator(".uml-header")).toHaveCSS("height", "48px");
  await expect(card.locator(".uml-title")).toHaveText("Main");
  expect(await chevron.boundingBox()).toEqual(chevronBounds);
  await chevron.click();
  await expect(card).toHaveAttribute("data-uml-view", "full");
  expect((await card.boundingBox())!.height).toBe(collapsedHeight);
  expect(await chevron.boundingBox()).toEqual(chevronBounds);
  await chevron.click();
  await expect(card).toHaveAttribute("data-uml-view", "collapsed");
  expect(await chevron.boundingBox()).toEqual(chevronBounds);
});

test("the diagram can scroll past the right and bottom edges of its cards", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [{ fileName: "Example.kt", source: "class Example {}" }],
    cardPositions: { "Example.kt": { x: 1500, y: 850 } },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const canvas = page.locator(".canvas");
  const checkTrailingSpace = async () => {
    await expect(canvas.locator(".classcard")).toHaveCount(1);
    const space = await canvas.evaluate(el => {
      el.scrollTo(el.scrollWidth, el.scrollHeight);
      const canvasBounds = el.getBoundingClientRect();
      const bounds = el.querySelector(".classcard")!.getBoundingClientRect();
      return {
        right: canvasBounds.left + el.clientLeft + el.clientWidth - bounds.right,
        bottom: canvasBounds.top + el.clientTop + el.clientHeight - bounds.bottom,
      };
    });
    // The compact card border is part of the measured box.
    expect(space.right).toBeGreaterThanOrEqual(28);
    expect(space.bottom).toBeGreaterThanOrEqual(28);
  };
  await checkTrailingSpace();
  await page.getByRole("button", { name: "Compile", exact: true }).click();
  await expect(page.locator('[data-uml-class="Example"]')).toBeAttached();
  await checkTrailingSpace();
  const card = page.locator('[data-uml-class="Example"]');
  const chevron = card.locator(".uml-collapse");
  const collapsedHeight = (await card.boundingBox())!.height;
  const chevronBounds = await chevron.boundingBox();
  for (const view of ["preview", "full", "collapsed"]) {
    await chevron.click();
    await expect(card).toHaveAttribute("data-uml-view", view);
    expect((await card.boundingBox())!.height).toBe(collapsedHeight);
    expect(await chevron.boundingBox()).toEqual(chevronBounds);
  }
});

test("BluePlay separates world, image and background routes and recomputes them after reopening", async ({ page }, testInfo) => {
  const project = {
    format: "bluek-project",
    version: 1,
    projectName: "BluePlay relationship routing",
    library: { id: "blueplay", version: 1 },
    files: [
      { fileName: "MyWorld.kt", source: "class MyWorld : World(600, 400, 1)" },
      { fileName: "Dog.kt", source: "class Dog : Actor()" },
      { fileName: "h.kt", source: "class h : Actor()" },
    ],
    cardPositions: {
      "World.kt": { x: 110, y: 100 }, "Actor.kt": { x: 490, y: 60 }, "Image.kt": { x: 870, y: 100 },
      "MyWorld.kt": { x: 110, y: 240 }, "Dog.kt": { x: 390, y: 240 }, "h.kt": { x: 610, y: 240 },
      "BluePlayFunctions.kt": { x: 110, y: 400 },
    },
  };
  const url = (data: unknown) => "/#bluek=p1." + Buffer.from(JSON.stringify(data)).toString("base64url");
  await page.goto(url(project));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Settings").click();
  await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Diagram", exact: true }).click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.keyboard.press("Escape");
  await expect(page.locator(".inheritance-shaft")).toHaveCount(3);
  await button("Compile").click();

  const geometry = (view = page) => view.locator("[data-diagram-source]").evaluateAll(groups => groups.map(group => {
    const path = group.querySelector("path")!;
    const label = group.querySelector("text");
    return {
      source: group.getAttribute("data-diagram-source"),
      target: group.getAttribute("data-diagram-target"),
      label: label?.textContent,
      caption: label ? { x: Number(label.getAttribute("x")), y: Number(label.getAttribute("y")) } : null,
      path: path.getAttribute("d")!,
    };
  }));
  await expect.poll(async () => (await geometry()).map(edge => edge.label).filter(Boolean).sort())
    .toEqual(["background", "image", "world"]);
  const initial = await geometry();
  expect(initial.map(({ source, target, label }) => [source, target, label]).filter(edge => edge[2])).toEqual([
    ["Actor", "Image", "image"], ["Actor", "World", "world"], ["World", "Image", "background"],
  ]);
  const paths = initial.map(({ path }) => [...path.matchAll(/([ML]) ([\d.]+) ([\d.]+)/g)]
    .map(([, command, x, y]) => ({ command, x: Number(x), y: Number(y) })));
  const vertices = (source: string, target: string) => paths[initial.findIndex(edge => edge.source === source && edge.target === target)];
  for (const [i, edge] of initial.entries()) {
    if (!edge.caption) continue;
    const start = paths[i][0];
    const tip = paths[i].at(-1)!;
    const distance = ({ x, y }: { x: number; y: number }) =>
      Math.hypot(x - edge.caption!.x, y - edge.caption!.y);
    expect(distance(tip)).toBeLessThan(95);
    expect(distance(tip)).toBeLessThan(distance(start));
    if (edge.label === "background") {
      expect(edge.caption.y).toBeLessThan(Math.min(...paths[i].map(point => point.y)));
    }
  }
  for (const target of ["World", "Image"]) {
    const [start, end] = vertices("Actor", target);
    expect(vertices("Actor", target)).toHaveLength(2);
    expect(start.y).toBe(end.y);
  }
  const dog = vertices("Dog", "Actor");
  const sibling = vertices("h", "Actor");
  const actorHeight = await page.locator('[data-uml-class="Actor"]').evaluate(card => card.getBoundingClientRect().height);
  for (const inheritance of [dog, sibling]) {
    expect(inheritance).toHaveLength(2);
    expect(inheritance[1].y).toBeCloseTo(project.cardPositions["Actor.kt"].y + actorHeight);
  }
  expect(dog[1].x - dog[0].x).toBeGreaterThan(20);
  expect(sibling[0].x - sibling[1].x).toBeGreaterThan(20);
  expect(sibling[1].x - dog[1].x).toBeGreaterThan(20);
  const endpoints = paths.flatMap(vertices => [vertices[0], vertices.at(-1)!]);
  expect(new Set(endpoints.map(({ x, y }) => `${x},${y}`)).size).toBe(2 * initial.length);
  const shafts = paths.map(vertices => vertices.flatMap(({ command, x, y }, i) => {
    if (command === "M") return [];
    const start = vertices[i - 1];
    const horizontal = start.y === y;
    if (!horizontal && start.x !== x) return [];
    const a = horizontal ? start.x : start.y;
    const b = horizontal ? x : y;
    return [{ horizontal, axis: horizontal ? y : x, low: Math.min(a, b), high: Math.max(a, b) }];
  }));
  for (const [i, segments] of shafts.entries()) {
    for (const a of segments) for (const b of shafts.slice(i + 1).flat()) {
      if (a.horizontal === b.horizontal && a.axis === b.axis) {
        expect(Math.max(a.low, b.low)).toBeGreaterThanOrEqual(Math.min(a.high, b.high));
      }
    }
  }
  const light = testInfo.outputPath("blueplay-light.png");
  await page.locator(".canvas").screenshot({ path: light });
  await testInfo.attach("BluePlay routes in light mode", { path: light });

  await button("Settings").click();
  await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "General", exact: true }).click();
  await page.getByRole("checkbox", { name: "Dark mode", exact: true }).check();
  await page.keyboard.press("Escape");
  await button("Diagram options").click();
  await page.getByRole("combobox", { name: "Diagram zoom" }).selectOption("150");
  await page.keyboard.press("Escape");
  await expect.poll(geometry).not.toEqual(initial);
  const dark = testInfo.outputPath("blueplay-dark-150.png");
  await page.locator(".canvas").screenshot({ path: dark });
  await testInfo.attach("BluePlay routes in dark mode at 150 percent", { path: dark });
  await button("Diagram options").click();
  await page.getByRole("combobox", { name: "Diagram zoom" }).selectOption("100");
  await page.keyboard.press("Escape");
  await expect.poll(geometry).toEqual(initial);

  await button("Save").click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /^Save BlueK project file/ }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const saved = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  expect(saved.cardPositions).toEqual(project.cardPositions);
  expect(Object.keys(saved).sort()).toEqual([...Object.keys(project), "resources"].sort());
  const reopened = await page.context().newPage();
  await reopened.goto(url(saved));
  await reopened.getByRole("button", { name: "Settings", exact: true }).click();
  await reopened.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Diagram", exact: true }).click();
  await reopened.getByRole("checkbox", { name: "Show associations" }).check();
  await reopened.keyboard.press("Escape");
  await reopened.getByRole("button", { name: "Compile", exact: true }).click();
  await expect.poll(() => geometry(reopened)).toEqual(initial);
});

for (const row of [0, 140]) test(`dragging Image along row ${row} keeps the background arrow on its top edge`, async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    library: { id: "blueplay", version: 1 },
    files: [
      { fileName: "MyWorld.kt", source: "class MyWorld : World(600, 400, 1)" },
      { fileName: "Dog.kt", source: "class Dog : Actor()" },
    ],
    cardPositions: {
      "World.kt": { x: 100, y: row }, "Actor.kt": { x: 460, y: row }, "Image.kt": { x: 780, y: row },
      "MyWorld.kt": { x: 100, y: 280 }, "Dog.kt": { x: 460, y: 340 }, "BluePlayFunctions.kt": { x: 100, y: 420 },
    },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Settings").click();
  await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Diagram", exact: true }).click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.keyboard.press("Escape");
  await button("Compile").click();

  const path = page.locator('[data-diagram-source="World"][data-diagram-target="Image"] path');
  await expect(path).toHaveCount(1);
  const title = await button("Image").boundingBox();
  const x = title!.x + title!.width / 2;
  const y = title!.y + title!.height / 2;
  const left = page.locator('.classcard[aria-label="Image"]');
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const delta of [0, 20, 40]) {
    await page.mouse.move(x + delta, y);
    await expect(left).toHaveCSS("left", `${780 + delta}px`);
    // Four points with a downward final segment onto the card's top edge.
    await expect(path).toHaveAttribute("d", new RegExp(String.raw`^M [\d.]+ ${row} L [\d.]+ (-?[\d.]+) L ([\d.]+) \1 L \2 ${row}$`));
    const shelf = Number((await path.getAttribute("d"))!.split(" ")[5]);
    expect(shelf).toBeGreaterThanOrEqual(-22);
    expect(shelf).toBeLessThanOrEqual(row - 12);
    await expect(left).toHaveCSS("top", `${row}px`);
    if (row === 0) {
      const caption = page.locator('[data-diagram-source="World"][data-diagram-target="Image"] text');
      await expect(caption).toHaveText("background");
      const center = Number(await caption.getAttribute("y"));
      expect(center).toBeGreaterThanOrEqual(shelf + 6);
      expect(center).toBeLessThanOrEqual(-6);
    }
  }
  if (row === 0) {
    await page.mouse.move(x + 60, y - 22);
    await expect(left).toHaveCSS("left", "840px");
    await expect(left).toHaveCSS("top", "0px");
  }
  await page.mouse.up();
});

test("computed properties can be marked independently of stored properties", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [{
      fileName: "Square.kt",
      source: `class Square(val side: Int) {
        public val area: Int get() = side * side
        var count: Int = 0
            set(value) { field = value }
      }`,
    }],
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Compile").click();
  await button("Expand Square").click();
  await expect(button("+ area: Int")).toBeVisible();
  await button("Diagram options").click();
  const toggle = page.getByRole("checkbox", { name: "Mark computed properties with /" });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(button("+ /area: Int")).toBeVisible();
  await expect(button("side: Int")).toBeVisible();
  await expect(button("count: Int")).toBeVisible();
  await toggle.uncheck();
  await expect(button("+ area: Int")).toBeVisible();
});
