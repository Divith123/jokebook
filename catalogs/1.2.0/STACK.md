# Open-source SaaS stack and package bill of materials

30 November 2026 · Web, desktop, mobile, collaboration, AI, data, and production infrastructure

<!-- jokebook-catalog
{
  "recipes": [
    {
      "aliases": ["valibot"],
      "capability": "runtime-validation",
      "id": "runtime-validation",
      "implementation": "valibot",
      "package": "valibot",
      "summary": "Browser-side input validation",
      "workspace": "apps/web"
    }
  ],
  "sections": [
    {"heading": "The decision", "header": "Surface", "workspace": "Root architecture and platform foundations"},
    {"heading": "Web package catalog", "header": "Capability", "workspace": "apps/web"},
    {"heading": "Rust API and worker packages", "header": "Capability", "workspace": "api and Cargo workspace"},
    {"heading": "Desktop packages and operating-system integration", "header": "Capability", "workspace": "apps/desktop"},
    {"heading": "Mobile packages and operating-system integration", "header": "Capability", "workspace": "apps/mobile"},
    {"heading": "Data, synchronization, search, analytics and AI", "header": "Capability", "workspace": "api and infrastructure, with client integration as specified"},
    {"heading": "Smaller packages that matter in specialized products", "header": "Capability", "workspace": "Depends on capability. See setup."},
    {"heading": "Monorepo, delivery and operations", "header": "Capability", "workspace": "Workspace root, tooling and devops"}
  ]
}
-->

## The decision

