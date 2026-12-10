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

test("the UML view derives relationships and editor links from the compiled project", async ({ page }) => {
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
      "Named.kt": { x: 70, y: 25 },
      "Customer.kt": { x: 710, y: 25 },
      "Base.kt": { x: 70, y: 225 },
      "Order.kt": { x: 380, y: 160 },
    },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify({
    ...project, umlCardPositions: project.cardPositions,
  })).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const diagram = button("Diagram view");
  const orderFileCard = button("Order");
  await expect(orderFileCard).toBeVisible();
  const originalPosition = await orderFileCard.evaluate((element) => {
    const { left, top } = (element as HTMLElement).style;
    return { left, top };
  });
  await diagram.click();
  await expect(diagram).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status").filter({ hasText: "Compile the project to see its UML diagram." })).toBeVisible();
  await expect(button("Inheritance")).toBeDisabled();
  await expect(button("Compile")).not.toHaveCSS("font-size", "0px");
  await button("Compile").click();

  const order = page.locator('[data-uml-class="Order"]');
  const customer = page.locator('[data-uml-class="Customer"]');
  const customerSections = customer.locator(".uml-members");
  await expect(customerSections).toHaveCount(2);
  await expect(customerSections.first()).toHaveText("name: String");
  await expect(customerSections.last()).toBeEmpty();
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
  await expect(page.locator(".uml-functions")).toHaveCount(0);
  await expect(order.getByRole("button", { name: "+ previous: Order?", exact: true })).toBeVisible();
  await expect(order.getByRole("button", { name: "# revise()", exact: true })).toBeVisible();
  const longMethod = order.getByRole("button", { name: "+ updateCustomerRecords(records: List<T>, replacement: T)", exact: true });
  await expect(longMethod).toBeVisible();
  await expect(longMethod).toHaveCSS("white-space", "nowrap");
  const longSection = order.locator(".uml-members").last();
  const overflows = () => longSection.evaluate(el => el.scrollWidth > el.clientWidth);
  expect(await overflows()).toBe(true);
  await button("Diagram options").click();
  await page.getByRole("radio", { name: "Full view", exact: true }).check();
  await expect.poll(overflows).toBe(false);
  await expect(privateMethod).toHaveCount(0);
  const privateElements = page.getByRole("checkbox", { name: "Show private elements" });
  await expect(privateElements).not.toBeChecked();
  await privateElements.check();
  await expect(privateProperty).toBeVisible();
  await expect(privateMethod).toBeVisible();
  await expect(privateFunction).toBeVisible();
  await privateElements.uncheck();
  await expect(privateProperty).toHaveCount(0);
  await expect(privateMethod).toHaveCount(0);
  await expect(page.locator(".uml-functions")).toHaveCount(0);
  await page.getByRole("radio", { name: "Preview", exact: true }).check();
  await page.keyboard.press("Escape");
  await expect(order.getByRole("button", { name: "customer: Customer" })).toHaveCount(0);
  await expect(page.locator('[data-uml-relation="generalization"]')).toHaveCount(1);
  await expect(page.locator('[data-uml-relation="realization"]')).toHaveCount(1);
  await expect(page.locator('[data-uml-relation="association"]')).toHaveCount(0);
  await button("Settings").click();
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
  await expect(associationPaths.nth(1)).toHaveAttribute("d", /^M [^A-Za-z]+ L [^A-Za-z]+$/);
  await expect(associationPaths.nth(2)).toHaveAttribute("d", /^M [^A-Za-z]+(?: L [^A-Za-z]+){4}$/);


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
  await expect(page.getByRole("checkbox", { name: "Show inheritance arrows" })).toBeChecked();
  await page.getByRole("checkbox", { name: "Show associations" }).uncheck();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-uml-relation="association"]')).toHaveCount(0);
  await expect(page.locator('[data-uml-relation="realization"]')).toHaveCount(1);

  await order.getByRole("button", { name: "title(): String" }).dblclick();
  await expect(page.locator(".editor-dialog .cm-activeLine")).toContainText("override fun title");
  await page.keyboard.insertText("?");
  await expect(page.getByRole("status").filter({ hasText: "Showing the last successful compilation." })).toBeVisible();
  await expect(order).toBeVisible();
  await button("Compile").click();
  await expect(page.locator(".editor-diagnostics")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Showing the last successful compilation." })).toBeVisible();
  await expect(order).toBeVisible();

  await diagram.click();
  await expect(diagram).toHaveAttribute("aria-pressed", "false");
  await expect(orderFileCard).toBeVisible();
  await expect(orderFileCard).toHaveCSS("left", originalPosition.left);
  await diagram.click();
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
      { fileName: "Main.kt", source: 'fun main() {}\nfun announcement(): String = "ready"' },
    ],
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  await expect(page.getByRole("button", { name: "Sprite", exact: true })).toBeVisible();
  const diagram = page.getByRole("button", { name: "Diagram view", exact: true });
  await diagram.click();
  await expect(diagram).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Compile", exact: true }).click();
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
  expect(parseFloat(await position("«functions» Main"))).toBeGreaterThan(parseFloat(await position("Sprite")));
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.keyboard.press("Escape");
  await expect(layer.locator(".uml-relations text").getByText("icon", { exact: true })).toBeAttached();
  const functionList = layer.locator(".uml-functions").filter({ hasText: "BluePlayFunctions" }).locator(".uml-members");
  await expect(functionList).toHaveCSS("max-height", "49px");
  await page.getByRole("button", { name: "Diagram options", exact: true }).click();
  const previewRows = page.getByRole("spinbutton", { name: "Preview rows per section" });
  await previewRows.fill("2");
  await previewRows.press("Tab");
  await expect(functionList).toHaveCSS("max-height", "33px");
  await page.getByRole("radio", { name: "Full view", exact: true }).check();
  await expect(functionList).toHaveCSS("max-height", "none");
  const actor = layer.locator('[data-uml-class="Actor"]');
  const actorMethods = actor.locator(".uml-members").last();
  await expect(actorMethods.locator(".uml-member")).toHaveCount(10);
  await expect.poll(() => actorMethods.evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
  await expect(actor.locator(".uml-member-disclosures")).toHaveCount(0);
  await page.keyboard.press("Escape");
  const apiFunction = layer.getByRole("button", { name: /^playSound\(/ }).first();
  await expect(apiFunction).toBeVisible();
  await apiFunction.press("Enter");
  await expect(page.getByRole("dialog", { name: /BluePlayFunctions/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await layer.getByRole("button", { name: "announcement(): String", exact: true }).dblclick();
  await expect(page.locator(".editor-dialog .cm-activeLine")).toContainText("fun announcement");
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
  for (const view of ["cards", "uml"]) {
    if (view === "uml") {
      await button("Diagram view").click();
      await button("Compile").click();
      await expect(page.locator('[data-uml-class="SingleParent"]')).toBeVisible();
      await button("Diagram options").click();
      await page.getByRole("radio", { name: "Full view", exact: true }).check();
      await page.keyboard.press("Escape");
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
    const bounds = async (name: string) => (await (view === "uml"
      ? page.locator(`[data-uml-class="${name}"]`)
      : button(name)).boundingBox())!;
    const parent = await bounds("SingleParent");
    const child = await bounds("SingleChild");
    const siblingParent = await bounds("SiblingParent");
    const first = await bounds("FirstChild");
    const second = await bounds("SecondChild");
    if (view === "uml") expect(parent.width).toBeGreaterThan(child.width);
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

test("inheritance detours leave the top of a lower class and use distinct arrowheads", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    files: [
      { fileName: "Parent.kt", source: "open class Parent {}" },
      { fileName: "Dog.kt", source: "class Dog : Parent()" },
      { fileName: "A.kt", source: "class A : Parent()" },
    ],
    umlCardPositions: { "Parent.kt": { x: 200, y: 40 }, "Dog.kt": { x: 200, y: 160 }, "A.kt": { x: 320, y: 260 } },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  await page.getByRole("button", { name: "Diagram view", exact: true }).click();
  await page.getByRole("button", { name: "Compile", exact: true }).click();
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
  await button("Diagram view").click();
  await button("Compile").click();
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
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify({
    ...project, umlCardPositions: project.cardPositions,
  })).toString("base64url"));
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

  await button("Diagram view").click();
  await button("Compile").click();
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
  await blocker.getByRole("button", { name: "Show 7 more properties", exact: true }).click();
  await expect(blockerProperties).toHaveCSS("max-height", "113px");
  await blocker.getByRole("button", { name: "Show fewer properties", exact: true }).click();
  await options.click();
  const previewRows = page.getByRole("spinbutton", { name: "Preview rows per section" });
  await previewRows.fill("1");
  await previewRows.press("Tab");
  await expect(blockerMethods).toHaveCSS("max-height", "17px");
  const showAll = page.getByRole("radio", { name: "Full view", exact: true });
  await showAll.check();
  for (const section of [blockerProperties, blockerMethods]) {
    await expect(section.locator(".uml-member")).toHaveCount(10);
    await expect.poll(() => section.evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
  }
  await page.getByRole("radio", { name: "Preview", exact: true }).check();
  await expect(blockerMethods).toHaveCSS("max-height", "17px");
  await page.getByRole("checkbox", { name: "Show associations" }).check();
  await page.getByRole("checkbox", { name: "Show functions" }).uncheck();
  await expect(page.locator(".uml-functions")).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Show functions" }).check();
  await expect(page.locator(".uml-functions")).toHaveCSS("border-top-style", "dashed");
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
  expect(saved.cardPositions).toEqual(project.cardPositions);
  expect(saved.umlCardPositions).toEqual(arranged);

  await options.click();
  await inheritance.uncheck();
  await expect(page.locator('[data-uml-relation="generalization"]')).toHaveCount(0);
  await expect(page.locator('[data-uml-relation="association"]')).toHaveCount(1);
  await inheritance.check();
  await page.keyboard.press("Escape");
  await button("Diagram view").click();
  await button("Diagram view").click();
  expect(await positions()).toEqual(arranged);

  const reopened = await page.context().newPage();
  await reopened.goto("/#bluek=p1." + Buffer.from(JSON.stringify(saved)).toString("base64url"));
  await reopened.getByRole("button", { name: "Diagram view", exact: true }).click();
  await reopened.getByRole("button", { name: "Compile", exact: true }).click();
  const reopenedParent = reopened.locator('.uml-file').filter({ has: reopened.locator('[data-uml-class="Parent"]') });
  await expect(reopenedParent).toHaveCSS("left", `${arranged["Parent.kt"].x}px`);
  await expect(reopenedParent).toHaveCSS("top", `${arranged["Parent.kt"].y}px`);
});

test("UML positions can be shared, split and shared again", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    projectName: "Legacy diagram",
    files: [
      { fileName: "Parent.kt", source: "open class Parent {}" },
      { fileName: "Child.kt", source: "class Child : Parent() {}" },
      { fileName: "Main.kt", source: "fun main() {}" },
    ],
    cardPositions: { "Parent.kt": { x: 580, y: 80 }, "Child.kt": { x: 100, y: 80 }, "Main.kt": { x: 100, y: 220 } },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const save = async () => {
    await button("Save").click();
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 8000 }),
      page.getByRole("button", { name: /^Save BlueK project file/ }).click(),
    ]);
    const chunks: Buffer[] = [];
    for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk));
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  };
  await button("Diagram view").click();
  await button("Compile").click();
  const umlParent = page.locator(".uml-file").filter({ has: page.locator('[data-uml-class="Parent"]') });
  const umlChild = page.locator(".uml-file").filter({ has: page.locator('[data-uml-class="Child"]') });
  const emptySections = umlChild.locator(".uml-members");
  await expect(emptySections).toHaveCount(2);
  for (const section of await emptySections.all()) {
    await expect(section).toBeEmpty();
    await expect(section).toHaveCSS("height", "17px");
  }
  const umlMain = page.locator(".uml-file").filter({ has: page.locator(".uml-functions") });
  await expect(umlParent).toHaveCSS("left", "580px");
  await expect(umlParent).toHaveCSS("top", "80px");
  await expect(umlMain).toHaveCSS("top", "220px");
  expect((await save()).umlCardPositions).toBeUndefined();

  const dragParent = async (delta: number) => {
    const title = (await umlParent.getByRole("button", { name: "Parent", exact: true }).boundingBox())!;
    const x = title.x + title.width / 2;
    const y = title.y + title.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + delta, y, { steps: 6 });
    await page.mouse.up();
  };
  const shared = page.getByRole("checkbox", { name: "Share positions with class cards" });
  await dragParent(40);
  await expect(umlParent).toHaveCSS("left", "620px");
  const sharedCards = { ...project.cardPositions, "Parent.kt": { x: 620, y: 80 } };
  const coupled = await save();
  expect(coupled.cardPositions).toEqual(sharedCards);
  expect(coupled.umlCardPositions).toBeUndefined();

  await button("Diagram options").click();
  await expect(shared).toBeChecked();
  await shared.uncheck();
  await page.keyboard.press("Escape");
  expect((await save()).umlCardPositions).toEqual(sharedCards);
  await dragParent(40);
  await expect(umlParent).toHaveCSS("left", "660px");
  expect((await save()).cardPositions).toEqual(sharedCards);

  await button("Diagram options").click();
  await button("Arrange diagram").click();
  await expect(umlParent).toHaveCSS("left", "80px");
  await expect(umlParent).toHaveCSS("top", "0px");
  await dragParent(80);
  await expect(umlParent).toHaveCSS("left", "160px");
  const moved = await save();
  expect(moved.cardPositions).toEqual(sharedCards);
  expect(moved.umlCardPositions).toMatchObject({
    "Parent.kt": { x: 160, y: 0 },
    "Child.kt": { x: 80, y: expect.any(Number) },
  });

  await button("Diagram options").click();
  await shared.check();
  await page.keyboard.press("Escape");
  await expect(umlParent).toHaveCSS("left", "160px");
  await expect(umlParent).toHaveCSS("top", "0px");
  const transferred = await save();
  expect(transferred.umlCardPositions).toBeUndefined();
  expect(transferred.cardPositions).toEqual(moved.umlCardPositions);
  await button("Diagram options").click();
  await expect(shared).toBeChecked();
  await button("Arrange diagram").click();
  await button("Diagram options").click();
  await expect(shared).not.toBeChecked();
});

