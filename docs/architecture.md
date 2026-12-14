# BlueK architecture

**English** · [Deutsch](architecture.de.md)

## Architecture in three minutes

BlueK runs your Kotlin program locally. The interface runs on the browser’s
main thread. A Web Worker runs the program in a separate thread, so the
interface can still respond to **Stop** while the program is busy.

### What gets compiled, and when?

**When building BlueK**, developers run `npm run build`. Gradle coordinates
the Kotlin build. The Kotlin/JS compiler translates the Kotlite interpreter
and BlueK’s browser integration into JavaScript and links the standard
library. Webpack packages the result. The remaining build steps package the
player, offline IDE and hosted Svelte app. They all use the same interpreter.
The repository includes the built interpreter, so ordinary frontend work
can start with `npm run dev` after setup.

**When you click Compile**, BlueK replaces the worker and loads your project
into a fresh interpreter session. Kotlite parses your Kotlin into a tree of
instructions, checks names and types, and reports diagnostics. Errors block
execution. With only warnings or no diagnostics, it initializes top-level
properties in file order. You can now create objects, evaluate expressions
or start `main` separately. The interpreter executes the tree directly.
Your browser needs neither Gradle nor a JVM.

### Where does an object live?

Put `class Counter { var count = 0 }` in a project file named `Counter.kt`.
Enter these lines one at a time in the Codepad.

```kotlin
val a = Counter()
val b = a
b.count = 7
a.count        // 7
```

1. The interface sends each command through `LocalRuntimeClient` to the worker.
   Its `KotliteSession` keeps the interpreter alive between commands.
2. The interpreter creates one object in worker memory. Both names point to
   it, so changing the value through `b` also changes what you read through `a`.
3. The worker sends back a snapshot. The object bench and inspectors display
   values from that snapshot. To call a method, the interface sends an ID
   (a *handle*) back to the worker, where the original object lives.

