# Regression coverage and recorded results

Maintain stable IDs when behavior changes. This is a compact coverage register,
not a claim that every feature has just been retested. Detailed reproduction
steps live in the executable tests; records below summarize actual earlier runs.
User acceptance, helper/runtime checks and real browser checks are separate.

Run affected checks from [DEVELOPMENT.md](../DEVELOPMENT.md). Rebuild the
interpreter after Kotlin changes. Record failures/blockers and distinguish
written tests from executed tests. Browser artifacts: playwright-report/ and
test-results/. Full Kotlin conformance is not implied by any passing suite.

Latest storage/account/publication verification: [2026-10-25 results](#publication-lifetime-by-authentication--2026-10-25).
Latest project navigation verification: [2026-10-22 results](#new-open-save-and-share-navigation--2026-10-22).

### Derived properties — 2026-12-14

- Chromium passed the derived property toggle and three GUI-74 tests after
  updating the stale seven-control assertion to eight. Reset disables the
  prefix. Constructor and setter-only properties remain unmarked.
- Typecheck passed. No manual visual acceptance.

### Top-row association routing — 2026-12-14

- Chromium and WebKit passed both Image drag cases at y=0 and y=140,
  including the upper card limit. The WebKit screenshot confirmed the
  caption beside the arrow. User acceptance pending. TypeScript and all
  six geometry helpers passed.
- Initial checks exposed a side approach and unreliable SVG text bounding
  boxes. The tests now check the caption center. Firefox could not start
  because it could not find its profile folder.

### Association arrow alignment — 2026-12-14

- The geometry helper reproduced the 4 px World–Image sidestep before
  the fix. All six geometry tests and TypeScript passed afterwards,
  including a blocked arrowhead and unchanged inheritance route.
  Browser and visual acceptance remain pending.

### Diagram card cursor — 2026-12-13

- GUI-75 verified the clickable cursor at rest and on press, and the
  grabbing cursor after movement, before and after compilation in Chromium
  and WebKit. Chromium also passed touch dragging, automatic canvas
  scrolling, inheritance mode and BluePlay arrow updates. Typecheck passed.

### Object bench reordering — 2026-12-13

- GUI-115: The cards rearrange in place while dragging over a gap. The
  browser test checks the visual order before dropping, restoration when
  leaving the gap, placement between cards and at either end of the row,
  appending new cards, and the moved object's inspector. The first
  Chromium run exposed a stale preview over the moved card; checking the
  pointer against visual card bounds corrected it. The Chromium retest and
  the WebKit test passed, as did the Chromium sizing and inspector
  regressions, typecheck and Runes.
- Midpoint follow-up: GUI-115 passed in Chromium and WebKit. It checks
  previews four pixels to either side of the midpoint, cancellation
  outside the bench, and drops over cards and in gaps. Native WebKit drag
  showed the preview but failed to commit a drop over the moved card.
  Pointer capture corrected the drop. Chromium sizing and inspector
  regressions and typecheck passed.
- Cursor follow-up: Chromium and WebKit verified the clickable cursor
  before movement and after dropping, and the grabbing cursor during drag.


### Object bench settings — 2026-12-13

- GUI-115 passed in Chromium and WebKit. It checks independent width and
  height, auto zoom at intermediate and minimum sizes, scrolling, growth
  back to the configured size, persistence and section reset. The first
  Chromium run passed the other nine selected cases. Its GUI-115 large
  viewport step needed the Codepad collapsed to leave room for full-size
  cards. Both Firefox launches failed before the test because the temporary
  profile could not be opened.
- Follow-up: Auto zoom defaults to on and shrinks both dimensions to at
  least 50% of their configured values. GUI-115 passed in Chromium and
  WebKit with the 200 × 110 px cards reaching 100 × 55 px, with settings
  below the previous floor (81 × 41 px) and with reset turning auto zoom
  back on. The other five selected Chromium cases passed.
- Typecheck, i18n and Runes passed. The workspace controller smoke test
  stopped at the unresolved `virtual:bluek-project-templates` import.
  User visual acceptance is pending.

### Settings sections — 2026-12-13

- GUI-74: General, Editor, Diagram and Terminal each have a reset for their
  own options. Chromium and WebKit verified unchanged bounds at 390 × 520,
  synchronization between the Diagram section and the toolbar, all four
  resets, and the persisted defaults after reloading. The General reset
  restores browser language detection. The German mobile Terminal panel was
  visually checked. User acceptance is pending.
- Typecheck, Runes, i18n and the offline build passed. The 35 selected
  Chromium cases passed across the main run and the BluePlay routing retest.
  They include the offline language and terminal settings case. WebKit
  passed both GUI-74 settings cases and GUI-111 (3/3).
- Initial Chromium failures came from test steps accessing Diagram or
  General options before selecting the section, terminal menu selectors
  targeting the file wrapper, and a stale German confirmation string.
  Each case passed after updating its test.

### Selection on diagnostic lines — 2026-12-12

- GUI-64 (feedback issue 50): Error and warning line colors are translucent so
  the editor's selection remains visible. The new browser case selects and
  deletes an unresolved call. Chromium reproduced the opaque background
  before the fix. GUI-64 and GUI-65 passed in Chromium and WebKit (5/5 each).
  Typecheck passed. Firefox could not open its temporary profile. Visual
  acceptance is pending.

### BluePlay template layout — 2026-12-10

- GUI-76: BluePlay Template and BluePlay Example place all four library
  cards in the top grid row. The browser test checks rendered positions
  and both inheritance arrows after compiling the example. GUI-59 and
  GUI-76 passed in Chromium and WebKit. Firefox could not open its
  temporary profile. The built-in browser reproduced stale embedded
  templates on a running desktop-mode Vite server. After switching
  development to HTTP template loading, both templates rendered their
  library cards at the top grid row before compilation.

### Diagram export — 2026-12-09

- GUI-171: The export and source-print tests passed in Chromium and WebKit.
  The export test checks compact cards, the empty UML state, offscreen UML
  cards, inheritance and associations, escaped signatures, background and
  arrow toggles, and the downloaded SVG and PNG contents. The final Chromium
  run also passed all seven UML regressions. Typecheck and i18n checks passed.
- Visually inspected the German Save dialog and both diagram previews on
  BluePlay in Chromium. Checked SVG, transparent PNG, and the narrow dialog
  at 535 CSS pixels. Adjusted checkbox alignment and grouped the actions
  in the dialog footer, then inspected the new layout.
- GUI-171: The export dialog now follows Print preview with card selection on
  the left, live preview on the right, and actions in the header. Chromium
  and WebKit passed the diagram export and source-print tests, including
  card selection, arrow filtering, an empty selection, and stacking at
  535 CSS pixels. The export test intercepted the clipboard write and
  compared its PNG with the PNG download. All eight UML cases also passed
  in both browsers before the final spacing adjustments. Visually inspected
  the wide dialog in Chromium. Typecheck and i18n checks passed.
- GUI-171 (2026-12-14): Card backgrounds default to Original. White and
  Transparent omit uncompiled hatching independently of the canvas setting.
  Typecheck and i18n passed. The sandbox blocked the local server (EPERM).
  All three Chromium export tests passed on retry, including SVG fill checks
  for both overrides. Manual visual acceptance pending.
- GUI-171: Diagram exports start with a transparent background. The export
  regression checks the unchecked default and opt-in background in SVG.
  Chromium and WebKit passed the updated test.
- GUI-171: The clipboard success message disappears after three seconds.
  The diagram export browser test advanced the clock and verified dismissal
  in Chromium and WebKit. Typecheck passed.

- GUI-171 (2026-12-11): Diagram export captures the live paths
  and crossing gaps. The export case compares SVG path data and marker
  types with the live diagram, excludes an interface and its edges, and
  downloads the same view as PNG at 125% diagram zoom. All three export
  tests passed in Chromium and WebKit. Inspected both PNG downloads for
  shaft separation, crossing gaps and arrowheads. User acceptance is pending.
- GUI-171 (2026-12-11): The export regression compares the live property
  label coordinates with the downloaded SVG at 125% zoom. PNG continues to
  rasterize the captured SVG.

### UML diagram — 2026-12-08

- GUI-170 (2026-12-11): The shared router places relationship ports,
  marker approaches, shafts and measured captions from visible geometry.
  Geometry cases cover common sources and targets, mixed kinds, reciprocal
  links, a self-link, long captions, close or coincident cards, and crossing
  gaps. The BluePlay browser regression covers World, Actor and Image with
  MyWorld and Dog below, zoom and theme changes, and saving and reopening
  with only card positions for layout. Coincident cards can still obscure
  which card owns an endpoint. The geometry case reproduces this with A
  and B at (100, 100) and C two pixels to their right. The router retains
  all three relationships and uses the space outside the cards.
  Chromium and WebKit each passed 18 UML, geometry and export cases.
  The focused BluePlay rerun also verified that no paths share a shaft segment.
  Typecheck, Svelte Runes, UI behavior and project-format checks passed.
  The sandbox initially blocked the Vite test port. An intermediate run
  exposed stale paths after Arrange when measurement waited for the next
  frame. Measuring after the DOM update fixed that regression.
  Inspected the BluePlay screenshots in both engines at 100% in light mode
  and 150% in dark mode. User acceptance is pending.
- GUI-170 (2026-12-11): Recreated the follow-up BluePlay screenshot with
  Actor 40 px above World and Image, Dog aligned below Actor, and h to
  Dog's right. That run checked that Dog reaches Actor vertically,
  h reaches a separate port on Actor's bottom edge diagonally, and both
  of Actor's associations use a single horizontal segment. Diagonal
  candidates still reserve space for the rotated triangle and take part
  in collision and crossing checks. Typecheck and all 18 UML, geometry
  and export cases passed in each browser. Inspected the new BluePlay
  screenshots from Chromium and WebKit. User acceptance is pending.
- GUI-170 (2026-12-11): With Dog 100 px left of Actor and h 120 px right
  of Actor, the current BluePlay regression checks that both approach
  Actor's bottom edge diagonally from opposite sides, with separate
  arrowheads. Actor's two associations still run horizontally. The route
  scorer favors the direction between card centers when the classes are
  staggered. Typecheck and nine focused UML, geometry and export cases
  per browser passed in Chromium and WebKit. Inspected both light-mode
  screenshots. User acceptance is pending.

- GUI-170 (2026-12-11): Association labels favor the destination end and
  leave clearance around the open arrowhead. The BluePlay case checks the
  positions of all three labels. The geometry case covers a long grouped
  property label. The first run exposed an unnecessary bend when the label
  box grazed the reserved arrowhead area. Increasing the perpendicular gap
  keeps the association straight. The Vite reload during the fix interrupted
  an in-progress screenshot check. After this fix, both browsers passed
  all 19 UML, geometry and export cases, and typecheck passed.
- GUI-170 (2026-12-11): A follow-up screenshot showed `background` close
  to `image`. Association labels now prefer the space above a nearby
  horizontal segment and leave clearance around other labels. The
  aligned-card geometry case checks that `background` sits above its
  route with a clear gap to `image`. The browser case checks the
  above-route placement in the staggered BluePlay layout. Typecheck and
  all 20 UML, geometry and export cases passed in each browser. Inspected
  the light-mode screenshot in WebKit. User acceptance is pending.
- GUI-170 (2026-12-11): Moving Image sideways through three grid positions
  could switch the background arrow from the top of Image to its left edge
  and back. The candidate with an extra bend could narrowly win on caption
  proximity and port distance. Increase the association bend cost while
  retaining higher priority for collisions. The geometry and browser drag
  cases cover the three adjacent positions. Typecheck and all six focused
  UML, geometry and export cases passed in each browser.

- GUI-170 / GUI-171 (2026-12-11): UML operation signatures display
  callable type parameters and their available bounds after the name.
  The focused cases cover `World.getObjects<T : Actor>()`, a project
  method, a top-level function, and escaped generic signatures in the
  exported SVG. Typecheck and all three focused cases passed in Chromium
  and WebKit.

- GUI-170: The toolbar switches between class cards and the compiled UML view.
  UML shows declared properties and methods, inheritance, interface
  implementations and named property associations. The views share card
  positions, and UML shows the last compiled diagram after source errors.
  Double-clicking an up-to-date member jumps to its declaration. Chromium and
  WebKit passed the focused UML and toolbar checks, including association
  visibility, drag geometry, shared positions and the editor jump. The first
  run exposed the missing cursor movement. Screenshot review caught a hidden
  Compile label caused by the old position-based CSS selector. Both were fixed.
  Firefox could not start because its Playwright profile was unavailable.
  User visual acceptance is pending.
- GUI-170 BluePlay follow-up: Chromium passed both UML cases after adding
  World, Actor and Image to the projection. The new case verifies inheritance
  and a property association to library classes and opens the World API help.
  Typecheck passed.
- GUI-170 visual iteration: reviewed both views in the built-in browser with
  the BluePlay dog template, an order and interface example, and an animal
  hierarchy with a top-level entry point. The first BluePlay rendering
  overlapped class rows. Wider UML cards now keep signatures on one line
  and provide separately scrollable property and method sections. Visibility
  markers follow the written modifier, Unit return types and the BluePlay
  stereotype are hidden, and association paths are straight or angular.
  Reviewed the final layouts and horizontal canvas scrolling in BluePlay.
  Chromium passed both UML cases and GUI-58 (3/3); WebKit passed both UML
  cases (2/2). Kotlite build, Svelte build, typecheck and Runes check passed.
- GUI-170 toolbar follow-up: the icon switches directly between class cards
  and UML, the terminal icon is last, and arrow visibility is controlled in
  General settings. Both UML tests and the toolbar and settings regressions
  passed in Chromium (4/4). Typecheck passed.
- GUI-72 and GUI-111 (2026-12-13): Both Chromium tests passed. The toolbar
  has no test-class visibility button, and the checked-by-default Diagram
  options checkbox hides and restores test cards while regular cards stay
  visible. Typecheck and i18n checks passed.
- GUI-170 corner styling: both Chromium UML tests passed, including an
  assertion that UML cards have square corners.
- GUI-170 inheritance tool: the sidebar button is visible in both views.
  Chromium passed all four focused cases, including selecting the subclass
  and superclass in UML, updating Kotlin, and drawing the arrow after a
  successful compile. Typecheck and i18n passed.
- GUI-170 default visibility: all three Chromium UML tests passed. The
  settings default to inheritance arrows on and associations off, and enabling
  associations displays them for project and BluePlay classes.
- GUI-170 function cards: Chromium and WebKit each passed all three UML cases. The BluePlay
  case verifies that Main and BluePlayFunctions start collapsed, expand to
  signature lists, and navigate to source and API help respectively.
  Typecheck, i18n and the BluePlay API smoke passed.
- GUI-170 diagram options and temporary layout: the split toolbar control
  exposes relation, member preview, and function-card visibility options.
  The built-in browser review used BluePlay and a separate model with both
  arrows blocked by a third class. It verified visible checkbox states,
  visually distinct function cards, routed detours, and restoration of manual
  positions by switching views. Chromium passed all six focused regressions,
  including zero card overlaps after arranging the fixture and a downloaded
  project retaining the original positions. WebKit passed all four UML cases.
  The first export assertion used
  an obsolete button label and timed out; the corrected run passed.
  Typecheck, i18n, and the Svelte build passed.
- GUI-170 separate layouts: the built-in browser checked a legacy BluePlay
  project with saved compact positions. UML generated a standard layout,
  retained a dragged position across view switches and refresh, saved an
  explicit auto-layout, and reset to the standard layout. Compact positions
  stayed independent. In both views the final layout removes the extra top
  offset and keeps function cards below the classes. Chromium passed six
  focused cases and WebKit passed all five UML cases. The project-format and
  share-server checks covered round-trip persistence and invalid positions.
  Typecheck, i18n, Svelte Runes, drafts and BlueJ export checks passed.
- GUI-170 compact card drag after auto-layout: all six Chromium UML cases
  passed, including switching views and exporting the manually moved compact
  card with its new position. The untouched compact cards and UML layout
  retain their saved coordinates. Typecheck passed.
- GUI-170 compact auto-layout persistence: all six Chromium UML cases passed.
  The focused case checks that automatic positions survive switching to UML
  and back, that later manual moves still save, and that project export
  keeps both position maps independent. Typecheck passed.
- GUI-170 (2026-12-09): Chromium and WebKit each passed all six UML cases.
  The tests cover independent wheel scrolling in the compact member preview,
  section expansion, saved auto-layout, and reset to the compact positions
  for both classes and functions. Typecheck passed. Firefox could not start
  because it did not recognize the temporary Playwright profile directory.
- GUI-170 (2026-12-09): All six Chromium UML cases passed after keeping
  both member compartments visible. The tests check the height of empty
  compartments for classes with attributes only and with no members.
- GUI-170 (2026-12-09): All six Chromium UML cases passed with function
  lists open by default. The BluePlay case checks the default three rows,
  a two-row preview, and expansion through the show-all setting.
- GUI-170 (2026-12-09): The show-all checkbox names functions explicitly in
  German and English. The repeated preview heading was removed. GUI selectors were
  updated for the new label. The browser suite was not rerun for this text change.
- GUI-170 (2026-12-09): All six UML cases passed in both Chromium and WebKit.
  They cover dragging with shared or independent positions, automatic
  separation through UML auto-layout, recoupling, export, and a long method
  signature fitting after switching to Full view. Typecheck, localization,
  and project-format checks passed, including an empty independent layout.
  Visually compared Preview and Full view on BluePlay. Existing coordinates
  can cause overlap after switching. Auto-layout spaced the wider cards and
  kept the long signatures readable in the inspected example.
- GUI-170 (2026-12-09): The focused Chromium test passed with at least
  28 pixels of space past the right and bottom card edges at maximum
  scroll in both diagram views. The initial 29-pixel assertion was one
  pixel too strict for the compact card border.
- GUI-170 (2026-12-09): Recoupling from UML now copies the current UML
  coordinates into the class-card position map. The focused Chromium test
  confirms the cards do not jump back to stale compact positions.
- GUI-170 (2026-12-10): All eight Chromium UML cases and typecheck passed.
  The layout regression checks that both views place cards on the 20-pixel
  drag grid while preserving row spacing and approximate inheritance centering.
  The sandboxed browser run could not bind the local test server. The retry
  with local server access passed. Manual visual acceptance was not performed.
- GUI-170 (2026-12-10): Typecheck and all nine UML cases passed in Chromium
  and WebKit.
  The new browser fixture verifies that an inheritance detour leaves the top
  of a lower class, avoids the intervening subclass, and has room between
  the two tips at the common superclass. Manual visual acceptance was not
  performed.
- GUI-170 (2026-12-10): Diagram options scale UML text from 75% to 200%,
  defaulting to 100%. The browser remembers the choice, and SVG and PNG
  use the rendered font sizes. Chromium and WebKit each passed 18 UML,
  export, localization and offline cases. Typecheck and i18n checks passed.
  The first sandboxed run could not bind the test server. Firefox could not
  open its temporary profile on either attempt. Manual visual acceptance
  was not performed.
- GUI-170 (2026-12-10): Function previews show a localized count of
  additional rows and use the same disclosure behavior as class previews.
  All 11 Chromium UML and diagram export cases passed, including the
  BluePlayFunctions count and keyboard expand/collapse. Typecheck and i18n
  checks passed. Manual visual acceptance was not performed.
- GUI-170 (2026-12-10): Preview disclosure counts use smaller, muted
  regular-weight text and a subtle separator in the diagram and export.
  Typecheck and all 11 Chromium UML and diagram export cases passed.
  Manual visual acceptance was not performed.
- GUI-170 (2026-12-10): Preview overflow counts moved to the chevron
  tooltip. The chevron opens full view by mouse or keyboard. Counts are
  absent from exported diagrams. Typecheck, i18n, and all 11 Chromium UML
  and export cases passed. The first run used an outdated accessible
  description assertion. Manual visual acceptance was not performed.
- GUI-170 (2026-12-10): Class and function card headers are 64 px when
  collapsed and 48 px in preview and full view at 100% zoom. Typecheck
  and all 11 Chromium UML and diagram export cases passed. The sandboxed
  run could not bind the test server. Manual visual acceptance was not
  performed.
- GUI-170 (2026-12-10): Collapsed class and function cards match the
  height of an expanded class with two empty member sections. Chromium
  verifies equal heights for an empty class and stable chevron positions
  across all three views for both card types. Typecheck and nine UML
  cases passed. The first export run failed because the sample parent
  no longer changed height. Both export cases passed after adding a
  second method to that test fixture. Manual visual acceptance was not
  performed.
- GUI-170 (2026-12-10): Function cards retain their collapsed height as a
  minimum when expanded. Chromium verifies equal heights with a single
  function in preview and full view. Typecheck and all 11 Chromium UML
  and export cases passed. Manual visual acceptance was not performed.
- GUI-170 (2026-12-10): Inheritance and realization triangles measure
  20 px in the diagram and export. Routing reserves room for the larger
  markers. Typecheck and all 11 Chromium UML and export cases passed,
  including the inheritance detour with distinct tips. Manual visual
  acceptance was not performed.
- GUI-170 (2026-12-10, BlueK-Feedback #48): Expanded UML cards show
  parameterized constructors above methods and omit parameterless constructors.
  Typecheck and all 11 Chromium UML and diagram export cases passed, including
  a project class, World, all three Image overloads, and Actor without a
  constructor row. The initial sandboxed run could not bind the test server.
  The first Chromium run exposed two assertions relying on the previous member
  text and row count. Both passed after updating the assertions.
  Manual visual acceptance was not performed.
- GUI-170 (2026-12-10): Each UML class or function card can collapse
  independently to its title. Chromium passed 18 focused cases and WebKit
  passed 11 UML and export cases. The export case checks keyboard and pointer
  toggles, retained relationships, and hidden members in the SVG.
  Typecheck and i18n checks passed. The resting controls were visually
  inspected in German with an expanded class and a collapsed function card.
- GUI-170 (2026-12-10): A small chevron points up to collapse a UML card
  and down to expand it. Typecheck and both focused diagram export cases
  passed in Chromium and WebKit.
- GUI-170 (2026-12-10): The unified diagram shows square file cards before
  compilation. A narrow hatched strip marks uncompiled cards. Compilation
  enables individual expansion, and **Collapse all** closes the cards.
  Saving writes a single `cardPositions` map. Diagram zoom adjusts text
  and card dimensions while retaining coordinates and README icon geometry.
  The browser checks cover arrangement, dragging, SVG and PNG export,
  zoom persistence, and one-line BluePlayFunctions titles at 200%.
  All 27 selected Chromium cases passed. In WebKit, 16 cases passed
  initially. The zoom case passed in both browsers after the assertion
  allowed subpixel font-size rounding.
  Manual Chromium review compared 100% and 200% in German.
  Typecheck, project-format, i18n, Runes, and architecture checks passed.
  GUI-76 expects a Space Invaders Demo entry missing from the New Project
  menu on the unchanged base as well.
- GUI-170 (2026-12-10): Collapsed cards are at least 200 × 60 px at
  100% zoom. Function cards have solid borders and show their stereotype
  only when a class card is visible. Chromium and WebKit each passed
  all 11 UML and diagram export cases. The tests cover functions-only
  projects before and after compilation and verify the one-line
  BluePlayFunctions title at 200%. Typecheck and i18n checks passed.
  Mixed and functions-only projects were visually inspected in Chromium.
- GUI-170 (2026-12-10): Clicking anywhere on a diagram card brings it to
  the front. All 11 Chromium UML and export cases passed, including
  stacking checks for attributes, methods, and top-level functions.
  Typecheck passed.
- GUI-170 (2026-12-10): Titles are centered across the full card width
  while chevrons retain their left-edge position. All 11 Chromium UML
  and export cases passed, including a geometry check for the widened card.
- GUI-170 (2026-12-10): Activating a card chevron with the mouse or
  keyboard raises the card using the same layering as its title. Typecheck
  passed. The first Chromium run passed 10 of 11 UML and export cases.
  The BluePlay case and the card stacking check passed on rerun after the
  BluePlay test collapsed the foreground card before clicking behind it.
- GUI-170 (2026-12-10): The chevron moved to the left edge of the card
  header. Full-card hatching uses thinner, lighter stripes in the diagram
  and export. The first Chromium run exposed a fixture where a wide card
  covered a neighbouring chevron. With the fixture cards spaced apart,
  all four targeted Chromium cases passed. Visual acceptance is pending.
- GUI-170 (2026-12-10): The right-side chevron stays in place when a card
  widens. Hatched cards use a solid backdrop behind the title in the diagram
  and export. All 11 Chromium UML and diagram export cases passed, including
  checks for the unchanged chevron bounds and solid title background.
  Typecheck passed. Visual acceptance is pending.
- GUI-170 (2026-12-11): Direct inheritance arrows detour when their final
  segment is too short for the arrowhead and its clearance. Chromium checks
  the switch from a vertical arrow to a detour after moving a subclass one
  grid step closer. Typecheck and all 13 Chromium UML and export cases
  passed. Visual acceptance is pending.
- GUI-170 (2026-12-11): UML links with unobstructed approaches align
  vertically or horizontally when card centers differ by at most half a
  grid step on the alignment axis. The Chromium auto-layout case verifies
  a vertical inheritance arrow between differently sized cards on the grid.
  Typecheck and all 12 Chromium UML and export cases passed. Visual
  acceptance is pending.
- GUI-170 (2026-12-11): UML string defaults show up to five characters in
  full. Longer strings show their first five characters followed by `…`
  inside quotation marks. The focused Chromium UML case passed at
  both five and six characters. Visual acceptance is pending.
- GUI-170 (2026-12-11): Expanded UML signatures show short default
  expressions in full and abbreviate expressions over 24 characters or
  spanning several lines with an ellipsis. Chromium checks numeric and string
  defaults, a long string, and an attribute without its initializer.
  Kotlite build, typecheck, and all 12 Chromium UML and export cases passed.
  The cached Gradle build required copying the webpack output to the public
  bundle and regenerating BluePlay metadata. Visual acceptance is pending.
- GUI-170 (2026-12-11): Expanded UML signatures previously marked parameters with
  defaults using `= …` for constructors, methods, and top-level functions.
  Property initializers stay hidden. Typecheck and all 12 Chromium UML and
  export cases passed. This supersedes the expression display tested earlier
  that day. Its Kotlite build and BluePlay API smoke test passed, while the
  runtime-state smoke test stopped at an existing file classification
  expectation for `classNameFrom`, reproduced with the previous bundle.
  Visual acceptance is pending.
- GUI-170 (2026-12-11): Hovering a UML class or function title uses a subtle
  inset outline and preserves the compilation hatching. All 11 Chromium UML
  and export cases and both focused WebKit cases passed. Visual acceptance
  is pending.
- GUI-170 (2026-12-11, BlueK-Feedback #48): When compilation is required,
  preview and full UML class and function cards hatch only the header in the
  diagram and its export. Collapsed cards retain full-card hatching. Typecheck
  and all 11 Chromium UML and export cases passed. The sandboxed browser run
  could not bind the local test port and was rerun with approval. Visual
  acceptance is pending.
- GUI-170 (2026-12-10): Diagonal hatching covered the entire card when
  compilation is required, including expanded members and diagram exports.
  All 11 Chromium UML and diagram export cases passed. Tests check the card
  background after source edits and successful compilation, and compare SVG
  hatch and card bounds. Typecheck passed. Visual acceptance is pending.
- GUI-170 (2026-12-10): One chevron per card cycles through collapsed,
  preview, and full view. Chromium passed all 11 UML and diagram export
  cases after the initial run exposed a wrapped library title at 200%
  zoom and a routing assertion that expected preview dimensions.
  Coverage includes independent card views, keyboard activation, and
  collapsing cards without moving them. Typecheck, i18n, and Runes
  checks passed. Visual acceptance of the new chevrons is pending.
- GUI-170 (2026-12-10): Preview cards retain their width when opened.
  Full view can widen expanded cards. Each card uses one background
  across its title and member sections. An 8-pixel hatched strip and an
  accessible description mark cards that require compilation. All 11
  focused WebKit cases passed. In Chromium, the 10 other cases passed,
  and the compile-marker case passed on rerun with the updated accessible
  description assertion. Typecheck and i18n passed. The uncompiled and
  expanded appearances were visually inspected in Chromium.
- The Kotlite and Svelte builds, typecheck, i18n, Svelte Runes, and all 47
  interface cases passed. The affected Debugger and BluePlay GUI checks passed
  in Chromium (19/19). The runtime-state smoke stops at an obsolete
  file-classification expectation that also disagrees with the checked-in base
  bundle. With that expectation updated for diagnosis, the same native
  scheduler assertion failed with both bundles. The workspace smoke cannot
  resolve the Vite virtual project-templates module in its standalone bundler.

- GUI-170 (2026-12-09): UML hides private properties, methods, and top-level
  functions by default, including associations derived from private properties.
  The diagram menu toggles visibility without recompiling. A page reload
  restores the default. Chromium and WebKit each passed all seven UML cases.
  Typecheck and i18n checks passed. Visual acceptance is pending.

- GUI-170 (2026-12-09): Routed UML inheritance and realization arrows reserve
  14 pixels on the final approach to the superclass or interface so the line
  meets the triangle at its base. The obstacle regression reproduced the
  original 10-pixel approach before the fix. Chromium and WebKit each passed
  all seven UML tests and the diagram export test. Typecheck passed. Visual
  acceptance of the Firefly template is pending.

- GUI-170 (2026-12-09): Full view no longer caps compartments at seven rows.
  The BluePlay browser regression confirms that all ten Actor methods fit
  without vertical scrolling. The obstacle regression checks the increased
  18-pixel final approach for bent inheritance arrows. Chromium and WebKit
  each passed all seven UML cases and the export case. Typecheck passed.
  Visual acceptance of the new arrow spacing is pending.

- GUI-170 (2026-12-09): Automatic layout uses 52-pixel horizontal gaps and
  48-pixel gaps between rows. Browser geometry checks verify centered single
  subclasses below wider superclasses and sibling groups centered without
  overlap in both views. The 18-pixel final approach now also applies to
  bent inheritance arrows in Class cards. Chromium and WebKit each passed
  the nine layout and export cases and the three focused cases on the final
  changes. An initial WebKit run missed the BluePlay view switch. The test
  now waits for the imported project before switching views. Firefox could
  not launch with its temporary profile. Typecheck passed.

### Desktop zoom — 2026-12-08

- GUI-169: Cmd/Ctrl plus and minus zoom the current IDE window. Cmd/Ctrl + 0
  resets it to 100%. The desktop lifecycle helper passed for the startup and
  new-window options and the required webview permission. Typecheck passed.
  The native macOS dev build launched and Thomas confirmed the shortcuts.
  Native Windows keyboard verification is pending.

### Standard image filenames — 2026-12-08

- Before the rename, Chromium and WebKit found three clipped labels:
  `backpacker_female.png`, `backpacker_male.png`, and `mushroom_poisonous.png`.
  After the rename to `hiker_female.png`, `hiker_male.png`, and `toadstool.png`,
  both browsers confirmed that all 34 labels fit their tiles (GUI-69).
- The subsequent rename from `toadstool.png` to `mushroom_toxic.png` clipped
  the new label in both browsers. After widening the label area on standard
  image tiles, all 34 labels fit again in Chromium and WebKit (GUI-69).
- Firefox could not start with its temporary profile. BlueJ export and
  publication media policy checks passed. User acceptance is pending.

### Refined BluePlay standard images — 2026-12-03

- Chromium loaded all eleven revised sprites at their existing native sizes
  in the Images dialog (GUI-69). The publication media policy and BlueJ export
  checks passed. User acceptance is pending.
- The updated `energy.png` also loaded in Chromium at 26 × 26 pixels. The
  publication media policy and BlueJ export checks passed again.
- Chromium displayed the new `flower.png` standard image at 64 × 64 pixels.
  The publication media policy and BlueJ export checks passed.
- Chromium displayed both mushroom standard images at 64 × 64 pixels.
  The publication media policy and BlueJ export checks passed.
- Chromium displayed `firefly.png` and `spark.png` at 64 × 64 pixels.
  The publication media policy and BlueJ export checks passed.

### BluePlay dog sprites — 2026-12-03

- After removal of `dog_angry.png`, Chromium confirmed that `dog.png` still
  appears and the variant is absent from the Images dialog (GUI-69). The
  publication media policy and BlueJ export checks passed.
- Chromium displayed both `dog.png` and `dog_angry.png` at their decoded
  64 × 64 size in the BluePlay Images dialog (GUI-69). The BluePlay runtime
  smoke and publication media policy checks passed. User acceptance is pending.
- After the stronger snarl and horizontal flip, Chromium confirmed that the
  Images dialog loaded the revised PNG. The publication media policy check passed again.
- Chromium confirmed that the Images dialog loaded the final sprite with a
  short, fuller upright tail and raised hackles. The publication media policy
  check passed. All 30 standard images have a repository source image or a 1024-pixel
  redraw. The redraws were visually checked together and verified for
  transparency and complete coverage.

### Local macOS launch — 2026-11-25

- The initial local build crashed at startup because the updater plugin had
  no configuration. Registration now requires an updater configuration.
- Rebuilt with `npm run desktop:mac-app` and verified that the new bundle
  launched and its process stayed running. The desktop lifecycle smoke test passed.

### Project printing — 2026-11-25

- GUI-167 passed in Chromium and WebKit with README selection. It covers
  README-first defaults, exclusion, drag reordering, and the resulting print order.
  After grouping by file kind, both browsers passed with an alphabetically earlier
  top-level functions file following the class files.

- GUI-167 passed in Chromium and WebKit after adding the print shortcut. It
  opens the preview from a focused Kotlin editor and closes it with Escape.

- GUI-167 passed in Chromium and WebKit. It covers unsaved source, formatted
  README, Kotlin highlighting, media, selection, drag and arrow ordering,
  and print styles. After the diagram option was removed, both browsers passed
  the updated check for toggling line numbers in the preview and hiding them
  in print. Chromium also generated a PDF.
- The first browser run failed on a test locator. Firefox could not launch
  its temporary profile on either attempt. Typecheck, locale parity, Svelte
  Runes and the frontend build passed. Native desktop and physical printing
  remain unverified.

### Class card touch dragging — 2026-11-21

- GUI-75 passed with emulated touch on a phone-sized Chromium viewport.
  The first test attempt started on the clipped side of the card and passed
  after the gesture was moved onto the visible portion.
- GUI-75 and GUI-102 passed with mouse input in Chromium and WebKit.
  Firefox failed to launch because it could not find its temporary profile.
- Svelte typecheck passed. Touch on physical iPhones and iPads remains unverified.

### In-app desktop updates — 2026-11-20

- DESK-01: The BlueK menu starts an update check in the focused window.
  Confirming an update downloads and verifies it before project windows close.
  Each window uses the existing save prompt, and cancelling a prompt stops
  installation. `test:desktop-lifecycle` passed for the menu listener,
  update and cancellation calls, and platform-specific manifest generation.
- The macOS `cargo check`, Svelte typecheck and localization checks passed.
  A local macOS debug build with a disposable key generated the updater
  archive and signature. The signature's trusted comment contained the app
  version. The release workflow YAML parsed successfully.
- Native installation, the multi-window save and cancellation flow, and the
  Windows MSI and NSIS upgrades still need end-to-end verification. No public
  release was started. The production updater signing values are absent from
  GitHub Actions.

### Desktop feedback issues 42 and 43 — 2026-11-20

- GUI-166 passed in Chromium and WebKit. A focused BluePlay world leaves
  Cmd+Q uncancelled before and during simulation and still consumes a plain
  game key. The native macOS quit action still needs desktop verification.
- `test:desktop-lifecycle` passed. Mocked feedback config and submission calls
  used the public API for both packaged Tauri URLs and the proxy for HTTP
  localhost. A local feedback-service check passed for desktop CORS preflight
  and config requests, including rejection of an unrelated origin. Live desktop
  delivery awaits the production allowlist update and end-to-end verification.
- The packaged macOS app reported unavailable feedback before submission and a
  connection error after submission. Read-only production probes returned 403
  for both the config request and POST preflight with `tauri://localhost` or
  `http://tauri.localhost`. The web origin and `null` received 200 and 204.
- `typecheck` passed with zero errors and warnings. The wider browser selection
  passed 8/8 in Chromium and 7/8 in WebKit. The WebKit pasted-image Backspace
  test retained the image. Firefox could not start because it could not find
  its profile directory. The workspace helper was blocked by an unresolved
  Vite virtual module. No live feedback report was sent.

### Method-result object names — 2026-11-19

- The method-result Get action uses the numbered object-bench suggestion.
  GUI-159 covers `zieheKarte()` suggesting `karte1`, followed by a Codepad
  result suggesting `karte2`. The first browser run failed because the test
  fixture put both classes in one file. With separate files, Chromium passed
  GUI-02, GUI-142, GUI-159 and GUI-161 (6/6). The sandbox initially blocked
  the local test server. `typecheck` passed with zero errors or warnings.

### Feedback issue 37 — 2026-11-17

- CLOUD-10/11 and GUI-165: the six new German/English cases in
  `tests/gui/issue-37.spec.ts` passed in Chromium and WebKit (6/6 each).
  They cover singular sign-in password visibility, plural registration wording,
  named account copies, cancellation/failure preservation, updating the new
  copy with its revision, definite-source-error feedback suppression, retained
  reporting context for unknown calls, and the main()/execution-view wording.
- `build:kotlite`, `typecheck` (zero errors/warnings), `test:i18n`,
  `test:svelte-runes`, `test:codepad-flow`, `test:argument-diagnostics` and
  `smoke-kotlite-browser.mjs` passed. Interpreter/helper checks include duplicate
  parameters, rejected duplicate bindings retaining their original value and
  unsupported syntax retaining feedback. Svelte MCP review found no remaining
  issues in the changed components/controller.
- The broader Chromium selection passed 15/19. The English CLOUD-10
  registration case failed once, then both languages passed in isolation;
  English also passed on unchanged HEAD. GUI-130 reload/recovery, the GUI-130/139
  offline language case and NAV-05 account download failed identically on
  unchanged HEAD in a separate temporary checkout: the first two lose their
  project after reload (disabled Compile/Save); NAV-05 times out waiting for a
  download. They were repaired in the follow-up below. This is not a full
  regression pass.
- Agent inspected the German copy form with a simulated save failure. Human
  visual acceptance remains pending. No feedback report was sent.

### Browser reload and regression-test repairs — 2026-11-17

- Browser recovery now retains imported and explicitly saved projects, so
  reloading the hosted or offline IDE keeps the open project. The desktop's
  modified-work recovery policy remains separate. Lock probing/cleanup waits
  for release to finish before attempting another acquisition.
- The Chromium selection passed 18/19; after correcting NAV-05's refresh wait,
  its isolated rerun passed (1/1), giving passing results for all 19 cases.
  This covers the three previously failing cases,
  independent/copied tabs, fresh-tab recovery, legacy migration, empty projects,
  storage errors, native unload-warning state, reload after project download
  and a full Chromium restart. NAV-05 now finds the current BlueK-file download
  label and waits for account refresh before measuring the rename row.
- WebKit passed 24/24: the 18 affected hosted/offline/draft/navigation cases
  plus all six German/English issue-37 cases. The full process-restart fixture
  uses Chromium and was verified in the Chromium selection only.
- `test:project-drafts`, `test:desktop-lifecycle` and `typecheck` (zero errors
  and warnings) passed. The draft helper had referenced removed list/delete
  APIs; it now exercises the current recovery/ownership contract. Its initial
  cleanup failure exposed incomplete lock-release sequencing, now corrected.
- Initial browser repair runs exposed additional stale download labels,
  storage-warning wording, empty-draft assumptions and the account-refresh
  timing race; those checks were corrected without removing their behavior
  assertions. User confirmation is pending.

### Issue 37 follow-up: source access and definite errors — 2026-11-17

- GUI-165 now exercises missing operands/initializers/closing tokens, `val`
  reassignment and missing returns in addition to typed mismatches and student
  exceptions. `test:codepad-flow` covers the wider parser/analyzer categories
  and verifies that unsupported syntax (including unsigned literals) retains
  feedback. Its initial failures exposed lost assignment classification during
  parser fallback and a missing closing-block classification; both are fixed.
- CLOUD-10 uses singular password visibility for both sign-in and registration;
  password-change wording was subsequently made singular as well. CLOUD-11 displays
  overwrite and new-copy actions in the same two-line choice-button style.
  EXP-17 explains that source remains accessible through browser developer
  tools even with the player action buttons disabled.
- Chromium passed 15/15 (German/English account cases, GUI-165 and EXP-17 at
  desktop/mobile widths and shared-link/HTML options); WebKit passed 8/8 account
  and GUI-165 cases. `build:kotlite`, `typecheck` (zero errors/warnings), i18n,
  codepad flow and program export passed. The export test confirms hidden
  buttons do not remove project sources. The first export-test attempt was
  blocked by the sandbox's browser-launch restriction; the approved rerun passed.
- Kotlin control-flow (71 cases plus project-format boundary) and flow-state
  (120 cases) regressions passed with the rebuilt bundle. Svelte MCP reviews
  found no issues in the changed account components. Human visual acceptance
  of the new wording and button remains pending. The agent inspected the German
  ready-state overwrite/copy choices; the preview rerun passed (1/1).

### Issue 37 dialog polish — 2026-11-17

- The Open source tabs distribute their current buttons equally across the
  full row. The account-copy name input uses a contained, rounded focus border
  rather than a clipped native outline. The source-access note accompanies the
  download/Open-in-BlueK options and reuses the
  existing warning triangle and its styling. Password visibility uses singular
  wording in sign-in, registration and password-change dialogs in both locales.
- Chromium passed 17/17 affected account, feedback, program-option and Open
  cases. WebKit passed 8/8 account/feedback cases and 6/6 German/English program
  layout cases at 1440/800/390 px. Typecheck (zero errors and
  warnings), i18n and Svelte MCP reviews passed. A separate WebKit visual check
  measured the three German Open tabs at equal widths (subpixel rounding only)
  and confirmed autofocus plus the complete copy-name border. Human visual
  acceptance remains pending.

### Issue 37 persistent choices and inline warnings — 2026-11-17

- CLOUD-11 also offers a named copy without an account association. Browser
  reload retains the project name but drops this association; the GUI test now
  reloads a saved project and saves another named copy, checking the POST and
  resulting local name. Account identity is never inferred from a name.
- EXP-17 places permanent warning text and the existing warning triangle inline
  beside each of the download/Open-in-BlueK options. No hover, focus or click is
  required. BluePlay uses a normal fieldset with a separate flex container for
  its controls, avoiding WebKit's interrupted legend border.
- Chromium and WebKit each passed 11/11 affected CLOUD-11, GUI-165 and EXP-17
  cases (both locales, program layout at 1440/800/390 px). Typecheck found zero
  errors or warnings; i18n, Runes and Svelte MCP reviews passed. Agent visual
  inspection confirmed inline warnings and the complete BluePlay border in
  Chromium and WebKit. Added inline-position assertions passed in all six layout
  cases in each browser. Human acceptance remains pending.

### Issue 37 single shared source warning — 2026-11-17

- Follow-up: the shared note uses a shorter sentence referring to both options
  and a subtle vertical separator. Six Chromium layout cases passed at
  1440/800/390 px in both languages; i18n passed. Agent inspected desktop and
  mobile screenshots; user visual acceptance remains pending.
- EXP-17 now shows one permanent warning beside the two stacked source-access
  options together, including on narrow screens. GUI-165 checks that the text
  appears exactly once. Initial desktop geometry checks failed in four cases
  because an older grid rule forced the note onto a separate row; that rule is
  overridden for this layout.
- Final Chromium and WebKit runs each passed 8/8 affected GUI-165 and EXP-17
  cases in German/English at 1440/800/390 px. Typecheck and Svelte MCP review
  passed. Agent inspected desktop/mobile screenshots; human acceptance pending.

### Project examples — 2026-11-11

- GUI-01 now covers the empty project, BluePlay template and small BluePlay
  example with no section headings; the BlueK/Space Invaders demos were removed.
  The two demo payloads now live under test fixtures and are no longer included
  in hosted or offline assets. Test expectations and the user guide were
  updated. No tests have been run; visual acceptance remains pending.

2026-11-12: BluePlay template descriptions in English and German now identify
the built-in library. No tests or browser checks have been run.

2026-11-12: BluePlay example descriptions in English and German now call out the
running dog. The example uses a `Dog` actor with standard `dog.png`, without a
project image resource. Runtime/browser test expectations were updated; no
tests or browser checks have been run.

### Admin account passwords — 2026-11-06

- ADMIN-04: Admins can set a 10–128 character password for a non-admin account.
  Server hashing, admin-only access, admin-account protection, session revocation
  and audit redaction passed in `npm run test:share-server`. ADMIN-01/02 and the
  password form passed in Chromium and WebKit (2/2 each). Typecheck, Svelte
  diagnostics and i18n passed with zero diagnostics. Password material is
  excluded from audit data.
- Visual acceptance of the password form in the live admin window remains
  pending.

2026-11-02: Issue 35 showed the app extending below the visible iPad Safari
viewport. The root now uses the dynamic viewport height where supported, with
`100vh` as a fallback. No browser verification has been run; iPad visual
acceptance is pending.

2026-11-02: Actor.image now has non-null type `Image` and each actor starts
with an independent generated placeholder image. The Kotlin bundle was rebuilt;
the API description is now translated in English and German to match that
behavior. API checks and browser verification have not been run. Visual
acceptance is pending.

2026-11-01: Object-on-bench suggestions now use lowercase unique numbered
names. Cmd/Ctrl+K is captured before CodeMirror/Vim handles the key event, and
editor focus is restored after compilation when the shortcut came from it.
The method-result Inspect/Get actions now keep that dialog open; GUI-161 checks
that the inspector remains accessible above it, keeps the colon without
inventing a reference name for the returned object, and that Get still completes.
`typecheck` passed; GUI-159, GUI-160 and GUI-161 passed in Chromium (3/3). The first
GUI-160 run exposed the focus loss and failed before the fix. `test:workspace`
failed later in its existing class-rename fixture, which expected
`RenamedTest.kt` without running syntax classification; the object-name
assertions earlier in that run passed. Visual user acceptance is pending.

2026-10-27: `build:kotlite`, `typecheck`, `test:runtime-state`,
`test:control-flow` and `test:ui` passed for the project-file diagnostic and
compiled top-level function discovery. The runtime test covers a file whose
stored kind is class but whose source contains main. Browser and visual
acceptance for this change have not been performed. A subsequent `build:kotlite`
and `test:runtime-state` passed for the syntax-only classifier (including
comments, mixed declarations, empty and incomplete source). Chromium passed
both file-classification and functions-file context-menu rename tests, and six
file-deletion cases passed. GUI-08/10
initially failed when an unclassified class was edited immediately after load;
after correction it passed on rerun in Chromium. The
localization suite had two passes and one failure: its expected project-replace
confirmation text differs from the current catalog. Class rename support was
subsequently implemented through Kotlite-resolved references, including
compile/focus-loss/close prompting for source edits and automatic naming when a
functions file becomes a class file. `build:kotlite`, `build:svelte` and
`typecheck` pass for that implementation; browser and visual acceptance have
not been performed.

2026-10-27: BluePlay layout on renaming Main was checked in Chromium with
initially unpositioned cards, renaming in both directions, stored positions
for independent cards, and draft reload; all positions stayed fixed.
`test:workspace`, `test:project-drafts`, `test:project-format` and `typecheck`
passed. Visual user acceptance is pending.

2026-10-27: Chromium passed the attached-test position check: legacy stored
positions are ignored, drafts omit an attached card's position, and deleting
its target saves the displayed position for the now-independent test across
reload. The focused file-deletion and file-classification suites passed 10/10;
`test:project-format`, `test:workspace`, `test:project-drafts` and `typecheck`
also passed. Visual user acceptance is pending.

2026-10-27: Chromium passed the class-card rename regression: constructor
references update once, and changing focus or compiling afterward does not
repeat the confirmation. The complete `tests/gui/file-classification.spec.ts`
suite passed 4/4; `typecheck` passed. Visual user acceptance is pending.

## Coverage register

GUI-74 and GUI-80 each have two historical meanings, also in test titles.
Keep those IDs stable and cite the description. Missing numbers are not new IDs
available for reuse. “Recorded” refers to the prior evidence, not this docs edit.
Unless explicitly stated, visual user acceptance remains pending.

### Global project file drop — 2026-11-01

- GUI-158 covers importing a supported project file from anywhere in the app,
  preserving the active project after an invalid import or declined replacement,
  and allowing replacement after confirmation. GUI-158 passed in Chromium.
  NAV-05 verifies the separate global-drop tip in English and German and passed
  in Chromium (2/2); its initial run failed because a locator matched both
  paragraphs, then passed after narrowing the locator. The redundant intro
  sentence was later removed; NAV-05 passed again in Chromium (2/2).
  `test:i18n` passed (971 messages); `typecheck` passed with zero errors and
  warnings after the sandbox initially blocked its temporary Vite config write.
  Visual acceptance of the hint is pending.

Before publishing the debugger, compare BluePlay project performance with the
pre-debugger baseline. Measured locally on 2026-10-21; see the recorded result
below. No universal performance guarantee is implied.

| ID | Behavior | Recorded evidence / remaining acceptance |
| --- | --- | --- |
| GUI-01 | Empty project, BluePlay template and small BluePlay example, without section headings. A newly created empty project shows the README card. | Empty-project case passed in Chromium and WebKit, 2026-11-26. |
| GUI-02 | Parameterless creation still asks for an object name | Recorded automated pass |
| GUI-03 | Inspector computed property values | Recorded browser pass; user confirmation recorded |
| GUI-04 | Inspector getter refresh after property/codepad changes | Recorded browser pass |
| GUI-05 | Codepad Enter/history/focus after output; command recall survives compilation, source edits and runtime reset; explicit Clear history clears recall | Four cases passed in Chromium and WebKit (8/8), 2026-10-25; built-in-browser German compile/Arrow Up/Down/re-execution verified; user acceptance pending |
| GUI-06 | Terminal splitter geometry, icons and full height | Recorded browser pass |
| GUI-07 | Codepad result handles for primitives, Strings and objects | Recorded browser pass |
| GUI-08 | Editor initial focus, rename and shared close control | Recorded browser pass |
| GUI-09 | Bench/codepad splitter does not jump on initial drag | Recorded browser pass; user confirmation recorded |
| GUI-10 | Class/file rename, including temporarily empty source and a blocked filename collision followed by a later successful rename | Recorded browser pass; collision recovery added 2026-10-27, browser acceptance pending |
| GUI-162 | App height follows the visible iPad Safari viewport as browser chrome changes | Issue 35 screenshot identified the fixed `100vh` root height; dynamic viewport sizing added 2026-11-02. Browser verification not run; iPad visual acceptance pending |
| GUI-163 | Every Actor starts with an independent generated placeholder image and exposes `image: Image` | Kotlin bundle rebuilt 2026-11-02; API checks and browser verification not run. Visual acceptance pending |
| GUI-11 | Codepad compile-on-demand in empty/class projects | Recorded browser pass |
| GUI-12 | Terminal input echo between surrounding output | Recorded browser pass |
| GUI-13 | Clear/form-feed and later output in split terminal | Recorded browser pass |
| GUI-14 | Streaming output during execution and responsive Reset | Recorded runtime/browser pass; `test:ui` |
| GUI-15 | Active input styling without redundant terminal controls | Recorded browser pass |
| GUI-16 | Removed Files action; replacement tracked by GUI-79 | Retired; absence covered by GUI-79 |
| GUI-17 | Template layout, Escape cancellation and initial focus | Recorded browser pass |
| GUI-18 | Compact primitive inspectors; stable columns and truncated values | Recorded browser pass |
| GUI-19 | Compact codepad history spacing | Recorded browser pass |
| GUI-20 | Single-line result truncation with full-value tooltip | Recorded browser pass |
| GUI-21 | Shared object aliases and inspector reference names | Recorded browser pass |
| GUI-22 | New/Open/Save/Share project actions; Open accepts JSON and BlueJ ZIP/folder; Save includes BlueJ export | Chromium passed, 2026-10-22 |
| GUI-23 | Saving an unnamed project with no source files prompts for a name from the Save dialog and keyboard shortcut. The prompt rejects whitespace, supports cancellation, and saves a project file that reopens with its name and no source files. | Chromium and WebKit passed, 2026-11-26. Native desktop save dialog not manually exercised. |
| RT-01 | Identity, setters/getters, main/reset/input and stale replies | Existing runtime-state integration coverage; no new run claimed |
| GUI-24 | Invalid project statements prevent initializer/codepad effects | Recorded browser pass |
| GUI-25 | No automatic completion; four-space manual indentation | Recorded browser pass |
| GUI-26 | Kotlin formatting with bundled WASM and keyboard shortcuts; Cmd/Ctrl+I targets the active editor when focus is outside the text | WebKit regression 3/3 (2026-10-27); real Safari menu behavior has not been manually verified. |
| GUI-27 | Editor accessible dialog/group names and window actions | Recorded browser pass |
| GUI-28 | Editor drag/resize while codepad remains usable | Recorded browser pass |
| GUI-29 | Consistent editor/terminal window styling and spacing | Recorded browser pass |
| GUI-30 | Modeless editor/terminal activation order | Recorded browser pass |
| GUI-31 | Subsequent files open as tabs in the first editor | Recorded browser pass |
| GUI-32 | Shared window buttons, resize zones and minimum sizes | Recorded browser pass |
| GUI-33 | Split/recombine editor tabs, selection and close behavior | Recorded browser pass |
| GUI-34 | Dismiss/retry formatting errors without package noise; compiling clears an earlier formatter error | Chromium regression passes 2/2 (2026-10-26), including correction followed by compile. |
| GUI-36 | Terminal splitter stays centered and resizes both panes | Recorded browser pass |
| GUI-37 | Terminal splitter sits below active editors | Recorded browser pass |
| GUI-38 | Default editor font size is 16 px | Recorded browser pass |
| GUI-39 | Font setting 10–30 px updates text and line numbers; inserted lines at the start remain aligned with their numbers | 2026-11-10: Repeated insertion at the start of a functions file passed in Chromium at the default font and in Chromium and WebKit at 30 px. The reported intermittent missing first number was not reproduced; user confirmation remains pending. A trial removal of manual gutter height adjustment failed the existing WebKit font-size alignment test and was reverted. |
| GUI-40 | Settings/New File modal ordering and functions-file option | Recorded browser pass |
| GUI-41 | Project-transfer dialogs above ordinary windows | Recorded browser pass |
| GUI-42 | Escape without Vim; Vim Escape and Shift+Escape behavior | Recorded browser pass |
| GUI-43 | Retired `/load/` code path does not load a project; later templates still work | Chromium passed, 2026-11-17 |
| GUI-44 | Open loads a shared project code, including legacy three-word codes | Chromium passed, 2026-10-22 |
| GUI-50 | Full-content `#bluek`/`#run` links are ignored in production builds | Chromium/WebKit production smoke passed at root and `/BlueK/`, 2026-11-17 |
| GUI-45 | Reload own draft; fresh tab does not select another draft | Recorded browser pass |
| GUI-46 | Method-result label/value/actions do not overlap | Build passed; dedicated GUI/visual check pending |
| GUI-47 | Parameterless calls and activity state | Recorded browser pass |
| GUI-48 | Private-property styling and read-only private-set controls | Recorded inspector checks; current private-row visual/CSS acceptance pending |
| GUI-49 | Long method menu signatures stay on one line | Recorded browser pass |
| GUI-35 | Short-link display, copy, expiry and loading roundtrip | Recorded browser pass |
| API-01 | Additive legacy migration, permanent identifier reservations, account/session ownership, immutable publications (7 days anonymous, 30 days signed-in), UTF-8 limits, media policy, blocks and retention; content reporting deferred | Real temporary-SQLite API test passed for anonymous/account project and program deadlines, 2026-10-25; migration/deployment completed, production load/capacity measurement not recorded |
| ADMIN-03 | Account count and stored project payload totals; per-account private/shared/combined storage and sorting by each measure; account list remains usable if the summary endpoint is unavailable | Implemented 2026-10-31; API/GUI checks and visual acceptance pending |
| ADMIN-04 | Admin sets a non-admin account password; length validation, admin-only authorization, admin protection, session revocation and audit redaction | API and Chromium/WebKit passed 2026-11-06; visual acceptance pending |
| HANDOFF-01–14 | Main/beta static app imports editorial inf-schule JSON using one central script and plain chapter links; exact opener/origin, normal runtime/drafts, cancellation, pending edits, local origins, popup fallback and keyboard retry | Chromium 14/14 and WebKit 14/14 passed, 2026-10-24; includes dev.inf-schule.de and domain lookalikes. User confirmed the published chapter handoff to main was tested, 2026-10-26. |
| CLOUD-01 | Own/counterfeit media rejected by project and program publication UI; local JSON retains every resource | Chromium passed; all 42 actual standards independently checked by client/server helper, 2026-10-22 |
| CLOUD-02 | Delayed public loads cannot replace edits made while pending; draft survives reload | Chromium passed, 2026-10-22 |
| CLOUD-03 | German/English account advice, password-manager fields, failed-save backup advice and mobile layout | Chromium passed, 2026-10-22; agent inspected German mobile screenshot; user acceptance pending |
| CLOUD-04 | Malformed successful API receipt does not claim a private save succeeded | Chromium passed, 2026-10-22 |
| CLOUD-05 | Private account save requires a non-empty project name | Chromium passed, 2026-10-23 |
| CLOUD-09 | Change username with the current password; normalize case, reject taken names, preserve account ID/session/projects | Chromium and temporary-SQLite API checks passed, 2026-10-23 |
| CLOUD-10 | Account creation and password change require matching passwords; password visibility is a separate eye button outside the inputs, singular in sign-in, registration and password-change dialogs; registration requires separate unique-password/security and account-loss acknowledgments; registration-only username hints show unmet criteria; active account mode is clear | Chromium passed in German and English, 2026-10-23; singular sign-in and registration wording passed in Chromium/WebKit, 2026-11-17; visual acceptance pending |
| CLOUD-11 | Account save shows the project name and save/overwrite action; a named new copy is available with or without an account association and becomes the active save target; cancellation/failure preserves the original; success closes the dialog and shows a transient notice | Chromium passed, 2026-10-23; named-copy flow including reload passed in Chromium/WebKit in German/English, 2026-11-17 |
| CLOUD-12 | Delete an account with current-password confirmation; remove its private projects and sessions while existing public copies remain until expiry | Temporary-SQLite API and German/English Chromium checks passed, 2026-10-23 |
| GUI-156 | Local save options require a non-empty name for an unnamed project | Chromium passed, including blank-name rejection and JSON download, 2026-10-23 |
| GUI-157 | Half-maximized editor fills the class-diagram canvas with matching frame styling, follows its vertical splitter, temporarily tabs every open editor and stays above other workspace layers; leaving restores the prior individual/grouped layout. Split-view arrows hide the opposite pane, single-pane arrows restore the split, and bench status/actions follow visibility and narrow widths | Built-in-browser German interaction and screenshot review passed, 2026-10-25: exact canvas bounds, tab switching, grouped/individual restoration, close/ungroup/full-maximize paths, splitters, mirrored single-pane views and narrow status actions. Four focused cases pass in Chromium and WebKit; user visual acceptance pending. |
| GUI-158 | With the terminal active, Cmd/Ctrl+A selects its transcript and Cmd/Ctrl+C copies it without editor text | Built-in browser verified on 2026-10-30: selection and clipboard contained only `TERMINAL_ONLY_MARKER`, with the editor open and its distinct marker excluded. |
| GUI-159 | Objects returned to the object bench suggest lowercase unique numbered names | Controller assertions passed before unrelated later failure; Chromium passed (2026-11-01); visual acceptance pending |
| GUI-160 | Editor focus and Vim mode survive the first key after Cmd/Ctrl+K compilation | Chromium passed; first run exposed focus loss, fixed and rerun passed (2026-11-01); visual acceptance pending |
| GUI-161 | Method-result Inspect/Get actions preserve the result dialog; the inspector stays accessible above it and keeps the colon without a synthetic name | Chromium English/German passed (2026-11-01); visual acceptance pending |
| GUI-164 | Cmd+Period on macOS and Ctrl+Space elsewhere open Kotlin suggestions at the caret. Member and constructor contexts use the current source, with prefix filtering, inherited BluePlay members, overloads, parameter insertion and unresolved feedback. Unqualified suggestions include accessible class members and inherited members, or top-level functions and properties from the current file, with an empty or partial prefix. Rows show signatures without `: Unit` or category labels. Inherited members show their origin as a light-gray inline detail. Escape dismisses the list first. Long lists scroll to the last entry. | 2026-11-10: Kotlite build and typecheck passed. Chromium passed the new implicit completion case with empty and partial prefixes, inherited members, a private property, method insertion and top-level properties and functions. The eight existing completion cases passed in the earlier run. The initial new test failed because another file contained an unresolved name; it passed after its fixture was corrected. User confirmation of the new behavior is pending. 2026-11-06: Chromium passed both platform bindings, signatures, inherited BluePlay details, current edits, Escape, insertion, scrolling, constructors and overloads. The user confirmed the floating-list behavior in Safari. |
| GUI-165 | Codepad omits report shortcuts for interpreter-confirmed source errors; possible Kotlin gaps retain the shortcut and input/error context | Bundle/helper checks and German/English Chromium/WebKit cases passed, 2026-11-17 |
| NAV-01 | Four project actions, separated account/view controls, grouped Save choices, separate Share and stable sidebar in English/German; Restore is the rightmost Open tab | Chromium passed at desktop and 390 px Save width; agent inspected German screenshots, 2026-10-22; human acceptance pending |
| NAV-02 | Sign-in from Save returns without uploading; explicit save/update remains in Save and account settings remain separate | Chromium passed, 2026-10-22 |
| NAV-03 | Open lists account projects for opening only; project management in Account owns rename/delete; canceling sign-in retains the selected source | Chromium passed, 2026-10-23 |
| NAV-05 | Save reuses the toolbar project name; account project management provides open, rename, delete, individual JSON and all-project ZIP downloads | Chromium passed, 2026-10-23 |
| RT-02 | Validate all files before initializer side effects | Recorded runtime pass; `test:runtime-state` |
| RT-03 | One class or top-level declarations per file | Recorded runtime pass; `test:runtime-state` |
| RT-04 | Suspendable Thread.sleep, cancellation and invalid arguments | Recorded runtime/browser pass |
| RT-05 | Custom setter visibility, including private set | Recorded runtime pass |
| RT-06 | Printing terminal BEL (`\u0007`) emits the terminal beep; `BlueK.beep()` is absent | `smoke-kotlite-browser`, `test:runtime-state` and `test:ui` passed (2026-10-09); audible output depends on device and is not verified here |
| RT-107 | Expected type widens inferred type arguments (declaration, assignment, return, if/when, call parameters); wrong types stay errors | Curriculum RT-107 (values checked with kotlinc), generics, Kotlin surface, references, testing and runtime suites passed; conformance 832 (+12, none lost); full hosted GUI 194/194 and offline 6/6 passed (2026-10-09) |
| RT-108 | `Number` supertype of Int/Long/Double/Byte with conversions; `listOf(1, 2.5)` is `List<Number>` | Curriculum RT-108 and Kotlin surface (269 supported) passed; same conformance and GUI runs as RT-107 (2026-10-09) |
| RT-109 | Available `kotlin.math` top-level functions/constants support qualified expressions without imports, distinct from project names; package roots bound to local values/classes retain member semantics; constants reject writes | Interpreter build passed; manual local browser codepad displayed abs/sqrt/max/min/PI/E values and distinct own abs/PI values (2026-10-09); no automated tests added or run; root-shadowing/write rejection implemented but not exercised; user accepted the demonstrated math support (2026-10-10) |
| RT-110 | Delayed local `val` initialization in alternative if/when branches; definite reads, reassignment and callable/loop boundaries | Feedback #12 pattern reproduced before the fix. Kotlin compiler accepted all 11 positive fixtures and rejected all 13 negative fixtures. Rebuilt interpreter, curriculum suite, generics (including 49 boundaries), runtime-state and references passed; Chromium when/branch execution passed (2026-10-12). Original Main.kt was absent from the stale report attachment, so the exact original project could not be rerun. |
| RT-111 | Missing method `override` uses Kotlin compiler wording with the declaring supertype; adding `override` clears the editor error and compiles | Wording verified with Kotlin/JVM 2.2.21 for World, ancestor, interface and Any methods. Interpreter build, curriculum, runtime-state and all five affected Chromium cases (GUI-64 / RT-111, English/German) passed (2026-10-12). Initial curriculum run started before bundle build completed; initial browser tests counted built-in library cards, corrected to target Spielfeld. User visual acceptance pending. |
| RT-112 | Incompatible call arguments use Kotlin's actual/expected type wording at the argument expression; `showText(schritte, ...)` marks schritte, and `toString()` fixes the call | Kotlin/JVM 2.2.21 confirmed the exact message. Interpreter build, curriculum, eleven call forms plus rejection/overload boundaries, runtime-state, generics (49 boundaries), Kotlin surface (269 supported), typecheck and final ten affected Chromium cases passed (2026-10-12). Initial build needed a local name to preserve Kotlin smart casting; initial diagnostic test exposed the separate final generic check, now aligned. A generic implicit-receiver case retains its existing fallback; its overly broad test expectation was corrected. User visual acceptance pending. |
| RT-113 | Missing call names are distinguished from wrong arguments using lexical/receiver lookup; World-only methods on Actor report Kotlin's unresolved reference at the method | Kotlin/JVM 2.2.21 verified the target wording. Eleven argument cases, eight unresolved calls, scope/receiver/arity boundaries, corrected world removal, runtime-state, Kotlin surface (269 supported), generics (49 boundaries), curriculum and eight Chromium cases (English/German, RT-112/113, GUI-64, RT-50) passed (2026-10-12); final diagnostic/browser reruns passed. Existing byte-identical untracked duplicate files were preserved outside source/test trees under local .cache for build/test validation. User visual acceptance pending. |
| RT-114 | Start/Act without a shown world remains a recoverable request error; a nonfatal failure to begin a scheduled step leaves simulation paused and the session ready | Runtime-state integration passed for explicit Start/Act and student `start()` before `show()`, followed by successful main/reset (2026-10-12). The real exported worker passed in Chromium and WebKit; the initial sandboxed browser launch was blocked by macOS and the authorized rerun passed. |
| RT-115 | Non-Unit block functions require return on every continuing path; throw/Nothing, exhaustive branches, loops and finally preserve completion; expression functions and lambdas retain implicit results | All original suspicions independently reproduced on d4c83c7 before editing. Final bundled session passed 71 shared semantic fixtures plus the format boundary; all 72 fixtures compared with Kotlin/JVM 2.2.21 across three compiler runs. Chromium passed 15 affected cases, including six new English/German diagnostic/correction/main cases (2026-10-13). See the dated record and [comparison](kotlin-control-flow.md). User visual acceptance pending. |
| RT-116 | If-conditions require non-null Boolean, with actual/expected types and the condition's source position; abrupt return/throw conditions remain valid | Final bundle rejects Int, String, Boolean? and null conditions; Boolean variables, comparisons, smart casts and terminating conditions compile and execute. Shared official compiler comparison and the same 15 Chromium cases passed (2026-10-13). See RT-115 for suite limitations; user visual acceptance pending. |
| RT-117 | Definite local val/var and init-block property initialization across continuing branches, exceptions and non-repeating loop paths; trusted scope-function contracts and shared empty capture cells | 120 split-project fixtures match Kotlin/JVM 2.2.21; legal cases execute with matching output, invalid cases fail analysis without effects. Includes first assignment around suspension and all five Core scope functions. Final bundled/session/browser verification passed (2026-10-13); see the dated follow-up and [comparison](kotlin-flow-state.md). |
| RT-118 | Stable null/type guards, this/property paths, versioned Boolean aliases, unmodified captures, branch joins and invalidation by writes/captured writers/unstable roots | The same 120 fixtures passed; final 31 affected Chromium cases passed across English/German compilation, diagnostics and main execution (2026-10-13). Mutable/custom-getter/open properties and unstable roots remain rejected. User visual acceptance and Safari application run pending. |
| RT-119 | Collision cases of the BlueJ version's CollisionTest: transparent and nearly transparent pixels (alpha 16 vs. 17), setTransparency(0), rotation, even cell sizes, disjoint visible pixels in overlapping rectangles, real cat/dog images | All 11 cases passed in `smoke-blueplay-browser.mjs` (2026-10-18); a deliberately wrong expectation failed as intended. |
| RT-106 | Common supertype as in Kotlin for mixed arguments (`listOf(40, 40, false)`, mixed set/map/array, nested lists, if/else); invariant receiver keeps `add` type-safe; `containsKey` via Kotlite stdlib | Curriculum RT-106 (values checked with kotlinc), generics, Kotlin surface, references and testing suites passed; conformance 820 (+1 `lambda/lambda_kt80285.kt`, none lost); full hosted GUI 193/193 and offline 6/6 passed (2026-10-09) |
| RT-105 | Exponential speed slider (1 s at 1, 30 ms at 50, 1 ms at 100, strictly faster per step); Run acts at once; raising the speed ends a long wait; `setSpeed()` in code paces Run like the slider (engine owns the speed; Reset keeps it) | smoke-runtime-state passed with the final 1 s curve and the code `setSpeed()` case; full hosted GUI 194/194, offline 6/6 and smoke suites passed (2026-10-09); feel not user-accepted |
| RT-104 | playSound resolves given path or sounds/, emits a resource effect without a shown world, missing file raises “Sound file not found” | smoke-blueplay-browser passed (2026-10-08); audible output not verified |
| RT-07 | Shared namespace, name release, aliases and handle reachability | Recorded runtime/browser pass; `test:references`, `test:runtime-state` |
| RT-08 | Generic classes, variance, reified calls and lexical type captures | Coverage: runtime; no specific passing run asserted here; `test:generics`, `tests/gui/generics.spec.ts` |
| RT-09 | Inline/noinline/crossinline returns, labels, recursion and finally | Coverage: implementation/test reference; no specific passing run asserted here; `smoke-generics-boundaries.mjs` |
| RT-10 | Versioned BluePlay library and native session integration | Recorded runtime pass; `test:runtime-state`, `smoke-blueplay-browser` |
| FMT-01 | Public JSON omits internal IDs/revisions; required fileName, optional path | Coverage: helper; no specific passing run asserted here; `test:project-format` |
| ARCH-01 | Passive rendering does not execute getters or mutate runtime | Recorded helper pass; `test:inspector` |
| ARCH-02 | Coalesced getter refresh and stale-result invalidation | Recorded helper pass; `test:inspector` |
| ARCH-03 | Inspector windows own IDs/geometry; runtime owns values | Recorded browser pass |
| ARCH-04 | Typed lossless project import/export | Recorded helper/browser pass; `test:project-format` |
| ARCH-05 | Codepad compile-on-demand and generation filtering | Recorded helper/browser pass; `test:codepad-flow` |
| ARCH-06 | Library/resources/positions and worker scheduler ownership | Coverage: runtime; no specific passing run asserted here |
| ARCH-07 | Typed Svelte presentation modules without runtime creation | Recorded browser pass; `test:window-interaction` |
| ARCH-08 | Domain controllers and cloneable arguments; sole runtime client | Recorded helper/browser pass; `test:workspace` |
| ARCH-09 | All maintained Svelte components compile in Runes mode | `test:svelte-runes`; dated migration record below |
| GUI-51 | Virtual library cards, API help and typed canvas stage | Build/runtime evidence; separate visual acceptance pending |
| GUI-52 | Unified BluePlay window, drag/close/maximize | Built-in browser drag/close/maximize inspected; automation added |
| GUI-53 | Pixel-visible actor/canvas clicks with scaling/rotation | Recorded browser pass |
| GUI-54 | Default white canvas without extra white outer area | Recorded browser check; no pixel-perfect visual acceptance |
| GUI-55 | Small world retains real size and gray margins | Recorded browser pass |
| GUI-56 | Large world grows within viewport bounds | Recorded browser pass |
| GUI-57 | Maximize to viewport without scaling canvas | Recorded browser pass |
| GUI-58 | Virtual library card appearance and inheritance | Recorded browser pass |
| GUI-59 | New class placement accounts for library cards | Recorded browser pass |
| RT-13 | Forward class lookup including later supertypes/members | Coverage: runtime; no specific passing run asserted here |
| RT-14 | Reified Actor collision/query methods | Recorded runtime pass |
| GUI-60 | BlueJ ZIP import, wrapper folders and metadata noise | Recorded browser pass |
| GUI-61 | BlueJ BluePlay migration to built-in library | Recorded import checks; folder-drop visual acceptance pending |
| GUI-62 | Standalone offline IDE with file:// operation | Four offline Chromium/WebKit file:// checks passed (2026-10-01) |
| GUI-63 | Offline instructions/warning and in-app problem report before ZIP download | GUI-63 Chromium passed (2026-10-08); updated from the removed GitHub link to the private report dialog, Chromium passed 1/1 (2026-10-11) with the feedback service mocked and no report sent; dark colors not separately inspected |
| GUI-64 | Compiler diagnostics open the relevant editor/source location; show the English diagnosis without internal semantic exception class names | Chromium editor cases passed in English/German (2026-10-11); type errors also checked in German UI, HTML export and standalone player; runtime evidence below; user visual acceptance pending |
| GUI-65 | Compact diagnostics and dismiss/retry behavior | Recorded browser pass |
| GUI-66 | README card is available in an empty project. Markdown can be edited, saved in a project without Kotlin files, and reopened from that file. | Chromium and WebKit passed, 2026-11-26. `test:project-format` passed. Native desktop UI not manually exercised. |
| GUI-67 | Optional README opening from full and short links | Recorded browser pass |
| GUI-68 | Vim toggle, settings and keyboard editing; insert mode survives source updates after `i`/`cc` | Recorded browser pass; Chromium/WebKit EN/DE regression |
| GUI-69 | Bundled standard images and resource precedence | Recorded browser pass; `smoke-blueplay-browser` |
| GUI-70 | Generated standard-image masks match decoded pixels | Recorded browser pass |
| GUI-71 | Dark-mode presentation across editors/windows/dialogs | Recorded browser pass |
| GUI-72 | Toolbar adapts to its available width | Recorded browser pass |
| GUI-73 | Terminal splitter below the active BluePlay window | Passed in Chromium and WebKit, 2026-12-07 |
| GUI-168 | Clicking the exposed part of an overlapping terminal or BluePlay world raises that window. Output and input requests raise the terminal and focus the transcript or input. Raising one window preserves the relative order of the others. | Passed in Chromium and WebKit, 2026-12-14. User visual acceptance pending. |
| GUI-74 | Inheritance mode prompts for subclass then superclass | Recorded browser pass |
| GUI-74 | Settings sections, stable dialog size, shared diagram options and section resets | Chromium browser pass, 2026-12-13; see dated results above |
| GUI-75 | Diagram drag snaps to a 20 px grid | Recorded browser pass |
| GUI-76 | BluePlay virtual-card/template placement order | Recorded browser pass |
| GUI-80 | Editable project name, persistence and export naming | Format checks and direct browser inspection recorded; original Playwright run blocked by missing browser install; later full run recorded below |
| GUI-77 | Start main wording distinct from world Run | Recorded browser pass |
| GUI-78 | Toggle selected-line comments by button and Cmd/Ctrl+/ | Recorded browser pass |
| GUI-79 | Images/Audio actions replace removed Files; media dialogs | Recorded browser pass; Audio now opens the sound dialog (GUI-131), passed 2026-10-08 |
| GUI-80 | Editor/terminal maximize to full viewport | Recorded browser pass |
| GUI-81 | Closed world stays closed during unrelated codepad operations | Recorded browser pass |
| GUI-83 | Output/input brings terminal above editors | Recorded browser pass |
| GUI-84 | Object-creation modal above editor | Implemented; dedicated test not executed in original record |
| GUI-85 | Method-argument modal above editor | Recorded browser pass |
| GUI-82 | Inherited-method submenus fit horizontally | Recorded browser pass |
| GUI-86 | Drawn actor images render fill/operations on canvas | Recorded helper/browser pass; `test:ui` |
| GUI-87 | Inspector/editor activation and stacking | Recorded browser pass |
| GUI-88 | Reference arrows and passive navigation to referenced objects | Recorded browser pass; `npm run typecheck`, `npm run build:kotlite`, `npm run build:svelte` |
| GUI-89 | Passive inspection does not flicker compile activity | Recorded runtime/browser pass; `test:references`, `test:runtime-state` |
| GUI-90 | Object/collection property edits start empty and insert bench names | Recorded browser pass |
| RT-31 | Missing images produce clear errors | Recorded browser pass; `smoke-blueplay-browser` |
| RT-15 | Private methods enforce visibility and manifest flags | Recorded automated pass; `smoke-curriculum-kotlin` |
| RT-16 | String-template identifier boundaries and literal dollar signs | Recorded automated pass; `smoke-curriculum-kotlin` |
| RT-17 | Typed program exceptions and readable diagnostics | Recorded automated pass; `smoke-curriculum-kotlin` |
| RT-18 | Expected type inference in property declarations | Coverage: implementation/test reference; no specific passing run asserted here; `smoke-curriculum-kotlin` |
| RT-19 | Kotlin value output and passive collection previews | Recorded automated pass; `smoke-curriculum-kotlin` |
| RT-20 | Float approximated as Double | Coverage: implementation/test reference; no specific passing run asserted here; `smoke-curriculum-kotlin` |
| RT-21 | Kotlin imports accepted; JVM imports rejected with position | Coverage: implementation/test reference; no specific passing run asserted here; `smoke-curriculum-kotlin` |
| RT-22 | Accessor scopes and constructor-parameter/property shadowing | Recorded automated pass; `smoke-curriculum-kotlin` |
| RT-23 | Reject uninitialized properties without getter/init | Coverage: runtime; no specific passing run asserted here; `smoke-curriculum-kotlin` |
| RT-24 | Member-call arguments evaluate in caller scope | Coverage: implementation/test reference; no specific passing run asserted here; `smoke-curriculum-kotlin` |
| RT-25 | Explicit-file main choice for Start/Reset, cancellation/invalidation | Recorded runtime/browser pass; `smoke-runtime-state` |
| RT-26 | Merged-source diagnostic positions and argument types | Recorded automated pass; `smoke-runtime-state` |
| RT-27 | start/stop after World.show | Recorded automated pass; `smoke-curriculum-kotlin` |
| RT-28 | Private member lookahead and semicolon parsing | Recorded automated pass; `smoke-curriculum-kotlin` |
| RT-11 | Continuous Run/Pause, focus, keyboard and no render-induced pause | Recorded runtime pass |
| RT-12 | Pixel collision and removal during act | Recorded automated pass |
| RT-30 | Missing-name hints without hiding argument-type errors | Recorded automated pass; `npm run test:kotlin-surface` |
| PERF-01 | Measured frame/scheduler/Stop/history/resource growth | Frame/timing measurements; no 60 FPS guarantee or universal growth threshold |
| RT-29 | Promised school-level stdlib surface | Recorded runtime pass; `npm run test:kotlin-surface` |
| PERF-02 | Removed actor-ID cleanup and repeated large-world loading | Cleanup checks; no automated memory-growth threshold/browser heap profile |
| PERF-03 | Lean frame events during Run rather than full snapshots | Recorded runtime/helper/browser pass; `smoke-runtime-state`, `smoke-blueplay-browser`, `smoke-blueplay-stage` |
| PERF-04 | Class-group collision search and cached half-pixel geometry | Order/geometry tests passed; throughput measured without automated threshold |
| PERF-05 | Time-budget loop yielding via event-loop tasks | Recorded runtime/browser pass; `smoke-kotlite-browser` |
| PERF-06 | Interpreter benchmark thresholds for core operations | Timing test recorded; avoid competing CPU-heavy runs |
| EXP-01 | Standalone console HTML, input/EOF/Stop/Restart and title | Recorded browser pass |
| EXP-02 | Chosen main file honored | Recorded automated pass |
| EXP-03 | Compile/main/runtime errors reported without duplicate execution | Recorded automated pass |
| EXP-04 | Local HTML downloads unchanged JSON; Open in BlueK opens a clean home URL and JSON import restores the project | Chromium passed, 2026-10-22; no generated content URL |
| EXP-05 | Large local HTML projects retain JSON download and a content-free BlueK home link | Chromium passed, 2026-10-22; local files are not subject to the server size limit |
| EXP-06 | Paused BluePlay player with Step/Run/input/Reset/speed | Recorded browser pass; sound playback/visual acceptance pending |
| EXP-07 | Console/BluePlay file:// export in WebKit | Recorded WebKit pass; actual Safari not separately tested |
| EXP-08 | IDE export Beta label and project naming | Recorded browser pass |
| EXP-09 | Main selection each export and cancellation | Recorded automated pass |
| EXP-10 | No HTML export without a supported main | Recorded automated pass |
| EXP-11 | IDE-to-player world/output transfer | Recorded automated pass |
| EXP-12 | Shared ANSI/text-sizing terminal parser in player | Recorded browser pass; `npm run build:player` |
| EXP-13 | Published runnable link, explicit main/cancel, console input, project download and developer view | Chromium passed, 2026-10-22; full content links are read-only legacy fixtures |
| EXP-14 | Seven-day anonymous / 30-day signed-in program publication, stored options, same-copy developer link, distinct expiry/unknown/blocked responses | UI and real SQLite API passed, 2026-10-22/25; production deployment completed 2026-10-25 |
| EXP-15 | BluePlay autostart/buttons/speed combinations, required Run button, reset and HTML options | Six valid combinations and IDE/HTML flow passed in Chromium, 2026-10-10; agent inspected desktop/mobile screenshots; user acceptance pending |
| EXP-16 | Optional project heading/tab title for full/short links and HTML; no status label or empty header | Format/server checks and Chromium browser cases passed, 2026-10-10; agent inspected mobile options; user acceptance pending |
| EXP-17 | Stable Share window across project/program options, persistent Cancel and shared program settings with Save → HTML | Seven Chromium cases passed, 2026-10-22; agent inspected desktop/mobile; user acceptance pending |
| EXP-18 | Server-code query/path links, player/IDE navigation and deployment prefixes; full-content fragments and `/load/` disabled | Separate-origin real API plus static root/prefix builds passed in Chromium/WebKit, 2026-10-22; Pages deployment completed 2026-10-25; 2026-11-17 routing smoke passed in Chromium/WebKit at root and `/BlueK/`; account UI flow was skipped |
| EXP-19 | Translated distinct expired/unknown/operator-blocked/developer-disabled link failures; malformed/legacy links; project code opened as player; capitalized codes | Chromium UI and separate-origin Chromium/WebKit routing passed, 2026-10-22; production TLS and deployment completed; no separate live operator-block acceptance recorded |
| EXP-20 | A short program code opens its project under /bluek/ and in code import with one request; disabled “Open in BlueK” refuses both (403) | Share-server smoke, real-service routing (Chromium/WebKit), GUI-138 and agent end-to-end passed, 2026-10-11; production deployment completed 2026-10-25 |
| EXP-21 | BlueJ ZIP export: one folder with Kotlin files (test classes omitted), README.TXT and package.bluej with the displayed card positions; BluePlay adds the JVM library from assets/bluej-blueplay and every standard image/sound, project files win; re-import keeps unchanged standard media as standard resources | `test:bluej-export` passed (2026-10-18); all four bundled examples compiled with kotlinc 2.2.21 after export (`check-bluej-export-kotlinc.mjs`). Not yet opened or run in BlueJ itself. |
| EXP-22 | HTML export options appear expanded, with the export action below them and no link-specific wording | Chromium passed, 2026-10-23 |
| RT-37 | Suspendable binary-stdlib lambda replay and canSuspend boundary | Recorded Node/bundle pass; dedicated browser check not performed in original record |
| RT-38 | Typed native exceptions and non-catchable interpreter faults | Node/bundle pass; linked browser regression coverage |
| RT-39 | Kotlin substring bound validation | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-40 | Mutual class references independent of file order | Recorded runtime/browser pass; `smoke-curriculum-kotlin.mjs` |
| RT-42 | Catchable call-depth overflow and fresh JS stack | Recorded browser pass; `smoke-kotlite-browser` |
| RT-43 | Recursive-accessor warning without compile failure | Recorded browser pass; `smoke-kotlite-browser` |
| RT-44 | Nullable safe-call equality/string/hash resolution | Recorded runtime pass; `smoke-blueplay-browser`, `smoke-kotlin-surface.mjs`, `test:references` |
| RT-45 | Forward top-level declarations within source units | Recorded runtime/browser pass |
| RT-46 | Type/null smart casts and control-flow boundaries | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| GUI-91 | Generated BluePlay API help, signatures and layout | Recorded runtime/helper/browser pass; `test:blueplay-api` |
| GUI-92 / RT-49 | Automatic property inspection and per-getter errors | Recorded runtime/helper/browser pass; `test:inspector` |
| RT-47 | Original BlueJ student API, image behavior and hidden internals | Coverage: runtime/helper/browser; no specific passing run asserted here; `test:blueplay-api` |
| RT-48 | Secondary constructors without primary delegation | Recorded runtime pass; `smoke-kotlite-browser.mjs` |
| RT-50 | Nullable for-subject diagnostic at iterator expression | Recorded runtime/browser pass; `smoke-kotlite-browser.mjs` |
| RT-51 | Actor membership/collision uses identity rather than equals | Recorded bundle pass; no dedicated GUI check |
| RT-52 | Structural equality/hash/output of native collections and Pair | Recorded runtime/browser pass; `smoke-curriculum-kotlin.mjs`, `test:runtime-state` |
| RT-53 | super equality/hash/string operates on whole instance | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-54 | Exception identity, message/cause and custom fields | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-55 | break/continue in for loops and nested control flow | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-56 | Statement when and exhaustive enum/Boolean expressions | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-57 | Expression-body overrides infer return types | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-58 | Map entry set, equality/hash and output | Recorded runtime pass; `smoke-curriculum-kotlin.mjs`, `smoke-kotlin-surface.mjs` |
| RT-59 | Numeric/Char constants, map/list/range/String additions | Recorded runtime pass; `smoke-kotlin-surface.mjs` |
| RT-60 | JVM-style Double display | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-61 | null!! has NullPointerException without synthetic message | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-62 | Triple, StringBuilder/buildString and Random | Recorded runtime pass; `smoke-kotlin-surface.mjs`, `smoke-kotlite-browser.mjs` |
| RT-63 | Implicit-receiver extension lookup | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-64 | Data-class generated equality/hash/copy/components | Recorded runtime/browser pass; `smoke-curriculum-kotlin.mjs` |
| RT-65 | Destructuring declarations/loops/lambda parameters | Recorded runtime pass; `smoke-curriculum-kotlin.mjs`, `smoke-kotlin-surface.mjs` |
| RT-66 | Formatting and extension varargs | Recorded runtime pass; `smoke-kotlin-surface.mjs`, `smoke-curriculum-kotlin.mjs` |
| RT-67 | Objects/companions/const val and lazy identity | Recorded bundle/runtime pass; no dedicated browser run claimed here |
| RT-68 | On-demand expression-body method return inference | Recorded bundle/runtime pass; no dedicated browser run claimed here |
| RT-69 | Implicit this calls inside binary-library lambdas | Recorded bundle pass; historical function-property gap resolved by RT-75 |
| RT-70 | Formatter line breaks after assignment remain valid Kotlin | Recorded runtime/browser pass; `smoke-curriculum-kotlin.mjs` |
| RT-71 | Project/function stacktrace locations | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-73 | error returns Nothing and throws IllegalStateException | Recorded runtime pass; `smoke-kotlin-surface.mjs` |
| RT-74 | Exponent/hex/binary/underscore numeric literals | Recorded bundle pass; historical bit/leading-dot gaps resolved by RT-87 |
| RT-75 | Function-valued property invocation | Recorded bundle/runtime pass; no dedicated browser run claimed here |
| RT-76 | Covariant method/property override result types | Recorded bundle/runtime pass; no dedicated browser run claimed here |
| RT-77 | Overridden-property access through aliases/collections | Recorded bundle/runtime pass; no dedicated browser run claimed here |
| RT-78 | Enum names/ordinal/values/valueOf/members | Recorded bundle pass; ordering added by RT-84; entry-body/companion gaps remain |
| RT-79 | Interface default methods and abstract properties | Recorded bundle/runtime pass; no dedicated browser run claimed here |
| RT-80 | Protected member visibility and object-menu filtering | Recorded runtime checks; object-menu filter has no dedicated browser test |
| RT-81 | Class-property lateinit and uninitialized access errors | Recorded bundle pass; local/top-level support added by RT-88; isInitialized unsupported |
| RT-82 | Ordinary uncaught exceptions leave session usable, without rollback | Recorded runtime/browser pass; `smoke-runtime-state.mjs`, `smoke-blueplay-api.mjs` |
| RT-83 | Secondary this delegation with primary constructors and init order | Recorded runtime/browser pass; `smoke-curriculum-kotlin.mjs`, `smoke-kotlite-browser.mjs` |
| RT-84 | Enum ordering/ranges/interfaces | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-85 | Loop labels and labeled break/continue | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-86 | Sealed exhaustiveness and subclass checking | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-87 | Int/Long bit operations and leading-dot literals | Recorded runtime pass; `smoke-kotlin-surface.mjs` |
| RT-88 | Local/top-level/codepad lateinit | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-89 | Callable references, bound/unbound and constructor forms | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-90 | Lexical this in lambdas and receiver lambdas | Recorded runtime pass; `smoke-curriculum-kotlin.mjs` |
| RT-91 | Nested classes/interfaces/enums/objects | Recorded runtime/browser pass; `smoke-curriculum-kotlin` |
| RT-92 | Inner classes and enclosing-object access | Recorded runtime/browser pass; `smoke-curriculum-kotlin` |
| RT-93 | Generic collection properties and expected return types | Recorded bundle pass; outer/lambda inference added by RT-100 |
| RT-94 | String/CharSequence additions | Recorded runtime pass; `smoke-kotlin-surface`, `smoke-kotlin-surface.mjs` |
| RT-95 | Comparators and collection additions | Recorded stdlib pass; expected argument inference added by RT-100 |
| RT-96 | Array creation/access/content equality and list approximation | Recorded runtime/browser pass; `smoke-kotlin-surface` |
| RT-97 | Fixes discovered by pinned Kotlin conformance corpus | Recorded bundle/conformance checks; known incompatibilities retained in Kotlin support |
| RT-98 | Nullable contract predicates and smart casts | Recorded runtime pass; `smoke-curriculum-kotlin`, `smoke-curriculum-kotlin.mjs` |
| RT-99 | Smart casts after contracts/assignment/loops and val-property paths | Recorded runtime pass; `smoke-curriculum-kotlin`, `smoke-curriculum-kotlin.mjs` |
| RT-100 | Expected type arguments from enclosing calls/lambda results | Recorded runtime pass; `smoke-kotlin-surface`, `smoke-curriculum-kotlin`, `smoke-generics-boundaries` |
| GUI-93 | Object menus above inspectors, modals above menus | Recorded browser pass |
| GUI-94 | World Reset preserves maximized/restored state; Act, Run/Pause and Reset stay visible without main, and Reset then has no effect | Three affected Chromium cases (GUI-94 / RT-11) passed; typecheck: zero errors/warnings (2026-10-12). No-main case verifies world state, terminal and codepad history survive Reset. Initial test needed to await the Act frame before comparing versions; corrected rerun passed. Agent screenshot inspected; user visual acceptance pending. |
| GUI-95 | Kotlin return types in method menus, omitting Unit | Recorded browser pass |
| GUI-96 | Method-result dialog above open editor | Method-result browser check passed; other topmost dialogs reviewed only |
| GUI-97 | ANSI colors/styles/cursor control in terminal | Recorded runtime/browser pass; `smoke-ui-behavior.mjs` |
| GUI-98 | Kitty text sizing in IDE/player terminal | Browser/helper evidence; Safari/Firefox visual sizing untested |
| GUI-99 | Docked terminal splitter follows its window stacking | Recorded browser pass |
| GUI-100 | BlueJ-style constructor/method argument layout | Recorded browser pass |
| GUI-101 | Compact card/object/button sizes | Visual user acceptance pending |
| GUI-102 | Diagram overflow scrolling and edge autoscroll | Recorded browser pass |
| GUI-103 | World.show reopens closed world, including from codepad | Recorded browser pass; `test:blueplay-stage`, `test:player-worker`, `npm run build:kotlite` |
| RT-101 | Portable kotlin.test API, lifecycle/failures/ignore/Stop | Runtime/JVM portability checks passed; no user acceptance |
| RT-102 | State replay, omitted inspector getters/unused results and format persistence | Runtime/format checks passed; no arbitrary serialization/simulation replay |
| GUI-104 | Attached green test card fixed 30/30 behind production card | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-105 | Editable state preview, Cancel and small-viewport scrolling | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-106 | Test results/details/source/rerun and recording cancellation | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-107 | Create Test Class last in context menu after separator | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-108 | Clicking a card raises it; attached pair retains front class | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-109 | New File free test class, usable as default without Test methods | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-110 | Three toolbar view icons; download/help/settings below collapsible testing and alpha note | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-111 | Test classes are shown by default and can be toggled in Diagram options | Chromium browser pass, 2026-12-13 |
| GUI-112 | Three icon-only state actions under bench, default StateTest | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-113 | State load/save avoids editor/test panel; replacement warning | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-114 | Embedded Kotlin editor settings/highlighting/comments/format | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-115 | Object card size, auto zoom, overflow scrolling and drag-and-drop reordering | Chromium and WebKit browser pass, 2026-12-13; user visual acceptance pending |
| RT-103 | Chronological init preparation, returned objects and shared references | Runtime/JVM checks passed; replay, not serialization |
| GUI-116 | All test classes selectable before/without Test methods | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-117 | init replacement warning and state-load error behavior | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-118 | Full links optionally load default state with README | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-119 | Short-link state flags, absent defaults and load errors | Recorded targeted Chromium pass; user visual acceptance pending |
| GUI-120 | Independent tab drafts and stable timestamp on unchanged reload | Chromium passed, 2026-11-17; manual acceptance pending |
| GUI-121 | Copied tab ownership and explicit hash-link reimport | 9/9 draft cases passed; included in final affected 18/18 run (2026-10-07); manual acceptance pending |
| GUI-122 | A fresh tab restores only the newest abandoned copy, removes older abandoned copies with Web Locks, and shows no recovery list or notice | Helper and Chromium checks passed, 2026-11-17; manual acceptance pending |
| GUI-123 | Legacy migration, corrupt entries and explicit-link startup | 9/9 draft cases passed; included in final affected 18/18 run (2026-10-07); manual acceptance pending |
| GUI-124 | Same draft on project/template changes; clear absent defaults | 9/9 draft cases passed; included in final affected 18/18 run (2026-10-07); manual acceptance pending |
| GUI-125 | Storage failure reporting and unchanged-save fingerprinting; the warning names its reason (full storage with project/other sizes, blocked storage, other error text) and can be closed until the reason changes | 9/9 draft cases passed (2026-10-07); reasons and closing added, 2/2 GUI-125 cases passed (2026-10-09); live German check inspected; manual acceptance pending |
| GUI-126 | Drafts survive full browser-process restart | 9/9 draft cases passed; included in final affected 18/18 run (2026-10-07); manual acceptance pending |
| GUI-127 | Confirm/cancel individual draft deletion and cross-tab lists | 9/9 draft cases passed; included in final affected 18/18 run (2026-10-07); manual acceptance pending |
| GUI-128 | Confirm/cancel Delete all, settings retained, no unchanged resurrection | 9/9 draft cases passed; included in final affected 18/18 run (2026-10-07); manual acceptance pending |
| GUI-129 | Bundled user manual, section navigation, adaptive shortcuts, small viewports, dark mode and offline use | Hosted selection 3/3 and offline manual 1/1 passed (2026-10-08); screenshots inspected; user acceptance pending |

| GUI-131 | Audio dialog adds WAV/MP3 ≤ 1 MB, rejects other/oversized/undecodable files, previews, confirms removal, lists the 13 bundled BluePlay standard sounds without removal; playSound starts Web Audio playback of project and standard sounds from the codepad | Chromium GUI case passed (2026-10-08) counting started buffer sources; agent screenshots light/dark inspected; audible output and user acceptance pending |
| GUI-132 | Project sounds rename in place, keep their extension, refuse empty/path/other-type/taken names, cancel leaves them unchanged; standard sounds have no rename; playSound uses the new name | Chromium GUI case passed (2026-10-08); agent screenshot inspected; user acceptance pending |
| GUI-133 | Images dialog adds PNG/JPEG ≤ 1 MB and ≤ 2048 px per side, rejects GIF/oversized/undecodable files, renames (type kept, .jpg = .jpeg) and confirms removal of project images; standard images unchangeable; PNG transparency excluded from collisions, JPEG collides as rectangle | Chromium GUI case passed (2026-10-08); live dev-server codepad check false/true; agent screenshot inspected; user acceptance pending |
| GUI-134 | World controls Act, Run, Reset from left to right; Run turns into Pause while running (no separate Pause button); all three buttons keep the same size in both states, in BlueK and the exported player | RT-11 and EXP-06 extended, passed (2026-10-09); live check 76×33 px paused and running; agent screenshot inspected; user acceptance pending |
| GUI-135 | World window cannot be closed (button or Escape) while running; closes when paused; Run started from the codepad reopens a closed window | Chromium GUI case passed together with GUI-52/81/103 and RT-11 (2026-10-09); full hosted GUI 193/194 with GUI-18 timing out on its first codepad step under load (system load 6-26), GUI-18 then 3/3 alone; offline 6/6; disabled button screenshot inspected; user acceptance pending |
| GUI-136 | Images dialog uses equal-sized project and standard tiles, with unobtrusive rename/remove icons beside the filename, leaving the preview uncovered; buttons have a background on hover/focus, long filenames truncate with their full name in the tooltip; only its content scrolls, keeping the title and Close button visible | Live local browser screenshots inspected at the top and bottom of the image list, including the caption-action follow-up (2026-10-09); typecheck passed with zero errors/warnings before the CSS follow-ups; no automated case added or run; user visually accepted the final layout (2026-10-09) |
| GUI-130 | Supported browser-language default with English fallback, persisted German/English choice, unchanged source/live state/diagnostics, translated dialogs/manual/editor search and offline use | 188/188 full GUI cases and final affected 11/11 selection passed (2026-10-08); nine localization cases passed; offline language case passed; agent screenshots inspected, user acceptance pending |

| GUI-137 | Private bug/Kotlin-support report dialog, diagnostic context, explicit project opt-in, JSON preview, durable private delivery and receipt; footer offers Cancel/Send without a report download | Local dialog/preview and initial published main/beta dialog visually inspected (2026-10-10); final wording/information notice approved for publication, final typecheck: zero errors/warnings. Hosted/offline builds completed. No automated tests added/run on that date. Private repo/labels/watch and protected restricted token installed; main/beta/local feedback configuration available. Original delivery evidence retained; refreshed snapshots, complete project attachments and receipt wording verified by controller/Chromium tests (2026-10-12), see the dated record below. |

| GUI-138 | A failed IDE code link (expired, blocked, undecodable or BluePlay example) keeps the tab draft and shows a dismissible translated notice; legacy hash fixtures reload only in browser-test builds | Chromium GUI case and offline Chromium/WebKit agent check passed, 2026-10-11; German light/dark notice inspected; production hash links disabled 2026-11-17, verification pending |
| GUI-139 | Optional terminal auto-clear before interactive calls, Codepad and Start main; default off, personal persistence, code tip, cancellation/validation, fresh output/input/errors, inspector/BluePlay exclusions and offline use | All eight new behavior cases passed in Chromium and WebKit; offline language/settings case passed, 2026-10-12; German desktop/mobile screenshots inspected by agent; user acceptance pending |
| GUI-140 | Terminal auto-clear controls and the one-line code tip share a labeled group (one row on wider screens, vertical on mobile) with concise German labels; terminal output/input font size is adjustable and persisted | Typecheck/i18n and Chromium settings/defaults case passed, 2026-10-12; desktop/mobile group screenshots inspected by agent; terminal font persistence not exercised; user acceptance pending |
| GUI-141 | Confirm source-file deletion with filename in English/German; Cancel preserves files, test attachments/default, editor and runtime; accept deletes class, test or main file | Six Chromium deletion cases, ten GUI-130 cases, workspace controller tests, i18n, typecheck (zero errors/warnings), hosted build and six offline Chromium/WebKit cases passed (2026-10-12). Initial browser tests used an incorrect editor label; the next run blocked on the still-open context menu after Cancel and was stopped, then the corrected six-case rerun passed. User visual acceptance pending. |
| GUI-142 | Codepad Get suggests the directly read variable name; aliases use the actual name read, repeated Get reuses the binding, and method/new-object results keep the class suggestion | References, runtime-state, controller tests, typecheck (zero errors/warnings), Kotlin/hosted builds and final ten affected Chromium cases passed (2026-10-12). English/German browser cases cover direct reads, comments, aliases, idempotent Get and methods returning the same named object. Issue 39 reproduction (`val e = Hund()` followed by `e`) passes in Chromium in English and German (2026-11-05); typecheck and frontend build pass. Controller smoke assertions for this behavior pass, then the script fails at a separate `RenamedTest.kt` source-classification assertion (2026-11-05). User visual acceptance pending. |
| GUI-143 | Compile closes the previous BluePlay world without starting main; explicit Start main reconstructs the updated world, including anonymous worlds and image backgrounds | Baseline Chromium test failed as expected because the old world stayed visible. All 34 affected Chromium BluePlay/main-selection cases passed, including four new cases for paused/running worlds, repeated Compile, Codepad compilation on demand, failed compilation, explicit main and image pixels (2026-10-12). Typecheck, workspace/runtime integration, architecture checks and frontend build passed. User selected close-on-compile and explicit main; visual acceptance of the deployed change pending. |
| GUI-144 | BluePlay information in New Project links to the BluePlay documentation in BlueK | Chromium test passed with GUI-01 (2026-10-18); German panel inspected by the agent at 800×600. User visual acceptance pending. |
| GUI-145 | Save / Export → Export BlueJ Project downloads `<name>.zip` with the BlueJ library and all standard media; importing it restores the BluePlay project | Chromium pass (2026-10-18); German dialog inspected by the agent at 800×600. User acceptance in BlueJ pending. |
| GUI-146 | After a BlueJ export, a notice names left-out test classes and MP3 sounds (BluePlay in BlueJ plays WAV only), but only if the project has them; it stays until closed; no MP3 conversion | Chromium pass with GUI-145 and EXP-17 (2026-10-18), including two simulated minutes without hiding and closing with ×; German test-class notice inspected by the agent in the dev server. |
| GUI-147 | In the IDE, program input grows with the text and shows a visible blinking caret at about the activity bar's pace only while the program waits; submitted input stays inline after prompts and remains in the transcript | Chromium and WebKit passed (2026-10-25), including growing/shrinking width; user confirmed functionality, caret appearance follow-up pending |
| GUI-148 | Every inspector property shows text plus a compact inspection arrow at the right edge, with the edit pencil immediately to its left; scalars, objects and collections use the same layout | Runtime and Chromium pass (2026-10-21), including custom toString, scalar/captured-getter navigation, disabled null/error arrows, inspectable formatting failures, nested edits and readonly debugger inspection. Agent inspected German light/dark views and opened an Int inspector. User accepted the overall layout and requested the final pencil/arrow ordering; acceptance of that final ordering is pending. |
| GUI-149 | Default ordinary object text uses an object marker instead of a constructor expression; inspector cells omit the repeated type; English/German labels, computed properties and method results preserve custom text | Runtime/reference checks and four affected Chromium cases (GUI-88/148/149, DBG-18) passed (2026-10-21). Built-in-browser German view confirmed Image references, a computed Image property and custom text without a repeated type. User visual acceptance pending. |
| GUI-154 | Loading a project into non-empty work asks before replacing the project and its browser autosave; cancel preserves current work | Passed in focused draft GUI run, 2026-10-23 |
| GUI-155 | Browser recovery list shows three newest drafts first and expands/collapses older drafts | Passed in focused draft GUI run, 2026-10-23 |
| GUI-156 | Inspector Close button remains readable in light and dark mode and closes the window | Focused Chromium test passed (2026-10-31), checking text colors and closing. The initial sandbox run could not start the local server (EPERM); the network-enabled rerun passed. User accepted the fix (2026-10-31). On 2026-12-11, Chromium and WebKit passed the updated check for 6 px bench card and 12 px inspector corners in both themes, plus GUI-88. Reviewed light and dark screenshots. User accepted the corner styling on 2026-12-11. |
| GUI-158 | Unicode terminal cards use B/D/K/A in German and J/Q/K/A in English, update existing output on language changes, preserve text and normal monospace metrics, and embed licensed fonts in offline IDE/HTML exports | Chromium/WebKit card checks, file:// export and offline card/language checks passed (2026-11-05); 17 affected card/language/terminal cases and two offline cases passed. B/D stroke weights matched to A/K after user feedback; final card/export/offline reruns passed. Agent inspected enlarged card artwork; final user visual acceptance pending. |
| GUI-157 | Neutral buttons use gray borders and flatter toolbar surfaces; account and menu accents use readable colors; keyboard focus is visible | CLOUD-16, GUI-156 and two GUI-157 cases passed in Chromium and WebKit (2026-10-31), covering account borders/hover and accent colors, constructor hover, and inspector close in both themes. The broader account and inspector Chromium suites passed 30/32; the two CLOUD-03 cases expected the old accent color and passed after updating the expectation. Initial constructor test expected pure white in dark mode; corrected rerun passed. One concurrent WebKit start hit the occupied test port; sequential rerun passed. Typecheck passed with seven existing warnings before the accent follow-up. Agent inspected the German light workspace and account dialog; dark appearance, focus indicators and remaining screens need visual acceptance. User's first impression was positive. |
| GUI-127/128 | Restore lists expose individual and bulk deletion controls for local browser drafts, each with confirmation | Chromium passed, 2026-10-23 |
| GUI-150 | Object placeholders, inspection errors, uninitialized properties and pending computed values use Codepad's gray; actual values including null and exception objects keep their normal color | Six affected Chromium cases passed (GUI-89/92/149, DBG-12/18), including light/dark mode and a getter returning null (2026-10-21). Built-in-browser German screenshot confirmed gray object/error text beside normal numbers, strings and null. User visual acceptance pending. |
| GUI-151 | BluePlay library-card menus offer World/Actor constructors and all three Image overloads through the standard create dialog; busy runtimes disable construction, and source/test actions remain absent | Thirteen affected Chromium cases and the offline language/manual case passed (2026-10-21), including real bench objects, image dimensions/copying, actor/world integration, API help, ordinary class constructors and translations. Built-in-browser German check created World, Actor and Image, inspected width/height and confirmed all Image menu overloads. User visual acceptance pending. |
| GUI-152 | Inspector property rows retain the edit-pencil height when readonly or when BluePlay Run hides the pencils; Run/Pause does not resize the inspector | Chromium geometry checks and both affected GUI-92 cases passed (2026-10-21): all seven Actor rows measure 34px and the window height stays constant through two Run/Pause cycles. Built-in-browser German Run/Pause visual check confirmed equal editable/readonly row heights. User visual acceptance pending. |
| GUI-153 | Held Space keeps canvas focus and project source unchanged; game keys also recover from background Vim editor focus | Natural WebKit focus transfer reproduced with the old repeat handling and fixed (2026-10-22). Standard-sprite/apple regressions cover both native repeat and explicit background-editor focus. Final checks below; user reports stable local play, deployed acceptance pending. |
| DBG-01 | A breakpoint starts debugging main; Step in is enabled only when the current instruction can enter project code; Step and Continue work and locals are inspectable | Chromium GUI pass (2026-10-20): medium-gray filled chevron sits behind the red breakpoint dot; the lighter gray improves dot visibility while keeping the arrow visible. Arrow and highlight share one source position without adding gutter width. Editing actions stay locked while paused; breakpoint controls remain usable. Runtime smoke verifies Step in reaches a constructor property initializer. New assertions for the Step in enabled state are written but not run. Visual user acceptance remains open. |
| DBG-02 | Multiple gutter breakpoints stop an ordinary main run before each marked statement; Step in is disabled for standard-library-only instructions | Chromium GUI pass (2026-10-20): closing-brace line is rejected; an executable-line breakpoint survives recompilation and execution prints expected output. Latest built-in-browser check confirmed two breakpoints both survive compilation and stop on lines 2 and 3. New Step in assertion is written but not run. |
| DBG-03 | Gutter breakpoint stops an explicit object-method call without `main`, showing parameters, `for` loop locals and receiver properties in a separate window | Chromium verifies `n = 4`, `i = 1`, stored `name = "Wuffi"` rendered with string delimiters, and the integrated inspector evaluates `label`. Runtime smoke separately verifies passive snapshot collection keeps the getter counter at zero. Continue re-hits the loop breakpoint, then finishes with output 5, 6 and 7 (2026-10-20). |
| DBG-04 | Request Pause during a running loop, suspend at the next safe project step and stop | Chromium pass (2026-10-20): debugger window is absent during a normal run and Pause remains available in the sidebar; it opens on the requested pause. Stop from the paused state works. Stop during terminal input remains open. |
| DBG-05 | When stepping into another file at the same line number, highlight and arrow follow the reported file and line; breakpoint markers persist across tab switches | Added browser regression for Main.kt line 2 → Tier.kt line 2, then back to Main.kt line 3; built-in-browser run confirmed the highlight follows line 2 and both Main breakpoints remain visible and active. Automated run is blocked by worktree write permissions (EPERM). |
| DBG-06 | Breakpoint dots keep the same position and size on inactive rows and inside the current-line chevron, including two-digit line numbers; both have the same flat style | Built-in-browser check with breakpoints on lines 2 and 10: horizontal centers and dimensions match exactly; both dot centers and the arrow center align with their gutter row centers to within 0.01 CSS px. Both dots use the same solid red fill and round shape with no shadow. Automated GUI assertion updated; light and dark rendering inspected. |
| DBG-07 | Step over a constructor call and pause in the caller; Step in may enter the constructor | Added a browser regression for `val t = Tier()`; constructor activation records now count as interpreted frames for debugger depth. |
| DBG-08 | Step pauses on statements inside `init` blocks; debugger locals and properties show simple values directly and open the shared object inspector for object values | Implementation and regression checklist updated (2026-10-20). Kotlin build passed. Built-in-browser inspection of `exception.bluek.json` exposed an NPE after stepping through `Tier.bellen()`; fixed below and verified a full step-through completes without an exception. The constructor `init` browser case now also confirms properties show the partially built object and do not evaluate computed getters. Object-valued properties now use the same inspectable object reference as locals; this follow-up has not been browser-verified. |
| DBG-09 | Step through a `for` loop returns to its header between body iterations, without duplicating the initial header pause; the previous loop value remains visible at the header | Built-in-browser pass (2026-10-20): the initial `Tier.kt:10` pause has no `i`; Step enters line 11 with `i = 1`; Step returns to line 10 with `i = 1`; Step there advances to line 11 with `i = 2`. |
| DBG-10 | While paused, breakpoint markers can be added and removed from the gutter or editor action; comment and format actions appear disabled | Built-in-browser pass (2026-10-20): removed the breakpoint at the paused line, added one on another line, then removed it; comment and format actions were disabled in the accessibility tree and visibly gray. |
| DBG-11 | While stepping through construction, the debugger shows the object taking shape: all properties appear immediately, assigned properties gain values, remaining properties are uninitialized, and computed properties remain unevaluated | Built-in-browser pass (2026-10-20): before `name` initialization, showed `name` and `alter` as uninitialized and `rest` as computed without running its getter; after one Step, showed `name = "Wuffi"`, with `alter` still uninitialized and `rest` unevaluated. The `init` block pause showed `name = "Wuffi"`, `alter = 0` and `rest` still unevaluated. |
| DBG-12 | Step in to a constructor with a primary-constructor property pauses on its class-header line before assigning that property; all stored properties are already listed, and a constructor without property parameters proceeds to its first initializer | Runtime smoke and Chromium GUI case passed (2026-10-20): `NamedBox.kt:1` showed both `name` and later `value` as uninitialized; Step advanced to line 2 with `name = "Bello"`. The existing parameterless-constructor smoke still pauses first at its property initializer (`Box.kt:2`). Initial GUI attempts used a stale accessible label and a non-visible gutter spacer; corrected test passed. |
| DBG-13 | Integrated and floating object inspectors evaluate computed properties automatically while debugging and refresh them after each step | Browser regression initially reproduced a loop: getter inspection re-emitted the same source statement as a fresh pause, which retriggered inspection and kept Step disabled. Fixed by re-suspending at the original pause without a new pause event; breakpoints are ignored during this inspector-only evaluation. Kotlin bundle build, typecheck, and focused Chromium GUI test passed (2026-10-21); Step was enabled after inspection and advanced to the next line with the refreshed value. |
| DBG-14 | BluePlay game simulation pauses at breakpoints in `World.act()` and `Actor.act()` on each tick; Step, Continue and removing a breakpoint while paused behave correctly | Runtime smoke, Playwright GUI and built-in-browser pass (2026-10-21): Act once and Run pause in `World.act`; Continue reaches `Actor.act`; Step updates properties; breakpoints recur on later ticks; removing a breakpoint while paused lets the tick finish. See performance and suite results below. |
| DBG-15 | Key releases during a debugger pause clear BluePlay's held-key state; a short Space press cannot keep triggering shooting after Continue | Playwright GUI regression passes (2026-10-21): Space is pressed until the actor pauses at the shot statement, released while paused, then Continue yields one shot and no later breakpoint. |
| DBG-16 | A BluePlay click delivered during a debugger pause is consumed once after Continue | Playwright GUI regression passes (2026-10-21): click sent while paused before `isClicked`, one actor response follows, and later ticks do not repeat it. |
| DBG-17 | Debugger properties omit Actor's cached world dimensions while keeping student and public Actor properties | Runtime smoke checks that `worldWidth`, `worldHeight` and `worldCellSize` are omitted from an Actor pause while `acts`, `x`, `y`, `rotation` and `image` remain visible. |
| DBG-18 | The debugger embeds the shared readonly object inspector for its receiver and automatically refreshes getters at each pause | Chromium pass (2026-10-21): computed values follow two property updates, String delimiters and reference arrows match floating inspectors, a failing getter shows its details without blocking Step, and returning to main removes the receiver view. |
| DBG-19 | Completing a debugged BluePlay tick with Step resumes a previously running game; Act once remains paused | Chromium and built-in-browser pass (2026-10-21): final Step resumes a Run tick; a manually started Act tick ends paused with no subsequent tick output. |
| DBG-20 | BluePlay is above editors on show/start; a debugger pause reveals source above it; the next changed drawing restores the world and keyboard focus | Chromium and built-in-browser pass (2026-10-21): status/getter snapshots and a variable-only step keep the editor in front; a drawing change restores the world. The browser regression also confirms a subsequent Right key reaches the running world. User visual acceptance pending. |
| DBG-21 | Debugger separates file-level project globals from locals, preserves both shadowed names, refreshes globals after Step and supports readonly global-object inspection without passive getter/formatting calls | Runtime regression passes; English/German cases pass in Chromium and WebKit (4/4), 2026-10-25. Built-in browser shows input = "l" and global a = 5 at Main.kt:9. Full Chromium debugger suite passes 17/17; user acceptance pending. |
| DBG-22 | Automatic Codepad compilation registers all breakpoints before execution, including after source edits; input and global/local debugger values work through this start path | Three DBG-21/22 cases passed in Chromium and WebKit (6/6), 2026-10-25. Built-in-browser German first execution stops at Main.kt:8 and :10; editing source and recalling the command automatically recompiles and stops again. User acceptance pending. |

## Recorded verification

### BluePlay world text size — 2026-11-20

Chromium passed the canvas check for default 14 px and named `size = 32`
with a two-pixel cell size, and GUI-58 confirmed the default in World API help.
The initial sandbox run could not bind the local test server (EPERM).
The Kotlin runtime smoke passed default size, replacement, removal and the
1 px minimum. The stage helper, BlueJ export, Kotlin/JVM compilation of the
exported library sources, localization, argument diagnostics and typecheck
passed. The API smoke initially referenced the absent `Dog.kt` and passed
after switching to the pinned `Figure.kt` fixture. The user confirmed local
testing on 2026-11-20. The broader runtime-state smoke stops at an existing
file-classification assertion: the baseline bundle also returns
`classNameFrom`, which that assertion does not expect.

### BluePlay input after background-editor focus — 2026-10-22

Reproduced the original focus transfer without clicks or explicit refocusing
after Run. Edit Defender in Vim Insert mode, then start Space Invaders and hold
Space. The canvas is the active element, while the DOM selection still points
into the previous editor. The initial key was prevented, but repeated keydown
events returned before suppressing the browser default. WebKit sends that
default text input to the previous contenteditable selection, then moves focus
back to the editor. The inserted space invalidates the runtime, leaving the
reported inactive world with disabled controls and an empty terminal.

An isolated comparison restored only the old repeat handling in the served
module. Event tracing showed canvas keydown followed by editor beforeinput and
editor focusin, then changed source and phase `uncompiled`. The corrected
handling kept every repeated key on the canvas, produced no editor input or
focus transfer, and left source unchanged. The same Safari mechanism is
[documented by CodeMirror's maintainer](https://discuss.codemirror.net/t/how-to-force-unfocus-of-the-codemirror-element-in-safari/8095).

Prevent defaults before deduplicating key state to stop the actual trigger.
Also capture plain game keys from a background source editor before Vim and
restore canvas focus; debugger pauses retain their editor. The regression uses
both the original Defender sprite and
`Image("apple.png")`, checks visible movement/shooting and unchanged source,
and verifies that the editor can retain focus after Pause. Its first phase
holds/repeats Space on the canvas with no focus manipulation; the second
explicitly moves focus to the editor to check recovery.

A separate one-minute WebKit run completed eleven rounds with an open Vim
editor, unchanged source and no worker/page errors; it lacked key repeats and
therefore missed the trigger initially. Initial browser launch needed sandbox
escalation. Early regression runs exposed an innerText/textContent mismatch,
a Space release before the next simulation tick, and missing synchronization
with the confirmed Run state; those test issues were corrected. This evidence
does not imply that every possible runtime crash has the same cause. Final
verification: GUI-153 passed with standard sprite and apple in both WebKit and
Chromium. RT-11, PERF-01, DBG-15 and DBG-20 also passed in both browsers across
the focused runs. Final typecheck reported zero errors/warnings. User reports
stable local play; confirmation after deployment remains pending.

### BluePlay library constructors (BlueK-Feedback #15) — 2026-10-21

Library cards share project classes' manifest-driven constructor menu and
creation dialog. World and Actor each offer their constructor; Image offers
size, filename and copy overloads. Constructors follow runtime availability.
Library editing/deletion/duplication/test-class actions stay absent, while
double-click and the API-help menu action still open documentation.

The corrected baseline fixture reproduced the missing constructor. Initial
browser attempts used an empty project with Compile disabled, timed out once
waiting for the first bench object, and expected a Codepad list to display its
contents; the final fixture explicitly converts that list to String.
All 13 affected Chromium cases then passed, covering five real constructor calls,
dimensions, image copying, actor/world use, busy-state controls, existing class
and companion menus, API help and all six GUI-130 language cases. The rebuilt
offline language/manual case passed separately (1/1). Typecheck reported zero
errors/warnings; i18n and frontend/offline builds passed. A direct session check
also confirmed World creation yields an interactive bench reference.

The built-in browser's German view independently created World, Actor (with a
custom instance name) and Image. The inspector showed the requested 20×30 image
dimensions, and the context menu showed all three Image overloads alongside
API help. User visual acceptance remains pending.

### Placeholder value colors — 2026-10-21

Codepad, inspector, debugger and method-result placeholders share `#888`.
Getter/formatting errors, uninitialized properties and pending getter text are
gray; actual values retain their existing colors, including null, computed null,
student text and exceptions stored as values. Error text remains clickable.
Six affected Chromium cases passed across the focused runs, covering light/dark
mode, receiver construction and getter/navigation behavior. The first run caught
a computed-null value classified as pending; classification now checks the
pending marker, and all four affected reference cases passed again. The
built-in browser's German view confirmed the final object/error/null colors.
Typecheck and frontend build passed; user visual acceptance remains pending.

### Default object text — 2026-10-21

Ordinary objects without a custom `toString` use `<object> : ClassName`, including
collection text and program output. The runtime marks default object text
explicitly, including the inherited native `Any.toString`; presentation never
guesses from the returned string. English/German inspector cells show only the
localized marker because their property label already contains the type.
Method-result dialogs retain the type; Codepad object controls already used
the marker. Custom/inherited/data-class text, enums, singleton names, null and
exceptions retain their prior behavior.

Runtime/reference, runtime-state, debugger, inspector-model and UI checks passed;
typecheck reported zero errors/warnings, and Kotlin/frontend builds passed.
Four affected Chromium cases (GUI-88/148/149 and DBG-18) passed, covering
English/German marker text, computed references, method results, navigation,
custom text and the integrated readonly debugger inspector. The built-in
browser's German view confirmed Image markers and custom text visually.

Initial checks exposed the native inherited-method distinction. Browser test
setup also needed whitespace-tolerant Codepad text and a language-independent
inspector locator after switching to German. An intermediate Kotlin build saw
mismatched session/interpreter APIs during the correction; the final consistent
rebuild passed. User visual acceptance remains pending.

### Uniform inspector values (BlueK-Feedback #14) — 2026-10-21

All properties now show text and a compact arrow, with an optional edit pencil to
its left so arrows align at the right edge. Active inspection calls toString;
ordinary formatting failures stay in their row and leave the captured object
inspectable. Passive snapshots and arrow navigation do not rerun student
formatting/getters. Scalar navigation shows the value and type without adding
synthetic properties. Null/uninitialized values and failed getters disable the
arrow. Editing a child refreshes text in other open inspectors too.

The initial eleven focused Chromium cases passed. The final broader run passed
28 cases: all 15 debugger cases, six localization cases, five reference/error
cases and two editing cases. After adding nested-edit refresh, GUI-148 and both
editing cases passed again (3/3). The Kotlin bundle build, reference lifetime,
runtime-state, debugger, inspector-model, workspace, i18n and architecture
checks passed; typecheck reported zero errors/warnings. Both language manuals
were updated; the rebuilt offline language/manual browser case passed (1/1).
Built-in-browser German light/dark screenshots confirmed the
aligned arrows and pencil placement, custom object text and scalar navigation.

### Window stacking — 2026-12-14

GUI-168 now checks Act output above the world above the editor, then a click
raising only the world. DBG-19 initially failed in Chromium when repeated
prints covered Pause. It now checks another print after raising the running
world. GUI-30/73/83/94/168 and DBG-14/15/16/19 passed in Chromium and WebKit,
including reruns after intermittent debugger timeouts (Chromium DBG-16,
WebKit DBG-14/15/19). Typecheck passed. User visual acceptance pending.

### Terminal focus with BluePlay — 2026-12-14

GUI-73 and GUI-168 passed in Chromium and WebKit. GUI-168 initially caught
Codepad reclaiming focus in WebKit. A later test click hit a covered input,
so the test now raises the terminal by clicking its exposed area first.
Firefox failed to launch. Typecheck passed.

### BluePlay window activation (feedback #47) — 2026-12-07

GUI-168 passed in Chromium and WebKit using pointer clicks and browser hit
testing at a point shared by the world and terminal. At that time, output left the
active world in front. GUI-73, GUI-153 and DBG-14/15 also passed in both engines.
DBG-16 and DBG-19 passed in both engines after the tests activated the world
before using covered controls. DBG-20 passed a serial rerun in both engines
after a getter display timeout during concurrent testing. The frontend build,
typecheck and stage smoke passed. Firefox could not start its Playwright
profile. The workspace smoke could not resolve `virtual:bluek-project-templates`.
The broader Chromium run passed 51/55. GUI-151 passed its focused rerun in both
engines, as did DBG-16 and DBG-20. GUI-76 still looked for the removed Space
Invaders template in New Project.

### BluePlay debugger window ordering — 2026-10-21

Added DBG-20 and drawing-key helper assertions. Eight focused Chromium cases
passed for window ordering/focus, world show/reopen/close, Run/Pause, pending
clicks and inspector refresh. DBG-19 initially hit an overlapping terminal in
its print-only callback: hiding it was insufficient because the next output
reopened it. The fixture now explicitly activates the world before Pause;
DBG-19 and DBG-20 then both passed together. The full suite initially exposed
the same print-only overlap in DBG-14/15 (13/15 passed); after the same explicit
world activation in those fixtures, all 15 debugger cases passed together.
Built-in-browser screenshots
confirmed the world above the editor initially, the editor above it at a pause
and after a variable-only Step, and the world above it with canvas focus after
showText executes. Typecheck (zero errors/warnings), workspace, stage-helper
and frontend architecture checks passed. Ordinary non-debug frames do not run
the new drawing-content comparison; no fresh performance benchmark was run
for this window-ordering change.

### Integrated debugger inspector — 2026-10-21

The receiver property inspector now uses the same `InspectorFields` component and
runtime inspection model as floating object inspectors. Getter values refresh
automatically when the receiver is displayed and after each pause; all properties
are readonly. Local variables retain their separate list. Receiver handles are
runtime-owned and debugger-pinned, including during constructor initialization.
This supersedes the earlier rule that the debugger panel never evaluates getters.

Kotlin bundle build, typecheck, inspector-model, debugger runtime, runtime-state,
workspace and i18n checks passed. Five focused Chromium cases (DBG-03/12/13/14/18)
passed, covering construction, separate inspectors, BluePlay ticks, integrated
getter refresh, reference navigation, error details and continuing execution.
A Svelte warning from an assignment-returning error callback was corrected.
Built-in-browser visual inspection in German at 751×810 confirmed the same
readonly property table in light and dark mode, with `alter`/`rest` updating from
0/100 to 5/95 and 15/85. Shared inspector reference navigation and editing
regressions passed. The initial broader run found stale breakpoint-control,
gutter and tab selectors, plus a BluePlay regression: automatic `isClicked`
inspection consumed a pending click before the game could read it. Inspector
reads now leave the engine click pending; ordinary student reads still consume
it. All 14 debugger GUI cases passed across the final runs, including DBG-19's
Run/Act distinction. Its first fixtures were blocked by an overlapping terminal
and later sampled output before the final batched line arrived; the test now
hides that window before adding a breakpoint and waits for the manual tick's
output before checking that it stays idle. The German test-state Save action
was disabled in the initial localization run; the unchanged case passed in
isolation. All six localization cases and the offline German language/manual
case passed across these runs. BluePlay API/demo and runtime-state checks,
typecheck, i18n and Svelte architecture checks passed against the rebuilt bundle.
The built-in browser also confirmed Run resumes after the last debug step and
Act once remains paused. No user visual acceptance is claimed.

### Interactive debugger — 2026-10-20

The checked-in Kotlin bundle pauses and resumes the same coroutine at
breakpoints. Runtime smoke verified an explicit object method with no `main`,
stored properties, computed getters staying uncalled, rejection of a closing
brace as a breakpoint, and Step in reaching a constructor property initializer.
Chromium passed DBG-01 through DBG-04, including the movable debugger window,
lockout of editing controls while paused, no debugger flash on normal runs and
a breakpoint surviving recompilation. Typecheck (zero errors/warnings), i18n
(766 messages), runtime smoke, Chromium GUI and `build:kotlite` passed. The
first runtime smoke exposed that a pause did not set the resumable state; the
first method-inspector run exposed that the receiver-binding scope was missing
from debugger frames. Both were fixed and the final runs passed. An initial
DBG-03 selector also matched both values lists; the test now scopes to locals.
The first gutter browser run exposed missing empty gutter rows; the gutter now
renders rows and refreshes markers when breakpoint state changes. The corrected
test targets the executable second line, since the function declaration is not
a step. No visual/user acceptance was performed.

Follow-up: removed the standalone stepwise-start action and runtime entry point;
debugging starts from a breakpoint during normal main or method execution. The
filled, medium-gray execution arrow sits behind the red breakpoint marker inside
the existing gutter and shares the same CodeMirror source-position field as the
highlighted row, preventing arrow/highlight drift without adding gutter width.
Chromium checks its style and marker order, plus alignment after a step, and
that both clear after Continue. A tab switch could replace the document after
setting the debug position, mapping the position to the document end; document
replacement now happens first, followed by breakpoint/debug position updates.
The follow-up now also resets debug and breakpoint positions when the active
file changes, and suppresses editor change callbacks for programmatic tab
switches so they cannot erase saved breakpoints. Chromium asserts the highlight
is on the reported source line in main and an object method. The original four
debugger cases passed (2026-10-20). Latest built-in-browser run confirmed that
two breakpoints survive compilation and tab switches, and that stepping from
Main.kt line 2 to Tier.kt line 2 highlights the right row. The plain and
breakpoint arrows now share one SVG marker and measure 18×18 px at 16 px editor
text size; the filled chevron sits behind a red dot with matching size and
position on active and inactive rows. The medium-gray arrow tone is lighter
than the previous gutter-matching gray to improve dot visibility. A built-in-browser check with two-digit
line numbers confirmed matching horizontal centers and point dimensions in
light and dark mode. The browser initially showed the arrow and dots about
0.8–1 CSS px below the row center. Their CSS now positions all three at the
gutter row center; browser measurements were within 0.01 CSS px, and DBG-01
and DBG-06 assert alignment to within 0.15 CSS px. The updated automated cases could not run: Playwright hit
EPERM unlinking `test-results/.last-run.json`; using `/tmp` for output then hit
EPERM writing Vite's temporary config under `node_modules/.vite-temp`. User
visual acceptance remains open.

Follow-up: the supplied `exception.bluek.json` reproduced a `NullPointerException`
after Step had traversed all five iterations in `Tier.bellen()`. Debugger
snapshots had created a synthetic REPL binding for the local `t` object; after
`main()` returned, cleanup tried to retire that frame-local binding from the
global symbol table. Debugger-only object handles now refer directly to the
paused runtime value, without adding a synthetic binding. The built-in browser
reproduction stepped through all five iterations and completed with the
expected output and no exception (2026-10-20). The same project without
debugging also completed normally. Kotlin bundle build and `git diff --check`
passed; no automated test was run for this follow-up.

Follow-up: `for` loop control now invokes the debugger hook at the loop header
between body iterations. The first header pause remains the one supplied by the
enclosing block; a final exhausted-loop check does not add an extra pause. The
previous iteration's `i` remains in scope during the header pause, then is
removed before the next value is assigned. The built-in-browser check confirmed
the sequence `Tier.kt:10 (no i)` → `Tier.kt:11 (i=1)` → `Tier.kt:10 (i=1)` →
`Tier.kt:11 (i=2)`. `while` already exposes its condition between iterations
through the same statement hook. Kotlin bundle build passed; no automated test
was run for this follow-up.

Follow-up: while paused, the built-in browser confirmed the editor breakpoint
action removes a breakpoint from the current line and adds one to another line;
the test marker was then removed. Comment and format actions were disabled in
the accessibility tree and visibly gray. No automated test was run for this
follow-up.

Follow-up: debugger snapshots now expose the declared constructor `this`
binding, which is distinct from the receiver binding used in ordinary member
functions. This lets an `init` or property-initializer frame locate the object
in the enclosing constructor frame. Built-in-browser inspection showed
`name`, `alter` and computed `rest` before the first initializer; after one
Step, `name` displayed as `"Wuffi"`, `alter` remained uninitialized, and
`rest` stayed unevaluated. A further Step paused inside the `init` block with
`name = "Wuffi"`, `alter = 0` and `rest` still unevaluated. The debugger heading
now reads “Attribute” in German and “Properties” in English. Kotlin bundle
build and typecheck passed; no automated tests were run for this follow-up.

### BluePlay simulation debugger — 2026-10-21

DBG-14 adds breakpoint pauses to game ticks in `World.act()` and
`Actor.act()`. The runtime smoke verifies both callbacks, repeated ticks,
single-step state updates, live breakpoint edits, and expected output. The
focused Chromium GUI case passed. In the built-in browser, Act once stopped at
the world breakpoint; Continue reached the actor breakpoint in the same tick;
Step updated the actor property; and Continue completed the tick. Run then stopped
at both breakpoints on successive ticks, and removing a breakpoint while
paused let execution continue. The visible debugger snapshot showed the live
world and actor properties.

DBG-17 removes `Actor`'s three cached copies of its containing world's width,
height and cell size from the debugger property list. They are private engine
bookkeeping fields on `Actor`, not public world or student properties; public
`World` properties remain on a `World` receiver, and other student properties
are unaffected. Runtime smoke asserts that the three fields are omitted while
student `acts` and public Actor properties remain. The focused DBG-14
Chromium simulation test passed against the rebuilt bundle. An initial separate
GUI probe did not reach its actor breakpoint, so it is not counted as evidence
for DBG-17; the runtime smoke is the direct verification for the filter.

Input also remains live while paused. The first Space-release regression failed:
the UI forwarded keyup, but `LocalRuntimeClient` rejected all key/click input
in `debugPaused`, and the error was swallowed by the stage input handler. The
runtime client now permits these input commands while the interpreter is
paused. The stage also forwards keyup for keys it already registered, even if
the debugger pause removed the running/focus condition. DBG-15 passes and
confirms one shot followed by no repeated shots. DBG-16 passes for a click sent
to the stage while paused; `isClicked` consumes it once when execution resumes.

Performance was compared against the pre-debugger bundle from commit `a73216e7`
using two runs of `scripts/benchmark-blueplay.mjs` per bundle, with the debugger
unused. In the representative 180-step scenarios, mean step time was 0.48–0.57
ms for the current bundle versus 0.50–0.59 ms at baseline without shooting;
with shooting, 0.47–0.52 ms versus 0.42–0.44 ms. In the synthetic object-scaling
scenario, current versus baseline mean step times were 0.29–0.31 vs 0.26–0.30
ms at 0 shots, 2.38–2.41 vs 2.27–2.43 ms at 100, 4.47–4.87 vs 4.50–4.53 ms at
200, and 8.56–9.57 vs 8.12–8.76 ms at 400. At 400 shots the measured increase
was 0.4–0.8 ms per tick (roughly 5–9%); the default scenarios were within run
noise. The simulation debugger hook is disabled during ordinary game ticks
when no breakpoints or requested pause are active. These local timings show no
large slowdown in the tested no-debugger workloads; they are not a broad
hardware or project benchmark.

`npm run build:kotlite`, `npm run test:debugger`, focused `npm run
test:debugger:gui -- --grep DBG-14`, `npm run test:blueplay-api`, `npm run
test:blueplay-demos`, `npm run test:i18n`, and `npm run typecheck` passed. The
broader `npm run browser-smoke` stopped at the existing RT-54 expectation in
`scripts/smoke-curriculum-kotlin.mjs:692`: actual exception output includes
`Exception.<init>(Kotlin library)` and `MyEx.<init>(MyEx.kt:1)` stack frames,
while the check expects only `MyEx: y`. That check is outside the BluePlay
debugger change and remains unresolved. No user visual acceptance is claimed.

Still open from the requested acceptance: call-stack selection and per-frame
locals; bounded, expandable object/collection values;
same-frame value-change marks; unbound-breakpoint status and safe remapping on
edits; input/EOF and stale/double command race tests; multiple-main, German,
keyboard, small-viewport and stop-during-run
browser cases. The GUI panel currently shows the current frame's primitive or
type summary only. These are not claimed as completed.

### Delayed val and refreshed feedback attachments — 2026-10-12

2026-10-12, GUI-137 / feedback #12: cancelled report drafts now recapture the
complete current project and matching diagnostics on every opening. Controller
tests passed for functions/classes/tests/resources/README, retained text,
explicit project opt-in, snapshot isolation and matching transmitted JSON.
Chromium feedback tests passed in English/German (2/2), including a Main.kt added
after cancelling and receipt text without the privacy sentence; service delivery
was mocked. The initial browser runs failed because the new test used an invalid
test attachment filename and assumed a main-function template; corrected
fixtures passed. Initial Kotlin build failed during API generation because flow
state was initialized after library AST installation; corrected build passed.
Typecheck (zero errors/warnings), i18n, all six localization browser tests and
all six offline Chromium/WebKit tests passed, including offline German language.
New visual/user acceptance and actual sending to production were not performed.
The downloaded existing issue attachment proves production receipt/attachment
delivery, but it contained an older project snapshot and no original Main.kt.

### Private feedback — 2026-10-10

- User approved committing and publishing the complete feature and wording
  follow-ups on beta/main. Final typecheck: zero errors/warnings; server syntax
  checks passed. No automated tests added/run.
- Reporting help, user-facing documentation and submission receipts now refer
  to the developer/report number instead of GitHub accounts/issues. The storage
  notice retains the actual GitHub destination. Local wording follow-up;
  no automated tests added/run.
- User requested a shorter introduction and contextual storage information.
  Added a header information button for hover, keyboard focus and click,
  describing transmitted data, optional project, server/GitHub storage,
  repository access and retention in German/English. Local follow-up; no
  automated tests added/run. Local screenshot of the opened notice inspected;
  user subsequently approved publication.
- User requested removing the report download. Removed the button, controller
  method and unused translations/styles; adjusted error guidance and user docs.
  Local browser screenshot shows only Cancel/Send in the footer. This follow-up
  remains local; no automated tests added/run.
- Local browser: opened the German sidebar dialog and expanded its JSON preview;
  project inclusion was unchecked and the preview contained no project. Sending
  remained unavailable without the server token. No report was submitted.
- `npm run typecheck`: zero errors/warnings. Hosted and offline builds completed;
  existing formatter/import-meta/chunk warnings remain. Node syntax checks passed.
- `tomkarp/BlueK-Feedback` created private, category labels installed and watched.
  Backend modules deployed to the existing server; `/api/health` returned `ok:true`
  and feedback configuration initially returned `available:false` without a token.
- Restricted non-expiring token installed only in the protected server file;
  daily private-repository access keeps it used during pauses. Main, beta and
  local Vite feedback configuration now return `available:true`. The first beta
  probe returned SPA HTML: Caddy's static fallback was moved inside its own
  `handle`, preserving `/api/*` routing; validation/reload succeeded.
- Main/beta frontends published. Both German dialogs opened with the unavailable
  notice absent and project inclusion unchecked; main screenshot saved. No
  report was submitted by the agent. Source was initially kept local for review;
  the user subsequently approved committing and pushing beta/main.
- End-to-end issue/attachment delivery, retries, limits, dark/offline browser
  behavior and email receipt are not verified. No automated tests added or run.
  Account email preferences remain an owner step.

### BluePlay sounds — 2026-10-08

playSound moved from the frame `sounds` field to the effect channel, so it plays
without a shown world. The Audio toolbar button opens a sound dialog instead of
the “not implemented” notice. Accepted formats: WAV and MP3, at most 1 MB.

- `npm run build:kotlite`, typecheck (0 errors), browser-smoke, blueplay-stage,
  player-worker, i18n (610 messages) and UI helper suites passed.
- Full hosted GUI run **190/190 passed**, including GUI-131 and updated GUI-79.
  Offline build test and offline GUI run 6/6 passed.
- Live dev-server check: one Web Audio source started for a codepad playSound.
  A first GUI-131 draft failed by pressing Enter before Compile finished; the
  test now waits for Start main to become enabled.
- Not verified: audible output, Safari/Firefox decoding, sound in the exported
  player beyond the shared StageAudio code path.

Follow-up the same day: the 13 standard sounds of BluePlay's `sounds/` folder
(BlueJ version, MIT, about 217 KB WAV) are bundled from
`assets/standard-sounds/` like the standard images; the player template grew to
1113 KB. Typecheck, i18n (611 messages), BluePlay browser/stage and player-worker
smokes passed; affected BluePlay, player, localization and regression GUI
selection 42/42 passed; offline build and browser tests passed. Live dev-server
check: `playSound("explosion.wav")` started one Web Audio source. The full GUI
suite was not rerun after this follow-up.

Second follow-up: project sounds can be renamed (GUI-132), standard sounds not.
Typecheck and i18n (617 messages) passed; GUI-131/GUI-132 passed 2/2.

Third follow-up: own images (GUI-133). Sound and image rules share
`projectMedia.ts`; the “not implemented” media notice was removed. Found in
passing, not fixed (no speculative Kotlite work): `listOf(40, 40, false)` is
rejected with “Call argument's type Int cannot be mapped to type
Comparable<Any>”, although Kotlin infers a common supertype.
Full rerun after all follow-ups: typecheck, all smoke/helper suites, i18n
(631 messages), hosted GUI **192/192 passed**, offline build and GUI 6/6 passed.

### Interface languages — 2026-10-08

Checkpoint commit `1d902e8` preceded the language conversion; no push.
English and German catalogs contain 599 messages, grouped into interface,
manual and BluePlay API files. Complete paragraphs keep formatting inline rather
than splitting translations into fragments. Language selection is stored
separately from projects, uses the supported browser language unless explicitly
selected, falls back to English and
updates the app without replacing source or runtime state. The diagram label
`«functions»` remains English; the German Run All Tests button says `Alles testen`.
Kotlin class-type labels retain the exact English terms Open Class, Abstract
Class and Data Class. Translate terminology only when its translation is natural.

Verification:

- Typecheck: **0 errors, 0 warnings**; catalog keys/nonempty values/placeholders
  passed. Static and Svelte architecture checks passed.
- UI, workspace, window-interaction, project-format and project-draft helper
  suites passed.
- Initial conversion run: **185/186 passed**. EXP-10 exposed a newline between
  the translated line label and number; this was fixed with one interpolated
  message. After catalog reorganization and the browser-language default change,
  the complete GUI suite passed **188/188**. The final affected selection passed
  **11/11**, including a subsequently added German BluePlay-reference case.
- Nine GUI-130 cases cover regional browser locales, unsupported-language
  fallback, saved-choice precedence, invalid/unavailable storage, persistence,
  a second page, native confirmation, switching back, editor Undo/search,
  unchanged live objects/source/signatures, Kotlin class-type terminology,
  complete formatted paragraphs, German state actions, small help layout and
  verbatim English compiler/runtime errors.
- Offline build/ZIP and **6/6 file:// browser cases passed**, including the new
  German language/help/persistence case. Existing offline execution includes
  Chromium and WebKit; the new language case uses Chromium.
- Agent inspected German help/state screenshots. No user visual acceptance,
  actual Windows browser run or exhaustive inspection of every German tooltip
  is claimed. Early migration/test-fixture failures were corrected before the
  final affected run.

### Bundled user manual — 2026-10-08

The Help action opens a nine-section English manual with a brief introduction,
workflow instructions, examples and reference entries. Platform-aware shortcuts
remain supplied by the existing UI owner. Frequently encountered Kotlin limits
are included; detailed maintained references link to GitHub. The manual is
compiled into hosted and offline apps. Content scrolls independently of Close;
navigation adapts to narrow windows. No runtime/state behavior was changed.

GUI-129 covers every section, terminology, state replacement rules, examples,
links, shortcuts, scroll reset, Close/Escape, reopening, focus and dark mode.
The affected hosted Chromium selection (GUI-80, GUI-110, GUI-129) passed 3/3;
the freshly built file:// manual test passed 1/1 with HTTP blocked. Svelte check
passed with 0 errors and 0 warnings. Desktop 800×600, narrow 390×600 and dark
screenshots were inspected. The initial typecheck found an unescaped literal
brace in the Svelte text; it was fixed, and all affected checks were rerun.
That initial browser run had one startup failure from the same compile error.
This is targeted verification, not a rerun of the complete regression suite.
User visual acceptance is pending.
Production frontend build and diff whitespace check passed. Vite reported
warnings about the runtime-resolved interpreter URL, formatter's externalized
Node module and bundle size; no build errors occurred.

Editorial follow-up: removed obvious scrolling/window/read-only instructions
and repeated explanations of Get, settings, state preview and test actions.
Compressed draft and compatibility wording; retained preparation replacement,
replay, autosave and runtime caveats. Text-only changes were reviewed and the
diff whitespace check passed; browser checks were not repeated for this edit.
Second editorial pass removed internet-link and large-world scrolling reminders,
the supported-language feature inventory and advanced numeric/callback details
covered by the references. Compressed resource, default-class and preview
instructions. Formatting and diff whitespace checks passed; no behavior changes.
Help geometry follow-up: removed the subtitle and made dialog height depend
only on viewport height (24 px total outside margin), keeping section changes
from resizing or recentering it. Extended GUI-129 checks identical bounds across
all desktop sections, narrow viewport bounds and absent subtitle. Affected
Chromium test passed 1/1; diff whitespace check passed. User acceptance pending.
Editorial follow-up: removed the Outside BlueK/JVM setup subsection from the
built-in manual at the user's request. Diff whitespace check passed; text only.

### View controls and application utilities — 2026-10-08

The toolbar retains terminal/inheritance/test-visibility controls as one view
group. Download, Help and Settings now form an equal-sized icon-only group at
the bottom of the sidebar, below the testing disclosure, separated by a subtle
rule. Utilities remain visible when testing is collapsed or expanded. State
ownership and dialogs remain in their existing controllers. GUI-110 extended
for placement, dimensions, disclosure independence, help/settings actions and
800×600 accessibility. Existing offline/name tests updated for the new location.
Verification: Svelte check passed with 0 errors and 0 warnings. The affected
Chromium selection (GUI-63, GUI-74, GUI-80, GUI-110 and GUI-111) passed 7/7.
The first launch was blocked by sandbox EPERM while binding the local server;
the approved rerun completed successfully. The 800×600 screenshot was visually
inspected: utilities and expanded testing actions remain visible. User visual
acceptance is pending.

Spacing follow-up: reduced the gap below the testing arrow and the utility
group's top padding.
The initial 6 px assertion exposed a remaining 12 px layout gap; after the
adjustment the affected Chromium test passed 1/1. Following the user's revised
feedback, the separator now has 4 px above it and 6 px padding below it.
GUI-110 verifies both distances and passed 1/1 again. Visual acceptance of this
latest spacing is pending.

Testing disclosure placement follow-up: the arrow now sits directly below
Start main, pointing down when closed and up when open. Testing actions expand
below it in normal layout flow. The flexible spacer follows testing and keeps
the utility icons at the bottom; the earlier negative spacing override was
removed. GUI-110 verifies placement, both arrow directions, expanded actions
and utility accessibility at 800×600: Chromium passed 1/1. Svelte check passed
with 0 errors and 0 warnings; diff whitespace check passed. The expanded
800×600 screenshot was inspected; user visual acceptance remains pending.

Utility separator follow-up: removed the line above Download, Help and
Settings in both themes. GUI-110 checks that no top border remains; the
affected Chromium test passed 1/1 and the diff whitespace check passed.


### Documentation reorganization — 2026-10-08

README reduced to an English user overview; usage and Kotlin limitations moved
to dedicated pages. Developer contracts are linked from AGENTS.md; all maintained
project docs are English. Completed implementation prompts and repetitive
historical narratives removed, while stable regression IDs, essential contracts,
actual result summaries and known acceptance gaps remain. External reference
content/licenses remain unmodified. No runtime/UI behavior changed in this step.
Local-link/heading validation passed for 19 Markdown files and 73 links.
All 27 referenced npm commands exist. All 253 regression rows, including the
historical duplicate IDs, match the prior register. Markdown fences/table rows
and git diff --check passed. This documentation-only change did not rerun
runtime or browser suites; the results below are dated historical evidence.

### README and offline notice — 2026-10-08

- Read-only remote HEAD check: main at 7ad5149 matched origin/main; its README
  already supported primary constructors together with init. Only companion
  initialization timing remains a known difference.
- Actual bundle constructor probe passed: primary constructor/init produced
  Rex; delegated secondary constructor produced Bello! with the intended order.
  Existing smoke-curriculum-kotlin.mjs also passed, including RT-83.
- Offline notice/link work followed local checkpoint commit 470320c.
  Warning and GitHub report link were moved into one colored box below the
  instructions. GUI-63 passed 1/1 in Chromium at 800×600, including Cancel,
  Escape and actual ZIP download. Screenshot inspected; no issue submitted.
  Typecheck: zero errors/warnings. Dark colors implemented, not separately
  visually verified.

### Browser drafts — 2026-10-07

- Checkpoint commit e325e20 preceded storage work; no push.
- Initial browser run 5/6 passed: hash-only link reimport failed. Navigation
  handling fixed; affected GUI-67 tests adjusted for automatic reload.
- Initial helper lock-release assertion and mixed Svelte event syntax failed;
  fixed. Initial offline run 3/4: template dialog closed before async loading;
  fixed, then 4/4 passed in Chromium/WebKit over file://.
- Final draft cases 9/9 passed, including real browser-process restart, same-tab
  replacement, duplicate-tab ownership, migration, storage failure and deletion.
  Two transient reload/dialog failures passed on unchanged repetition.
- First full GUI run stopped after 42 passes to incorporate deletion controls.
  Next full run 176/177: stale offline-control locator failed. Locator fixed;
  full repetition **177/177 passed**.
- Later review fixed unchanged BFCache fingerprint reclaim and JSON field-order
  normalization; helper reproduction first failed then passed. After these
  changes, affected browser/offline run **18/18 passed**: nine draft cases,
  five existing GUI cases and four offline cases. The full 177 run preceded
  these final fingerprint fixes; it was not rerun afterward.
- Final typecheck zero errors/warnings, draft/project-format/workspace helpers
  and both architecture smokes passed. build:svelte passed with known bundle/
  formatter warnings.
- Built-in browser: startup notice and Recent work visibly inspected. Native
  Delete-all confirmation was not accepted; CUA cancellation hit a CDP timeout.
  Manual cancellation check blocked; automated confirmation/cancellation passed.
  Actual browser BFCache restoration and automatic tab-session restoration are
  not separately proven by these tests.

### Testing/state review — 2026-10-06–07

Runtime/format/JVM portability checks and targeted Chromium workflows passed
for reduced kotlin.test, state chronology, shared references, recording, empty
classes, inspector-getter exclusion, defaults and link loading. GUI-109's targeted
testing.spec.ts run passed 7/7; GUI-112 and GUI-110 targeted checks also passed.
Preview highlighting/settings and small-viewport Cancel access were checked;
manual user acceptance remains distinct from automated results.

### Earlier implementation evidence — 2026-09-15–10-06

Earlier detailed logs are consolidated into this register and executable cases,
rather than repeated step-by-step narratives. Recorded checks included:

- ARCH-07/08: combined regression runs including **135/135 GUI tests**, plus
  workspace/window helpers and architecture checks. Agent visual review recorded;
  no user acceptance implied.
- RT-07: reference/runtime checks and **3/3 Chromium reference tests**.
- RT-25: runtime smoke and **6/6 new main-selection browser tests**, with related
  existing main/reset checks.
- GUI-62: **4/4 Chromium/WebKit offline checks** on 2026-10-01.
- RT-37–46: built-bundle suspension, exceptions, substring, call limits,
  forward declarations and smart-cast checks; original failures reproduced
  before correction. Distinct browser checks are indicated in the register.
- RT-47/GUI-91: independent BlueJ API audit, signature/call tests, original
  student files, actual canvas pixels and agent screenshot review. No JVM/BlueJ
  run or pixel-perfect AWT parity claimed.
- RT-50: bundle checks and **three Chromium cases** for nullable for subjects.
- RT-51–100: runtime tests against the checked-in bundle, targeted browser
  cases where recorded, and a separate pinned Kotlin conformance attempt.
  Remaining deviations are documented in kotlin-support.md/kotlin-surface.md.
- PERF checks distinguish measured timing from enforced thresholds; no general
  FPS/memory guarantee. EXP checks distinguish Chromium/WebKit from actual
  Safari/Firefox and audible output.

Future entries should record date, exact affected checks, result and limits;
keep detailed cases in tests and avoid accumulating duplicate narratives.

### BluePlay labels — 2026-10-08

- Issue 23: German UI now keeps the English names of BluePlay controls
  (Reset, Act, Run, Pause, Speed), including accessible button labels and the
  German help references. Localization smoke asserts the required labels;
  `npm run test:i18n` passed (599 messages), and `npm run typecheck` passed
  with zero errors and warnings. Browser visual acceptance not performed.
- Follow-up: the visible reset button had still used the shared German
  `Zurücksetzen` label. It now uses the BluePlay-specific English `Reset`;
  localization smoke asserts it. `npm run test:i18n` passed (600 messages),
  and `npm run typecheck` passed with zero errors and warnings. Browser visual
  acceptance not performed.

### BluePlay terminology — 2026-10-08

- BluePlay product copy, import/runtime explanations and the New Project
  information dialog now describe BluePlay as a library, including its
  worlds, actors, images, sounds and `act()` simulation loop. `npm run
  test:i18n` passed (600 messages), `npm run typecheck` passed with zero
  errors/warnings, and `npm run build:kotlite` passed. BluePlay UI source names
  and serialized element IDs now use library terminology. The archived BlueJ
  reference fixture remains verbatim as source material for its separate import
  test; it does not define BlueK's BluePlay terminology. Generic test-framework
  wording is unrelated and unchanged. After renaming the IDs,
  `npm run test:project-format` passed and the repeated typecheck passed with
  zero errors/warnings.


## Runnable sharing and export choices — 10 October 2026

- Save / Export now separates editable BlueK projects from runnable programs.
  Program links and HTML use the same player and option payload; older HTML
  retains its defaults. BluePlay cannot hide its buttons without autostart.
- Passed: typecheck (0 errors/warnings), i18n, player/hosted builds, static and
  Svelte architecture checks, workspace controllers, program-export helpers
  (including URL size limit, offline and /BlueK/ paths), and share-service tests
  with a temporary SQLite database (roundtrip, options, 30-day expiry/cleanup).
- Browser evidence: existing HTML/player cases EXP-01–12 passed (13 cases,
  including WebKit file://). New EXP-13–15 and GUI-118/119 passed (11 cases);
  localization and affected GUI-22/23/44/67, RT-33 passed in the preceding
  20-case focused run. API calls in EXP-14 are mocked; SQLite behavior is checked
  independently by `test:share-server`.
- Offline package: all six Chromium/WebKit file:// cases passed, including HTML
  export and German language/manual. Agent inspected the desktop and German
  390×720 export-dialog screenshots. The mobile dialog scrolls to its remaining
  text/actions; user visual acceptance has not yet been recorded.
- Initial browser run: 14/22 passed. EXP-14 found that the developer program-code
  link was missing from explicit project import detection; fixed and rerun.
  Seven BluePlay failures came from an invalid test fixture mixing a class and
  top-level main in one file; split into valid files and rerun successfully.
- Sandbox initially prevented local listeners and browser startup; those checks
  subsequently passed with approved execution outside the sandbox.
- Local development/share servers run on 5173/8787 for user testing. Entire
  `server/data/` is Git-ignored; no stored data is tracked. Production short
  program links require the updated service. No deployment or commit performed.


Follow-up — 10 October 2026: removed the player's execution-status label and
added **Show project name** to all runnable exports. Turning it off hides the
heading and uses a generic tab title while preserving the saved project name.
With name, download and developer link off, there is no header.

- Passed: typecheck (0 errors/warnings), i18n (717 messages), player/hosted builds,
  export-format/URL helpers and real share-service checks including boolean
  validation and roundtrip for `showProjectName`.
- Actual browsers: 23/23 HTML/player/program-link cases passed in Chromium,
  including the existing WebKit player case; 6/6 offline Chromium/WebKit cases
  passed. Short-link API calls in GUI coverage remain mocked; the service test
  uses a temporary SQLite database. Agent inspected the updated German mobile
  options screenshot. User visual acceptance is pending.
- Local share service restarted with the updated validation; development server
  remains available on 5173. No commit, push or production deployment.


Follow-up — 10 October 2026: the Save / Export window now keeps fixed dimensions
bounded by the viewport (760×680 on desktop). Only its content scrolls, keeping
Cancel visible. Program full link, short link and HTML actions share one options
panel labelled **For links and HTML**; all three actions have the same styling.

- Passed: typecheck (0 errors/warnings), i18n and hosted build. The 22-case
  focused Chromium run covered HTML/program exports and GUI-118/119. EXP-17
  checks unchanged bounds across project/program, six checkbox changes and
  view changes for English/German at 1440×1000, 800×700 and 390×720.
- A separate actual browser export test confirmed identical settings in the
  full URL, stored short-link payload (mocked API) and downloaded HTML. All six
  offline Chromium/WebKit cases passed after the layout change.
- Agent inspected German desktop/mobile screenshots; user visual acceptance is
  pending. Local development/share servers remain running. No commit or push.

### Vim insert mode — 2026-10-10

GUI-68: reproduced the existing bug on `main` in Chromium: the first inserted
character changed the mode back to Normal. `Language.editorPhrases` now derives
one stable object per locale, avoiding language-extension reconfiguration on
every source update. New browser cases type multiple characters after `i` and
`cc`, then check Escape and undo in English and German. Both cases passed in
Chromium and WebKit. The focused Chromium run passed 12/12 cases (GUI-42,
GUI-68 and GUI-130), and the rebuilt offline GUI-130 case passed 1/1.
`npm run typecheck` passed with zero errors/warnings; `npm run test:i18n`
passed (666 messages). The user confirmed the local Vim fix works on 2026-10-10.

### Unified share-link addresses — 2026-10-11

EXP-18 at the time used `?p=<code>` and `?run=<code>`; path forms use
`/bluek/<code>` and `/run/<code>` below the configured deployment base.
`/bluek/` can open the project part of a runnable code; manual code import can
also retrieve it. Historical fragment and `/load/` coverage below records
behavior before the retirement recorded on 2026-11-17.

- Passed: typecheck (zero errors/warnings), hosted/player/offline builds,
  program-export helpers, workspace controllers, static/Svelte architecture.
- Chromium: 38/39 focused export/link/GUI-118/119 cases passed. EXP-17's payload
  comparison still looked for the old `play` fragment; after correcting that
  test fixture to `run`, its isolated rerun passed (1/1). Selected main,
  complete options in full/short/HTML exports, expiry, README/state options,
  legacy `/load/` loading and URL cleanup were covered.
- WebKit: all five targeted program-link cases passed. Production routing tests
  passed in Chromium and WebKit against an actual `/BlueK/` build with a SPA
  fallback, covering all four generated URL forms, source retrieval from a
  run code, transitional `/load/`, no IDE code/CSS preloading and no project
  drafts created by the player. API fixtures are mocked; unchanged storage
  validation/expiry has separate share-server coverage.
- Offline: all six file:// cases passed, including HTML export and WebKit.
  Manual user acceptance of the new URL format remains pending.

### Share-link error handling — 2026-10-11

EXP-19/20, GUI-138: the share service decides which view a code may open
(403 for a runnable code with “Open in BlueK” disabled, 409 for a project code
under `/run/`); the client words every reason from the catalogs. Two defects
found during review were fixed: a failed IDE link overwrote the tab's draft
with an empty project, and manual code import reset the URL to `/` below a
deployment prefix.

- Passed: typecheck (zero errors/warnings), i18n (729 messages), static/Svelte
  architecture, program export, share server (editable programs and 400/403/
  404/409 replies), workspace controllers, project drafts, player worker, UI
  behavior, player build and offline 6/6.
- Full Chromium GUI suite: 217/218. GUI-63 failed because `bbf50d9` removed the
  offline dialog's GitHub bug link without updating the test; unrelated to this
  change. The test now checks the private report button instead: it closes the
  offline dialog and opens the report dialog without sending anything (1/1).
  After the final link-decoding and GUI-138 edits,
  37/37 link/draft/export and 19/19 player/HTML/offline cases passed.
- `smoke-share-routing.mjs` now runs against the real share service with a
  temporary database instead of mocked replies; passed in Chromium and WebKit.
- Agent end-to-end check (production builds at `/` and `/BlueK/`, real service,
  Chromium/WebKit): 64/64 after updating its own expectations for capitalized
  codes and blocked `/bluek/`. Offline hash navigation with a kept draft and the
  empty template's error without links passed in Chromium and WebKit.
- Pending: user acceptance; deploying the share service together with the
  frontend.

### Compiler diagnostic wording — 2026-10-11

- GUI-64: the English diagnostic omits `SemanticException` and its subclasses;
  English/German editors retain the correct file, line and error marking. German
  error categories say “Kompilierfehler”. Student runtime exceptions retain
  their Kotlin class names. The existing “Keine Attribute” translation is kept.
- Kotlin build, curriculum smoke (including the new diagnostic cases), runtime
  state integration, typecheck and translation catalog checks passed.
- Chromium: GUI-64 and all hosted/offline GUI-130 cases passed 10/10. EXP-10
  HTML export and EXP-03 standalone player also passed with the concrete type
  mismatch message and no internal exception class name.
- The new runtime assertion failed against the old bundle as expected. The
  first browser selection passed 4/6; the two new cases used the wrong editor
  accessible name. Correcting their locator produced the passing run above.
  Initial sandbox restrictions on Gradle's cache and the local test port were
  resolved by approved retries.
- User visual acceptance remains pending.

### Definite assignment and nullability follow-up — 2026-10-13

RT-117/118: frozen b98dbe4 was independently compared with Kotlin/JVM 2.2.21.
Of 118 original examples, 56 differed in acceptance or runtime results. The
final matrix adds suspension and complete Core contract checks (120 fixtures).
The two historical RT-115 conformance failures, kt12908 and the Nothing getter,
are addressed by the general completion/initialization rules. See
[the focused comparison](kotlin-flow-state.md) for scope and rejected hypotheses.

- Final checked bundle: all 120 split-project cases passed; accepted programs
  execute with matching output and invalid programs fail analysis without
  effects. Kotlin/JVM comparison passed all 120 across recorded runs of
  96 + 11 + 3 + 4 + 1 + 1 + 4. Diagnostic wording is not required to be identical.
- Final sessions/helpers: curriculum, runtime-state, references, testing
  lifecycle/fixtures/recording, project-format and Codepad flow passed. Earlier
  affected language checks on the same flow implementation passed all 71
  control-flow fixtures plus format, generics (49 boundaries and suspended
  inline), argument/reachability diagnostics and the expanded Kotlin surface
  (274 supported, four known gaps, 19 messages).
- Actual Chromium: all 31 affected cases passed after the final project-file
  rule; 16 new cases cover practical accepted/rejected programs in English and
  German, alongside the prior diagnostic cases. User acceptance in Safari
  remains separate and pending.
- Interpreter rebuild and hosted/player/offline builds passed. Typecheck found
  zero errors/warnings; i18n matched 737 messages. The final benchmark passed
  all thresholds, including 10,000 lambda creations and Space Invaders compile.
- Intermediate conformance passed all 832 saved baseline entries (842 total
  passes); a competing-load run later timed out on three baseline cases.
  An isolated rerun passed all 832 (843 total, 11 beyond the saved baseline).
  Final bundle confirmation also passed: 2,933 total tests, 2,453 in scope,
  843 pass, 14 wrong results, 1,592 errors and four timeouts; every saved baseline
  entry passes. The remaining corpus differences are not claimed repaired; the
  baseline was not rewritten.
- Initial GUI run passed 23/31: eight empty-terminal assertions queried a panel
  that is absent before execution. Corrected selection passed 16/16 and final
  full selections passed 31/31. An intermediate curriculum failure exposed a
  stale fact after conditional assignment; joining only continuing alternatives
  repaired it and added positive/negative regression cases. A development build
  needed nullable-key/member-type corrections before the passing final build.

### Kotlin return paths and if-conditions — 2026-10-13

RT-115/116: all three suspicions were reproduced independently before source
edits on clean d4c83c7. Kotlin/JVM 2.2.21 rejected them during compilation;
BlueK accepted them, then failed at runtime in cases 1/3 and returned false in
case 2. See [the versioned comparison](kotlin-control-flow.md) for messages,
positions, execution results and the distinct class/main file-format boundary.

- Final bundled session: 71 semantic fixtures and the format boundary passed.
  Official compiler: the same 72 fixtures passed across runs of 68 + 2 + 2,
  including all requested valid alternatives, throw/Nothing, try/finally,
  reachable/unreachable loop exits, nested labeled lambda returns and invalid
  Int/String/Boolean? conditions. Accepted programs executed in both runtimes;
  deliberately infinite methods were compiled but not called.
- Existing helpers/runtime: curriculum, generics (49 boundaries plus suspended inline),
  argument/reachability diagnostics, Kotlin surface (269 supported, four known
  gaps, 19 messages), runtime state, reference lifetime, typecheck (zero errors
  and warnings) and i18n (737 messages) passed.
- Actual Chromium: all 15 affected cases passed, including the six new cases
  for rejection before main and successful correction/execution in English and
  German, plus GUI-64 and RT-111/112/113. User visual acceptance and a separate
  Safari application run remain pending.
- Interpreter rebuild and separate hosted/player/offline production builds
  passed with existing bundle-size/import-meta/externalization warnings.
  A redundant combined build attempt was blocked by sandbox access to the
  Gradle cache; the earlier authorized interpreter build and the separate
  frontend/package builds completed.
- The final broad conformance command failed: 2,933 tests, 2,453 in scope,
  837 pass, 14 wrong results, 1,598 errors and four timeouts. Its two baseline
  losses, `controlStructures/kt12908.kt` and
  `controlStructures/returnsNothing/propertyGetter.kt`, reproduce identically
  with the unchanged baseline bundle. These are pre-existing definite-val
  initialization gaps; no additional baseline losses were introduced and the
  baseline was not rewritten.
- Initial development builds exposed native placeholder-body validation and
  Nothing special-method ambiguity; both were corrected. A test's ambiguous
  `println(error(...))` call also failed in Kotlin and was replaced with a
  unique Boolean parameter. Final language/browser runs passed afterward.

### 2026-10-12 — Terminal auto-clear preferences (feedback #13)

Settings adds three default-off preferences: interactive calls (methods,
functions and constructors together), Codepad and Start main. The code tip is
`print("\u000C")`; explicit program clearing remains independent. Action
origins are supplied by the workspace controllers, so inspector getters and
BluePlay ticks do not clear output. Preferences persist outside project data;
the dialog scrolls within small viewports.

- Helpers/checks: typecheck (0 errors/warnings), workspace controllers, i18n,
  Codepad flow, UI behavior and Svelte architecture passed. Hosted production
  build passed with Vite asset/externalization/chunk-size warnings.
- Actual browsers: all eight GUI-139 behavior cases passed in Chromium across
  the targeted runs and 8/8 passed in WebKit. The affected selection also passed all 19 existing call-activity,
  localization and main-selection cases; six terminal/settings regressions
  (GUI-12/13/15, GUI-39/40/71 and both GUI-74 meanings) passed. The fresh
  offline build passed its German language/settings case without HTTP requests.
- Initial runs had test-fixture failures (a Codepad binding was not on the
  bench, an incorrect world label, and clicking disabled Invoke).
  Corrected fixtures passed; no remaining functional failure or blocker.
- Agent visual inspection: German settings at 800×600 and 390×520. User visual
  acceptance and a separate run in the Safari application remain open.

### BluePlay integration — 2026-10-18

BlueK became the only maintained version of BluePlay and keeps everything it
needs from the BlueJ version itself; no file refers to an external BluePlay
source any more. docs/blueplay.md took over the original
documentation (minimal example, project structure, per-class explanations,
examples and API tables) adapted to BlueK, with its four diagrams in
docs/img/ (Actor.image shown as `Image?`, opaque overview background). The
original collision test was added unmodified to the BlueJ reference fixture and
its cases were ported to the built-in library (RT-119); the high-resolution
source graphics are in assets/standard-images-originals/, which the
standard-image build does not read. The New Project information link now opens
the BlueK documentation (GUI-144). In the reference fixture only the first
download step of API.md changed: it no longer contains a download link.

- Helpers/checks: `smoke-blueplay-browser.mjs` passed including RT-119, and a
  temporary mutation of one expectation failed as intended. `test:blueplay-api`,
  `test:i18n` (737 messages) and typecheck (0 errors/warnings) passed.
  `build:standard-images` left the generated modules unchanged.
- Actual browsers: GUI-01 and GUI-144 passed in Chromium; all six GUI-130
  localization cases passed.
- Agent visual inspection: the German information panel with its link at
  800×600 in the dev server.
- Not performed: the full GUI suite, WebKit, rendering of the new docs on
  GitHub and user visual acceptance.

### BlueJ export — 2026-10-18

Save / Export → Export BlueJ Project (.zip), previously a disabled
placeholder, now downloads a BlueJ 6 project folder (EXP-21, GUI-145). BluePlay
projects receive the JVM library, maintained in assets/bluej-blueplay/ and
generated into the bundle by `build:standard-images`, plus all 29 standard
images and 13 standard sounds. Test classes are omitted because BlueJ 6 ships
no kotlin-test; own MP3 sounds are exported unchanged although BluePlay in
BlueJ plays WAV only. Only a project with test classes or MP3 sounds gets a
notice naming them, which stays until closed (GUI-146); the dialog text no
longer mentions either. BlueJ
import now leaves unchanged standard media of BluePlay projects as standard
resources, so an export/import round trip adds no files.

- Helpers/checks: `test:bluej-export`, `test:project-format`, `test:workspace`,
  `test:i18n` (737 messages), Svelte architecture and typecheck (0 errors/
  warnings) passed. Exports of all four bundled examples compiled with kotlinc
  2.2.21, including Space Invaders against the BlueJ BluePlay library.
- Actual browsers: 83/83 Chromium cases passed in the BluePlay, HTML export,
  program link, offline, project draft, testing and localization specs,
  including GUI-145 and EXP-17. After the conditional notices were added,
  GUI-145, GUI-146 and all seven EXP-17 cases passed again (9/9). After the
  notice became closable instead of timed, GUI-145/146 passed again, and the
  13 project-draft and link-notice cases (including GUI-44 and GUI-138) passed. The first GUI-145 runs failed on test mistakes
  (a library assertion on the wrong file, an unaccepted replace confirmation);
  corrected test passed.
- Open / Import now names BlueK JSON and BlueJ projects as ZIP or folder
  (folders by drag and drop), and its file chooser also accepts .zip; the user
  had imported an exported project both ways. GUI-22 first failed because it
  still expected the old disabled BlueJ export button; after updating that
  expectation it passed. The full GUI suite then passed in Chromium (275/275).
- Agent visual inspection: German Save / Export dialog, the German test-class
  notice and the German Open / Import drop zone at 800×600 (downloads
  suppressed in the dev server).
- Not performed: opening or running an exported project in BlueJ, MP3
  behavior in BlueJ and WebKit.

### HTML export label — 2026-10-18

“Export as HTML” / “Als HTML exportieren” no longer carries “(Beta)” in the
export dialog, the help and the user guide. EXP-08 now also checks that the
button contains no “Beta”. Typecheck and i18n passed; the HTML export,
localization, offline and program-link specs passed in Chromium (37/37). The
remaining stage notes (testing in alpha, offline version little tested) are
unchanged.

### Accounts, private storage and static/API split — 2026-10-22

Step 1 adds optional pseudonymous accounts, owner-only private projects,
immutable seven-day public copies, content reports and a protected local
operator CLI. New links carry query identifiers only. Old stored payloads keep
their deadlines; old full-content links remain readable behind one compatibility
gate without an invented shutdown date. No inf-schule/SVN work, live migration,
DNS change, deployment, commit or push was performed.

- Helpers/builds: typecheck (zero errors/warnings), i18n (812 messages), static
  and Svelte architecture, `test:ui`, `test:project-format`, `test:project-drafts`,
  `test:workspace`, `test:program-export`, `test:bluej-export`,
  `test:bluej-selection` and `test:publication-policy` passed. The latter checks
  every one of the 42 shipped images/sounds against client/server validation,
  rejects same-name counterfeits and preserves private inputs. Player, offline
  and Svelte production builds passed. Standard-media regeneration left the
  existing frontend modules unchanged and created the API checksum manifest.
- Actual service: `test:share-server` passed with a fresh/legacy temporary SQLite
  database and restart. Covers account isolation, password changes and revoked/
  expired sessions, target-account waits without an IP ban, exact CORS/CSRF,
  revision conflicts, independent copies, nested program validation, direct
  standard-media uploads, 1 MiB UTF-8 limits, repeated publications from one IP,
  anonymous reports, CLI review/block, production `__Host-` cookie attributes,
  all public read paths, seven-day reads,
  identifier tombstones and account/report cleanup. An expired cookie does not
  disable anonymous publication. Technical feedback remains a separate route.
- Actual browsers: 34/34 focused publication/cloud/link/state cases passed;
  follow-up mobile dialog checks passed (10/10), followed by the final cloud
  receipt/publication cases (7/7). BlueJ export/reimport and conditional notices
  also passed (GUI-145/146, 2/2). Earlier player, HTML export, localization,
  testing, draft and feedback cases were exercised in their focused runs;
  corrected failures are described below. The real separate-origin API/static
  production integration passed in Chromium and WebKit at both `/` and
  `/BlueK/`: direct query links, legacy 404 path fallback, report/administrative
  block and publication. At the root it also exercises real cookie registration,
  login/logout, password change, private create/load/update/delete and restored
  local execution with the API blocked. This is a local browser integration,
  not a live GitHub Pages/DNS/TLS test.
- Offline: 6/6 actual file:// Chromium/WebKit cases passed with all HTTP blocked,
  including Kotlin execution/input, drafts/JSON, templates/standard BluePlay
  media, formatter, HTML player, bundled help and German settings. Account,
  publication and full-content-link generation controls are absent.
- Failures resolved: the initial sandbox prevented loopback binding; the
  authorized local-server run passed. Browser tests exposed the new account
  dialog's legacy-component reactivity issue, fixed by using Svelte runes.
  Stale full-link/30-day expectations, an extensionless downloaded-JSON test
  fixture, a receipt-modal test sequence and a German wording expectation were
  corrected. A workspace helper needed the new build-time API variable.
  WebKit exposed a transient duplicate status announcement, now avoided.
- Agent visual inspection: German account/error dialog and program export at
  390×720; JSON backup remains in the export footer. Human visual acceptance
  remains pending. Build warnings about the existing formatter's Node/import.meta
  fallback, runtime asset URL and chunk sizes remain; tested execution succeeded.
- Not performed: full `test:regression`, Kotlin rebuild/conformance (no Kotlin
  changed), live-database migration, actual DNS/Pages/TLS/Caddy operations,
  deployment, production load/capacity and Safari application testing. Beta
  retains its existing static host. Daily report review, finite backups, capacity
  monitoring and live acceptance are operator responsibilities documented in
  [deployment](deployment.md). No aggregate disk quota was invented.

### Publication lifetime by authentication — 2026-10-25

Anonymous project and program publications retain the seven-day lifetime.
Publications created with a valid signed-in account now expire after 30 days.
The API includes the selected lifetime in its receipt so the confirmation UI can
show the server's decision. Existing publications keep their stored deadlines;
reads still do not extend them. `test:share-server` passed against temporary
SQLite, verifying seven- and 30-day project and program deadlines within five
seconds. `test:i18n` passed (882 messages); typecheck reported zero errors and
six warnings. The Svelte production build passed with the existing accessibility,
runtime-asset and chunk-size warnings. Focused GUI-138 and EXP-14 passed 2/2;
EXP-21 confirmed the UI shows the server-reported 30 days (1/1). The first GUI
run exposed a stale number-word assertion and a missing replacement confirmation
in GUI-138; both were corrected before the passing rerun. Content reporting
remains deferred at the user's request. Full regression and live deployment were
not run.

### Production deployment and inf-schule handoff — 2026-10-26

Main and beta are synchronized at commit `3236b673`. Main static files are
served directly by GitHub Pages at `bluek.online`; the production API remains
on `api.bluek.online`. Beta static files, API and SQLite database are separate
on the existing host, with beta starting from its own empty database. Beta
technical feedback is enabled with the existing shared feedback credential.
The Pages, production API and beta deployment workflows completed successfully
for the cutover. DNS, HTTPS and live health checks for Pages and the production
API returned successfully; prior cutover checks also confirmed the beta site,
beta API and feedback configuration. The old Main static Caddy host was removed;
the user subsequently removed the `www.bluek.online` Caddy redirect so GitHub
Pages can handle the canonical-domain redirect.

Inf-schule chapter links and the sender target now open `bluek.online`; the
changes were published and tested on the live inf-schule pages (user confirmed,
2026-10-26; browser/device and detailed manual outcomes not supplied). The
automated handoff suites remain the separate Chromium 14/14 and WebKit 14/14
results recorded above. No load/capacity measurement is recorded. Inappropriate
content reporting remains out of scope at the user's request. The handoff uses
its independent one-shot import protocol and remains supported after the
full-content link retirement recorded below.

### New, Open, Save and Share navigation — 2026-10-22

The classic workspace and sidebar remain in place. New groups templates and
examples; Open groups browser drafts, private account projects, local/BlueJ
imports and shared codes. Save owns BlueK downloads, private saves, BlueJ ZIP
and HTML export. Share owns public project/program copies. Account settings
are separated from the existing view toggles. Contextual authentication returns
to Open or Save without an implicit upload. Program options are shared with
HTML export; the former blanket JSON footer action is now the main Save choice.

- Helpers: typecheck (zero errors/warnings), i18n (829 matching messages),
  workspace controllers, UI behavior, static architecture and Svelte
  architecture passed.
- Chromium: 45/45 HTML export, program-link, browser-draft, BlueJ-import and
  localization cases passed; 13/13 focused toolbar, BlueJ export/reimport,
  project-link/state and sidebar/view-toggle cases passed. Final navigation
  and cloud cases passed 9/9, including English/German Save bounds at 390 px,
  contextual authentication, explicit upload, project opening/deletion and
  malformed receipts. Initial EXP-08 failed because its generic Save selector
  also matched Save state; exact button matching fixed it and the later
  45-case run passed.
- Real separate API/production builds: routing smoke passed in Chromium and
  WebKit at `/` and `/BlueK/`, including public/legacy links, reports/blocks and
  publication. Root runs also passed real cookie accounts/password changes,
  private CRUD through the new dialogs and execution during an API outage.
  These runs use temporary SQLite data, not a production database.
- Offline: all six file:// Chromium/WebKit tests passed with HTTP blocked.
  The downloadable offline package was rebuilt with the new navigation.
- Agent visual inspection: German desktop toolbar, Save and Share, plus Save
  at 390×844. The Share description still mentioned file exports; it was
  corrected in both catalogs and the i18n check passed again. Human visual
  acceptance remains pending. Existing formatter/import.meta build warnings
  remain; offline execution and formatting tests passed.
- At the initial storage implementation review, the full regression suite had
  not yet been run. Kotlin rebuild/conformance (no Kotlin changes), live
  deployment, production migration, commit and push were not performed.
- Full-suite follow-up, 2026-10-22: `npm run test:regression` passed all stages
  through `test:testing`, then stopped at the unchanged Kotlin-surface fixture
  `ScP.toString().startsWith("ScP")` (actual `false`, expected `true`). No
  Kotlin source or generated interpreter bundle was changed. All remaining
  script stages were run separately and passed, including offline (6/6) and
  GUI (324 cases). Three GUI assertions failed on first run: two exact-text
  expectations included unrelated rendered text/stack frames, and the template
  test still expected the old spacing/note instead of the new section labels.
  Their assertions were updated and the three affected GUI cases passed on
  focused rerun. The Kotlin-surface mismatch remains open; no full rerun after
  those test-only updates was performed.
- Share-code entry follow-up, 2026-10-22: shared project codes display in
  4-4-4 groups; opening accepts grouped codes and pasted full links. Focused
  Chromium checks EXP-14, EXP-15 and NAV-06 passed (3/3). Codes retain 12
  characters because public read endpoints currently have no per-code request
  limit; shortening them would reduce resistance to guessing.
- Share-dialog density follow-up, 2026-10-22: removed repeated expiry text,
  shortened the two action descriptions, hid unavailable README/state choices,
  and changed publication actions to compact white/red buttons that match the
  Save dialog's choice cards. Typecheck and i18n passed; focused publication,
  layout and navigation checks passed (12/12),
  followed by the English/German dialog screenshots (NAV-01, 2/2). Agent visual
  inspection confirmed the dialog is shorter and its two link actions remain
  distinct. Human visual acceptance remains pending.
- Private-project management follow-up, 2026-10-22: account-saved projects can
  be renamed in place through an owner-checked, revision-guarded API action;
  both the list label and embedded project name change. The redundant manual
  Refresh buttons were removed because selecting the account source already
  loads the list. Share-server smoke passed, including owner ACL, stale revision
  rejection and reading back the renamed embedded project name. NAV-03 and
  NAV-05 passed (2/2); typecheck and i18n passed. NAV-03 verifies rename from
  Open updates the loaded project name, while NAV-05 confirms the Save list
  sends the displayed revision and updates in place. Human visual acceptance
  remains pending.
- Account project rename follow-up, 2026-10-23: removed the transient success
  notice after renaming. The updated name confirms the change without making
  the account dialog grow and shift; focused rename checks assert the notice is
  absent. Typecheck passed with 0 errors and 6 warnings; i18n passed (856
  German/English messages). GUI verification could not start because the test
  server was denied permission to bind to 127.0.0.1:5194 (EPERM).
- Account dialog layout follow-up, 2026-10-23: removed the transient
  “Working…” paragraph from the account dialog; it appeared during async
  actions and caused the same temporary height change. The dialog exposes its
  busy state through `aria-busy`, and busy controls remain disabled. Typecheck
  and i18n passed; GUI verification remains blocked by the bind permission
  failure above.
- Account rename field sizing, 2026-10-23: set the inline project-name input
  to the same 24 px height as the regular title row and tightened the GUI
  regression assertion to a 1 px row-height tolerance. Typecheck and i18n
  passed; GUI verification remains blocked by the bind permission failure.
- Account project duplication, 2026-10-23: added a per-project duplicate action
  in account management. It copies the validated saved project payload through
  the private-project API, assigns a localized “(Copy)”/“(Kopie)” name, and
  inserts the new independent project at the top of the list. NAV-07 covers the
  submitted payload and new list item. Typecheck passed (0 errors, 6 existing
  warnings), i18n passed (858 German/English messages), the workspace
  controller smoke passed and Vite production build passed. GUI verification
  could not start because its server port bind is denied (EPERM); the share
  server smoke was blocked by the same restriction on 127.0.0.1:18787.
- Private-project JSON download extensions, 2026-10-23: account project
  downloads and JSON entries in the all-projects ZIP now use `.bluek.json`,
  matching the regular project download and player export. NAV-05 asserts the
  individual filename and ZIP entry names. Typecheck, i18n, workspace smoke
  and Vite build passed; GUI verification could not start because local port
  binding is denied (EPERM).
- Content-report removal and Open dialog sizing, 2026-10-23: removed the
  public-project report control from editor/player, the public reporting API,
  operator CLI commands and current documentation. Technical “Problem melden…”
  remains separate. Existing databases are not destructively migrated; any
  legacy `content_reports` rows remain inaccessible to the app. Share-server
  smoke passed, including 404 for the removed endpoint; i18n passed. Typecheck
  passed with zero errors and six existing warnings. NAV-01 initially failed
  because its no-network assertion included the intentional account-tab load;
  the assertion now checks that non-account tabs make no requests and the
  account tab loads once. Typecheck (zero errors, six warnings), i18n,
  temporary-SQLite share-server smoke, and focused NAV-01/NAV-04 passed. The
  separate-origin routing test initially hit stale selectors for the Share and
  Open tabs; after updating them to current labels/roles, Chromium and WebKit
  passed at `/` and `/BlueK/`, including no report action, publication, player,
  accounts and private CRUD. The Open dialog keeps a 520 px maximum height while
  switching tabs; NAV-01 confirms equal height. Visual acceptance remains
  pending. Existing SQLite report rows are left untouched and are no longer
  available through the app or operator CLI.
- Browser recovery UX, 2026-10-23: the current tab's autosave is omitted from
  Open → Restore because reload restores it automatically; the list now shows
  the three newest drafts and expands on request. Loading a different project
  into non-empty work asks before replacing the project and tab autosave.
  Draft GUI suite passed (12/12), including GUI-154/155;
  project-draft storage smoke, i18n (842 messages) and typecheck (zero errors,
  six existing warnings) passed. Related GUI-43 passed. GUI-67 reached the
  Share dialog but failed on its stale expectation of one “Publish Project
  Link” action; the current dialog exposes “Create editing link” and “Create
  runnable link”. That assertion is outside this recovery change.
- Open-tab order and required save names, 2026-10-23: Restore is the rightmost
  Open tab in English and German. JSON, BlueJ, HTML and account saves check for
  a project name; blank prompt input does not proceed and keeps Save open for a
  retry. Typecheck (zero errors, six warnings), i18n (843 messages), and all 15
  project-navigation/account browser tests passed, including NAV-01/03,
  CLOUD-05 and GUI-156. GUI-67 and CLOUD-01 also passed after updating their
  selectors and dialog handling for the current Share layout and replacement
  confirmation.
- Toolbar project title, 2026-10-23: The title is centered in the window on
  wide toolbars and stays between action groups on narrower toolbars. NAV-01
  passed in English and German, including geometry checks at 1440 px and 900 px.
  Typecheck passed with zero errors and six existing warnings; `git diff
  --check` passed.
- Publication confirmation copy, 2026-10-23: Removed the extra publisher
  withdrawal/operator blocking and visit-extension sentences from the copied-
  link confirmation in English and German. The seven-day expiry notice remains.
- Account dialog and password managers, 2026-10-23: Removed automatic focus
  from the username field so opening the dialog does not summon password-manager
  suggestions. CLOUD-03 asserts the field is not focused on open; GUI verification
  checks the account form still works in English and German.
- Account session startup, 2026-10-23: BlueK checks the existing account session
  on startup and keeps the toolbar action disabled with a checking label until
  the response arrives. CLOUD-06 verifies the restored signed-in username and
  NAV-01 counts the startup check separately from account-tab requests.
- Open source order, 2026-10-23: The Open tabs are File, Account, Link and
  Restore, and each newly opened dialog selects File. NAV-01 checks the order
  and verifies the default both on first open and after reopening.
- Account project management, 2026-10-23: Open and Save now expose only their
  direct project actions and link to management inside the Account dialog. The
  toolbar project name is reused for account saves, including the existing
  required-name prompt. Management supports open, rename, delete, per-project
  JSON and all-project ZIP downloads; duplicate status messages were removed.
  CLOUD-03/04/05 and NAV-03/05 passed in Chromium (6/6); typecheck (zero
  errors, six existing warnings), i18n and `git diff --check` passed. Visual
  acceptance remains pending.
- Account bulk-delete checkboxes, 2026-10-23: Reset project-selection checkbox
  sizing and label layout that inherited the dialog's full-width text-input
  styles. CLOUD-08 now checks only projects 1, 4 and 5, verifies compact
  checkbox geometry, and confirms the other projects remain. Typecheck, i18n
  and direct Vite production build passed. Playwright could not launch Chromium
  in this environment (macOS Mach port permission denied); visual acceptance
  remains pending.
- Account overview layout, 2026-10-23: Project management now appears directly
  in the signed-in account view. The project list has its own scroll area,
  password changes use a separate dialog, and sign-out is compact. The account
  controls use a bordered card, and project management uses a single underlined
  heading based on the Settings dialog's section headings. NAV-05 and CLOUD-08
  were updated for the new layout. Typecheck and i18n passed; Playwright
  execution is still blocked by Chromium's macOS Mach port permission error.
  Visual acceptance remains pending.
- Account project rename interaction, 2026-10-23: Rename now edits the title
  inline, focuses the field, saves with Enter, and cancels with Escape. The
  pencil sits beside the project name without a button frame, keeping the row's
  actions and layout in place. NAV-05 checks focus, stable row height and Enter
  submission. Typecheck, i18n and direct Vite production build passed; visual
  acceptance remains pending.
- Beta account rollout, 2026-10-23: the beta workflow builds and tests the
  account API before deployment, backs up the running service's configured
  SQLite path (or its unchanged legacy default), restarts the shared API, checks
  health, and only then updates beta static files. Backup consistency/privacy,
  API migration, publication policy, workflow YAML and shell syntax passed
  locally. The local full build could not run because Gradle was not cached and
  `services.gradle.org` was unreachable; the GitHub Actions production build
  and deployment tests passed. The first public health check failed because the
  runner could not resolve external DNS; checking the API over SSH to localhost
  fixed the workflow. Run 39915611716 passed, including the backup, API health
  check and beta static deploy. A live browser confirmed `beta.bluek.de`
  redirects to `beta.bluek.online` and exposes the account dialog; the beta API
  health and credentialed CORS preflight pass. `main` was not pushed or deployed.
- Account password minimum, 2026-10-23: lowered the password minimum from 12 to
  10 characters in account creation, login and password changes; the server
  remains authoritative. CLOUD-03 checks the form constraint and passed in
  English and German (2/2); the API smoke test rejects 9 characters and accepts
  10 for both registration and password changes. The same API test verifies
  usernames containing periods can register and sign in. Typecheck (zero errors,
  six existing warnings), i18n, the real temporary-SQLite API test and Svelte
  production build passed. Existing Svelte accessibility and bundle-size
  warnings remain.
- Account username changes, 2026-10-23: added a current-password-confirmed
  change action in the account dialog. Names are trimmed, lowercased and checked
  against the unique account name; collisions return the existing localized
  “already taken” message. Account ID, projects and current sessions survive.
  CLOUD-09 passes in Chromium; the temporary-SQLite API test covers collision,
  wrong password, case normalization, continued session/project access and login
  under the new name. Typecheck, i18n and `git diff --check` passed.
- Password confirmation and visibility, 2026-10-23: account creation and
  password changes require a second matching entry, reject mismatches before
  calling the API, and provide a separate eye button below the fields so it
  stays clear of password-manager icons inside inputs. Registration requires
  independent confirmations that the password is unique to BlueK and that
  losing it means losing account access. CLOUD-10 covers both flows, both
  languages, confirmation layout and independent acknowledgment gating in
  Chromium; CLOUD-03 covers registration with the confirmation field. All 13
  cloud GUI tests, typecheck, i18n and Svelte production build passed;
  visual acceptance remains pending.
- Account form guidance, 2026-10-23: removed the introductory text for
  account-less use and the password placeholder reminder. The length rule
  appears in red beside the password label until the minimum is met. The
  explanatory paragraph and password-manager suggestion are gone. Username
  criteria appear in red beside the field only while registering and only when
  violated (including length and the first disallowed character). The selected
  login/register mode is shown as a blue primary button. CLOUD-03 and CLOUD-10
  check both languages, mode state and the `hä` username example. Visual
  acceptance remains pending.
  Username criteria appear in red beside the field only while registering and
  only when violated (including length and the first disallowed character).
  The separate password-loss paragraph was removed because account creation
  already requires acknowledgment of the consequence. The selected
  login/register mode is shown as a blue primary button. CLOUD-03 and CLOUD-10
  check both languages, mode state and the `hä` username example. The full
  cloud GUI suite (13 tests), typecheck, i18n and `git diff --check` passed;
  visual acceptance remains pending.
- Save and export dialogs, 2026-10-23: the account-save action now uses the
  standard export-choice card, showing the project name and whether it will be
  saved or overwritten. A successful save closes the dialog and reuses the
  existing transient notice. The live size note was removed; the server-limit
  error remains. HTML options are visible immediately with the export choice
  below, and their copy no longer refers to links. Program-link options now
  refer only to program links. Typecheck (zero errors, six existing warnings),
  localization check, Svelte production build and `git diff --check` passed.
  The focused cloud and program-link GUI suites passed in Chromium (34/34);
  the API process was not running, and the GUI tests supplied their own API
  responses. Visual acceptance remains pending.
- Account deletion and browser draft cleanup, 2026-10-23: users can permanently
  delete their account after entering the current password. Private projects,
  sessions and login attempts are removed; published copies remain available
  until expiry with ownership cleared. CLOUD-12 passed in German and English;
  the temporary-SQLite API smoke test verifies wrong-password rejection,
  account/private-project/session deletion, cookie expiry and retained public
  copies. Account-delete actions use a trash icon and a softer danger style;
  the German dialog was visually inspected in a local mock-account screenshot.
  The Open → Restore panel again shows a trash icon for each browser
  draft and a bulk-delete trash control; both actions retain their existing
  confirmation and storage behavior. GUI-127/128 passed in Chromium. The focused
  draft suite also passed GUI-122/123/126/155 after selecting Restore explicitly
  because Open defaults to File. Typecheck reported zero errors and six existing
  warnings; i18n, Svelte build and `git diff --check` passed. Visual acceptance
  remains pending.
- Share publication hint, 2026-10-23: removed the operator-blocking sentence
  from the expanded notice in the Share dialog in both languages. Localization
  check passed.
- Share publication hint removal, 2026-10-24: removed the full optional
  publication-details disclosure from the Share dialog because the expiry and
  access context is already shown above and the upload limit is rarely relevant
  for built-in media. Removed its unused English and German UI strings. i18n
  passed (868 messages); typecheck found zero errors and six existing warnings.
  CLOUD-01 asserts the obsolete disclosure is absent. The focused cloud and
  browser-draft GUI suites passed in Chromium (27/27), along with the API
  smoke test, project-draft smoke test, Svelte production build and
  `git diff --check`. Initial sandboxed test-server attempts hit `EPERM`; the
  reruns with local server access passed. Visual acceptance remains pending.
- Unsaved project warning, 2026-10-24: BlueK requests the browser's native
  leave confirmation when the open project differs from its last explicitly
  saved state. A JSON download or successful account save clears the warning;
  browser draft autosave still preserves recovery but does not count as an
  explicit save. GUI-129 verifies clean, edited and exported states in
  Chromium; CLOUD-13 verifies successful account saves clear it. The cloud
  and browser-draft suites passed 29/29; typecheck (zero errors, six existing
  warnings), i18n and the Svelte production build passed. Visual acceptance
  remains pending.
- Editorial inf-schule handoff, 2026-10-24: normal main/beta static builds
  accept one project from an exact trusted opener, without API/CORS/server
  dependencies or a special build flag. A central classic script handles plain
  HTML chapter links and relative JSON paths; main is the default target and
  beta is selected once in the central include. Loopback source hosts on any
  port also work. HANDOFF-01–12 passed 12/12 in Chromium and 12/12 in WebKit,
  including API outage, lookalike origins/claimed origins, wrong window,
  malformed messages/projects, replay, delayed edits, replacement cancellation,
  source failure, timeout, reload, full JSON over 1 MiB, local origins, popup
  blocking and keyboard retry. Typecheck (zero errors, six existing warnings),
  i18n (877 messages), architecture smoke and the normal production build passed.
  The compiled static build also imported successfully on simulated main and
  beta HTTPS origins in both browsers (4/4), with the API blocked; its German
  success screenshot was inspected. The first static check used an incorrect
  fixture-name expectation; reading the name from the fixture fixed the check.
  Earlier combined draft/program-link/handoff checks passed 43/43 in Chromium.
  An earlier NAV-05 failure used stale UI expectations; the updated test passes
  and verifies attached-project renaming through the owner action. No inf-schule
  checkout/SVN changes were made. Public response headers currently show no
  incompatible COOP; live chapter publication, deployment and user acceptance
  remain pending.
- Kotlin chapter integration, 2026-10-24: explicitly authorized changes in the
  inf-schule checkout append the sender to the existing chapter `_skripte.js`,
  replace the initial KrokoAlarm content link and add `krokoalarm.bluek.json`.
  Compared against the previous compressed link: the payload is identical apart
  from the added project name. Existing Kotlin Playground setup and unrelated
  getter-page edits are preserved. The actual Kirby page served at loopback
  port 5197 opened live beta in Chromium and WebKit: import, compilation, main,
  800-pixel canvas, Run and Pause all passed (2/2); screenshot inspected.
  The first game check used `.game-stage canvas` although `.game-stage` is the
  canvas itself; the corrected stage canvas selector passed. The temporary PHP
  preview requires no Apache changes. No SVN command or commit was performed;
  inf-schule publication and acceptance remain pending.
- Editorial development origin, 2026-10-24: HANDOFF-13 reproduced the missing
  dev.inf-schule.de origin before the fix. BlueK now explicitly trusts that
  HTTPS origin alongside inf-schule.de/www and loopback hosts on main and beta.
  No sender/chapter changes are needed; arbitrary subdomains remain excluded.
  HANDOFF-14 covers a dev-domain lookalike. All 14 cases passed in Chromium and
  WebKit (28/28); typecheck passed with zero errors/six existing warnings, and
  the production frontend build passed. Live dev.inf-schule acceptance pending.
- Editorial inf-schule production handoff, 2026-10-26: user confirms the
  chapter links and sender target were changed from beta to `bluek.online`,
  published, and tested on the live inf-schule pages. Browser/device and
  detailed manual-check results were not supplied. This closes the previously
  pending production publication and acceptance; no automated checks were run
  for this documentation follow-up.
- Workspace panes and editor layouts, 2026-10-25 (feedback issue 18): the
  built-in browser reproduced an implicit extra grid column beside the
  half-maximized editor and invisible editor resize handles blocking the
  horizontal pane splitter. Explicit grid columns and rendering resize handles
  only for floating windows fix both. Temporary editor grouping now restores
  the previous layout through full maximization, ungrouping and tab closure,
  including the original group geometry when one editor remains.
  German built-in-browser clicks, frame measurements and screenshots verified
  these paths, both pane-collapse/restore directions, the 120-pixel bench status
  and editor stacking above the lower panes. Four GUI-157 cases and existing
  GUI-29–33 passed in Chromium and WebKit (18 checks). The first GUI-32 run
  expected the old button order; its semantic control assertions now include
  the half-maximize button. An initial sandboxed server start hit `EPERM`;
  the permitted rerun passed. Typecheck reports zero errors/six existing
  warnings; i18n (881 messages) and `git diff --check` passed. User visual
  acceptance remains pending.
- Codepad command recall, 2026-10-25: reproduced Compile clearing the only
  history list, so Arrow Up could not repeat a previous command. Submitted
  command text now has its own app-lifetime presentation history. Compilation,
  source invalidation and runtime reset clear old result handles and reset the
  navigation index while preserving recall; explicit Clear history clears both.
  GUI-05 passed four cases in Chromium and WebKit (8/8), covering repeated
  compilation, Arrow Up/Down, fresh object results, runtime reset, source edits,
  failed compilation and explicit clearing. The built-in browser reproduced
  the original failure and verified recall plus re-execution after the fix.
  Typecheck (zero errors, six existing warnings), Codepad flow helpers, Svelte
  architecture and `git diff --check` passed. User acceptance remains pending.
- Debugger globals, 2026-10-25 (DBG-21): the pre-change bundle fails the new
  runtime assertion for file-level `a = 5`. The rebuilt interpreter supplies
  passive global storage separately from current-frame locals; the binding
  filters project declarations through the AST, and both localized sections
  share the same value/inspection presentation. Runtime checks cover input,
  shadowed names, changed global values, object handles and zero getter or
  `toString` calls during capture. The first fixture used unsupported top-level
  custom accessors; a class getter/formatter counter now checks passivity.
  The initial GUI setup explicitly compiled before registering breakpoints;
  the DBG-22 follow-up now covers automatic Codepad compilation as well.
  German built-in-browser review reproduces the screenshot's readln/Step path
  and shows `input = "l"` alongside `a = 5`. English/German DBG-21 passed in
  Chromium and WebKit (4/4); the full Chromium debugger suite passed 17/17.
  An initial DBG-14 breakpoint-removal failure passed in isolation and in the
  full rerun. DBG-20 now uses the visible editor gutter because the larger
  debugger can cover the editor's bottom breakpoint button. Kotlin/JS and
  production frontend builds, typecheck (zero errors, six existing warnings),
  i18n (882 messages), debugger/reference/UI helpers, Svelte architecture and
  `git diff --check` passed. User acceptance remains pending.
- Codepad automatic compilation and breakpoints, 2026-10-25 (DBG-22): both
  localized DBG-21 cases failed without an explicit Compile before the fix.
  The automatic compile capability now awaits the editor's sequential
  breakpoint registration before returning control to Codepad evaluation;
  only successful compilations register breakpoints and run the command.
  Three DBG-21/22 cases passed in Chromium and WebKit (6/6), including all
  three breakpoints across two functions and recompilation after an edit.
  All four existing GUI-05 cases passed in Chromium. The first DBG-22 attempt
  reached every breakpoint but its edit click was covered by the terminal;
  the test now hides that window before editing. The built-in browser verified
  first execution without Compile, both readln/body breakpoints and an edited
  source rerun recalled with Arrow Up. Typecheck (zero errors, six existing
  warnings), Codepad flow/stale-generation helpers, Svelte architecture and
  `git diff --check` passed. User acceptance remains pending.
- Inline IDE terminal input, 2026-10-25 (GUI-147): replaced the fixed bottom
  input row with a focused, highlighted field at the end of terminal output;
  the response stays inline after prompts and the field returns for later
  `readln()` calls, then disappears when execution finishes. The existing
  GUI-12/13/15 case now covers two input requests and output order; it passed
  Chromium and WebKit (2/2). The built-in browser showed `Name?` beside the
  field and the submitted `Ada` inline in blue. The first typecheck found a
  player-only translation key used by the IDE; adding a shared terminal label
  fixed it. Final typecheck had zero errors and six existing warnings; i18n
  (884 messages), Svelte architecture and `git diff --check` passed. The GUI
  web server logged the optional `/api/account` proxy as unavailable at
  `127.0.0.1:8787`; the terminal case passed. User acceptance remains pending.
- Terminal input appearance follow-up, 2026-10-25 (GUI-147): the user confirmed
  the input behavior and requested a less prominent field with no fixed width.
  The input now inherits the terminal font and baseline, uses a transparent
  background and a thin underline, and grows/shrinks with the entered text up
  to the terminal width. The expanded GUI case passed in Chromium and WebKit
  (2/2), including width changes and both input requests. The built-in browser
  was visually inspected. Typecheck passed with zero errors and six existing
  warnings; `git diff --check` passed. The user then asked to remove the
  underline and strengthen the blinking caret; that appearance update is
  recorded in the follow-up below.
- Terminal caret refinement, 2026-10-25 (GUI-147): removed the underline and
  placeholder, reduced the empty field to the caret width, and increased caret
  contrast in light and dark themes. The built-in browser shows the blue caret
  directly after the prompt. `git diff --check` passed. User acceptance
  pending.
- Terminal cursor timing, 2026-10-25 (GUI-147): the first `steps(1,end)` cursor
  animation stayed at constant opacity in the live browser. Replaced it with
  explicit keyframes: one second visible and one second hidden, using the
  activity indicator's one-second segment duration. Browser sampling confirmed
  opacity changes from 1 to 0 and back. Svelte typecheck passed with zero
  errors and six existing warnings; user visual confirmation pending.
- Feedback form updates, 2026-10-29 (issues 24/25): added a general suggestion
  category, equalized the Safari select height, and added optional file picker
  and pasted-image attachments (five files, 4 MiB each, within the existing
  10 MiB report limit). Follow-up lets users paste PNG/JPEG/GIF/WebP directly
  into either description field, shows images inline, and embeds them in the
  private issue using relative links to uploaded repository files. Images
  default to medium and offer original, large, medium and small display sizes;
  the chosen width is carried into the issue. Removal from the attachment list
  now removes its inline image from either field; deleting a pasted image with
  Backspace also removes the orphaned attachment. Built-in browser checks
  covered list removal, direct keyboard deletion and clearing the remaining
  attachment. German size options follow language changes; changing Medium to
  Small updates the image to 240 px. Chromium feedback GUI passed 7/7,
  including both deletion paths; issue-body renderer, typecheck, i18n, server
  syntax and `git diff --check` passed.
  Typecheck has zero errors and six existing warnings. The local Vite server is
  running at `http://127.0.0.1:5173/`. Safari visual acceptance remains pending;
  the optional account proxy was unavailable. Follow-up added immediate image
  sizing on both `input` and `change`; Chromium passed 7/7 and the focused
  WebKit size/language case passed 1/1. Full WebKit feedback run was 6/7: its
  Backspace deletion case still leaves the image in the editor. A temporary
  Issue 28 test (2026-10-29, since deleted) confirmed the report contained its
  PNG while the then-live server left the inline token literal. The renderer
  now maps the token to the uploaded image; the focused renderer test passes.
- GUI text selection, 2026-10-29 (issue 27): generic BlueK interface text is
  non-selectable. CodeMirror source, codepad and terminal content, inspector
  values, and actionable diagnostics remain selectable. Class diagram cards,
  object-bench instance names and class labels, editor file tabs, and generic UI
  text are not selectable. The empty object-bench status is generic; a selected
  object's status remains selectable. Card dragging prevents browser text
  selection, including when the pointer leaves the canvas. Automated/browser
  verification has not been performed.


### Trusted accounts, quotas and publication deletion — 2026-10-30

- API: temporary-SQLite `npm run test:share-server` passed, covering trusted
  and regular media rules, 365-day project/program receipts, trust revocation,
  owner-only publication deletion, 5 MiB quota, account deletion and inactive
  account cleanup. The initial sandbox run failed because localhost listen was
  denied; the network-enabled rerun passed.
- `npm run test:publication-policy` and `npm run test:i18n` passed. Typecheck
  passed with zero errors and seven warnings in two files.
- Chromium: CLOUD-01, CLOUD-10 (en/de), CLOUD-12 (en/de), CLOUD-14 and
  CLOUD-15 passed in focused runs using mocked account/publication endpoints.
  This does not substitute for a live server or visual acceptance. An initial
  broader run was stopped after old expectations and missing storage mocks
  failed; affected cases were updated and rerun.
- `npm run test:workspace` failed at the unrelated test-class rename assertion
  (HundTest.kt versus RenamedTest.kt); no diagnosis or successful rerun recorded.
  GUI-130: 5/6 Chromium cases passed; diagnostics case failed because the
  `.editor-diagnostics` element did not appear. Offline: 5/6 cases passed,
  including the language case; the input case failed because the terminal
  prompt did not appear. EXP-14 passed after updating both translated expiry
  expectations; its initial rerun failed on the outdated German expectation.
  Full GUI/regression suites and operator acceptance not performed.

### Share dialog duration notice — 2026-10-30

- Removed the duration summary before publication; the resulting link dialog
  retains the server-reported duration. Chromium CLOUD-15 and EXP-14 passed
  for editing and program links; the i18n catalog check passed. Visual user
  acceptance remains pending.

### Shared-link management layout — 2026-10-30

- CLOUD-14: Chromium verifies the account storage display, publication name and
  type, deletion and a 390 px viewport without horizontal overflow. CLOUD-10
  and CLOUD-12 passed in English and German. The account API smoke test,
  translation check and typecheck passed (seven existing Svelte warnings).
  Agent inspected a German desktop screenshot with an expanded publication;
  human visual acceptance remains pending.

### Account button height — 2026-10-30

- Local Chromium and WebKit measurement: all four account action buttons are
  34 px high. Human visual acceptance remains pending.

- Follow-up: local Chromium and WebKit checks measured the same 34 px height,
  1 px border and hover background for all four account actions; the delete
  action retains red text. Human visual acceptance remains pending.
- User requested no hover effect: Chromium and WebKit checks confirm equal
  heights and unchanged hover colors in light and dark themes.

### Consistent button hover — 2026-10-30

- Added a shared light-theme hover for ordinary buttons, retained the existing
  dark-theme counterpart and aligned the account actions with both. Chromium
  CLOUD-14/16 passed; separate Chromium/WebKit checks verified all four account
  actions in both themes. Typecheck passed with seven Svelte warnings. Special
  control styles remain; full visual acceptance and full GUI suite pending.

### Rounded ordinary button hover — 2026-10-30

- Standardized ordinary button appearance and rounded borders to avoid the
  native WebKit square hover. CLOUD-16 compares account and project buttons
  in both themes and passed in Chromium and WebKit; CLOUD-14 passed in Chromium.
  Agent inspected the WebKit account screenshot. Typecheck passed with seven
  Svelte warnings; wider visual acceptance remains pending.
- Light borders restored on ordinary buttons at the user's request; CLOUD-16
  passed in WebKit in both themes, including matching rounded hover styles.

### Deployment preparation — 2026-10-30

- Full `npm run build` passed after rerunning outside the sandbox for Gradle
  cache access; the first attempt failed to open the Gradle lock file.
  `test:publication-policy`, `test:share-server` and `test:database-backup`
  passed locally. Earlier unrelated regression failures are recorded above.
- Baseline comparison: the same workspace rename assertion, GUI-130 diagnostic
  timeout and offline GUI-62 input timeout also failed against an archived,
  unchanged `origin/beta` checkout on this machine. Their causes remain open.

### Operator CLI service database discovery — 2026-10-30

- API/CLI smoke passed for separate main/beta service environments, explicit
  override, development default and missing/stopped service. A read-only SSH
  check against the running services resolved `/var/lib/bluek/projects.sqlite`
  for main and `/opt/bluek-beta-share/data/projects.sqlite` for beta. The prior
  implementation incorrectly assumed an example production env-file path.

### Admin interface — 2026-10-30

- API-02: temporary-SQLite `test:share-server` passed for migration of existing
  trusted accounts without admin rights, CLI-only role grants/revocation,
  immediate revocation, normal-user denial, CSRF, admin-account protection,
  private-project isolation, account and publication moderation, 100-item
  pagination, deletion and audit. CLI mutations also record audit actions.
- ADMIN-01/02: Chromium and WebKit GUI tests passed for admin/non-admin views,
  granting trust, publication inspection including image rendering, audit and
  390 px layout. An initial parallel Chromium run failed because both test
  runs tried to use port 5194; a sequential rerun passed.
- Built-in browser with an isolated local database: signed in as the test
  admin, granted trust, inspected public source and an image, viewed the audit,
  and confirmed a regular test account had no admin panel. German desktop
  screenshots were inspected by the agent; human visual acceptance pending.
  No production or beta-server accounts were modified. Typecheck passed with
  seven existing warnings; i18n passed. Full regression suite not run.
- `npm run build:svelte` passed with the existing Svelte accessibility and
  bundle-size warnings.


### Separate administration window — 2026-10-31

- ADMIN-01/02: Chromium and WebKit passed for the separate admin dialog,
  opening from the account dialog, returning via Close and Escape, existing
  management actions and a 390 px viewport. The integrated browser was checked
  with a disposable admin account; opening and returning to the account dialog
  were verified and the German window visually inspected. User visual
  acceptance remains pending. Typecheck passed with seven existing warnings;
  the i18n catalog check passed.
- Account-dialog follow-up: the Administration button now sits with account
  actions; ADMIN-01/02 passed in Chromium and WebKit, including a 390 px
  account dialog without horizontal overflow. User visual acceptance pending.

### Bulk account trust — 2026-10-31

- Added a pasted username list to the admin account tab. Whitespace, commas and
  semicolons
  separate names; duplicates are collapsed, while missing names and admin
  accounts are reported without stopping the remaining grants. Each grant is
  recorded separately. Automated and browser verification has not been run.

### Publication management and account quota — 2026-10-31

- Removed shared-copy management from regular account dialogs and removed the
  owner-only deletion endpoint. Published copies no longer contribute to the
  5 MiB quota; only private account projects do. Admins can now delete copies
  alongside inspecting and blocking them. Publication ownership remains
  searchable in the admin view after expiry or deletion, until account deletion.

### Admin storage analysis — 2026-10-31

- ADMIN-03: the admin accounts view reports account count and serialized
  project-data storage totals for private projects and retained public copies;
  account rows show private, owned shared-copy and combined storage and can be
  sorted by each measure, largest-first.
  Automated/API and browser checks have not been run; visual acceptance pending.

### Issue 32 — pane toggle hover footprint — 2026-10-31

- Reduced the visible hover background on both lower-pane toggle arrows while
  preserving their pointer target. This avoids coloring the splitter grip behind
  them. Browser and visual verification have not been run.
- Follow-up: widened each hover background outward into its own pane while
  keeping it inset from the splitter grip. Browser and visual verification have
  not been run.
- Follow-up: reduced the outward extension to 6 px beyond the button width.
- Final design: hover darkens and slightly enlarges the arrow without a
  background; keyboard focus retains an outline. In the built-in browser the
  agent inspected both hover states in the light theme and opened and closed
  each pane. Dark-theme and user visual acceptance remain pending.
- Codepad follow-up: reserved a left gutter in the history and input for the
  pane toggle. The built-in browser showed entered code and a result with the
  object area both collapsed and open; the agent inspected the light theme.
  Dark-theme and user visual acceptance remain pending.
- Reduced that gutter to 20 px and inspected entered code and output beside the
  toggle in the maximized codepad in the built-in browser's light theme.
- Reduced the gutter again to 16 px; inspected code and output beside the toggle
  in the built-in browser's light theme.
- User follow-up: adjusted the gutter to 18 px; this final spacing has not been
  visually verified.

### Account project management text — 2026-10-31

- Removed the explanatory sentence above the project list. The i18n check and
  typecheck passed; typecheck reported seven existing warnings. Browser visual
  verification has not been run for this change.
- Matched the widths of the two bulk actions and the text buttons in project
  rows, with consistent heights for row actions. CLOUD-07/08 passed in Chromium
  after the sandbox could not bind the test port; typecheck passed with seven
  existing warnings. Visual acceptance remains pending.
- Replaced project-row Open and JSON download text with equally sized icon
  buttons and project-specific accessible names. CLOUD-08/16 passed in Chromium;
  i18n and typecheck passed, with seven existing warnings. Visual acceptance
  remains pending.

### Offline download dialog — 2026-10-31

- Shortened the introduction and removed the autosave and short-link paragraph.
  GUI-63 passed in Chromium; i18n and typecheck passed with seven existing
  warnings. Visual acceptance remains pending.
- Updated the save instruction to match the current project-file download
  label. The i18n check passed; this wording was not checked in a browser.

### Neutral dialog actions — 2026-10-31

- New-project, save/export, account-save and share actions use neutral titles
  and secondary descriptions. Shared light/dark colors provide a soft hover
  background and a separate focus ring. Help buttons retain their circular
  shape and use the blue accent; delete/error controls retain red.
- Agent inspected the German new-project view in light and dark themes, its
  dark BluePlay information panel, and the generated light save screenshot.
  Corrected the information panel background, close-icon contrast and the
  dark examples note. Shared colors avoid gray descriptions on saturated hover
  backgrounds. Full visual acceptance remains pending.
- Chromium NAV-04 (both languages), GUI-01 template listing/cancel and GUI-144
  passed. NAV-01 reached desktop/mobile save views in both languages, then
  timed out on the obsolete `.program-settings summary` step in HTML export:
  the current options are directly visible. No full navigation pass is claimed.

### Svelte Runes migration — 2026-10-31

- Migrated the existing Svelte components to `$state`, `$derived`, `$effect`,
  `$props`, `$bindable`, event attributes and snippets where applicable. Kept
  Language callbacks reactive by calling the language instance during render;
  translated views update when its locale changes. Added `test:svelte-runes` to
  `browser-smoke` and `test:regression`.
- `typecheck`: zero errors; 7 existing Svelte warnings. `test:svelte-runes`
  passed for all 40 components compiled with `runes: true`. `build:svelte`
  passed. Svelte MCP documentation and Autofixer were used; its remaining
  suggestions concern existing unkeyed lists, accessibility markup and UI
  refactoring, outside this syntax-only pass.
- Browser checks after migration: language switching and German help passed
  2/2. The broader corrected focused set passed 20/24; all four failures
  reproduced against the unchanged `HEAD`: GUI-130 confirmation wording and
  diagnostics, GUI-62 offline input, and EXP-04 exported JSON fields. A baseline
  run of the related 28 cases passed 21/28; its three additional failures were
  the existing HTML-export selector/reload expectations recorded above. The
  full GUI run was interrupted after 180/389 cases (172 passed, 7 failed, 1
  interrupted, 209 not run); all 7 failures were reproduced in the baseline
  subset. Visual user acceptance remains pending.
- Follow-up full `npm run test:gui` on 2026-10-31 completed all 389 tests:
  363 passed and 26 failed (none interrupted). Failures: EXP-04/08/10/11,
  GUI-130 confirmations/diagnostics, GUI-62 offline input, HANDOFF-09,
  NAV-01 (English and German), NAV-02/03/05/07, GUI-97, RT-82, GUI-35,
  GUI-138, GUI-05 command recall, GUI-08/10, GUI-12/13/15/147, GUI-66,
  RT-33 and GUI-118/119/117. The seven cases already compared against
  unchanged `HEAD` reproduced there; the other failures have not been checked
  against the baseline. Vite also logged repeated `ECONNREFUSED` for the
  account API at `127.0.0.1:8787`; API-dependent failures need a rerun with the
  project services running before attribution. No browser test was skipped.
  Runes check passed for 40 components, typecheck had zero errors and 7
  warnings, production build passed, and `git diff --check` passed.
- Reran the 12 handoff/navigation/link-state failures selected above with the
  local API running on port 8787 against a temporary SQLite database: all 12
  still failed. HANDOFF-09 compares removed `kind` fields; NAV-01 waits for the
  obsolete `.program-settings summary` selector. The other ten failures are
  not compared against `HEAD` yet. The temporary API database was removed.

- Verification follow-up: updated stale assertions and synchronization in the
  GUI tests listed in the preceding full-run record. A fresh complete Chromium
  run passed 388/389 tests, including every one of those 26 earlier failures.
  DBG-14 was the sole failure: the debugger dialog remained visible after
  Continue. A second complete GUI run then passed 389/389; the complete
  debugger suite also passed 18/18 against unchanged `HEAD`, and on the migrated
  tree DBG-14 passed once alone and five more consecutive repetitions. Record
  the first result as an intermittent failure that did not reproduce. `typecheck`
  found zero errors and seven warnings; `test:svelte-runes` passed all 40 components;
  `test:i18n` passed for 971 messages in both locales; `build:svelte` and
  `git diff --check` passed. The production build retains existing Svelte
  accessibility, missing Kotlin bundle-at-build-time, externalized Node module
  and large-chunk warnings. No WebKit GUI suite was run in this follow-up.

### Form spacing and centered project icons — 2026-10-31

- Project action buttons explicitly center their SVGs, with no baseline offset.
  The project-management sections use a 16 px gap, separating ZIP download,
  selection and list. Removed inherited label margins in the account and admin
  grid/flex forms; dialog action rows can wrap on narrow screens. Reviewed the
  field/label layouts in call, name/file, settings, export and feedback dialogs.
- CLOUD-17 measures all four icon centers and the section gap at 1440 and
  390 px in both themes. CLOUD-03/10/17 passed in Chromium and WebKit; ADMIN-01/02
  passed in Chromium. Typecheck: zero errors, seven existing warnings.
- Agent inspected the WebKit light desktop and dark mobile account screenshots.
  Then adjusted dark project-date text and row borders; these final color-only
  changes have not been screenshot-verified. User acceptance pending.

### Svelte accessibility warnings — 2026-11-01

- Made the project-source tab panels focusable, gave the tablist a programmatic
  focus target, and removed the redundant `group` role from its fieldset. Kept
  the terminal transcript keyboard-focusable for scrolling; documented the
  intentional `tabindex` exception for Svelte's static-element warning.
- `svelte-check` reports zero warnings and zero errors. Project navigation and
  terminal settings GUI tests passed 18/18. The production build passed; its
  existing missing Kotlin bundle-at-build-time, externalized Node module and
  large-chunk warnings remain.


### Registration proof of work — 2026-11-04

- Registration API: Registration requires a single-use locally generated ALTCHA proof;
  no account-count limit is applied to a shared school IP. Server-side checks
  cover missing, tampered, expired and concurrently replayed proofs. The existing account-dialog tests
  exercise proof generation in the browser with a test challenge, verified by the server library.
- API regression passed 2026-11-04. Chromium CLOUD-03/10 passed with mocked
  endpoints; real school-device performance and visual acceptance remain pending.

### Account creation progress — 2026-11-04

- CLOUD-18: A foreground status with two animated construction workers indicates progress
  during proof generation and registration. Chromium passed in German and English
  with delayed, mocked endpoints, including narrow-screen bounds and reduced-motion
  behavior. Agent inspected the German narrow-screen screenshot; user visual
  acceptance is pending.

### Localized playing cards — 2026-11-05

- GUI-158: shared terminal presentation embeds renamed Noto-derived English and
  German card fonts under SIL OFL 1.1. Original copyright and full license are
  included in font metadata and HTML metadata. FontTools audit preserved all 82
  English card outlines and changed only the eight German jack/queen glyphs.
- Browser checks compare rasterized glyphs in Chromium/WebKit, switch existing
  output English → German → English, and preserve the Unicode transcript, ANSI
  sizing and normal monospace font. HTML exports and the offline IDE load both
  fonts without HTTP requests. The initial single-file run exposed unresolved
  CSS font URLs; explicit inline asset imports fixed it. WebKit's unquoted CSS
  family serialization required a tolerant assertion. Initial sandbox runs
  could not start the server/browser; authorized reruns succeeded.
- First visual review found that selecting the symbol font for an entire `pre`
  increased plain-text line heights. Card-only spans and compact font metrics
  fixed this. User feedback identified lighter B/D strokes; their main strokes
  now match the original K's 15 font units. Agent inspected enlarged B/D/K/A
  artwork; user acceptance of this weight adjustment remains pending.
- Final affected run: 17/17 card, localization and terminal-settings browser
  cases; 2/2 offline card/language cases. After the weight adjustment, card/export
  cases passed again (3/3), and the rebuilt offline file passed its card case
  (1/1). Typecheck (zero errors/warnings), i18n, player, offline and hosted builds
  passed. Svelte MCP reviewed the new components without issues; existing parent
  components retain their unrelated unkeyed-loop/style suggestions.
- Smaller-display follow-up: user rejected the 78% opacity experiment. Restored
  full opacity and inset only central court artwork by two font units, reducing
  fine ink strokes by four units and opening white gaps. Frames, corner suit
  marks and rank labels retain their contours. Font audit confirmed this for all
  16 court glyphs per language, with other cards and full OFL unchanged. Agent
  compared old/new artwork at 90px and 125px font sizes with device scale 1.
  Chromium/WebKit/export checks passed (3/3), rebuilt offline passed (1/1), and
  typecheck, player/offline/hosted builds passed. User visual acceptance pending.

### Desktop project files — 2026-11-12

- `.bluek` is now the standard project extension across web, offline, player,
  examples and templates. Legacy `.bluek.json` and `.json` files remain
  importable. Tauri is configured to associate `.bluek` files and provides
  native open/save dialogs plus local read/write commands. Account and cloud UI
  is disabled in Tauri, matching the offline IDE. BluePlay project templates
  are embedded in the desktop build to avoid relying on WebView-relative URLs.
  User-facing format labels describe BlueK project files rather than JSON.
- `npm run typecheck` passed with zero errors and warnings. The macOS arm64
  `.app` and DMG bundles built successfully (about 21 MB and 46 MB). The app
  initially crashed because of an invalid, unused dialog-plugin configuration.
  Removing it fixed startup; the rebuilt `/Applications/BlueK.app` process was
  confirmed running. After the initial app report that BluePlay templates did
  not open, the template payloads were embedded and the rebuilt app was
  relaunched. Template selection itself still needs user confirmation. Its
  current code signature is ad hoc; no Apple Developer signing or notarization
  credentials were configured.
- The local Vite app responds at `http://127.0.0.1:5173/` (HTTP 200); the local
  API is listening on `127.0.0.1:8787`. Windows packaging is prepared but has
  not been built here. Manual double-click/open/save behavior and GUI visual
  acceptance and `.bluek` file-association behavior remain pending; Windows
  behavior remains unverified.
- Close-with-changes follow-up: Tauri now intercepts window close and app exit
  (including Cmd-Q) and offers Save and close, Close without saving, or Continue
  working, using the same project fingerprint as the browser editions.
  Online/offline browser builds
  retain their native `beforeunload` prompt, which cannot offer custom buttons.
  `npm run typecheck` passed (zero errors/warnings), and the Mac app was rebuilt
  and relaunched. Manual close/save/discard interaction and visual acceptance
  remain pending.
- Formatter follow-up: the Tauri CSP now allows same-origin asset fetches in
  `connect-src` and `unsafe-eval`, required by the Kotlin formatter's local
  WASM loader. `npm run typecheck` passed (zero errors/warnings); the Mac app
  rebuilt and relaunched. Formatting in the app still needs manual confirmation.
- Cmd-Q follow-up: native macOS Quit arrives with an exit code too, so code
  presence cannot identify an approved exit. The app now permits exit only
  after the user confirms in BlueK, and the macOS menu binds the shortcut
  explicitly as `Cmd+Q`. A failed unprivileged copy left the installed app on
  an older binary; the current `/Applications/BlueK.app` was then replaced with
  the rebuilt app and its executable hash matched the build output. Manual
  Cmd-Q/save/discard interaction remains pending.
- Unnamed-project save follow-up: normal project-file save, save-and-close,
  BlueJ/HTML export and account save now share a localized BlueK name dialog
  before continuing. Save-and-close still requires a name inline in its
  confirmation. Blank names show the localized validation message. Typecheck
  passed with zero errors/warnings; the rebuilt Mac app was installed and its
  executable hash matched the build output. Manual save-dialog interaction
  remains pending.
- Recovery is now one automatic copy per active tab, without a notice, list or
  draft-deletion UI. Reload keeps the tab ID and saves its unsaved state during
  `pagehide`, so two tabs can reload independently. When no tab-specific copy is
  available, a fresh tab restores the newest orphan only if there is no live
  owner; older copies are pruned when Web Locks are available. Typecheck passed
  with zero errors/warnings. The arm64 Mac app built and was
  installed to `/Applications/BlueK.app`; the installed executable hash matches
  the build. Build output included non-blocking Rust debug-strip and bundle-size
  warnings. Recovery GUI cases were updated but not run; interactive browser
  confirmation remains pending.
- Tauri project destination follow-up: opening a `.bluek` file or choosing a
  new-project template in a non-empty window now offers replace here, open in a
  new window, or cancel. Empty windows proceed without the prompt. New windows
  load the requested file or open the New Project dialog; OS file-open events
  target the focused window. `npm run typecheck` passed with zero
  errors/warnings, and the arm64 Mac app built and was installed with a matching
  executable hash. GUI interaction was not run; replace/new-window behavior
  still needs manual confirmation.
- Multi-window follow-up: native file-open and app-quit events are emitted to
  the selected window label instead of all webviews. This prevents each open
  window from showing a destination prompt for one file. The explanatory line
  in the choice dialog now only warns that replacing discards unsaved changes.
  Typecheck passed with zero errors/warnings; the arm64 Mac app rebuilt and was
  installed with a matching executable hash. Manual two-window confirmation is
  still pending.
- File-open and shortcut follow-up: each frontend listener now also checks its
  own window label. A macOS file-open event arriving before the initial window
  is registered is kept for that window to consume at startup. Cmd-W now has an
  explicit menu accelerator that requests closure of only the focused window;
  the existing per-window unsaved-changes prompt still handles modified work.
  Typecheck passed with zero errors/warnings; the arm64 app built, installed and
  its executable hash matched. Cold-start file open, two-window routing and
  Cmd-W remain unverified manually.
- Cmd-W follow-up: added a Tauri-only capture-phase keyboard handler that asks
  the current native window to close, so focused editors cannot swallow the
  shortcut. The native close-request hook still decides whether to close or
  show the unsaved-changes prompt. Typecheck passed and the Mac app was rebuilt,
  installed and hash-matched. Manual Cmd-W behavior remains pending.

- Desktop lifecycle review (2026-11-12): found the actual close blocker: the
  Tauri SDK calls `destroy` after an accepted close, but that permission was
  absent. Added it and removed the extra frontend Cmd-W handler. New windows
  consume the selected template directly and bypass unrelated draft recovery.
  File opening and Dock reopening also create a window after the last one was
  closed. Added a real-SDK helper check covering clean/blocked/approved closure,
  permissions, recipient filtering and template transfer; passed. Typecheck
  passed with zero errors/warnings. Native accessibility inspection was blocked
  by macOS error -10827, so native button/key acceptance is not claimed.
- Desktop workflow verification (2026-11-12): the English/German New Project
  browser checks passed (2/2). The new real-Svelte workflow check passed (1/1)
  with Tauri IPC substituted: destination cancel returns to the selection, one
  new window receives the chosen BluePlay example, its startup loads Dog
  directly with no second selection/destination dialog, and the original
  window remains unchanged. The initial browser run failed with sandbox EPERM;
  automatic approval rejected the first elevated rerun under the earlier test
  restriction. After explicit user authorization the focused tests passed.
  The Mac build and installation completed; installed executable hash matched.
  Native red-button/Cmd-W interaction remains unverified.

- Native document-open crash (2026-11-12): reproduced the user's SIGABRT with
  Launch Services and captured `Failed to setup app: a webview with label main
  already exists`. `Opened`/`Reopen` can precede setup; the fallback window
  creation collided with the configured main window. Added a native Ready
  gate: early paths are queued, then delivered after setup or consumed by
  startup IPC. Two corrected cold launches via macOS `open -a` successfully
  queued, consumed and read the supplied BluePlay project files without this
  crash. The 3/3 real-Svelte desktop workflow cases passed with native IPC
  substituted, including startup file loading and non-recipient exclusion.
  Real-SDK lifecycle helper and typecheck passed. Mac build and installation
  completed; native screen contents were not visually accepted by the agent.
- Native warm-open verification for the corrected build also passed: a second
  Launch Services file-open request completed with the same BlueK process ID
  before and after. Installed executable hash matches the final app bundle.
  The diagnostic test instance was then replaced by a normal app launch.

### Retire full-content links and `/load/` — 2026-11-17

Production and ordinary development builds no longer load project/program
payloads from `#bluek=` or `#run=` and do not recognize `/load/<code>`. Current
server-code links, local `.bluek` files and the inf-schule handoff remain
supported. Browser project fixtures retain a test-only hash decoder, enabled
only by Playwright server/offline fixture configuration. Typecheck passed with
zero diagnostics, and GUI-43 passed in Chromium. Production routing passed in
Chromium and WebKit for root and `/BlueK/` builds, including current query/path
links and retired `/load/`/fragment links. The smoke had to accept the project
replacement prompt before checking `?readme=1`; without that, Playwright had
cancelled the replacement and the README option correctly did not run. The
independent account UI section was skipped. Desktop app build was not needed.