test("compact auto-layout and later dragging persist independently of UML", async ({ page }) => {
  const project = {
    format: "bluek-project",
    version: 1,
    projectName: "Manual compact position",
    files: [
      { fileName: "Parent.kt", source: "open class Parent {}" },
      { fileName: "Child.kt", source: "class Child : Parent() {}" },
    ],
    cardPositions: { "Parent.kt": { x: 520, y: 80 }, "Child.kt": { x: 400, y: 300 } },
    umlCardPositions: { "Parent.kt": { x: 80, y: 20 }, "Child.kt": { x: 80, y: 180 } },
  };
  await page.goto("/#bluek=p1." + Buffer.from(JSON.stringify(project)).toString("base64url"));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const parent = button("Parent");
  await expect(parent).toHaveCSS("left", "520px");
  await button("Diagram options").click();
  await button("Arrange diagram").click();
  await expect(parent).toHaveCSS("left", "80px");
  const child = button("Child");
  const arrangedChild = await child.evaluate(el => ({
    x: parseFloat((el as HTMLElement).style.left),
    y: parseFloat((el as HTMLElement).style.top),
  }));
  expect(arrangedChild).not.toEqual(project.cardPositions["Child.kt"]);
  await button("Diagram view").click();
  await button("Diagram view").click();
  await expect(parent).toHaveCSS("left", "80px");
  await expect(child).toHaveCSS("left", `${arrangedChild.x}px`);
  await expect(child).toHaveCSS("top", `${arrangedChild.y}px`);
  const bounds = (await parent.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + 20;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 80, y + 40, { steps: 6 });
  await page.mouse.up();
  await expect(parent).toHaveCSS("left", "160px");
  await button("Diagram view").click();
  await button("Diagram view").click();
  await expect(parent).toHaveCSS("left", "160px");
  await expect(parent).toHaveCSS("top", "40px");
  await expect(child).toHaveCSS("left", `${arrangedChild.x}px`);
  await button("Save").click();
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 8000 }),
    page.getByRole("button", { name: /^Save BlueK project file/ }).click(),
  ]);
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(Buffer.from(chunk));
  const saved = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  expect(saved.cardPositions).toEqual({ "Parent.kt": { x: 160, y: 40 }, "Child.kt": arrangedChild });
  expect(saved.umlCardPositions).toEqual(project.umlCardPositions);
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
  await page.getByRole("button", { name: "Diagram view", exact: true }).click();
  await page.getByRole("button", { name: "Compile", exact: true }).click();
  await expect(page.locator('[data-uml-class="Example"]')).toBeAttached();
  await checkTrailingSpace();
});