**What survives?** Removing a Codepad variable from the bench hides it.
The variable still works in the session. Editing project source invalidates
the session, and Stop or recompilation discards its objects. Saving a project
preserves files, resources and layout. To recreate an arrangement of objects
later, [save the state as test code](testing.md#saved-state). The optional server stores
projects and shared copies. It takes no part in running your Kotlin.

### How the rest fits together

- **Editing** uses a second worker for source analysis. It can offer completions
  for unfinished code without touching live objects. The class diagram uses
  metadata from the last successful compile.
- **Debugging, tests and BluePlay** use the same execution machinery. A
  breakpoint pauses the interpreter. Tests run Kotlin setup and assertions.
  The BluePlay engine advances the world in the worker while the interface
  draws frames, plays sounds and forwards input.
- **Project storage** is separate from execution. Browser drafts support
  recovery, desktop windows use Tauri for file access, and the offline IDE
  bundles its assets locally. An exported HTML program includes a player
  and the interpreter. Online accounts, sharing and private feedback use
  optional services.

## Technical reference

Binding development contract; see [AGENTS.md](../AGENTS.md).
Svelte is the only maintained frontend. Build commands are in
[DEVELOPMENT.md](../DEVELOPMENT.md).

Private feedback is a separate presentation/service domain; see
[feedback](feedback.md). Its controller reads project/diagnostic snapshots through
narrow capabilities and sends an explicitly reviewed report. GitHub credentials
belong exclusively to the Node service, never the browser or runtime snapshot.

## Principles

- The worker runtime owns object state, name bindings, class metadata and phase.
  UI views derive from its published `RuntimeSnapshot`; no second mutable copy.
- Modules receive narrow typed capabilities such as `InspectorRuntime` or
  `CodepadClient`. No general event bus or alternate runtime path.
- `LocalRuntimeClient` is the sole gateway to the runtime.
- Kotlin grammar, signatures, types and diagnostics come from Kotlite, never
  source-text regex or a second parser in the UI.

## Layers and ownership

```text
Svelte components ← UI workspace controllers
                              │
                    LocalRuntimeClient
                              │ typed worker commands/replies/events
                    runtimeWorker → RuntimeHost
                              │ KotliteSessionBridge
                    KotliteSession (Kotlin/JS)
                              │
           Kotlite interpreter + BluePlayEngine + BlueKTesting
```

One worker generation contains one `KotliteSession` and one live interpreter.
Compile replaces all three. Student source is interpreted as AST nodes;
only the tools are compiled at build time.

### Main thread

| Owner | Responsibility |
| --- | --- |
| `SvelteApp.svelte` | Creates one controller per domain, wires components, global shortcuts and Escape ordering |
| `ProjectWorkspace.svelte.ts` | Files, library, resources, README/name, card geometry, import/templates, autosave and export |
| `EditorWorkspace.svelte.ts` | Editor windows/tabs, diagnostics and CodeMirror registrations |
| `ExecutionWorkspace.svelte.ts` | Sole runtime client, published snapshot, compile/main/reset/codepad coordination |
| `ObjectWorkspace.svelte.ts` | Call dialogs, menus and inspector window data; bench/field values are derived |
| `TestWorkspace.svelte.ts` | Test selection, recording controls, dialog drafts and confirmed source transfer |
| `BluePlayWorkspace.svelte.ts` | World window, canvas/input/audio presentation |
| `TerminalWorkspace.svelte.ts` | Terminal output/window presentation |
| `WorkspaceUi.svelte.ts` | Shared focus, window stacking order, status, settings and pane sizes |
| `CloudWorkspace.svelte.ts` | Optional accounts/private-project UI, owner/revision association and bounded service requests |
| `FeedbackWorkspace.svelte.ts` | In-memory report draft, captured project/diagnostic context, opt-in attachments and private-service receipts |

Controllers use one `$state`/`$derived` instance per domain. Host interfaces
are narrow `Pick` capabilities; foreign domain data is `Readonly`. Mutations
such as closing a window or clearing diagnostics use named owner actions.
Runtime snapshots remain `$state.raw`; project/library data cross the worker
boundary without Svelte proxies. Reactive argument drafts are copied to plain
arrays before a runtime call.

Effects/subscriptions belong to the app instance and are cleaned up on unmount.
Connection setup reads UI state with `untrack` to prevent reconnecting on edits.
Components in `components/` own presentation and local interaction; they never
create a worker, runtime client or independent runtime store.

Supporting modules:

- `uiTypes.ts`: presentation types only. `uiActions.ts`: focus/click boundaries
  and popup placement. `windowInteraction.ts`: shared pointer/window geometry.
- `editorActions.ts`: editor/Markdown lifecycle, formatting, comments and Vim
  interaction, with editor registrations and error callback only.
- `classDiagramInteraction.ts`: card dragging and source superclass hints.
  `objectMenuMethods.ts`: visible method derivation from metadata.
- `runtimeMetadata.ts`: cards and inherited members from the Kotlite manifest.
- `diagramLayout.ts` arranges cards from their measured sizes on explicit
  request. It also routes all visible relationships in stable order using
  the current card bounds and measured caption sizes. Each candidate reserves
  ports at both ends and a straight marker approach. Facing edges can share
  an aligned coordinate for straight paths. Vertically separated subclasses
  can also approach a supertype's horizontal edge diagonally, with a
  preference for the direction between card centers. The router scores
  collisions, shared shafts, label placement, crossings and detours.
  Association labels name properties and favor the segment near the
  destination type. It favors the space above a nearby horizontal
  segment and accounts for clearance between labels. A
  bounded second pass can reroute earlier edges. Well-separated crossings
  receive an opening in one shaft. Overlapping cards can conceal endpoints,
  and dense layouts can exhaust the available tracks. The router retains
  a route even when all candidates have conflicts.
  ProjectWorkspace owns one coordinate map. The version-1 project file stores
  it as `cardPositions`, keyed by filename. Attached tests follow their target's
  position.
- `umlModel.ts` projects compiled class metadata onto project file IDs.
  Uncompiled files use file cards and the existing superclass hints.
  Class and member locations come from Kotlite. The diagram keeps its last
  successful projection for the current document when the runtime is
  invalidated. Cards start collapsed. Each card cycles independently through collapsed,
  preview, and full view. Card views are presentation
  state scoped to the current document. Compiled and
  uncompiled cards share a header and a common minimum width. WorkspaceUi
  stores diagram zoom as a browser preference. Zoom scales the diagram text
  and adjusts card dimensions within a bounded range. The README icon and
  stored card coordinates are independent of zoom.
- `mainEntries.ts` derives entry points from compiled metadata.
- `diagramExport.ts`: snapshots visible diagram cards and routed paths in
  canvas coordinates, including content outside the scroll viewport.
  Selection filters captured edges by their two endpoints and preserves their
  existing geometry, including gaps. The export preview and files use the same native SVG. PNG rasterizes that SVG
  with bounded dimensions and uses the existing browser download helper.
- `projectBrowserIO.ts`: browser file/directory reads, downloads, links and
  clipboard; owns neither project nor runtime.
- `projectFormat.ts`: validates unknown external payloads, resource/card data,
  `testTarget` and default test class; no DOM/Svelte/runtime dependency.
  `projectTemplates.ts`: HTTP templates online, fresh embedded copies offline.
  `projectMedia.ts`: accepted image/sound formats, limits, decoding checks and
  rename rules for the Images/Audio dialogs; owns no project state.
- Card positions are concrete project data for every independent project and
  library card. Missing positions in older projects receive their initial
  layout when loaded; exports and drafts include each independent position.
  Attached test cards follow their target without storing a separate position;
  detaching one preserves its last displayed position.
- `blueJImport.ts`: discovers independent project roots in a ZIP/folder and
  imports one explicitly selected project with its Kotlin/resources/positions and substitutes the built-in library for
  historical BluePlay library source files. In BluePlay projects, images and
  sounds identical to the bundled standard ones stay standard resources.
  Collections use a project choice owned by `ProjectWorkspace`; canceling does
  not replace files or reset the runtime. Single projects still open directly.
- `blueJExport.ts`: writes a saved project as a BlueJ folder in a ZIP (Kotlin
  files without test classes, README.TXT, package.bluej with the displayed card
  positions). BluePlay projects get the JVM library from the generated
  `blueJBluePlay.generated.ts` and every standard image and sound; project
  resources with the same path replace them. Pure data in, bytes out.
- `kotlinFormatterClient.ts`: bundled ktfmt WASM, independent of runtime state.
  Offline builds provide embedded gzip bytes; no CDN dependency.
- `terminalText.ts`: interprets raw output control sequences for IDE and player;
  text style/layout is presentation, never a replacement runtime output store.

IDE terminal auto-clear preferences belong to `WorkspaceUi` and persist
separately from projects. `ExecutionWorkspace.executeUserCommand` applies them
to explicitly categorized interactive, Codepad or Start main actions before
dispatch through the sole runtime client. Runtime command opcodes do not imply
an action's origin: a context-menu function and the Codepad can both use `eval`.
Inspector reads, internal calls and simulation ticks bypass this presentation
policy. See [terminal behavior](terminal.md#automatic-clearing-in-the-ide).

### Interface language

`SvelteApp` owns an app-local `Language` context for English/German presentation.
Language choice persists separately in Local Storage. Without a saved choice,
the browser language is used when supported, otherwise English. Runtime
diagnostics, source and program output are never translated. See [localization](localization.md) for catalog contracts.

Terminal playing-card glyphs use language-selected embedded fonts; transcript
code points are unchanged. Font selection is CSS presentation only, shared by
the IDE and player. See [terminal formatting](terminal.md#playing-cards).

### Browser drafts

`projectDraftStorage.ts` owns storage I/O and exclusive document-lifetime draft
ownership. Session Storage contains the tab's draft ID only; one Local Storage
entry per ID contains project data. Edits replace that tab's entry without
version history. Web Locks prevent copied tabs sharing writes. Reload and
back/forward-cache return preserve the same tab ID and recovery copy; when Web
Locks are unavailable, retaining that ID still ensures ordinary reload recovery.
Legacy single-project autosave is migrated.

Browser drafts retain the current project after an import, file download or
account save as well, so reloading always restores the open project. The
explicit-save fingerprint controls the unsaved-changes prompt independently.
Desktop recovery only retains modified work; a clean desktop save or confirmed
close removes its recovery copy.

There is no recovery list or notice. A tab restores its own copy automatically.
When a tab has no ID, BlueK restores the newest leftover copy only if no other
tab owns a draft; with Web Locks it removes older abandoned copies. Without Web
Locks, it leaves other copies untouched. Loading a project into a non-empty
workspace asks before replacing both the open project and that tab's recovery
copy. Leaving with changes since the latest explicit project export or
successful account save invokes the browser's native `beforeunload`
confirmation. Browsers control this prompt and do not let the page offer Save /
Discard / Cancel actions while a tab or window is closing. Tauri uses the same
project fingerprint to intercept window-close and application-exit requests and
show those three actions in BlueK; Save writes to the opened file or asks where
to save, while Discard closes without writing the project file. Browser recovery
preserves unsaved work but does not count as an explicit project save.

A failed save names its reason: a full Local Storage quota for this project,
storage blocked by the browser, or the error text. The warning stays until
closed or until saving succeeds; a closed warning returns only for a different
reason. Normalize payloads before fingerprinting so JSON field order cannot
create false updates. Keep the fingerprint when reclaiming the same draft;
reset it when ownership requires a new ID.

### Desktop files

The Tauri shell registers `.bluek` as a project file type and forwards opened
paths to the focused window. `desktopFiles.ts` is the narrow native bridge for
dialogs, file reads/writes, new windows and launch events. When a non-empty
window receives a file or creates a project, it can replace the current project
or open a separate window. A new window receives the selected template as its
startup intent, bypassing recovery and a second template picker. All native
window closes use the Tauri close-request hook, including its required destroy
permission; app exit is a separate action. The project payload remains JSON and is parsed
through `ProjectWorkspace.loadProject`; native I/O does not create a second
project store. Browser export remains a download, and browser drafts remain
recovery rather than an explicit save.

Link README/state options belong to transfer. After link import,
`ProjectWorkspace` delegates default-state loading to
`TestWorkspace.loadDefaultFixture`, using the ordinary compile/state path and
opening no test panel.

The [inf-schule handoff](inf-schule-handoff.md) uses a one-shot
`postMessage` import from a trusted opener. `projectHandoff.ts` owns the window
protocol and delegates validated project data to `ProjectWorkspace.loadProject`.
It never creates runtime state, fetches a remote project URL or uses the API.
`ProjectWorkspace` checks that pending imports cannot replace subsequent edits
and disconnects the receiver with its other browser subscriptions.

### Worker and contract

`runtime-contract/src/index.ts` defines commands, replies, metadata, snapshots
and project types. Presentation details do not belong in this protocol.
`runtimeWorker.ts` initializes the interpreter bundle once and dispatches to
`RuntimeHost`. Hosted, player and offline worker factories differ only in how
they supply the bundle. Client, protocol and runtime ownership stay identical.

Project file presentation also uses a separate syntax-only worker through
`projectSourceAnalysis.ts`. It invokes the same Kotlite parser without loading
or executing the project. Contextual editor help sends the latest project
sources, library selection and cursor to that worker; Kotlite analyzes a
synthetic member hole or constructor call and returns typed manifest metadata.
The query never evaluates student code or consults the compiled runtime
snapshot. Results are applied only to the matching source and
filename; incomplete or mixed files retain the last known presentation. A file
loaded without a reliable classification starts with a neutral presentation.
This worker does not own runtime state. The saved `kind` field is ignored and
new project payloads omit it. When a functions file becomes a single-class file,
the parsed class name becomes its filename if that name is available. Class
renames from a card use analyzer-resolved type and constructor references;
renames in source ask about those references only on compile, editor focus loss
or editor close. Attached test targets follow class filename changes.

`RuntimeHost` owns phases, execution IDs, output collection, passive inspection
and the sole BluePlay scheduler. `KotliteSession` owns source history, interpreter,
namespace, handles, input/continuations and manifest. `BluePlayEngine` owns world,
actor, image, collision and input state. `BlueKTesting` owns discovery, results,
replay journal and recording in that same session.

## Build

Kotlin/JS builds the vendored interpreter and `kotlite-browser` with the binary
stdlib. The checked-in bundle and generated BluePlay API manifest feed hosted,
player and offline builds. The help UI formats immutable manifest data without
executing student code. See [build pipeline](../DEVELOPMENT.md#build-pipeline).

## Runtime

### Generations and phases

Compile terminates the old worker, rejects pending requests, creates a UUID
`generationId`, starts a worker and loads project/library/resources. Every reply
and event carries the generation. Client epoch, host execution ID and input
request ID prevent late or duplicate results from being applied. Related UI
dialogs/handles are invalidated. Source edits invalidate the session.
The IDE closes the BluePlay world when compilation begins, including compilation
on demand. The previous world's canvas must not survive a replaced session.
Compile does not automatically execute main.

| Phase | Meaning |
| --- | --- |
| `uncompiled` | No runnable session |
| `compiling` | Loading/analyzing a new project |
| `ready` | A command can start |
| `running` | A command runs; competing execution requests are rejected |
| `waitingForInput` | A suspended command waits for a line or EOF |
| `debugPaused` | Execution is suspended for debugger inspection or stepping |
| `faulted` | Interpreter/transport fault; Compile or Reset required |

Stop terminates the worker and returns to `uncompiled`. Ordinary Reset
recompiles the last submitted project; BluePlay Reset invokes the selected main
in the same session. Analysis failure executes nothing. Compile failure remains
uncompiled and cannot be bypassed by compile-on-demand.

Ordinary program exceptions end only the command (`fatal: false`, `ready`);
interpreter calls clean up through `finally`. No rollback or replay repair:
prior side effects remain. Uncaught main/act exceptions also print a red stack
trace and stop Run. Interpreter faults such as `InterpreterStateException`
remain non-catchable by student code; passive backing-field inspection may
still be possible.

### Protocol

Commands include eval/main/create/invoke/get/set, inspection, bind/remove,
input/key/click, simulation and test/state operations; worker commands add
compile. `WorkerReply` combines result and snapshot; events stream start,
output, snapshot, input requests and simulation frames.

Snapshots publish generation/revision/phase, metadata, valid-handle inspections,
references, live IDs, errors, testing data and simulation/stage data. Ordinary
completed commands publish a full snapshot. Running BluePlay publishes narrow
frame events instead, retaining other snapshot field identities; stopping Run
publishes a full snapshot. Streaming text is batched about every 16 ms, with
immediate first output and flushing before input/completion and prolonged waits.

### Incremental analysis

`KotliteSession` keeps successful source history and a live interpreter.
Interactive commands append ordinary Kotlin fragments. `ReplAnalyzer` parses
and analyzes the entire history plus the new fragment, but evaluates only new
nodes: classes first, functions next, other code in source order. Old
constructors, initializers and effects do not rerun. Commit the new history
only on successful execution; do not reconstruct failed calls from outputs.

Project loading uses `startLoadProject`, validates every file AST before
initialization and joins source with file-position mappings, library and
source-unit boundaries. With BluePlay enabled, reject project files named
World.kt, Actor.kt, Image.kt or BluePlayFunctions.kt rather than silently loading
a duplicate library. Multiple main functions receive internal aliases; manifest
and UI retain their public name. Only error diagnostics prevent loading;
warning diagnostics remain visible in the editor. Analyze declarations together
and initialize top-level properties in file order. Forward lookup is restricted
to its source unit: a future codepad overload must not change old resolution,
and library source must not see project declarations.
Detailed analyzer contracts: [Kotlite](kotlite.md#forward-declarations).

Library-card context menus use the same manifest constructor entries and
create-object dialog as project classes, including Image overload selection.
Execution availability disables constructor calls while the runtime is busy.
Library cards expose API help and public constructors, without project-source
editing, duplication, deletion or test-class actions.

### Suspension and checkpoints

Input stores one continuation and emits `inputRequested`; a matching line or
EOF resumes it. EOF is null for `readLine`/`readlnOrNull`, an error for `readln`.
Ordinary loops synchronously check a 10 ms work budget and yield using a
MessageChannel (`setImmediate` in Node). Each new execution/resumption resets
that budget. Code without loops may occupy the worker until completion; Stop
still works by external worker termination.

All calls use `enterCall`/`leaveCall`. Asynchronous execution resets the JS stack
through a microtask every 32 nested calls; depth is capped at 1,000.
`Thread.sleep(Int/Long)` uses an injected timer continuation, never busy waiting.
Synchronous session APIs reject suspension.

Binary stdlib callbacks need replay after suspension. Non-replayable callbacks
and interpreter internals must reject pausing before it occurs. See the binding
[suspension contract](kotlite.md#suspension-and-native-callbacks).

## Objects, names and handles

These are distinct:

- **Identity**: actual `ClassInstance` roots, compared with `===`, never student
  `equals`. Aliases and method results refer to the same object.
- **Binding**: stable Kotlite symbol, origin (`interactive`/`persistent`) and
  `onBench`; current values are read from the interpreter, not copied into an
  alias table. Persistent `var` reassignment updates its derived bench view.
- **Handle**: an internal object ID backed by a synthetic typed declaration
  whose value is written directly to the symbol table. Invocations address it
  without constructing an object again.

Codepad/project declarations are persistent; constructor-dialog and new Get
names are interactive. `bind` to an existing name and identical instance is
idempotent and shows the bench view; a different value conflicts. `remove`
frees interactive names, but only hides persistent bindings. Stale identity
removal is rejected. Snapshot references derive the bench and inspector titles.

Successful source history is immutable. Name release is recorded at a source
boundary: analyze old uses under their old symbol, then remove that symbol
from the analyzer scope. Redeclaration receives a new symbol. Never delete old
source or rerun alias initializers to make a name available.

### Reachability

Unnamed results initially have provisional handles. Once reachable from the
namespace, a handle is only a view, not another owner. Recompute reachability
after commands/removal; unreachable handles expire, inspectors close and old
Get actions disable. A newly returned detached value can receive a new
provisional handle without reviving an expired one.

`reachableRuntimeValues` follows backing fields, inheritance, lambda captures,
native collections/maps/pairs and explicit host-wrapper references. Identity
cycle detection keeps traversal linear. Never invoke getters, student equality
or lazy iterators. Lambda captures retain property holders; iterator wrappers
expose their source through `retainedRuntimeValues`. Opaque wrappers must expose
retained references explicitly; BluePlay contributes actors via `hostRetained`.
This invalidates UI handles, not JavaScript's garbage collector.

## Inspector

Windows own IDs/geometry only. Runtime snapshots own field/getter values and
errors; there is no UI getter cache. Passive snapshots read backing fields,
including inherited fields, with `readBackingPropertyByDeclaredName`; they do
not call getters or student `toString`. Collection previews are bounded.

Opening/refreshing an inspector invokes properties through `inspectGet` in the
normal interpreter path and formats their values through Kotlin `toString`,
catching ordinary getter or formatting exceptions per property. Evaluation
continues after such errors; interpreter faults remain fatal. Private getters
use typed runtime access. Coalesce concurrent refreshes, invalidate requests
on compile/close and rerun if refreshed while another pass was pending.
Automatic inspection calls do not enter the test-state journal.

Every displayed property shows its text and a compact inspection arrow at the
right edge, with the edit pencil immediately to its left where applicable,
including scalar and collection values. Strings retain their delimiters.
Objects using the default text representation show a localized `<object>`
marker in property cells; the type is already in the property label. Other
value displays include the type. The runtime identifies default object text
explicitly; custom/inherited/data-class `toString` results are never recognized
or replaced by matching text. Default Kotlin object text uses
`<object> : ClassName`, also inside collection text and program output.
Object markers, getter/formatting errors, uninitialized properties and pending
computed values use the same gray as the Codepad object placeholder. Debugger
locals and method-result markers share that color. Classification uses runtime
metadata: actual values, including null, custom text and exception objects held
as values, retain their ordinary value color in light and dark mode.
Null, uninitialized values and failing getters have disabled arrows. A failing
`toString` still leaves the captured value inspectable. Runtime inspection caches contain both
the formatted property and its already-read value: arrow navigation never repeats
a getter or `toString`. Stored-field text is reused only while the backing
value has the same identity. Opening scalar values shows their value and type
without inventing properties. Handles are allocated on navigation, not for every
property refresh; passive snapshots still never execute student formatting.
Editing a property refreshes every open inspector so a parent object's formatted
value also reflects changes made through a child's inspector.

Breakpoints and Pause suspend execution before a supported statement.
The host checks both execution and pause IDs before accepting a resume
or step request. Compilation, tests and automatic inspection skip breakpoints.

The debugger embeds the same `InspectorFields` presentation as floating object
inspectors. A pause publishes file-level project values separately from
current-frame locals, so local shadowing preserves both visible values. These
passive snapshots read stored values and never invoke getters or student
formatting. A pinned object handle exposes the receiver;
runtime snapshots supply its inspection through the existing
inspection map. `ObjectWorkspace` refreshes the integrated receiver and open
inspectors once per pause, deduplicating shared handles. Computed getters run
automatically through the paused coroutine's inspection path; properties remain
read-only and object references open ordinary inspectors. Snapshot publication
itself remains passive; active inspector views request getter execution.

Getter errors appear in normal value cells with tooltip/full-message action.
Property edits use typed runtime `set`; displayed object/collection text is not
valid editable Kotlin and begins with an empty input. Empty Enter cancels;
clicking a bench object inserts its snapshot name. Simulation inspection uses
the last completed tick. Shared window activation orders editors, inspectors,
the terminal and the BluePlay world. Clicking an exposed part of a window raises
it. Context menus sit above these windows, and modal action dialogs sit above
menus. A new debugger pause asks `BluePlayWorkspace` to yield to the source editor.
The next changed drawing or explicit `World.show()` raises the world and focuses
its canvas.

## Codepad and main

`codepadFlow.ts` compiles on demand, executes eval and discards stale-generation
results. `ExecutionWorkspace` awaits registration of all editor breakpoints in
the fresh worker after a successful automatic compile, before dispatching the
Codepad expression. Manual and automatic compilation therefore honor the same
breakpoints, including after source edits; compile errors prevent execution.
Every non-Unit result can receive a handle, including primitive values.
Get uses `bind`; removing a persistent name's bench view does not erase its
codepad variable.
`ExecutionWorkspace` keeps submitted command text separately from the current
session's displayed results and object handles. Arrow Up/Down recall survives
source invalidation, compilation and runtime reset for the app lifetime;
explicitly clearing Codepad history clears both lists and resets navigation.
For a direct variable read, the session derives `RuntimeValue.name` from the
analyzed final AST node and its namespace symbol. Codepad history forwards this
name to Get as the dialog suggestion. Calls and other
expressions retain the class-based suggestion, even if they return a named object.

`mainEntries.ts` derives `main()` and `main(args: Array<String>)` from metadata;
args is empty. Main/reset/export choose the only candidate or ask each time
when several exist. The chosen file is explicit and validated by the host;
no remembered selection. Invalidation closes pending choices. Direct codepad
`main()` retains its session name binding; project actions use explicit files.

## BluePlay and tests

The built-in BluePlay library supplies interpreted World, Actor and Image
classes before project declarations. The engine handles pixel operations,
collisions and world membership. On each step `RuntimeHost` schedules the
world’s `act` followed by the actors still present. The host accounts for
elapsed work when scheduling the next step. The UI forwards input and
renders the published stage. See [BluePlay internals](blueplay-internals.md).

`BlueKTesting` discovers tests from parsed annotations and runs setup, tests
and teardown through the interpreter. The journal records explicit actions
that can be turned into Kotlin setup code. Loading state recompiles the
project, creates a test instance, runs setup and binds stored properties
to the bench. This recreates shared references in a fresh session.
`TestWorkspace` manages selection and preview. Only confirmed edits for
the matching file revision reach `ProjectWorkspace`.
See [test and state implementation](testing-internals.md).

## Export and offline

`programExport.ts` validates `{ format: "bluek-program", version: 1, mainFile,
blueKUrl, project }`, reusing project validation. Optional `allowDownload`,
`allowBlueK`, `showProjectName`, `autoRun`, `showControls` and `showSpeed` booleans configure the
player. Missing action/control flags preserve older exports; missing autostart
means paused. A BluePlay payload cannot hide buttons without autostart.
The embedded JSON escapes
HTML-sensitive characters and U+2028/U+2029; embedded scripts escape closing
script tokens/comments. `playerMain.ts` creates a Blob worker, using the same
client, runtime and resource preparation as the IDE. Decompression avoids
`Blob.stream()` for WebKit file:// compatibility.

Console exports start immediately; Restart recompiles. BluePlay always invokes
main on opening, then optionally starts simulation. Reset respects autostart.
The player does not display execution status text. `showProjectName: false`
hides the heading and uses a generic tab title without changing project data.
When name and actions are disabled, the header is omitted.
Project download preserves JSON. A published player's Open in BlueK action
uses the same public identifier; a local HTML player opens the home page and
explains JSON import. No player/export path encodes project data in a new URL.
Player presentation uses the same app-local language catalogs.

IDE export compiles on demand, chooses main, checks unchanged generation,
obtains the generated template and downloads HTML. Project links use `?p=<code>`;
runnable links use `?run=<code>`. Main and execution/presentation options remain
in the stored envelope. `entry.ts` loads only the selected IDE or player.
`playerBootstrap.ts` validates and mounts the same player for hosted links and
standalone HTML. Hosted links use a module worker; HTML uses the embedded Blob
worker. Neither player path initializes browser drafts.

`shareRoutes.ts` reads current server-code routes (`?p=`, `?run=`, `/bluek/`
and `/run/`) below the configured prefix (and former `/BlueK/` prefix at the
production root). The former `/load/` route is disabled. Only browser test
fixtures explicitly enable full `#bluek`/`#run` payload links.
The inf-schule one-shot handoff is an independent trusted import path. Save and
Share are separate viewport-bounded dialogs
with fixed dimensions, scrolling content and a persistent footer. Save offers
private storage and file formats; Share offers public editor/player copies.
`ProgramExportOptions` presents the same bound options for published programs
and HTML downloads. Generation checks prevent handing out stale
exports after asynchronous template loading/storage.

`CloudWorkspace` owns account/session presentation, private-project metadata,
revision associations and pending/error state, using narrow project/language
capabilities. It checks the account session at startup without owning or
replacing source/runtime state.
`CloudDialog` contains authentication/account settings only; `CloudProjectPanel`
presents private opening/deletion under Open and private save/update/copy under
Save. Authentication remembers its initiating dialog, returns there on success
and never saves implicitly. The toolbar account action stays separate from
the unchanged view toggles.
`apiClient.ts` owns the configured API origin, credentials, bounded requests,
size checks and translated service errors. `shareApi.ts` adds publication and
link-error semantics. The editor and hosted player provide no content-report
action; technical feedback remains a separate service.

GitHub Pages serves the production frontend at `bluek.online`. The API runs
separately at `api.bluek.online`. Beta has its own frontend, API and database.
The IDE can start and run programs even if the API is unavailable.

The Node/SQLite service enforces owner permissions, session invalidation,
immutable public copies (seven days anonymously, 30 days with a regular account,
365 days with a trusted account), 1 MiB project and 5 MiB account limits, and
closed publication schemas. Only trusted accounts may publish custom media.
A separate admin window opened from the account dialog manages accounts and published copies, with
server-side authorization on every request; admins can set passwords for
non-admin accounts, which invalidates all existing sessions. Admin roles are
assigned only by the local operator CLI. The view never accesses private project contents. The additive migration preserves old
payloads/deadlines and reserves every code permanently before cleanup. See
[server-storage.md](server-storage.md) for precise API, security and retention
contracts and [deployment.md](deployment.md) for the static/API split.

Before optional link requests, the IDE restores/enables the tab draft. Failed
loads retain it and show a dismissible translated notice. Successful delayed
responses cannot replace edits made in the meantime. Link options still
restore README/default test state through the ordinary owners.

The offline IDE embeds the same app, formatter, resources and player template.
Only worker/asset factories change; no alternate execution model. Account and
publication controls are hidden. Local JSON, BlueJ and HTML exports remain
available.

## Related contracts and remaining work

- [BluePlay engine/scheduler/rendering](blueplay-internals.md)
- [Test discovery, state replay and recording](testing-internals.md)
- [Generics and inline control flow](kotlite-generics.md)
- [Interpreter boundaries and technical debt](kotlite.md#remaining-technical-debt)
- [Actual regression evidence](regression-checklist.md)

Remaining work includes truly incremental analysis, lexical call-parent scopes,
full cross-class type inference and broader generic-superclass metadata checks.
Split future UI work by ownership without extra runtime clients/global stores.