**Build the web application in Svelte 5 and SvelteKit 3, with Vite+ for web tooling. Keep Rust in the backend and desktop core. Use Tauri for the general desktop client, GPUI for a desktop-first product that warrants its own renderer, and a shared Swift core with native SwiftUI and Jetpack Compose shells for mobile.** PostgreSQL owns durable server state. Add SQLite and PowerSync when the product promises offline writes. Use a CRDT for the collaborative document itself when independent clients must merge edits. [1](<https://www.npmjs.com/package/svelte?activeTab=versions>) [2](<https://www.npmjs.com/package/%40sveltejs/kit?activeTab=versions>) [3](<https://voidzero.dev/posts/announcing-vite-plus-1-0>) [4](<https://v2.tauri.app/release>) [5](<https://zed.dev/blog/zed-1-0>) [6](<https://github.com/swiftlang/swift/releases/tag/swift-6.4.3-RELEASE>) [7](<https://powersync.com/blog/moving-the-powersync-service-to-apache>) [8](<https://github.com/loro-dev/loro>)

This decision targets a company building interactive SaaS, developer tools, AI workspaces, collaborative editors and creative tools. A credible platform must support both a data-intensive browser product and a desktop process that streams agent or editor events. It must leave an efficient path to native capabilities and scale from simple networked apps to offline and collaborative products.

| Surface | Selected foundation | Why it earns a place |
|---|---|---|
| Web | Svelte **5.59.2**, SvelteKit **3.4.1**, TypeScript 6 for Svelte checks, Vite+ **1.8.0** | Svelte compiles component code and tracks reactive dependencies. Use component-level subscriptions for independently changing list rows, editor sections and status widgets. SvelteKit owns routes and static output. GitButler and Windmill are concrete product examples. [1](<https://www.npmjs.com/package/svelte?activeTab=versions>) [2](<https://www.npmjs.com/package/%40sveltejs/kit?activeTab=versions>) [9](<https://www.npmjs.com/package/vite-plus>) [10](<https://github.com/gitbutlerapp/gitbutler/blob/master/AGENTS.md>) [11](<https://github.com/windmill-labs/windmill/blob/main/frontend/package.json>) |
| JS tooling | Node **26.13.1 LTS** initial pin, pnpm **12.25.1**, Vite+ project-local CLI | Native pnpm manages the lock and store, Vite+ integrates Vite, Rolldown, testing and Oxc tools. Qualify the exact Node, package, route plugin and bundler combination together. Node is needed in developer and CI tools. The production application is static. [12](<https://nodejs.org/en/blog/release/v26.13.1>) [13](<https://pnpm.io/blog/releases/12.25.1>) [14](<https://pnpm.io/blog/releases/12.0>) [3](<https://voidzero.dev/posts/announcing-vite-plus-1-0>) [15](<https://github.com/langgenius/dify/blob/main/pnpm-workspace.yaml>) |
| API | Rust **1.100.1**, Axum **0.8.9**, Tokio **1.54.1**, SQLx **0.9.1**, PostgreSQL | Type-safe service boundaries, Rust integration with desktop code, explicit SQL, mature async composition. A Rust service can remain the control plane when media, GPU or high-fan-out workloads move to separate processes. [16](<https://blog.rust-lang.org/2026/11/27/Rust-1.100.1>) [17](<https://docs.rs/crate/axum/latest/builds>) [18](<https://docs.rs/crate/tokio/latest/builds>) [19](<https://docs.rs/crate/sqlx/latest/builds>) |
| Desktop | Tauri **2.13.0** + Svelte for the suite. GPUI Kit **0.9.1** is the renderer choice for a desktop-first editor, terminal or agent workbench that passes platform acceptance. | Each UI has access to the same Rust domain, persistence and process protocol. GPUI directly controls rendering, text and events. A local WebView remains a credible general SaaS renderer and makes shared interface code possible. [4](<https://v2.tauri.app/release>) [20](<https://github.com/longbridge/gpui-kit/releases>) [21](<https://github.com/longbridge/gpui-kit>) [5](<https://zed.dev/blog/zed-1-0>) [22](<https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast>) |
| Mobile | Shared Swift **6.4.3** core, SwiftUI, Kotlin **2.4.21** + Jetpack Compose **1.12.1**, swift-java **0.7.0**, Swift SDK for Android **6.4.3** | One compiled Swift domain core with native shells. SwiftUI owns iOS presentation; Jetpack Compose owns Android presentation. swift-java generates the JNI boundary. Qualify text input, VoiceOver/TalkBack, scroll and battery independently on each platform. [6](<https://github.com/swiftlang/swift/releases/tag/swift-6.4.3-RELEASE>) [23](<https://www.swift.org/documentation/articles/swift-sdk-for-android-getting-started.html>) [24](<https://developer.apple.com/documentation/swiftui/accessibility>) [25](<https://github.com/swiftlang/swift-java>) [195](<https://developer.android.com/build/releases/agp-9-3-0-release-notes>) [196](<https://docs.gradle.org/9.5.0/release-notes.html>) [197](<https://developer.android.com/ndk/downloads>) |
| Data and collaboration | PostgreSQL on the server, SQLite on clients, optional PowerSync, optional Loro | Separate relational offline state from content merges. Use PowerSync for selective local replicated rows and local write queues. Use Loro for document structures, history and concurrent edits that need conflict-free merges. [7](<https://powersync.com/blog/moving-the-powersync-service-to-apache>) [28](<https://docs.powersync.com/client-sdk-references>) [8](<https://github.com/loro-dev/loro>) [29](<https://loro.dev/blog/crdt-is-not-enough>) |
| Deployment | OCI + OpenTofu + Caddy, standard PostgreSQL/S3-compatible storage, OpenTelemetry, self-hostable identity | Portable core with open interfaces. A single machine can use Podman Quadlet. A product needing automatic placement across machines can move those artifacts to K3s after HA, backup and recovery qualification. [30](<https://opentofu.org/blog/opentofu-1-13-0>) [31](<https://docs.podman.io/en/latest/markdown/podman-quadlet.1.html>) [32](<https://docs.k3s.io/datastore/ha-embedded>) [33](<https://opentelemetry.io/docs/collector/architecture>) |

**How to use the catalog.** A package in a capability row is the first choice when that capability is in scope. Native APIs are an intentional choice where a library adds no value. The runtime of a basic product needs the API, database, frontend and auth. Realtime media, a sync service, a GPU renderer and analytical storage have separate resource and correctness budgets. Package versions printed here are verified release anchors where a source gave an exact release. Qualify all shared lockfiles, peer constraints and OS binaries together before adoption.

## Why the newer choices win

### SvelteKit 3 over the previous React default

In a collaboration workspace, multiple regions can change independently. A peer edits a card, an agent streams a transcript, and an activity counter ticks. Svelte gives the app a compiler and fine-grained reactive state to express those updates. Vite builds the app and SvelteKit owns routing, data-loading hooks, prerender and static app configuration. Start with prerendered public pages and a signed-in static app served near users. Keep durable mutations and session authorization in Rust. A product can add server rendering when a real public or personalized route needs it. [34](<https://svelte.dev/blog/sveltekit-3-is-here>) [35](<https://svelte.dev/docs/kit/routing?source=post_page-----431ec920fd5d--------------------------------------->) [36](<https://svelte.dev/docs/kit/page-options>) [37](<https://svelte.dev/docs/kit/adapters>)

| Serious challenger | What it does well | Decision |
|---|---|---|
| React 19 + React Compiler | Large interactive product evidence, optimized memoization, deeply integrated editor and accessibility packages | Best control case for an existing React codebase. Compare on a representative route before migrating an already-shipped UI. For a new product, choose SvelteKit and establish performance on your own data model. |
| Solid 2 + SolidStart | Fine-grained subscriptions and a strong model for independent updates | Solid 2 release candidates were visible in late November. Qualify on the same interaction and memory harness when shipping the new generation. [38](<https://github.com/solidjs/solid/releases?after=v1.1.0>) |
| Vue 3.6 Vapor and Qwik 2 | Compiler-native or resumable approaches offer credible startup and update wins | Verify the exact version and feature maturity before planning a whole app around those rendering modes. The retrieved releases established Vue's maintained 3.5 line and Qwik 2 prerelease activity. [39](<https://github.com/vuejs/core/blob/main/CHANGELOG.md>) [40](<https://github.com/QwikDev/qwik/releases>) [41](<https://github.com/QwikDev/qwik>) |
| Marko, Fresh, Astro | Streaming, resumability, islands and HTML-first delivery. Marko documents eBay use and Fresh 2.3 targets zero JS by default. | Strong public site contenders. This stack uses the same Svelte family for authenticated and prerendered pages. Add a second rendering tool only when public site needs justify it. [42](<https://markojs.com>) [43](<https://deno.com/blog/fresh-2.3>) [44](<https://astro.build>) |
| Remix 3, Leptos, Dioxus | Unusual framework models and, in the Rust frameworks, cross-target language reuse | Remix 3 RC is an experiment. Leptos and Dioxus are credible candidates for a Rust-oriented team, especially specialized surfaces. Use Rust/WASM for a measured worker or compute kernel with a clear boundary. [45](<https://remix.run/blog/remix-3-release-candidate>) [46](<https://github.com/leptos-rs/leptos/releases>) [47](<https://dioxuslabs.com/learn/0.7/essentials/fullstack/native>) |

SvelteKit 3's release notes place Async Svelte, needed by its remote functions at launch, behind an experimental flag. The baseline uses mature routing and static output and calls an OpenAPI-described Rust backend. Recent SvelteKit advisories affected remote functions and server-only module guarding. Use patched releases, run a production bundle secret scan, and keep secrets out of client builds. Check effect lifetimes and memory under repeated navigation. [34](<https://svelte.dev/blog/sveltekit-3-is-here>) [48](<https://github.com/advisories/GHSA-m9j8-jcmv-hp69>) [49](<https://github.com/advisories/GHSA-3r8g-jcqq-3p5j>) [50](<https://github.com/sveltejs/svelte/issues/18501>)

### Vite+ over a larger build-orchestrator stack

Vite+ became stable and MIT-licensed in September. Its project-local CLI can coordinate build, lint, format, test and cached web tasks. Dify's publicly inspectable config imports it. Dify's workspace also illustrates that Vite peer relationships can require explicit attention when integrating it into a larger dependency graph. Keep one lockfile, one web task owner, and native build graphs for Cargo, Gradle and Xcode. The 1.0 announcement listed remote task caching on the roadmap. This proposal uses documented local caching and CI artifacts and does not depend on an unverified shared Vite+ remote cache. [3](<https://voidzero.dev/posts/announcing-vite-plus-1-0>) [51](<https://viteplus.dev/guide/run>) [52](<https://github.com/langgenius/dify/blob/main/vite.config.ts>) [15](<https://github.com/langgenius/dify/blob/main/pnpm-workspace.yaml>) [53](<https://github.com/voidzero-dev/vite-plus/milestone/2>)

Bun 1.4 is a serious challenger, including its rewrite and updated networking stack. A reproducible participant benchmark reported Bun's strongest server rows ahead of Node and Deno on its app/DB setup. That comparison used different runtime-specific SQL paths with a separate DB server. The result informs JavaScript server selection. Static Vite output plus Rust determines this deployment's live request path. Deno 2.9 adds a promising desktop API and has npm compatibility. Cloudflare's acquisition announcement and Deno's desktop capability warrant attention. For the main workspace, these tests leave Node and native pnpm with the most direct documented path through Vite+. [54](<https://bun.com/blog/release-notes/bun-v1.4.5>) [55](<https://bun.com/blog>) [56](<https://github.com/arjaythedev/js-runtimes-benchmark>) [57](<https://deno.com/blog/v2.9>) [58](<https://deno.com/blog/cloudflare>) [14](<https://pnpm.io/blog/releases/12.0>)

Moon 2.6 is the strongest additional orchestrator candidate for a repo that needs an explicit polyglot task graph and content-addressed caching. Cargo incremental outputs and Gradle/Xcode outputs still need carefully scoped caches. Compare Moon, Turborepo and Vite+ on invalidation and warm builds of the same project if CI becomes a bottleneck. [59](<https://moonrepo.dev/blog/moon-v2.6>) [60](<https://mise.jdx.dev/dev-tools/deps.html>) [51](<https://viteplus.dev/guide/run>)

### GPUI and native mobile are real production bets

**For a Zed- or ACP-style desktop product**, use a Rust process supervisor and benchmark GPUI as the actual renderer. Zed 1.0 proves the editor model. The Longbridge team documents a separate shipped commercial product using its GPUI Kit. Current GPUI code integrates AccessKit. Its own project documentation still describes the toolkit as pre-1.0. Pin the upstream or kit-compatible release to a real revision and exercise VoiceOver, NVDA/Narrator, Orca, IME, copy/paste, drag/drop and window restore. Verify update/signing and GPU backend behavior on each OS. This is stronger evidence than a polished demo and still short of an app-wide performance claim. [5](<https://zed.dev/blog/zed-1-0>) [61](<https://zed.dev/blog/120fps>) [62](<https://github.com/zed-industries/zed/blob/main/crates/gpui/README.md>) [21](<https://github.com/longbridge/gpui-kit>) [63](<https://github.com/zed-industries/zed/blob/main/crates/gpui/src/_accessibility.rs>) [64](<https://github.com/zed-industries/zed/issues/61925>)

**For the suite's general desktop app**, Tauri uses the installed OS WebView and a Rust host. Both GitButler and Raycast provide useful evidence for local WebView interfaces. Raycast's hosts are its own AppKit/WPF implementations. GPUI Kit, Slint 1.19 and Iced all deserve direct tests for a desktop with specialized rendering. Slint offers GPLv3 and a separate royalty-free proprietary path, so check the terms before selecting it for a commercial product. Longbridge's Native Shell can render TSX through a GPUI backend. It is an unusually interesting emerging alternative, with enough moving parts that I would test it on a bounded extension surface first. [65](<https://docs.rs/crate/wry/latest>) [10](<https://github.com/gitbutlerapp/gitbutler/blob/master/AGENTS.md>) [22](<https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast>) [66](<https://slint.dev/blog/slint-1.19-released>) [67](<https://slint.dev/pricing>) [68](<https://docs.rs/crate/iced/latest/builds>) [69](<https://nsh.dev/docs/gpui>)

**For the company's mobile apps**, share the compiled Swift core and keep each interface native. SwiftUI owns iOS navigation, text input, Dynamic Type and accessibility; Kotlin with Jetpack Compose owns the same responsibilities on Android. The Swift package builds for the host and cross-compiles with the official Swift SDK for Android, while swift-java generates the JNI facade Kotlin calls. This keeps validation and domain rules in one place without a cross-platform UI runtime. Flutter 3.50 and Expo 58 are serious alternatives, and Expo UI now provides SwiftUI and Compose modules for TypeScript-led teams. Lynx has a notable threading model and an open 2026 roadmap. A product built around platform-specific screen behavior, camera, accessibility or one OS still favors native views. Independent mobile comparisons report workload-dependent rankings, so device profiling decides where a native shell needs work. [6](<https://github.com/swiftlang/swift/releases/tag/swift-6.4.3-RELEASE>) [23](<https://www.swift.org/documentation/articles/swift-sdk-for-android-getting-started.html>) [25](<https://github.com/swiftlang/swift-java>) [70](<https://developer.apple.com/documentation/swiftui>) [71](<https://developer.apple.com/documentation/observation>) [72](<https://expo.dev/blog/expo-ui-stable-sdk-56>) [73](<https://expo.dev/sdk/58>) [74](<https://docs.flutter.dev/release/whats-new>) [75](<https://lynxjs.org/next/blog/lynx-open-source-roadmap-2026>) [76](<https://arcxiv.org/abs/2609.21544>)

## Web package catalog

| Capability | Selection | Implementation boundary |
|---|---|---|
| Compiler and app routing | `svelte@5.59.2`, `@sveltejs/kit@3.4.1`, `@sveltejs/adapter-static@4.0.1` | File routes and type generation in Kit. Public routes prerender. Static app fallback for signed-in deep links. CDN API paths never fall through to SPA HTML. [1](<https://www.npmjs.com/package/svelte?activeTab=versions>) [2](<https://www.npmjs.com/package/%40sveltejs/kit?activeTab=versions>) [37](<https://svelte.dev/docs/kit/adapters>) [77](<https://www.npmjs.com/package/%40sveltejs/adapter-static?activeTab=versions>) |
| Typechecking | TypeScript 6 and `svelte-check@4.7.8`. TS 7 is a separate qualification lane. | The language-tools README requires an explicit native checker flag and both compiler versions for TS 7 support. Verify the exact installed checker before enabling it. [78](<https://www.npmjs.com/package/svelte-check>) [79](<https://github.com/sveltejs/language-tools/blob/master/packages/svelte-check/README.md>) [80](<https://devblogs.microsoft.com/typescript/announcing-typescript-7-0>) |
| Fetch, session, cancellation | Browser fetch and `AbortController`, generated `@hey-api/openapi-ts` client | Same-origin cookies for web. Wrap transport once for errors, runtime header handling, cancellation and retry policy. Generate on CI. [81](<https://www.npmjs.com/package/%40hey-api/openapi-ts?activeTab=dependencies>) |
| Fetch cache and server data | `@tanstack/svelte-query@6.4.7` | Centralized request keys and cache identity. Seed route loads from Query when appropriate. Keep tenant identity in cache keys and drop persisted account data on logout. [82](<https://tanstack.com/query/latest/docs/framework/svelte/overview>) [83](<https://tanstack.com/query/latest/docs/framework/svelte/migrate-from-v5-to-v6>) [84](<https://www.npmjs.com/search?page=2&perPage=20&q=svelte>) |
| UI state | Svelte `$state`, `$derived`, context, URL params | Put selection in the smallest owner and filters that need sharing in the URL. External state store only if a separate non-UI adapter needs it. |
| Forms | `@tanstack/svelte-form` | Complex forms and arrays. Use native form controls and small event handlers for simple inputs. SvelteKit Superforms is a credible challenger when Kit server actions are a planned backend feature. [85](<https://tanstack.com/form/latest/docs/installation>) [86](<https://www.npmjs.com/package/sveltekit-superforms?activeTab=readme>) |
| Runtime validation | `valibot@1.5.0` | Validate URL and API edge cases explicitly. Keep security and mutation invariants authoritative on the server. [87](<https://www.npmjs.com/package/valibot>) |
| Design tokens | CSS custom properties, cascade layers, scoped styles, token JSON | Generate platform colors, sizes and typography for CSS, Compose and Swift. Use container queries and logical properties. Preserve native text scaling and dark-mode settings. |
| Accessible UI primitives | `bits-ui@2.22.0` | Dialog, menu, combobox, select, popover, tooltip, tabs, focus management and command palette. Own styling and run keyboard/screen reader tests. Ark UI/Zag and Melt are credible alternatives. [88](<https://www.npmjs.com/package/bits-ui>) [89](<https://ark-ui.com/blog/introducing-ark-ui-svelte>) [90](<https://next.melt-ui.com/guides/installation>) [91](<https://www.bits-ui.com/docs/components/command>) |
| Icons and fonts | `@lucide/svelte@1.84.0`, local WOFF2 Noto Sans family subsets | Import individual icons and label icon-only controls. Use per-script fonts and cacheable assets. Avoid multiple icon systems. [92](<https://www.npmjs.com/package/%40lucide/svelte?activeTab=versions>) |
| Animation | CSS and Svelte `svelte/motion` | Start with transform/opacity and reduced-motion handling. Keep 120 Hz surfaces within an 8.33 ms total frame interval when devices support it. |
| Toasts and status | Accessible live regions, local status component | Use a shared announcer and deduplicate long-running operation status. Avoid duplicate toast and status stacks. |
| Localization | `@inlang/paraglide-js@3.2.2`, native `Intl` | Compile messages, use Intl for locale-aware formats, and test locale switching and right-to-left layouts. [93](<https://www.npmjs.com/package/%40inlang/paraglide-js>) [94](<https://fink.inlang.com/docs/reference-locale>) |
| Data grid | `@tanstack/svelte-table@9.3.1` | Headless sorting and column state. Server-side keyset paging for large datasets. Keep row semantics and stable IDs. [95](<https://www.npmjs.com/package/%40tanstack/svelte-table?activeTab=readme>) |
| Virtualization | `virtua` with its Svelte adapter | Small cross-framework candidate for dynamic-height lists. For custom range control and measured sticky rows, compare TanStack Virtual. Test focus and scroll anchoring with variable heights. [96](<https://github.com/inokawa/virtua>) |
| Drag and drop | `svelte-dnd-action` | Reorder cards and lists with explicit keyboard behavior and persistence. Diagram canvases use their renderer's interaction model. [97](<https://github.com/isaacHagoel/svelte-dnd-action>) [98](<https://github.com/isaacHagoel/svelte-dnd-action/blob/master/release-notes.md>) |
| Data visualization | `layerchart@2.4.1` for product-native charts | Svelte-native composition. For dense analytical plots, explicitly choose `echarts` with Canvas and downsampling in that product. Provide accessible table or text equivalents. [99](<https://github.com/techniq/layerchart/releases>) [100](<https://github.com/apache/echarts/releases>) |
| Flow and node editors | `@xyflow/svelte@1.6.6` | Connection editing, keyboard navigation, node layout interaction. Measure graph sizes and update pressure. [101](<https://www.npmjs.com/package/%40xyflow/svelte?activeTab=readme>) |
| Whiteboard and graphics | `konva` + `svelte-konva` for normal interactive scene graphs. `pixi.js` for a measured GPU-heavy surface. | Mount the graphics scene as one island in the app. Use one active scene model and define hit-testing and accessibility from the start. [102](<https://github.com/konvajs/svelte-konva/blob/master/LICENSE>) [103](<https://github.com/konvajs/konva>) [104](<https://github.com/pixijs/pixijs/releases?after=v3.0.2>) |
| Rich-text editing | `@tiptap/core@3.35.0` + `@tiptap/starter-kit` | Tiptap's headless Svelte integration. Use `yjs` with `@tiptap/extension-collaboration` and Hocuspocus as the separately deployed sync server for a rich-text product. Loro is the selected CRDT for bespoke tree/scene documents. Avoid storing both CRDT formats for one document. [105](<https://tiptap.dev/docs/editor/getting-started/install>) [106](<https://www.npmjs.com/package/%40tiptap/core?activeTab=versions>) [107](<https://tiptap.dev/docs/hocuspocus/getting-started/overview>) [108](<https://tiptap.dev/docs/editor/extensions/collaboration>) [8](<https://github.com/loro-dev/loro>) |
| Code editing and terminals | CodeMirror 6 packages, `@xterm/xterm` with Fit add-on for terminal emulation | Route-split languages and load workers on demand. Use escaped output and backpressure. An agent transcript usually needs virtual rows and Markdown, with a terminal only when PTY behavior matters. [109](<https://www.npmjs.com/package/%40codemirror/view>) [110](<https://xtermjs.org/docs/guides/using-addons>) |
| Markdown | `remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-sanitize` | Parse and sanitize before rendering model or user HTML. Use one highlighting system and lazy languages. [111](<https://github.com/remarkjs/remark-gfm>) |
| Cache and offline | `dexie@4.4.7` for IndexedDB drafts/cache, PowerSync when durable browser SQLite sync is required | Verify browser storage quota, schema upgrade and logout deletion. PGlite is built for local relational SQL and needs worker/multi-tab design. Test the supported WebView/browser engines for any WASM SQLite plan. [112](<https://www.npmjs.com/package/dexie?activeTab=readme>) [113](<https://pglite.dev/docs/multi-tab-worker>) [114](<https://sqlite.org/wasm/doc/cea6a8fb24/persistence.md>) |
| File upload and download | Native multipart for simple forms, `@uppy/core` and `@uppy/aws-s3` when large resumable uploads matter | Short-lived upload grants from Rust. Validate size, checksum and ownership before finalization. [115](<https://www.npmjs.com/package/%40uppy/core>) |
| Feature flags | Typed API bootstrap, per-tenant server flags. OpenFeature only with a dedicated flag provider. | Keep experiment assignment stable and security decisions server-side. |
| Realtime data | Browser EventSource or fetch streams, WebSocket for bidirectional channels | Use SSE for activity and agent streams with resumable IDs. Keep write acknowledgments separate from delivery. Give media its own transport. |
| Component development | Svelte fixture routes by default. Storybook for an independently released design system. | Fixture routes make keyboard interaction and visual regression testable in the same app context. [116](<https://github.com/storybookjs/storybook/releases>) |
| Tests | Vite+/Vitest, Playwright, `@axe-core/playwright` | Unit tests, real-browser end-to-end flows, visual snapshots and assistive technology checks. Playwright browser tests do not cover every platform WebView or native dialog. [117](<https://main.vitest.dev/guide/browser>) [118](<https://www.npmjs.com/package/%40axe-core/playwright>) |

## Rust API and worker packages

The request path stays small. Decode and authorize at the boundary, apply domain rules in Rust, and write PostgreSQL state and outbox events in a transaction. Give streaming, uploading, slow exports and ordinary API requests distinct memory and concurrency limits. A request deadline, a DB statement deadline and a job lease solve different failure cases.

| Capability | Selection | Implementation boundary |
|---|---|---|
| Language and build | Rust **1.100.1**, Cargo workspaces | Pin toolchain and workspace lock. Keep domain crates independent of database and UI. Use resolver and feature rules consistently. [16](<https://blog.rust-lang.org/2026/11/27/Rust-1.100.1>) [119](<https://doc.rust-lang.org/nightly/cargo/reference/build-cache.html>) |
| Service and async | `axum@0.8.9`, `tokio@1.54.1` | Server and worker binaries from one repo. Use native Tokio task supervision. Limit CPU-bound work with worker concurrency. [17](<https://docs.rs/crate/axum/latest/builds>) [18](<https://docs.rs/crate/tokio/latest/builds>) [120](<https://rustsec.org/advisories/RUSTSEC-2026-0386>) |
| Cancellation and framing | `tokio-util@0.7.20` | CancellationToken for shutdown and supervised tasks. Codecs for bounded streams where needed. [121](<https://docs.rs/crate/tokio-util/latest/source/CHANGELOG.md>) |
| HTTP middleware | `tower@0.5.3`, `tower-http@0.7.1` candidate | Request IDs, timeout, body caps, compression and trace. Confirm feature/trait compatibility with the selected Axum/Hyper graph before locking. Keep trusted proxy rules explicit. [122](<https://docs.rs/crate/tower/latest/builds>) [123](<https://docs.rs/crate/tower-http/latest/builds>) |
| DB, migrations and pool | `sqlx@0.9.1` | Postgres driver, Tokio, reviewed Rustls mode, migration files and offline query metadata. Prepare query metadata and run schema tests against the actual server version. [19](<https://docs.rs/crate/sqlx/latest/builds>) |
| JSON and wire formats | `serde@1.0.229`, `serde_json@1.0.154` | Use explicit DTOs, documented nullable-vs-absent semantics and safe cross-language IDs. Binary encoding only for a measured codec workload. [124](<https://docs.rs/crate/serde/latest/builds>) [125](<https://docs.rs/crate/serde_json/latest/builds>) |
| Validation | Domain constructors and cross-field checks. `garde` for repeatable declarative DTO rules. | Rust owns correctness. Avoid duplicating rules between extractors, persistence and domain modules. [126](<https://github.com/jprochazk/garde>) |
| API contract and breaking checks | `utoipa@6.0.0`, OpenAPI 3.1, oasdiff | Emit 3.1 consistently across TypeScript, Swift and Kotlin codegen. Utoipa 6 can express newer versions. Test supported clients before changing spec dialect. [127](<https://docs.rs/crate/utoipa/latest/builds>) [128](<https://github.com/oasdiff/oasdiff/blob/main/docs/OPENAPI-31.md>) |
| Errors | `thiserror@2.0.21`, `anyhow@1.0.105` | Typed domain and HTTP boundary errors with a problem-details response. Anyhow for worker/process context. Preserve internal chains in logs with redaction. [129](<https://docs.rs/crate/thiserror/latest>) [130](<https://docs.rs/crate/anyhow/latest>) [131](<https://www.rfc-editor.org/rfc/rfc9457.html>) |
| IDs, time, decimal quantities | `uuid@1.29.0` with UUIDv7 where appropriate, `time`, `rust_decimal@1.43.0` if decimal arithmetic is required | Preserve UTC instants and explicit local civil times. Transport UUIDs and high-precision numbers safely across JS. Use currency-aware rounding rules and integer minor units where the product permits. [132](<https://docs.rs/crate/uuid/latest>) [133](<https://docs.rs/crate/time/latest>) [134](<https://docs.rs/crate/rust_decimal/latest>) |
| Outbound requests | `reqwest@0.13.5`, `rustls@0.23.46` | Reuse client pools, set deadline and connection budgets, restrict untrusted outbound URLs. Audit transitive TLS and certificate-validation releases. [135](<https://docs.rs/crate/reqwest/latest/builds>) [136](<https://docs.rs/crate/rustls/latest>) [137](<https://docs.rs/crate/rustls-webpki/latest>) |
| Secrets | `secrecy@0.10.3`, workload secret store, OS random primitives | Keep tokens out of serialized errors, process command lines and telemetry. Use standard signing and password verification in the selected identity provider. [138](<https://docs.rs/crate/secrecy/latest/builds>) |
| Authentication | Keycloak **26.8.2**, `openidconnect@4.1.0` | OIDC with web BFF and OS-browser PKCE for public native clients. Handle discovery, JWKS rotation, issuer/audience and account revocation. Keep app server sessions in PG initially. [139](<https://github.com/keycloak/keycloak/releases?after=4.8.1.Final>) [140](<https://docs.rs/crate/openidconnect/latest>) |
| Authorization | Tenant and role checks in Rust with PostgreSQL row policies. `cedar-policy` for complex attribute rules. OpenFGA for relationship graphs. | Choose one policy implementation per rule. A scoped app role and transaction-local tenant identity apply to every DB access path. [141](<https://github.com/cedar-policy/cedar>) [142](<https://github.com/openfga/openfga>) [143](<https://www.postgresql.org/docs/10/ddl-rowsecurity.html>) |
| Rate limits | `governor@0.10.4` for process-local protection. Valkey only for coordinated distributed quotas. | Use distinct limits for per-tenant uploads, AI usage, and application reads. Apply proxy and app limits in tandem where they protect different resources. [144](<https://docs.rs/crate/governor/latest/builds>) [145](<https://valkey.io/download/releases>) |
| Caching | `moka@0.12.16` for bounded process cache | Use keyed, compact, immutable or versioned values. Keep authorization freshness and invalidation explicit. [146](<https://docs.rs/crate/moka/latest>) |
| Durable jobs | `apalis@1.3.0` and compatible `apalis-postgres` | Worker scheduling, retries and storage in PG. Make jobs idempotent and use a transactional outbox where domain event emission must commit with the state mutation. Audit queue transactions and migration ownership. [147](<https://docs.rs/crate/apalis/latest>) [148](<https://docs.rs/apalis-postgres/latest/apalis_postgres>) |
| Workflow orchestration | Temporal server for substantial durable workflows | Add only for workflows with long waits, retries and compensation across many steps. Validate SDK support in the chosen worker language. Restate's main license has restrictions relevant to this open-source criterion. [149](<https://github.com/restatedev/restate/blob/main/LICENSE>) [150](<https://github.com/temporalio/temporal>) |
| Real-time delivery | Axum SSE + WebSocket where needed. `async-nats@0.52.0` and NATS JetStream after independent distribution or replay becomes a requirement. | Use scoped events and a resume cursor. Keep business state in PostgreSQL. Avoid operating a broker just to notify one local worker. [151](<https://docs.rs/crate/async-nats/latest/builds>) [152](<https://github.com/nats-io/nats-server/releases>) |
| Attachments and object storage | `aws-sdk-s3` for presigned/multipart product endpoints. `object_store@0.14.2` for data tools with multi-backend transfers. | Choose the interface by capability. Qualify each S3-compatible provider with presigning, multipart, checksum, lifecycle and object versioning tests. [153](<https://docs.rs/crate/aws-sdk-s3/latest>) [154](<https://docs.rs/crate/object_store/latest>) [155](<https://github.com/seaweedfs/seaweedfs>) |
| Logs and telemetry | `tracing@0.1.44`, `tracing-subscriber@0.3.23`, `tracing-opentelemetry`, `opentelemetry-otlp` | Pin a matched OTel family. Export OTLP through a collector. Redact user data and record request and queue duration with bounded labels. [156](<https://docs.rs/crate/tracing/latest/builds>) [157](<https://docs.rs/crate/tracing-subscriber/latest>) [158](<https://docs.rs/crate/tracing-opentelemetry/latest>) [159](<https://docs.rs/crate/opentelemetry-otlp/latest>) [160](<https://opentelemetry.io/status>) |
| Metrics | OTel metrics via the same collector. `metrics-exporter-prometheus` for services already using the Rust metrics facade. | Pick one primary instrumentation API per service to avoid duplicate series. [161](<https://docs.rs/crate/metrics-exporter-prometheus/latest/builds>) [162](<https://opentelemetry.io/docs/collector/quick-start>) |
| Markup and media safety | `pulldown-cmark@0.13.4` for Markdown in Rust, `svg-hush` when admitting SVG, `image@0.25.10` and optional `fast_image_resize@6.1.0` | Use separate image workers for heavy or untrusted content. Enforce dimensions, total bytes and resource budgets. Sanitize markup independently of syntax highlighting. [163](<https://docs.rs/crate/pulldown-cmark/latest/builds>) [164](<https://github.com/cloudflare/svg-hush>) [165](<https://docs.rs/crate/image/latest/builds>) [166](<https://docs.rs/crate/fast_image_resize/latest>) |
| Unit and integration tests | Cargo tests and cargo-nextest, `testcontainers@0.28.0`, `proptest@1.12.0` | Run real PG and storage integration tests. Generate tests for cursor order, permissions, idempotency and sync conflict invariants. [167](<https://docs.rs/crate/testcontainers/latest>) [168](<https://docs.rs/crate/proptest/latest>) |
| Profiling and benchmarks | Criterion **0.8.2**, cargo-flamegraph, OS instruments | Benchmark individual kernels separately from transport. Use k6's open arrival-rate executor for API capacity and tail measurements. [169](<https://docs.rs/crate/criterion/latest/builds>) [170](<https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/constant-arrival-rate>) |

**Specialized backend challengers.** ntex **4.11.1** exposes multiple I/O runtime choices and is a meaningful alternative for connection-heavy WebSocket gateways. Compio offers thread-per-core completion/polling paths, including io_uring and IOCP. Pingora is a programmable proxy choice if the product is itself a gateway or custom edge service. Go 1.27 is credible for a standalone network plane with its own development and heap profiles. The integration and data path justify retaining Axum for the control plane. Load the specialized contender against the same TLS, payload, backpressure and cancellation conditions before deploying it. [171](<https://docs.rs/crate/ntex/latest>) [172](<https://github.com/compio-rs/compio>) [173](<https://github.com/cloudflare/pingora/blob/main/README.md>) [174](<https://go.dev/blog/go1.27>)

## Desktop packages and operating-system integration

| Capability | Selection | Implementation boundary |
|---|---|---|
| Shell, command IPC, event streams | Tauri core **2.13.0**, `@tauri-apps/api`, scoped commands and channels | Bundled Svelte UI, explicit capabilities per window. Use channels for progress and native files, handles or binary payloads for bulk data. Keep command payloads typed and small. [4](<https://v2.tauri.app/release>) [175](<https://v2.tauri.app/develop/calling-frontend>) [176](<https://v2.tauri.app/develop/calling-rust>) |
| Native renderer | GPUI Kit **0.9.1** and kit-compatible GPUI/GPUI Fast revision | Use for the flagged desktop-first rendering workload. Audit license boundaries of any additional Zed code separately. Run text selection, GPU fallback and accessibility tests on every desktop OS. [20](<https://github.com/longbridge/gpui-kit/releases>) [177](<https://github.com/longbridge/gpui-kit/blob/main/LICENSE-APACHE>) [178](<https://github.com/zed-industries/zed/blob/main/crates/gpui/Cargo.toml>) [63](<https://github.com/zed-industries/zed/blob/main/crates/gpui/src/_accessibility.rs>) |
| Local database | `rusqlite`, compiled SQLite patch verified on shipped artifacts | One owner and bounded writer transactions. Use WAL where the selected runtime is patched and the concurrency model benefits. Crash-test schema migration and sync outbox durability. [179](<https://docs.rs/rusqlite/latest/rusqlite>) [180](<https://sqlite.org/wasm/doc/trunk/persistence.md>) |
| Native credentials | `keyring@4.2.0` with selected platform stores | Verify keychain, Secret Service and Windows credential behavior on fresh accounts. Store short-lived app data independently of credentials. [181](<https://docs.rs/crate/keyring/latest/builds>) |
| File dialogs and file access | `tauri-plugin-dialog`, Rust `std::fs` or tightly scoped `tauri-plugin-fs` | Native file/folder picker, recent grants, path checks, safe saves and atomic replacement. Keep privileged paths out of generic IPC. [182](<https://v2.tauri.app/plugin/dialog>) [183](<https://github.com/tauri-apps/plugins-workspace/blob/v2/README.md>) |
| File watching | `notify@9.0.0` | Debounce changes, handle rename/write sequences, expose a rescan path for dropped events or large projects. [184](<https://docs.rs/crate/notify/latest>) |
| Links, startup and single instance | `tauri-plugin-deep-link`, `tauri-plugin-single-instance`, optional autostart | Route activation into the current app instance. Validate deep-link inputs and OAuth redirect state. Autostart needs a user-controlled setting. [185](<https://v2.tauri.app/plugin/single-instance>) [183](<https://github.com/tauri-apps/plugins-workspace/blob/v2/README.md>) |
| Menus, clipboard, notifications, tray | Tauri native menus/tray, official clipboard/notification and global shortcut plugins where used | Prefer platform accelerators and native dialogs. Offer shortcuts only within intended contexts and accessibility settings. [183](<https://github.com/tauri-apps/plugins-workspace/blob/v2/README.md>) |
| Local agent process | `tokio::process`, `agent-client-protocol@5.5.1` | Per-workspace lifecycle, explicit command grants, bounded stdout/stderr, cancellation, permission prompts, timeouts and robust restart. ACP transports client↔agent interaction. MCP is separately scoped tool↔model integration. [186](<https://docs.rs/crate/agent-client-protocol/latest/builds>) [187](<https://github.com/zed-industries/codex-acp/blob/main/Cargo.lock>) [188](<https://github.com/modelcontextprotocol/rust-sdk>) |
| SSH and terminal path | OpenSSH subprocess for authenticated standard SSH, and `portable-pty` for a product that ships a real terminal. [189](<https://docs.rs/portable-pty/latest/portable_pty>) | Use OS key and host verification policy. Track window resize, terminal escape handling and local process lifetimes. |
| Updater and artifact release | `tauri-plugin-updater` for Tauri, cargo-dist for a separate Rust CLI where it fits | Sign updater artifacts, separately meet OS signing and store policies, test interrupted updates, ABI changes and reversible data migration. Package a GPUI app with independently tested update support. [190](<https://docs.rs/crate/tauri-plugin-updater/latest>) [191](<https://v2.tauri.app/release/updater/v2.13.0>) [192](<https://github.com/axodotdev/cargo-dist>) |
| Host differences | WKWebView macOS, WebView2 Windows, WebKitGTK Linux for Tauri. GPUI platform backends for native. | Use packaged builds on real systems. Account for keyboard layout, screen readers, accessibility tree, high-DPI and GPU/driver differences. [65](<https://docs.rs/crate/wry/latest>) [193](<https://zed.dev/docs/installation?highlight=ZED+Mini+proxy>) [63](<https://github.com/zed-industries/zed/blob/main/crates/gpui/src/_accessibility.rs>) |
| Compute or document core | Pure Rust crates, `uniffi@0.32.2` only when mobile uses the same core, Rust WebAssembly for specific browser workers | Share formulas, document parsers, wire formats and merge invariants. Pass coarse buffers. UI rendering, navigation and security integration stay in target apps. [194](<https://docs.rs/crate/uniffi/latest/builds>) |

## Mobile packages and operating-system integration

**Use a shared Swift core with native SwiftUI and Jetpack Compose shells.** `core/` is a SwiftPM package with domain types, validation and application services. SwiftUI imports it directly. Android cross-compiles it for `aarch64-unknown-linux-android24` with the official Swift SDK for Android 6.4.3, and swift-java 0.7.0 generates the JNI facade Kotlin calls. Pin Swift 6.4.3, Xcode 27.2, XcodeGen 2.49.0, Gradle 9.5.0, AGP 9.3.1, Kotlin and Compose compiler 2.4.21, Compose BOM 2026.09.00, a JDK 17 target and NDK 30.0.16248370. Commit `Package.resolved` and every Gradle lockfile. [6](<https://github.com/swiftlang/swift/releases/tag/swift-6.4.3-RELEASE>) [23](<https://www.swift.org/documentation/articles/swift-sdk-for-android-getting-started.html>) [25](<https://github.com/swiftlang/swift-java>) [27](<https://github.com/swiftlang/swift-java/releases/tag/0.7.0>) [195](<https://developer.android.com/build/releases/agp-9-3-0-release-notes>) [196](<https://docs.gradle.org/9.5.0/release-notes.html>)

| Capability | Selection | Implementation boundary |
|---|---|---|
| Shared core and toolchain | Swift **6.4.3**, SwiftPM tools **6.4**, committed `Package.resolved` | Domain types, validation and application services use Foundation-only values at the cross-platform boundary. The same source compiles for the host, iOS and Android. Platform APIs stay in the native shells. Run host tests with Swift Testing. [6](<https://github.com/swiftlang/swift/releases/tag/swift-6.4.3-RELEASE>) [205](<https://github.com/swiftlang/swift-testing>) |
| Android JNI bridge | swift-java **0.7.0**, `JExtractSwiftPlugin`, `SwiftKitCore` **0.7.0**, package `dev.jokebook.mobile.core` | Publish SwiftKitCore to Maven Local during bootstrap because it is not on Maven Central. Generate Java and JNI outputs inside the Gradle build. Package `libMobileCoreAndroid.so`, `libSwiftJava.so` and `libc++_shared.so`. Keep the bridged surface to strings, numbers, booleans and simple records until a focused JNI test proves more. [25](<https://github.com/swiftlang/swift-java>) [27](<https://github.com/swiftlang/swift-java/releases/tag/0.7.0>) |
| iOS UI and state | SwiftUI, Observation, iOS **18** deployment, Swift **6** language mode with complete concurrency checking | `@Observable` models call the shared core. Use native navigation, Dynamic Type, VoiceOver and system materials. Keep generated projects out of source; XcodeGen **2.49.0** recreates the Xcode project from `project.yml`. [24](<https://developer.apple.com/documentation/swiftui/accessibility>) [70](<https://developer.apple.com/documentation/swiftui>) [71](<https://developer.apple.com/documentation/observation>) [204](<https://github.com/yonaskolb/XcodeGen/releases>) |
| Android UI | Kotlin and Compose compiler **2.4.21**, Compose UI **1.12.1** through BOM **2026.09.00**, Material3 **1.4.0**, Activity Compose **1.13.0**, Lifecycle **2.11.1** | Compose owns presentation and saveable input state. Feature modules depend on platform interfaces, not generated Java. Use `compileSdk`/`targetSdk` 37, `minSdk` 24 and arm64-v8a in the starter. Test TalkBack, font scaling and IME. [198](<https://github.com/JetBrains/kotlin/releases/tag/v2.4.21>) [199](<https://developer.android.com/develop/ui/compose>) [200](<https://developer.android.com/develop/ui/compose/bom/bom-mapping>) [201](<https://developer.android.com/jetpack/androidx/releases/activity>) |
| Navigation and state ownership | SwiftUI navigation and Observation on iOS; Compose state, `rememberSaveable` and lifecycle-aware collection on Android | Keep screen state in its feature. The shared core owns business rules, not navigation or view models. Use structured concurrency and cancellation at both boundaries. [26](<https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/>) [71](<https://developer.apple.com/documentation/observation>) [199](<https://developer.android.com/develop/ui/compose>) |
| HTTP and API models | `URLSession` and generated Swift clients on iOS; OkHttp with `kotlinx.serialization` or generated Kotlin clients on Android | Generate both clients from one OpenAPI 3.1 document. Keep ATS, network security configuration, certificate handling and cancellation in the native HTTP stack. [202](<https://github.com/apple/swift-openapi-generator>) |
| Database | SQLite with one owner: GRDB on iOS and Room on Android when local state is a product requirement. PowerSync Swift and Kotlin SDKs when synchronized SQLite is required. | Choose one owner per database file. Do not put a second ORM over PowerSync's schema. Include the native SQLite extension required by the SDK. [28](<https://docs.powersync.com/client-sdk-references>) |
| Authentication and secure storage | iOS ASWebAuthenticationSession and Keychain. Android Custom Tabs and Keystore-backed secure storage. | System browser, PKCE, verified redirect, and refresh-token storage separate from normal preferences. Keep the identity issuer behavior identical to desktop and web. |
| Images | SwiftUI `AsyncImage` on iOS, Coil **3.5.0** on Android | Resize before decoding large images. Verify memory, cache and cancellation on both platforms. [206](<https://developer.apple.com/documentation/swiftui/asyncimage>) |
| Charts and maps | Swift Charts on iOS, Vico on Android, MapLibre Native on both | Load only on routes that need them. Confirm tile provider terms and offline cache requirements. Provide accessible summaries for charts. [207](<https://developer.apple.com/documentation/charts>) [208](<https://maplibre.org/maplibre-native/>) |
| BLE and camera | CoreBluetooth, AVFoundation, Android Bluetooth and CameraX | Permissions, background behavior and camera sessions stay in OS adapters. Test drop/reconnect and resume on real hardware. [209](<https://developer.apple.com/documentation/corebluetooth>) |
| Push, work and widgets | APNs/UserNotifications, BackgroundTasks, WidgetKit/ActivityKit on iOS. FCM, WorkManager and app widgets on Android. | Native workers and extensions consume stable shared data. Push is a hint, so resume and foreground sync handle missed delivery. [210](<https://developer.apple.com/documentation/ActivityKit>) [211](<https://developer.android.com/jetpack/androidx/releases/work>) |
| Logging and crash capture | `os.Logger` and Android `Log`; Sentry Apple or Sentry Android only when selected for the product | Minimize sensitive fields and distinguish client release, platform and build hash. Keep crash reporting behind a product decision. [212](<https://developer.apple.com/documentation/os/logging>) [213](<https://docs.sentry.io/platforms/apple/>) |
| Testing and profiling | Swift Testing for the core and iOS units, XCTest/XCUITest, JUnit and Compose UI tests, Instruments, Macrobenchmark and Perfetto | Measure release builds with accessibility enabled, slow network, real typing, repeated gestures and background transitions. Emulators leave hardware gaps. [24](<https://developer.apple.com/documentation/swiftui/accessibility>) [205](<https://github.com/swiftlang/swift-testing>) |
| Distribution | SwiftPM, XcodeGen, Gradle wrapper and version catalog, Gradle dependency locks, Apple and Android signing | Publish versioned API compatibility fixtures with mobile artifacts. Keep store requirements and signing in a protected release job. Regenerate the Xcode project from source. [196](<https://docs.gradle.org/9.5.0/release-notes.html>) [203](<https://docs.gradle.org/current/userguide/dependency_locking.html>) [204](<https://github.com/yonaskolb/XcodeGen/releases>) |

## Data, synchronization, search, analytics and AI

| Capability | Selection | Implementation boundary |
|---|---|---|
| Transactional database | PostgreSQL **18.7** for the initial qualified commercial deployment. PostgreSQL **19** in an upgrade lane. | PostgreSQL 19 became stable on Nov 19. CloudNativePG advertised 19 support in its 1.31 release candidate at the cutoff, while the PowerSync self-host example publishes an 18 baseline. Run an independent migration, backup and sync probe before rolling out 19. [214](<https://www.postgresql.org/docs/release/18.7>) [215](<https://www.postgresql.org/about/news/postgresql-19-released-3449>) [216](<https://cloudnative-pg.io/releases>) [217](<https://github.com/powersync-ja/self-host-demo/blob/main/CHANGELOG.md>) |
| Multi-tenant data | PG RLS, tenant-scoped FKs, explicit indexes and transactions | Separate app and migration roles, set tenant context transaction-locally, and test joins, backfills and permission revocation. Keep connection ceilings across replicas. |
| Local record sync | PowerSync Service **Apache 2.0** with selectively replicated rows and native/mobile client SDKs | Licensed core can be self-hosted. Verify the exact shipped server artifact and edition. Restrict sync queries by server-authorized identity. Use tested mobile and browser SDKs. The official Tauri SDK and its Rust/IPC layer are alpha. For a shipped offline Tauri product, start with rusqlite, a durable outbox and an explicit Rust-owned API, then qualify the SDK in a separate lane. [7](<https://powersync.com/blog/moving-the-powersync-service-to-apache>) [218](<https://github.com/powersync-ja/powersync-service/blob/main/LICENSE>) [219](<https://releases.powersync.com/announcements/write-path-guides-and-a-reference-write-implementation>) [220](<https://github.com/powersync-ja/powersync-js/blob/main/packages/tauri/README.md>) |
| Sync hosting and storage | Postgres source and PowerSync's Postgres bucket storage | A source and bucket store have different operational needs. Isolate their connection/load budgets. Cap replication lag monitors and disk growth, rehearse failover, and test backfill and resnapshot. [221](<https://releases.powersync.com/announcements/introducing-postgres-for-sync-bucket-storage>) [222](<https://www.postgresql.org/docs/current/logical-replication-failover.html>) [223](<https://www.postgresql.org/docs/19/logicaldecoding-explanation.html>) [224](<https://github.com/powersync-ja/powersync-service/issues>) |
| Sync competitors | Electric for HTTP shape reads, Zero for query-shaped web sync | Both merit testing when the web is primary. Zero documents Apache components, unlike its earlier licensing posture. Electric is attractive where Rust continues to own writes and HTTP shape streaming fits. PowerSync wins when native durable SQLite and an upload path are product requirements. [225](<https://phoenix-liveview.examples.electric-sql.com>) [226](<https://github.com/rocicorp/zero-docs/blob/main/contents/docs/open-source.mdx>) [227](<https://github.com/rocicorp/zero-docs/blob/main/contents/docs/self-host.mdx>) [219](<https://releases.powersync.com/announcements/write-path-guides-and-a-reference-write-implementation>) |
| Live relational client queries | TanStack DB for direct comparison once a specific stable version and Svelte adapter are verified | Its public 1.0 RC is promising. The base app uses Svelte Query. Adopt a reactive collection only when product views and sync semantics call for it. [228](<https://tanstack.com/blog/tanstack-db-1.0-rc1-going-all-in-on-oracles>) [229](<https://tanstack.com/db/latest>) [82](<https://tanstack.com/query/latest/docs/framework/svelte/overview>) |
| Document collaboration | Loro, MIT, for first-class trees, nested values and movable elements | Store per-document updates and snapshots, validate access and size, and keep presence transient. The Loro protocol covers document-level sync. Your Rust service still owns authorization, storage, history retention and collection sync. Hocuspocus is the specific open-source sync server choice for Tiptap/Yjs-rich documents. [8](<https://github.com/loro-dev/loro>) [230](<https://www.loro.dev/blog/movable-tree>) [231](<https://github.com/loro-dev/loro/releases>) [29](<https://loro.dev/blog/crdt-is-not-enough>) [232](<https://github.com/loro-dev/protocol/blob/main/protocol.md>) [233](<https://www.loro.dev/docs/tutorial/sync>) [107](<https://tiptap.dev/docs/hocuspocus/getting-started/overview>) |
| Conflict handling | Typed domain operations, explicit versions, idempotency keys and server authorization | Test two clients on a stale revision, mutation replay after reconnect, permission revocation, deletion, compaction and restore. CRDT merge rules apply to document state. Sensitive business transitions use server decisions. |
| Web storage | Dexie/IndexedDB by default for drafts. PGlite or SQLite WASM/OPFS only where local SQL is a product requirement. | Cap stored history, handle quota and eviction, and test multiple tabs/windows and browser upgrades. Notion reports browser SQLite benefits on its own workload. [112](<https://www.npmjs.com/package/dexie?activeTab=readme>) [113](<https://pglite.dev/docs/multi-tab-worker>) [114](<https://sqlite.org/wasm/doc/cea6a8fb24/persistence.md>) [234](<https://www.notion.com/blog/how-we-sped-up-notion-in-the-browser-with-wasm-sqlite>) |
| Object storage | S3 API with a qualified provider, SeaweedFS for an open self-hosted deployment | Store blob metadata in PG. Put large media in object storage, isolate tenants and validate content. Plan versioning, data exports and object lifecycle separately from DB backups. [155](<https://github.com/seaweedfs/seaweedfs>) |
| Cache and temporary counters | Valkey **9.2.0** when distributed shared state is required | Separate volatile cache state from authoritative application state. Choose eviction policy and persistence based on whether data can be safely reconstructed. [145](<https://valkey.io/download/releases>) |
| Full-text search | PostgreSQL FTS/GIN for first version. `tantivy` for embedded desktop/document search. | Build local searchable indexes from durable content and rebuild after upgrades. Compare Meilisearch OSS for a standalone search service that needs typographic and language-specific features. [235](<https://github.com/quickwit-oss/tantivy>) [236](<https://github.com/meilisearch/meilisearch/blob/main/README.md>) |
| Vector search | pgvector **0.8.7** anchor, Qdrant for index isolation if the vector workload requires it | Tenant scopes and payload filtering matter as much as raw ANN speed. Compare recall and latency on a real mixed query set before splitting it out of PG. [237](<https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md>) [238](<https://github.com/qdrant/qdrant/blob/master/README.md?plain=1>) |
| Local and embedded analytics | DuckDB, Polars **0.55.2** and Arrow for relevant products | Pick one table evaluation engine. Use Arrow when compact columnar transport is a real interface. Large exports or workbook computations run in isolated processes or workers. [239](<https://duckdb.org/faq>) [240](<https://docs.rs/crate/polars/latest/builds>) [241](<https://docs.rs/crate/arrow/latest>) |
| Server analytics and lake storage | ClickHouse **26.10** for high-volume event aggregates. Apache Iceberg for open table storage if the product needs lake interchange. | Ship a dedicated analytical product workload with quotas. Lance is a serious multimodal alternative where random access, file layout and table lifecycle are first-class. [242](<https://clickhouse.com/blog/clickhouse-release-26-10>) [243](<https://iceberg.apache.org/spec>) [244](<https://github.com/lance-format/lance/blob/main/Cargo.toml>) |
| AI provider integration | `rig-core@0.47.1` candidate or a thin typed `reqwest` adapter for one provider | Keep auth, permissions, budgets, prompts, retries and output validation in your application. Use a common adapter only after the second provider justifies it. [245](<https://docs.rs/crate/rig-core/latest>) [246](<https://github.com/0xPlaygrounds/rig/releases>) |
| Tools and agent protocols | `rmcp` for MCP, `agent-client-protocol` for ACP | Name each grant and workspace boundary explicitly. Review server/tool trust, event size and cancellation. Run UI transcript, tool actions and durable effects through separate handlers. [188](<https://github.com/modelcontextprotocol/rust-sdk>) [247](<https://github.com/agentclientprotocol/agent-client-protocol>) [186](<https://docs.rs/crate/agent-client-protocol/latest/builds>) |
| Model serving | vLLM for a qualified GPU inference deployment, llama.cpp for an explicit on-device product feature | Model and weights licensing is separate from runtime licensing. Profile throughput, latency, scheduler and cost with realistic context sizes. Hosted APIs can sit behind the same application boundary. [248](<https://docs.vllm.ai/en/v0.31.0/serving/online_serving/openai_compatible_server>) [249](<https://github.com/ggml-org/llama.cpp/blob/master/LICENSE>) |
| Voice and video | LiveKit server and SDKs if a product needs an SFU. coturn where separate relay capacity is required. | Media has independent UDP, relay and regional latency budgets. Keep product authorization, tokens and durable call data in the control plane. [250](<https://github.com/livekit/livekit>) [251](<https://github.com/coturn/coturn>) |
| Billing and entitlements | PostgreSQL entitlements and transactional usage records. Lago OSS for complex metering. External payment gateway at the payment boundary. | Verify Lago edition and AGPL terms. Use replay-safe webhook and event handling. Leave card handling to the selected provider. [252](<https://github.com/getlago/lago/blob/main/README.md?plain=1>) |

## Smaller packages that matter in specialized products

| Capability | First choice | Where it belongs |
|---|---|---|
| Text buffer | `ropey` | Native editor or large editable text in Rust. Preserve undo semantics and map byte/character/line positions explicitly. [253](<https://docs.rs/ropey/latest/ropey>) |
| Incremental code parsing | `tree-sitter@0.27.1` and only the required language grammars | Parser/highlight worker for a code workbench. Verify grammar ABI, byte offsets, memory and cancellation. [254](<https://docs.rs/crate/tree-sitter/latest/builds>) |
| LSP and code navigation | Existing language-server subprocesses. `tower-lsp-server` only for an in-house server. | Use LSP lifecycle and parse offsets separately from editor data. Treat third-party servers as external programs with scoped workspace access. [255](<https://github.com/tower-lsp-community/tower-lsp-server>) |
| Side-by-side diffs | `similar@3.2.0` in a Rust-backed app | Compute or stream the diff independently of the renderer. Cap huge files and allow background cancellation. [256](<https://docs.rs/crate/similar/latest>) |
| Spreadsheet import | `calamine@0.39.0` | Parse supported XLSX, XLSB or ODS data. Test workbook limits and damaged files. [257](<https://docs.rs/crate/calamine/latest>) |
| Spreadsheet export | `rust_xlsxwriter@0.105.0` | Preserves a typed write boundary. Formula recalculation and round-trip compatibility need a separate workbook engine and conformance tests. [258](<https://docs.rs/crate/rust_xlsxwriter/latest>) |
| ZIP export and import | Rust `zip` crate or OS-safe stream only | Cap expanded bytes and normalize paths when reading user archives. Stream exports where possible. [259](<https://docs.rs/zip/latest/zip>) |
| Presence | Yjs awareness for Yjs-backed documents. Expiring application presence records for Loro documents. | Presence is short-lived and separate from replicated content history. [260](<https://github.com/yjs/y-protocols/blob/master/README.md>) |
| Maps | MapLibre GL JS on web, MapLibre Native on iOS and Android. | Confirm tile service terms, attribution and required data support. [261](<https://github.com/maplibre/maplibre-gl-js>) [208](<https://maplibre.org/maplibre-native/>) |
| Tokens at scale | Style Dictionary if several applications consume distinct outputs and token transforms. | Small shared token files are enough for simple products. A design-system release may need generated CSS, Compose and Swift output with snapshot tests. [262](<https://github.com/style-dictionary/style-dictionary/releases?after=v2.0.0>) |
| SMTP and transactional messages | `lettre@0.11.24` or the selected mail provider API. | Render user data safely, retry on the worker and deduplicate sends by product event. [263](<https://docs.rs/crate/lettre/latest>) |
| Fast connection pooling across processes | PgBouncer only if app-side SQLx pool budgets demand it. | Test transaction-local tenant settings, protocol-level prepared statements and failover against the exact pool settings. [264](<https://www.pgbouncer.org/faq>) [265](<https://www.pgbouncer.org/config.html>) |
| Managed flag lifecycle | OpenFeature SDK only when multiple services need a common flag provider. | Local environment/config remains sufficient for simple deploy flags. Audit actor, targeting and fallback for expensive policies. [266](<https://openfeature.dev/docs/reference/sdks/server/rust>) |
| Shared remote JS cache | Turbo's remote cache plus the open-source `turborepo-remote-cache` server when measured CI reuse justifies it. | If using it, Turbo owns cacheable task scheduling and Vite+ owns compile/lint/test tools. Add protected branch writes and authenticated scoped reads. [267](<https://github.com/ducktors/turborepo-remote-cache>) [3](<https://voidzero.dev/posts/announcing-vite-plus-1-0>) |

## Monorepo, delivery and operations

Organize the repo around actual products. Use package dependencies and contract files to make ownership visible. A product with no mobile client does not need one to fit this layout.

```text
apps/{web,desktop,mobile}
api/{Cargo.toml,crates/{core,server}}
packages/{ui,tokens,web-sdk}
docs/{STACK.md,architecture}
contracts/{openapi,fixtures}
devops/{local,aws}/{frontend,backend}
tooling/{codegen,checks}
```

Keep local Compose and deployment files under `devops/local/<frontend|backend>`. Use the provider name for hosted environments, such as `devops/aws/backend` or `devops/cloudflare/frontend`.

| Capability | Selection | Implementation boundary |
|---|---|---|
| JS environment | Vite+ **1.8.0**, pnpm **12.25.1**, Node LTS | Lock runner and project CLI, set package age and install-script policy, cache only safe outputs. Pin exact optional native packages through the lockfile. [9](<https://www.npmjs.com/package/vite-plus>) [13](<https://pnpm.io/blog/releases/12.25.1>) [3](<https://voidzero.dev/posts/announcing-vite-plus-1-0>) |
| Formatting, lint and web bundling | Vite+ and bundled Oxfmt, Oxlint, Rolldown and Vitest | Keep one responsible tool per function. Test Svelte compilation and source maps on the real route tree. Run Svelte typechecking separately. [3](<https://voidzero.dev/posts/announcing-vite-plus-1-0>) [78](<https://www.npmjs.com/package/svelte-check>) [268](<https://www.viteplus.dev/guide/troubleshooting>) |
| Native build and CI | Cargo, Gradle with dependency locks, SwiftPM with `Package.resolved`, XcodeGen and Xcode, optional mise for non-vendor tool versions | Build Linux containers on repeatable Linux runners. Use native macOS and Windows signing/build jobs. Pin the Swift SDK for Android, NDK and Gradle versions. Reuse compiler artifacts only with explicit platform and toolchain keys. [60](<https://mise.jdx.dev/dev-tools/deps.html>) [119](<https://doc.rust-lang.org/nightly/cargo/reference/build-cache.html>) [196](<https://docs.gradle.org/9.5.0/release-notes.html>) [203](<https://docs.gradle.org/current/userguide/dependency_locking.html>) [269](<https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes>) |
| Task graph | `vp run` for JS workspace tasks, CI for cross-platform dependencies | Changes to API contracts, tokens and shared fixtures fan out to relevant native targets. Use affected-task checks for actual changes in outputs. Keep Turbo for an existing repo until the Vite+ path passes those checks. [51](<https://viteplus.dev/guide/run>) [59](<https://moonrepo.dev/blog/moon-v2.6>) |
| Dev machine storage | Workspace target directory, isolated release and simulator artifacts, Cargo incremental locally | On a 16 GB Mac, keep web HMR and an isolated native test loop. Avoid building all platforms in parallel. Use CI for heavy clean builds. Rust shared compiler cache is relevant in non-incremental CI lanes. [119](<https://doc.rust-lang.org/nightly/cargo/reference/build-cache.html>) |
| Dependency graph and cleanup | Cargo tree/metadata, pnpm workspace tooling, Knip candidate | Knip includes a SvelteKit plugin. Verify dynamic imports, generated routes and platform-only modules before removing packages flagged as unused. [270](<https://github.com/webpro-nl/knip/blob/main/packages/docs/src/content/docs/reference/configuration.md>) [271](<https://github.com/webpro-nl/knip/blob/main/packages/knip/src/plugins/sveltekit/index.ts>) |
| API generation | Utoipa export, oasdiff, Hey API for TypeScript, Swift OpenAPI Generator, OpenAPI Generator Kotlin model generation | Use a single OpenAPI 3.1 export and conformance fixtures. Generate TS fetch types, Swift clients and validated Kotlin models. Keep each native transport boundary thin. [127](<https://docs.rs/crate/utoipa/latest/builds>) [128](<https://github.com/oasdiff/oasdiff/blob/main/docs/OPENAPI-31.md>) [81](<https://www.npmjs.com/package/%40hey-api/openapi-ts?activeTab=dependencies>) [202](<https://github.com/apple/swift-openapi-generator>) |
| Image build | OCI containers, BuildKit or Podman builder | Produce reproducible pinned images, scan a real final image, run as non-root and verify ARM64 plus AMD64 where supported. |
| Infrastructure as code | OpenTofu **1.13.0** anchor | Separate environments and state. Use Caddy and standard APIs. Store IaC state in a protected backend. [30](<https://opentofu.org/blog/opentofu-1-13-0>) [272](<https://caddyserver.com/docs/automatic-https>) |
| Ingress and certificates | Caddy, optional OWASP Coraza module | Separate immutable assets, private APIs and long streams. Apply TLS and request limits. Audit WAF false positives before enforcement on streaming/upload routes. [272](<https://caddyserver.com/docs/automatic-https>) [273](<https://www.coraza.io/connectors>) |
| Hosting | Podman Quadlet for a single deployment host. K3s only when multi-node scheduling/rollouts are needed. | Single-node hosting has a correlated failure boundary. Any customer availability promise needs the corresponding topology, redundant DB, restore drills and placement checks. [31](<https://docs.podman.io/en/latest/markdown/podman-quadlet.1.html>) [32](<https://docs.k3s.io/datastore/ha-embedded>) |
| DB fleet and recovery | Stable CloudNativePG when using Kubernetes, qualified PG service otherwise. pgBackRest for self-managed base backup and WAL recovery. | Keep backups outside the primary failure domain. Exercise PostgreSQL, object storage, identity and sync recovery together. Size WAL retention for failures and replication. [216](<https://cloudnative-pg.io/releases>) [274](<https://pgbackrest.org/index.html>) [223](<https://www.postgresql.org/docs/19/logicaldecoding-explanation.html>) |
| Identity and enterprise auth | Keycloak, OIDC, SAML when qualified. SCIM with an independently validated connector if required. | Manage IdP DB and its backup/version independently. Use passkeys where the selected realm, browser and platform policy supports them. Keep tenant memberships in the product. [139](<https://github.com/keycloak/keycloak/releases?after=4.8.1.Final>) [275](<https://www.keycloak.org/docs/latest/release_notes>) [276](<https://www.rfc-editor.org/info/rfc8252>) [277](<https://www.rfc-editor.org/rfc/rfc9700.html>) |
| Deployment secrets | SOPS with age for encrypted configuration. OpenBao **2.7** for short-lived credentials and runtime secret APIs if needed. | Deploy under workload identity, audit access, rotate keys and contain blast radius. Protect backups and unprivileged CI from plaintext secrets. [278](<https://github.com/getsops>) [279](<https://openbao.org/blog/release-v2-7-0>) |
| Telemetry transport | OpenTelemetry Collector **0.166.0** release anchor via OTLP | Expose traces, metrics and logs with bounded labels. Choose the Collector build with the required receivers and exporters. Support RBAC and customer data redaction. [280](<https://opentelemetry.io/docs/collector/install/docker>) [33](<https://opentelemetry.io/docs/collector/architecture>) [160](<https://opentelemetry.io/status>) |
| Telemetry storage and dashboards | Prometheus and Grafana, with Tempo and Loki where their data becomes valuable | Decide on retention and indexes from traffic volume. OSS self-hosts still require backup and capacity. Check each component's license, especially AGPL components. [281](<https://grafana.com/docs/tempo/latest>) [282](<https://grafana.com/docs/loki/latest/community/faqs>) |
| Supply chain | cargo-audit, cargo-deny, pnpm policy, Trivy, Syft, Cosign | Audit vulnerabilities and licenses separately. Generate and sign the SBOM and packaged artifacts. Build releases with protected identity and inspect dependencies pulled only on a specific platform. [283](<https://github.com/rustsec/rustsec/blob/main/cargo-audit/README.md>) [284](<https://github.com/aquasecurity/trivy/releases>) [285](<https://github.com/anchore/syft/wiki/Attestation>) [286](<https://github.com/anchore/syft>) |
| Load, integration and browser tests | k6, Testcontainers, Playwright, MSW for contract-shaped browser mocks | Mocks test error presentation and app flows. Real service tests establish compatibility. Use real desktop screen readers, real mobile devices, clock-skew and offline scenarios. [170](<https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/constant-arrival-rate>) [287](<https://docs.rs/testcontainers/latest/testcontainers>) [288](<https://github.com/mswjs>) [289](<https://www.npmjs.com/package/playwright?activeTab=versions>) |
| CLI/TUI products | Rust `clap`, Ratatui for a full TUI and cargo-dist for independent releases | Keep terminal UI accessible through plain-output mode and predictable exit codes. Package TUI separately from the desktop GUI. [290](<https://github.com/ratatui/ratatui/releases>) [192](<https://github.com/axodotdev/cargo-dist>) |

## What the evidence actually establishes

| Evidence | What it supports | Where I would verify it further |
|---|---|---|
| JS Framework Benchmark, Chrome 158 archive | A reproducible host for keyed creation, deletion, update and memory results. Useful for measuring rendering overhead. | The retrieved results page is interactive. I did not extract framework-specific numbers from it. Benchmark a real collab/editor route with a shared data store, same functionality and comparable code splitting. [291](<https://krausest.github.io/js-framework-benchmark>) [292](<https://krausest.github.io/js-framework-benchmark/2026/chrome158.html>) [293](<https://github.com/krausest/js-framework-benchmark/blob/master/docs/RESULT_CREATION.md>) |
| Independent Node/Bun/Deno HTTP benchmark | Direct server rows held about 42k, 84k and 44k requests/sec on the author's 8-vCPU Xeon setup for Node 26.12, Bun 1.4.4 and Deno 2.9.8. | Runtime, library, driver and DB preparation differ. The test evaluates a fixture API and DB workload. Svelte build and production Rust request performance require their own measurements. [56](<https://github.com/arjaythedev/js-runtimes-benchmark>) |
| Zed and Longbridge | Public editor and trading-workstation evidence for GPU-rendered Rust UI. | Pin the renderer revision and compare a real text/terminal workbench. Verify first usable frame, initial memory, input p95, p99 and accessibility across actual platforms. [5](<https://zed.dev/blog/zed-1-0>) [61](<https://zed.dev/blog/120fps>) [21](<https://github.com/longbridge/gpui-kit>) |
| Independent cross-platform mobile study | Comparison across native, Flutter, React Native and cross-platform toolkits yielded task-dependent outcomes. | Study scope and client work differ from a native SwiftUI/Compose implementation with mixed plugins. Run same-device release-build trials for list updates, first interaction and energy. [76](<https://arcxiv.org/abs/2609.21544>) [6](<https://github.com/swiftlang/swift/releases/tag/swift-6.4.3-RELEASE>) |
| Reproducible CRDT traces | Runtime and memory rankings change with document size, update mode and import/export patterns. | Repeat with the document structures that the product actually sells and a long-session compaction/resume test. Benchmark durable storage and fan-out independently. [294](<https://github.com/KizakiCorp/crdt-benchmarks>) [230](<https://www.loro.dev/blog/movable-tree>) |
| Notion offline and SQLite write-ups | Engineering evidence for a hybrid device data path and browser SQLite improving specific product behavior. | Establish the required offline guarantees before selecting a browser DB. IndexedDB can cover simple drafts. OPFS/worker multi-tab is a separate compatibility surface. [295](<https://www.notion.com/blog/how-we-made-notion-available-offline>) [234](<https://www.notion.com/blog/how-we-sped-up-notion-in-the-browser-with-wasm-sqlite>) [114](<https://sqlite.org/wasm/doc/cea6a8fb24/persistence.md>) |

### Qualification gates for a real vertical slice

1. **Web workspace.** Build the same high-density route in the chosen kit and the best existing reference UI. Measure 10,000 records, active remote updates, navigation and editor typing on Chromium and Safari. Capture transfer, mounted DOM, CPU, p95 input, heap drift and accessible focus. Keep update streams and cache keys equal.
2. **Desktop agent workbench.** Feed an identical recorded event stream and large workspace into Tauri and GPUI with the same Rust core. On Apple Silicon, Windows, and Linux measure time to first usable frame, input under activity, IME, clipboard, screen readers, process-tree memory and crashes. Use signed packaged builds for the release qualification.
3. **Mobile.** Run the shared Swift core through host tests, a SwiftUI release build on iOS and a Jetpack Compose release build on Android. Verify JNI loading and Swift runtime packaging on arm64. Exercise low-end Android frame time, Dynamic Type and VoiceOver, TalkBack, gesture conflict, push restore, thermal behavior and background sync. Change the affected native shell when an interaction misses its budget.
4. **Sync and security.** Prove same-tenant resume with dropped network and a restart, transaction retry semantics, cross-tenant denial, permission revocation, outbox deduplication, standby recovery and complete restores. Test browser storage eviction and single-account logout deletion.
5. **Toolchain.** On the 16 GB / 512 GB Apple Silicon target, compare first build, warm edit, peak RSS, swap and disk. Record compiler versions and run a frozen install. Exercise both TypeScript and Svelte template checkers. Run platform packaging and native dependency resolution before marking the combination verified.

### Research and version notes

This research pass retrieved 766 distinct normalized source URLs and cites 295 distinct evidence targets. The retrieved count includes pages and extracts screened during discovery. The cited count represents the evidence used directly in the report. I verified release anchors where the registry or official release gave a specific version. Optional capabilities with a named package but no patch need a lockfile and dependency audit when adopted. For the starter, I also ran Swift 6.4.3 host tests, an Xcode 27.2 simulator test and Android debug and release builds with Gradle 9.5.0, AGP 9.3.1 and NDK r30. I did not run physical-device benchmarks, store-signing flows or throughput tests. No battery or cost result is claimed for your products.

The open-source criterion applies to the available source and license of each selected core tool. Paid hosting, the distribution platforms, push networks, payment processors, proprietary model weights and OSS/enterprise editions have different boundaries. K3s, Quadlet, PostgreSQL, Keycloak and PowerSync let a company run substantial portions on infrastructure it controls.

## Sources

Direct evidence by order of first use.

1. [svelte - npm](<https://www.npmjs.com/package/svelte?activeTab=versions>)
2. [@sveltejs/kit - npm](<https://www.npmjs.com/package/%40sveltejs/kit?activeTab=versions>)
3. [Announcing Vite+ 1.0 | VoidZero](<https://voidzero.dev/posts/announcing-vite-plus-1-0>)
4. [Tauri Ecosystem Releases | Tauri](<https://v2.tauri.app/release>)
5. [Zed is 1.0 — Zed's Blog](<https://zed.dev/blog/zed-1-0>)
6. [Swift 6.4.3 Release · swiftlang/swift · GitHub](<https://github.com/swiftlang/swift/releases/tag/swift-6.4.3-RELEASE>)
7. [Doubling Down on Open Source: Updating PowerSync Service License to Apache 2.0](<https://powersync.com/blog/moving-the-powersync-service-to-apache>)
8. [GitHub - loro-dev/loro: Make your JSON data collaborative and version-controlled with CRDTs · GitHub](<https://github.com/loro-dev/loro>)
9. [vite-plus - npm](<https://www.npmjs.com/package/vite-plus>)
10. [gitbutler/AGENTS.md at master · gitbutlerapp/gitbutler · GitHub](<https://github.com/gitbutlerapp/gitbutler/blob/master/AGENTS.md>)
11. [windmill/frontend/package.json at main · windmill-labs/windmill · GitHub](<https://github.com/windmill-labs/windmill/blob/main/frontend/package.json>)
12. [Node.js — Node.js 26.13.1 (LTS)](<https://nodejs.org/en/blog/release/v26.13.1>)
13. [pnpm 12.25.1 | pnpm](<https://pnpm.io/blog/releases/12.25.1>)
14. [pnpm 12.0 | pnpm](<https://pnpm.io/blog/releases/12.0>)
15. [dify/pnpm-workspace.yaml at main · langgenius/dify · GitHub](<https://github.com/langgenius/dify/blob/main/pnpm-workspace.yaml>)
16. [Announcing Rust 1.100.1 | Rust Blog](<https://blog.rust-lang.org/2026/11/27/Rust-1.100.1>)
17. [axum 0.8.9 - Docs.rs](<https://docs.rs/crate/axum/latest/builds>)
18. [tokio 1.54.1 - Docs.rs](<https://docs.rs/crate/tokio/latest/builds>)
19. [sqlx 0.9.1 - Docs.rs](<https://docs.rs/crate/sqlx/latest/builds>)
20. [Releases · longbridge/gpui-kit · GitHub](<https://github.com/longbridge/gpui-kit/releases>)
21. [GitHub - longbridge/gpui-kit: Rust GUI components for building fantastic cross-platform desktop application by using GPUI. · GitHub](<https://github.com/longbridge/gpui-kit>)
22. [A Technical Deep Dive Into the New Raycast - Raycast Blog](<https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast>)
23. [Getting Started with the Swift SDK for Android | Swift.org](<https://www.swift.org/documentation/articles/swift-sdk-for-android-getting-started.html>)
24. [Accessibility | Apple Developer Documentation](<https://developer.apple.com/documentation/swiftui/accessibility>)
25. [GitHub - swiftlang/swift-java: Java interoperability support for Swift](<https://github.com/swiftlang/swift-java>)
26. [Concurrency | The Swift Programming Language](<https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/>)
27. [Release 0.7.0 · swiftlang/swift-java · GitHub](<https://github.com/swiftlang/swift-java/releases/tag/0.7.0>)
28. [Client SDK References | PowerSync Docs](<https://docs.powersync.com/client-sdk-references>)
29. [CRDTs are not enough: From CRDTs to a local-first sync engine – Loro](<https://loro.dev/blog/crdt-is-not-enough>)
30. [OpenTofu v1.13.0 | OpenTofu](<https://opentofu.org/blog/opentofu-1-13-0>)
31. [podman-quadlet — Podman documentation](<https://docs.podman.io/en/latest/markdown/podman-quadlet.1.html>)
32. [High Availability Embedded etcd | K3s](<https://docs.k3s.io/datastore/ha-embedded>)
33. [Architecture | OpenTelemetry](<https://opentelemetry.io/docs/collector/architecture>)
34. [SvelteKit 3 is here](<https://svelte.dev/blog/sveltekit-3-is-here>)
35. [Routing • SvelteKit Docs](<https://svelte.dev/docs/kit/routing?source=post_page-----431ec920fd5d--------------------------------------->)
36. [Page options • SvelteKit Docs](<https://svelte.dev/docs/kit/page-options>)
37. [Adapters • SvelteKit Docs](<https://svelte.dev/docs/kit/adapters>)
38. [Releases · solidjs/solid · GitHub](<https://github.com/solidjs/solid/releases?after=v1.1.0>)
39. [core/CHANGELOG.md at main · vuejs/core · GitHub](<https://github.com/vuejs/core/blob/main/CHANGELOG.md>)
40. [Releases · QwikDev/qwik · GitHub](<https://github.com/QwikDev/qwik/releases>)
41. [GitHub - QwikDev/qwik: Instant-loading web apps, without effort · GitHub](<https://github.com/QwikDev/qwik>)
42. [Marko](<https://markojs.com>)
43. [Fresh 2.3: Zero JS by default, View Transitions, and Temporal support | Deno](<https://deno.com/blog/fresh-2.3>)
44. [Astro](<https://astro.build>)
45. [Remix 3 Release Candidate | Remix](<https://remix.run/blog/remix-3-release-candidate>)
46. [Releases · leptos-rs/leptos · GitHub](<https://github.com/leptos-rs/leptos/releases>)
47. [Dioxus | Fullstack crossplatform app framework for Rust](<https://dioxuslabs.com/learn/0.7/essentials/fullstack/native>)
48. [SvelteKit: Build-time server-only module import guard could fail, resulting in server secrets being statically replaced in client bundle · CVE-2026-128118 · GitHub Advisory Database · GitHub](<https://github.com/advisories/GHSA-m9j8-jcmv-hp69>)
49. [SvelteKit: DoS while parsing form data from a remote functions `form` · CVE-2026-128120 · GitHub Advisory Database · GitHub](<https://github.com/advisories/GHSA-3r8g-jcqq-3p5j>)
50. [Memory leak: a $derived only read in untracked contexts (e.g. a $state initializer) is never disconnected from its dependencies on destroy · Issue #18501 · sveltejs/svelte · GitHub](<https://github.com/sveltejs/svelte/issues/18501>)
51. [Run | The Unified Toolchain for the Web](<https://viteplus.dev/guide/run>)
52. [dify/vite.config.ts at main · langgenius/dify · GitHub](<https://github.com/langgenius/dify/blob/main/vite.config.ts>)
53. [RC Milestone · voidzero-dev/vite-plus · GitHub](<https://github.com/voidzero-dev/vite-plus/milestone/2>)
54. [Bun v1.4.5 | Bun Blog](<https://bun.com/blog/release-notes/bun-v1.4.5>)
55. [Blog | Bun](<https://bun.com/blog>)
56. [GitHub - arjaythedev/js-runtimes-benchmark: 22 ways to run a JavaScript API: Node, Bun and Deno with their popular frameworks, load tested on one 8-core server · GitHub](<https://github.com/arjaythedev/js-runtimes-benchmark>)
57. [Deno 2.9 | Deno](<https://deno.com/blog/v2.9>)
58. [Deno is joining Cloudflare | Deno](<https://deno.com/blog/cloudflare>)
59. [moon v2.6 - Cleanup and wait task dependencies, OpenTelemetry metrics, Pkl type checking, and more | moonrepo](<https://moonrepo.dev/blog/moon-v2.6>)
60. [Project dependencies | mise-en-place](<https://mise.jdx.dev/dev-tools/deps.html>)
61. [Optimizing the Metal pipeline to maintain 120 FPS in GPUI — Zed's Blog](<https://zed.dev/blog/120fps>)
62. [zed/crates/gpui/README.md at main · zed-industries/zed · GitHub](<https://github.com/zed-industries/zed/blob/main/crates/gpui/README.md>)
63. [zed/crates/gpui/src/_accessibility.rs at main · zed-industries/zed · GitHub](<https://github.com/zed-industries/zed/blob/main/crates/gpui/src/_accessibility.rs>)
64. [gpui: Expose accessibility identifiers to platform clients · Issue #61925 · zed-industries/zed · GitHub](<https://github.com/zed-industries/zed/issues/61925>)
65. [wry 0.58.2 - Docs.rs](<https://docs.rs/crate/wry/latest>)
66. [Slint 1.19 Released — Slint Blog](<https://slint.dev/blog/slint-1.19-released>)
67. [Pricing](<https://slint.dev/pricing>)
68. [iced 0.14.0 - Docs.rs](<https://docs.rs/crate/iced/latest/builds>)
69. [GPUI · Native Shell](<https://nsh.dev/docs/gpui>)
70. [SwiftUI | Apple Developer Documentation](<https://developer.apple.com/documentation/swiftui>)
71. [Observation | Apple Developer Documentation](<https://developer.apple.com/documentation/observation>)
72. [Expo UI is now stable: SwiftUI and Jetpack Compose from a single import](<https://expo.dev/blog/expo-ui-stable-sdk-56>)
73. [Expo SDK — Expo](<https://expo.dev/sdk/58>)
74. [What's new in the docs](<https://docs.flutter.dev/release/whats-new>)
75. [Lynx Roadmap 2026 - Lynx](<https://lynxjs.org/next/blog/lynx-open-source-roadmap-2026>)
76. [Cross-Platform vs Native Mobile Development: An Empirical Study of Software Quality Trade-offs](<https://arcxiv.org/abs/2609.21544>)
77. [@sveltejs/adapter-static - npm](<https://www.npmjs.com/package/%40sveltejs/adapter-static?activeTab=versions>)
78. [svelte-check - npm](<https://www.npmjs.com/package/svelte-check>)
79. [language-tools/packages/svelte-check/README.md at master · sveltejs/language-tools · GitHub](<https://github.com/sveltejs/language-tools/blob/master/packages/svelte-check/README.md>)
80. [Announcing TypeScript 7.0 - TypeScript](<https://devblogs.microsoft.com/typescript/announcing-typescript-7-0>)
81. [@hey-api/openapi-ts - npm](<https://www.npmjs.com/package/%40hey-api/openapi-ts?activeTab=dependencies>)
82. [Overview | TanStack Query Svelte Docs](<https://tanstack.com/query/latest/docs/framework/svelte/overview>)
83. [Content temporarily unavailable | TanStack Query Svelte Docs](<https://tanstack.com/query/latest/docs/framework/svelte/migrate-from-v5-to-v6>)
84. [svelte - npm search](<https://www.npmjs.com/search?page=2&perPage=20&q=svelte>)
85. [Installation | TanStack Form Docs](<https://tanstack.com/form/latest/docs/installation>)
86. [sveltekit-superforms - npm](<https://www.npmjs.com/package/sveltekit-superforms?activeTab=readme>)
87. [valibot - npm](<https://www.npmjs.com/package/valibot>)
88. [bits-ui - npm](<https://www.npmjs.com/package/bits-ui>)
89. [Introducing Ark UI Svelte](<https://ark-ui.com/blog/introducing-ark-ui-svelte>)
90. [Installation | Melt UI](<https://next.melt-ui.com/guides/installation>)
91. [Command - Bits UI](<https://www.bits-ui.com/docs/components/command>)
92. [@lucide/svelte - npm](<https://www.npmjs.com/package/%40lucide/svelte?activeTab=versions>)
93. [@inlang/paraglide-js - npm](<https://www.npmjs.com/package/%40inlang/paraglide-js>)
94. [Reference locale (base locale) in Fink](<https://fink.inlang.com/docs/reference-locale>)
95. [@tanstack/svelte-table - npm](<https://www.npmjs.com/package/%40tanstack/svelte-table?activeTab=readme>)
96. [GitHub - inokawa/virtua: A zero-config, fast and small virtual list, grid and masonry component for React, Vue, Solid, Svelte and Angular. · GitHub](<https://github.com/inokawa/virtua>)
97. [GitHub - isaacHagoel/svelte-dnd-action: An action based drag and drop container for Svelte · GitHub](<https://github.com/isaacHagoel/svelte-dnd-action>)
98. [svelte-dnd-action/release-notes.md at master · isaacHagoel/svelte-dnd-action · GitHub](<https://github.com/isaacHagoel/svelte-dnd-action/blob/master/release-notes.md>)
99. [Releases · techniq/layerchart · GitHub](<https://github.com/techniq/layerchart/releases>)
100. [Releases · apache/echarts · GitHub](<https://github.com/apache/echarts/releases>)
101. [@xyflow/svelte - npm](<https://www.npmjs.com/package/%40xyflow/svelte?activeTab=readme>)
102. [svelte-konva/LICENSE at master · konvajs/svelte-konva · GitHub](<https://github.com/konvajs/svelte-konva/blob/master/LICENSE>)
103. [GitHub - konvajs/konva: Konva.js is an HTML5 Canvas JavaScript framework for interactive graphics, design editors, whiteboards, and diagrams. Scene graph with events, drag and drop, transforms, animations, and export. · GitHub](<https://github.com/konvajs/konva>)
104. [Releases · pixijs/pixijs · GitHub](<https://github.com/pixijs/pixijs/releases?after=v3.0.2>)
105. [Install the Editor | Tiptap Editor Docs](<https://tiptap.dev/docs/editor/getting-started/install>)
106. [@tiptap/core - npm](<https://www.npmjs.com/package/%40tiptap/core?activeTab=versions>)
107. [Hocuspocus | Tiptap Collaboration Docs](<https://tiptap.dev/docs/hocuspocus/getting-started/overview>)
108. [Real-time collaboration | Tiptap Docs](<https://tiptap.dev/docs/editor/extensions/collaboration>)
109. [@codemirror/view - npm](<https://www.npmjs.com/package/%40codemirror/view>)
110. [Using addons](<https://xtermjs.org/docs/guides/using-addons>)
111. [GitHub - remarkjs/remark-gfm: remark plugin to support GFM (autolink literals, footnotes, strikethrough, tables, tasklists) · GitHub](<https://github.com/remarkjs/remark-gfm>)
112. [dexie - npm](<https://www.npmjs.com/package/dexie?activeTab=readme>)
113. [Multi-tab Worker | PGlite](<https://pglite.dev/docs/multi-tab-worker>)
114. [Persistent Storage Options](<https://sqlite.org/wasm/doc/cea6a8fb24/persistence.md>)
115. [@uppy/core - npm](<https://www.npmjs.com/package/%40uppy/core>)
116. [Releases · storybookjs/storybook · GitHub](<https://github.com/storybookjs/storybook/releases>)
117. [Browser Mode | Guide | Vitest](<https://main.vitest.dev/guide/browser>)
118. [@axe-core/playwright - npm](<https://www.npmjs.com/package/%40axe-core/playwright>)
119. [Build Cache - The Cargo Book](<https://doc.rust-lang.org/nightly/cargo/reference/build-cache.html>)
120. [RUSTSEC-2026-0386: tokio: `AsyncFd::new` and related constructors violate I/O safety › RustSec Advisory Database](<https://rustsec.org/advisories/RUSTSEC-2026-0386>)
121. [tokio-util 0.7.20 - Docs.rs](<https://docs.rs/crate/tokio-util/latest/source/CHANGELOG.md>)
122. [tower 0.5.3 - Docs.rs](<https://docs.rs/crate/tower/latest/builds>)
123. [tower-http 0.7.1 - Docs.rs](<https://docs.rs/crate/tower-http/latest/builds>)
124. [serde 1.0.229 - Docs.rs](<https://docs.rs/crate/serde/latest/builds>)
125. [serde_json 1.0.154 - Docs.rs](<https://docs.rs/crate/serde_json/latest/builds>)
126. [GitHub - jprochazk/garde: A powerful validation library for Rust · GitHub](<https://github.com/jprochazk/garde>)
127. [utoipa 6.0.0 - Docs.rs](<https://docs.rs/crate/utoipa/latest/builds>)
128. [oasdiff/docs/OPENAPI-31.md at main · oasdiff/oasdiff · GitHub](<https://github.com/oasdiff/oasdiff/blob/main/docs/OPENAPI-31.md>)
129. [thiserror 2.0.21 - Docs.rs](<https://docs.rs/crate/thiserror/latest>)
130. [anyhow 1.0.105 - Docs.rs](<https://docs.rs/crate/anyhow/latest>)
131. [RFC 9457: Problem Details for HTTP APIs](<https://www.rfc-editor.org/rfc/rfc9457.html>)
132. [uuid 1.29.0 - Docs.rs](<https://docs.rs/crate/uuid/latest>)
133. [time 0.3.55 - Docs.rs](<https://docs.rs/crate/time/latest>)
134. [rust_decimal 1.43.0 - Docs.rs](<https://docs.rs/crate/rust_decimal/latest>)
135. [reqwest 0.13.5 - Docs.rs](<https://docs.rs/crate/reqwest/latest/builds>)
136. [rustls 0.23.46 - Docs.rs](<https://docs.rs/crate/rustls/latest>)
137. [rustls-webpki 0.103.16 - Docs.rs](<https://docs.rs/crate/rustls-webpki/latest>)
138. [secrecy 0.10.3 - Docs.rs](<https://docs.rs/crate/secrecy/latest/builds>)
139. [Releases · keycloak/keycloak · GitHub](<https://github.com/keycloak/keycloak/releases?after=4.8.1.Final>)
140. [openidconnect 4.1.0 - Docs.rs](<https://docs.rs/crate/openidconnect/latest>)
141. [GitHub - cedar-policy/cedar: Implementation of the Cedar Policy Language · GitHub](<https://github.com/cedar-policy/cedar>)
142. [GitHub - openfga/openfga: A high-performance and flexible authorization/permission engine built for developers and inspired by Google Zanzibar. · GitHub](<https://github.com/openfga/openfga>)
143. [PostgreSQL: Documentation: 10: 5.7. Row Security Policies](<https://www.postgresql.org/docs/10/ddl-rowsecurity.html>)
144. [governor 0.10.4 - Docs.rs](<https://docs.rs/crate/governor/latest/builds>)
145. [Valkey](<https://valkey.io/download/releases>)
146. [moka 0.12.16 - Docs.rs](<https://docs.rs/crate/moka/latest>)
147. [apalis 1.3.0 - Docs.rs](<https://docs.rs/crate/apalis/latest>)
148. [apalis_postgres - Rust](<https://docs.rs/apalis-postgres/latest/apalis_postgres>)
149. [restate/LICENSE at main · restatedev/restate · GitHub](<https://github.com/restatedev/restate/blob/main/LICENSE>)
150. [GitHub - temporalio/temporal: Temporal service · GitHub](<https://github.com/temporalio/temporal>)
151. [async-nats 0.52.0 - Docs.rs](<https://docs.rs/crate/async-nats/latest/builds>)
152. [Releases · nats-io/nats-server · GitHub](<https://github.com/nats-io/nats-server/releases>)
153. [aws-sdk-s3 1.160.0 - Docs.rs](<https://docs.rs/crate/aws-sdk-s3/latest>)
154. [object_store 0.14.2 - Docs.rs](<https://docs.rs/crate/object_store/latest>)
155. [GitHub - seaweedfs/seaweedfs: SeaweedFS is a distributed storage system for object storage (S3), file systems, Iceberg table buckets, and Lance vector buckets, designed to handle billions of files with O(1) disk access and effortless horizontal scaling. · GitHub](<https://github.com/seaweedfs/seaweedfs>)
156. [tracing 0.1.44 - Docs.rs](<https://docs.rs/crate/tracing/latest/builds>)
157. [tracing-subscriber 0.3.23 - Docs.rs](<https://docs.rs/crate/tracing-subscriber/latest>)
158. [tracing-opentelemetry 0.34.0 - Docs.rs](<https://docs.rs/crate/tracing-opentelemetry/latest>)
159. [opentelemetry-otlp 0.33.1 - Docs.rs](<https://docs.rs/crate/opentelemetry-otlp/latest>)
160. [Status | OpenTelemetry](<https://opentelemetry.io/status>)
161. [metrics-exporter-prometheus 0.18.3 - Docs.rs](<https://docs.rs/crate/metrics-exporter-prometheus/latest/builds>)
162. [Quick start | OpenTelemetry](<https://opentelemetry.io/docs/collector/quick-start>)
163. [pulldown-cmark 0.13.4 - Docs.rs](<https://docs.rs/crate/pulldown-cmark/latest/builds>)
164. [GitHub - cloudflare/svg-hush: Make it safe to serve untrusted SVG files · GitHub](<https://github.com/cloudflare/svg-hush>)
165. [image 0.25.10 - Docs.rs](<https://docs.rs/crate/image/latest/builds>)
166. [fast_image_resize 6.1.0 - Docs.rs](<https://docs.rs/crate/fast_image_resize/latest>)
167. [testcontainers 0.28.0 - Docs.rs](<https://docs.rs/crate/testcontainers/latest>)
168. [proptest 1.12.0 - Docs.rs](<https://docs.rs/crate/proptest/latest>)
169. [criterion 0.8.2 - Docs.rs](<https://docs.rs/crate/criterion/latest/builds>)
170. [Constant arrival rate | Grafana k6 documentation](<https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/constant-arrival-rate>)
171. [ntex 4.11.1 - Docs.rs](<https://docs.rs/crate/ntex/latest>)
172. [GitHub - compio-rs/compio: A thread-per-core async Rust runtime with IOCP/io_uring/polling. · GitHub](<https://github.com/compio-rs/compio>)
173. [pingora/README.md at main · cloudflare/pingora · GitHub](<https://github.com/cloudflare/pingora/blob/main/README.md>)
174. [Go 1.27 is released - The Go Programming Language](<https://go.dev/blog/go1.27>)
175. [Calling the Frontend from Rust | Tauri](<https://v2.tauri.app/develop/calling-frontend>)
176. [Calling Rust from the Frontend | Tauri](<https://v2.tauri.app/develop/calling-rust>)
177. [gpui-kit/LICENSE-APACHE at main · longbridge/gpui-kit · GitHub](<https://github.com/longbridge/gpui-kit/blob/main/LICENSE-APACHE>)
178. [zed/crates/gpui/Cargo.toml at main · zed-industries/zed · GitHub](<https://github.com/zed-industries/zed/blob/main/crates/gpui/Cargo.toml>)
179. [rusqlite - Rust](<https://docs.rs/rusqlite/latest/rusqlite>)
180. [Persistent Storage Options](<https://sqlite.org/wasm/doc/trunk/persistence.md>)
181. [keyring 4.2.0 - Docs.rs](<https://docs.rs/crate/keyring/latest/builds>)
182. [Dialog | Tauri](<https://v2.tauri.app/plugin/dialog>)
183. [plugins-workspace/README.md at v2 · tauri-apps/plugins-workspace · GitHub](<https://github.com/tauri-apps/plugins-workspace/blob/v2/README.md>)
184. [notify 9.0.0 - Docs.rs](<https://docs.rs/crate/notify/latest>)
185. [Single Instance | Tauri](<https://v2.tauri.app/plugin/single-instance>)
186. [agent-client-protocol 5.5.1 - Docs.rs](<https://docs.rs/crate/agent-client-protocol/latest/builds>)
187. [codex-acp/Cargo.lock at main · zed-industries/codex-acp · GitHub](<https://github.com/zed-industries/codex-acp/blob/main/Cargo.lock>)
188. [GitHub - modelcontextprotocol/rust-sdk: The official Rust SDK for the Model Context Protocol · GitHub](<https://github.com/modelcontextprotocol/rust-sdk>)
189. [portable_pty - Rust](<https://docs.rs/portable-pty/latest/portable_pty>)
190. [tauri-plugin-updater 2.14.1 - Docs.rs](<https://docs.rs/crate/tauri-plugin-updater/latest>)
191. [updater@2.13.0 | Tauri](<https://v2.tauri.app/release/updater/v2.13.0>)
192. [GitHub - axodotdev/cargo-dist: 📦 shippable application packaging · GitHub](<https://github.com/axodotdev/cargo-dist>)
193. [Installation | Install Zed - macOS, Linux, Windows](<https://zed.dev/docs/installation?highlight=ZED+Mini+proxy>)
194. [uniffi 0.32.2 - Docs.rs](<https://docs.rs/crate/uniffi/latest/builds>)
195. [Android Gradle plugin 9.3.0 (July 2026)  |  Android Studio  |  Android Developers](<https://developer.android.com/build/releases/agp-9-3-0-release-notes>)
196. [Gradle 9.5.0 Release Notes](<https://docs.gradle.org/9.5.0/release-notes.html>)
197. [NDK Downloads | Android NDK | Android Developers](<https://developer.android.com/ndk/downloads>)
198. [Release Kotlin 2.4.21 · JetBrains/kotlin · GitHub](<https://github.com/JetBrains/kotlin/releases/tag/v2.4.21>)
199. [Jetpack Compose | Android Developers](<https://developer.android.com/develop/ui/compose>)
200. [Compose to Kotlin Compatibility Map | Android Developers](<https://developer.android.com/develop/ui/compose/bom/bom-mapping>)
201. [Activity releases | Jetpack | Android Developers](<https://developer.android.com/jetpack/androidx/releases/activity>)
202. [GitHub - apple/swift-openapi-generator: Generate Swift client and server code from an OpenAPI document](<https://github.com/apple/swift-openapi-generator>)
203. [Dependency locking | Gradle User Manual](<https://docs.gradle.org/current/userguide/dependency_locking.html>)
204. [Releases · yonaskolb/XcodeGen · GitHub](<https://github.com/yonaskolb/XcodeGen/releases>)
205. [GitHub - swiftlang/swift-testing: A modern, expressive testing package for Swift](<https://github.com/swiftlang/swift-testing>)
206. [AsyncImage | Apple Developer Documentation](<https://developer.apple.com/documentation/swiftui/asyncimage>)
207. [Charts | Apple Developer Documentation](<https://developer.apple.com/documentation/charts>)
208. [MapLibre Native](<https://maplibre.org/maplibre-native/>)
209. [Core Bluetooth | Apple Developer Documentation](<https://developer.apple.com/documentation/corebluetooth>)
210. [ActivityKit | Apple Developer Documentation](<https://developer.apple.com/documentation/ActivityKit>)
211. [WorkManager  |  Jetpack  |  Android Developers](<https://developer.android.com/jetpack/androidx/releases/work>)
212. [Logging | Apple Developer Documentation](<https://developer.apple.com/documentation/os/logging>)
213. [Apple SDK | Sentry Docs](<https://docs.sentry.io/platforms/apple/>)
214. [PostgreSQL: Release Notes](<https://www.postgresql.org/docs/release/18.7>)
215. [PostgreSQL: PostgreSQL 19 Released!](<https://www.postgresql.org/about/news/postgresql-19-released-3449>)
216. [Releases | CloudNativePG - PostgreSQL Operator for Kubernetes](<https://cloudnative-pg.io/releases>)
217. [self-host-demo/CHANGELOG.md at main · powersync-ja/self-host-demo · GitHub](<https://github.com/powersync-ja/self-host-demo/blob/main/CHANGELOG.md>)
218. [powersync-service/LICENSE at main · powersync-ja/powersync-service · GitHub](<https://github.com/powersync-ja/powersync-service/blob/main/LICENSE>)
219. [PowerSync – Product Updates | Write Path Guides and a Reference Write](<https://releases.powersync.com/announcements/write-path-guides-and-a-reference-write-implementation>)
220. [powersync-js/packages/tauri/README.md at main · powersync-ja/powersync-js · GitHub](<https://github.com/powersync-ja/powersync-js/blob/main/packages/tauri/README.md>)
221. [PowerSync – Product Updates | Introducing Postgres for Sync Bucket](<https://releases.powersync.com/announcements/introducing-postgres-for-sync-bucket-storage>)
222. [PostgreSQL: Documentation: 19: 29.3. Logical Replication Failover](<https://www.postgresql.org/docs/current/logical-replication-failover.html>)
223. [PostgreSQL: Documentation: 19: 47.2. Logical Decoding Concepts](<https://www.postgresql.org/docs/19/logicaldecoding-explanation.html>)
224. [Issues · powersync-ja/powersync-service · GitHub](<https://github.com/powersync-ja/powersync-service/issues>)
225. [TODOs · Electric.Phoenix](<https://phoenix-liveview.examples.electric-sql.com>)
226. [zero-docs/contents/docs/open-source.mdx at main · rocicorp/zero-docs · GitHub](<https://github.com/rocicorp/zero-docs/blob/main/contents/docs/open-source.mdx>)
227. [zero-docs/contents/docs/self-host.mdx at main · rocicorp/zero-docs · GitHub](<https://github.com/rocicorp/zero-docs/blob/main/contents/docs/self-host.mdx>)
228. [TanStack DB 1.0 RC1: Going All In on Oracles | TanStack Blog](<https://tanstack.com/blog/tanstack-db-1.0-rc1-going-all-in-on-oracles>)
229. [TanStack DB](<https://tanstack.com/db/latest>)
230. [Movable tree CRDTs and Loro's implementation](<https://www.loro.dev/blog/movable-tree>)
231. [Releases · loro-dev/loro · GitHub](<https://github.com/loro-dev/loro/releases>)
232. [protocol/protocol.md at main · loro-dev/protocol · GitHub](<https://github.com/loro-dev/protocol/blob/main/protocol.md>)
233. [Sync – Loro](<https://www.loro.dev/docs/tutorial/sync>)
234. [How we sped up Notion in the browser with WASM SQLite](<https://www.notion.com/blog/how-we-sped-up-notion-in-the-browser-with-wasm-sqlite>)
235. [GitHub - quickwit-oss/tantivy: Tantivy is a full-text search engine library inspired by Apache Lucene and written in Rust · GitHub](<https://github.com/quickwit-oss/tantivy>)
236. [meilisearch/README.md at main · meilisearch/meilisearch · GitHub](<https://github.com/meilisearch/meilisearch/blob/main/README.md>)
237. [pgvector/CHANGELOG.md at master · pgvector/pgvector · GitHub](<https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md>)
238. [qdrant/README.md at master · qdrant/qdrant · GitHub](<https://github.com/qdrant/qdrant/blob/master/README.md?plain=1>)
239. [Frequently Asked Questions – DuckDB](<https://duckdb.org/faq>)
240. [polars 0.55.2 - Docs.rs](<https://docs.rs/crate/polars/latest/builds>)
241. [arrow 60.2.0 - Docs.rs](<https://docs.rs/crate/arrow/latest>)
242. [ClickHouse release 26.10 | ClickHouse](<https://clickhouse.com/blog/clickhouse-release-26-10>)
243. [Spec - Apache Iceberg™](<https://iceberg.apache.org/spec>)
244. [lance/Cargo.toml at main · lance-format/lance · GitHub](<https://github.com/lance-format/lance/blob/main/Cargo.toml>)
245. [rig-core 0.47.1 - Docs.rs](<https://docs.rs/crate/rig-core/latest>)
246. [Releases · 0xPlaygrounds/rig · GitHub](<https://github.com/0xPlaygrounds/rig/releases>)
247. [GitHub - agentclientprotocol/agent-client-protocol: A protocol for connecting any editor to any agent · GitHub](<https://github.com/agentclientprotocol/agent-client-protocol>)
248. [OpenAI-Compatible Server - vLLM](<https://docs.vllm.ai/en/v0.31.0/serving/online_serving/openai_compatible_server>)
249. [llama.cpp/LICENSE at master · ggml-org/llama.cpp · GitHub](<https://github.com/ggml-org/llama.cpp/blob/master/LICENSE>)
250. [GitHub - livekit/livekit: End-to-end realtime stack for connecting humans and AI · GitHub](<https://github.com/livekit/livekit>)
251. [GitHub - coturn/coturn: coturn TURN server project · GitHub](<https://github.com/coturn/coturn>)
252. [lago/README.md at main · getlago/lago · GitHub](<https://github.com/getlago/lago/blob/main/README.md?plain=1>)
253. [ropey - Rust](<https://docs.rs/ropey/latest/ropey>)
254. [tree-sitter 0.27.1 - Docs.rs](<https://docs.rs/crate/tree-sitter/latest/builds>)
255. [GitHub - tower-lsp-community/tower-lsp-server: Language Server Protocol implementation for Rust based on Tower · GitHub](<https://github.com/tower-lsp-community/tower-lsp-server>)
256. [similar 3.2.0 - Docs.rs](<https://docs.rs/crate/similar/latest>)
257. [calamine 0.39.0 - Docs.rs](<https://docs.rs/crate/calamine/latest>)
258. [rust_xlsxwriter 0.105.0 - Docs.rs](<https://docs.rs/crate/rust_xlsxwriter/latest>)
259. [zip - Rust](<https://docs.rs/zip/latest/zip>)
260. [y-protocols/README.md at master · yjs/y-protocols · GitHub](<https://github.com/yjs/y-protocols/blob/master/README.md>)
261. [GitHub - maplibre/maplibre-gl-js: MapLibre GL JS - Interactive vector tile maps in the browser · GitHub](<https://github.com/maplibre/maplibre-gl-js>)
262. [Releases · style-dictionary/style-dictionary · GitHub](<https://github.com/style-dictionary/style-dictionary/releases?after=v2.0.0>)
263. [lettre 0.11.24 - Docs.rs](<https://docs.rs/crate/lettre/latest>)
264. [PgBouncer FAQ](<https://www.pgbouncer.org/faq>)
265. [PgBouncer config](<https://www.pgbouncer.org/config.html>)
266. [OpenFeature Rust SDK | OpenFeature](<https://openfeature.dev/docs/reference/sdks/server/rust>)
267. [GitHub - ducktors/turborepo-remote-cache: Open source implementation of the Turborepo custom remote cache server. · GitHub](<https://github.com/ducktors/turborepo-remote-cache>)
268. [Troubleshooting | The Unified Toolchain for the Web](<https://www.viteplus.dev/guide/troubleshooting>)
269. [Xcode 27.2 Release Notes | Apple Developer Documentation](<https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes>)
270. [knip/packages/docs/src/content/docs/reference/configuration.md at main · webpro-nl/knip · GitHub](<https://github.com/webpro-nl/knip/blob/main/packages/docs/src/content/docs/reference/configuration.md>)
271. [knip/packages/knip/src/plugins/sveltekit/index.ts at main · webpro-nl/knip · GitHub](<https://github.com/webpro-nl/knip/blob/main/packages/knip/src/plugins/sveltekit/index.ts>)
272. [Automatic HTTPS — Caddy Documentation](<https://caddyserver.com/docs/automatic-https>)
273. [Connectors | OWASP Coraza](<https://www.coraza.io/connectors>)
274. [pgBackRest - Reliable PostgreSQL Backup & Restore](<https://pgbackrest.org/index.html>)
275. [Release Notes](<https://www.keycloak.org/docs/latest/release_notes>)
276. [OAuth 2.0 for Native Apps](<https://www.rfc-editor.org/info/rfc8252>)
277. [RFC 9700: Best Current Practice for OAuth 2.0 Security](<https://www.rfc-editor.org/rfc/rfc9700.html>)
278. [SOPS: Secrets OPerationS · GitHub](<https://github.com/getsops>)
279. [Announcing OpenBao v2.7! | OpenBao](<https://openbao.org/blog/release-v2-7-0>)
280. [Install the Collector with Docker | OpenTelemetry](<https://opentelemetry.io/docs/collector/install/docker>)
281. [Grafana Tempo | Grafana Tempo documentation](<https://grafana.com/docs/tempo/latest>)
282. [Loki community frequently asked questions | Grafana Loki documentation](<https://grafana.com/docs/loki/latest/community/faqs>)
283. [rustsec/cargo-audit/README.md at main · rustsec/rustsec · GitHub](<https://github.com/rustsec/rustsec/blob/main/cargo-audit/README.md>)
284. [Releases · aquasecurity/trivy · GitHub](<https://github.com/aquasecurity/trivy/releases>)
285. [Attestation · anchore/syft Wiki · GitHub](<https://github.com/anchore/syft/wiki/Attestation>)
286. [GitHub - anchore/syft: CLI tool and library for generating a Software Bill of Materials from container images and filesystems · GitHub](<https://github.com/anchore/syft>)
287. [testcontainers - Rust](<https://docs.rs/testcontainers/latest/testcontainers>)
288. [Mock Service Worker · GitHub](<https://github.com/mswjs>)
289. [playwright - npm](<https://www.npmjs.com/package/playwright?activeTab=versions>)
290. [Releases · ratatui/ratatui · GitHub](<https://github.com/ratatui/ratatui/releases>)
291. [JavaScript Framework Benchmark · Official Results](<https://krausest.github.io/js-framework-benchmark>)
292. [JavaScript Framework Benchmark — Interactive Results](<https://krausest.github.io/js-framework-benchmark/2026/chrome158.html>)
293. [js-framework-benchmark/docs/RESULT_CREATION.md at master · krausest/js-framework-benchmark · GitHub](<https://github.com/krausest/js-framework-benchmark/blob/master/docs/RESULT_CREATION.md>)
294. [GitHub - KizakiCorp/crdt-benchmarks: Reproducible, statistically reported benchmarks of JavaScript CRDT libraries (Yjs, Ywasm, Loro, Automerge, json-joy) · GitHub](<https://github.com/KizakiCorp/crdt-benchmarks>)
295. [How we made Notion available offline](<https://www.notion.com/blog/how-we-made-notion-available-offline>)
