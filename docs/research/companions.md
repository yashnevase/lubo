# Lubo quick access research

Research date 2026-12-13. This document separates documented platform behavior, proposed decisions, and assumptions requiring prototypes. It contains no implementation or measured performance results.

## Recommended sequence

Build the website and installable PWA first, then a Chrome/Edge Manifest V3 side-panel companion, then consider a Tauri desktop launcher. Reuse the operation registry, processing workers, validation, previews, and job state across these surfaces. A floating web window can be an optional enhancement on supporting browsers.

| Surface | Proposed role | Main constraint |
| --- | --- | --- |
| Website | Discover tools and complete full workflows | Browser file access and tab lifetime |
| PWA | Installed entry point with cached tool packs | Installation, capabilities, and storage differ by browser |
| Extension side panel | Prepare files while a form stays visible | Permissions, panel closure, and site compatibility |
| Extension popup | Search, recents, and opening the workspace | Closes when focus moves outside it |
| Document Picture-in-Picture | Optional floating compact controls | Limited support and dependent on the opener |
| Desktop companion | Tray launcher, shortcut, optional always-on-top window | Packaging, OS integration, signing, and WebView differences |

## Browser extension evidence

Chrome action popups close when users click elsewhere, and extensions cannot keep them open after focus moves away. Use the popup for launching and light navigation. Processing should belong to a visible extension workspace or side panel with explicit job ownership. [Chrome popup behavior](https://developer.chrome.com/docs/extensions/develop/ui/add-popup)

The Side Panel API provides an extension-hosted interface alongside websites. Programmatic opening requires an appropriate user interaction. This makes an action button, shortcut, or context-menu command suitable entry points. Availability and behavior must be checked in the targeted Chrome and Edge versions. [Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel)

MV3 service workers are event-driven and can be terminated after inactivity or long requests. Route commands through them, but keep heavy transformations in dedicated workers owned by an extension page. Closing that workspace should cancel jobs cleanly or offer an explicitly saved draft. Offscreen documents are a later option for documented reasons such as clipboard or blob handling, with a declared justification and restricted extension API access. [Worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle), [offscreen documents](https://developer.chrome.com/docs/extensions/reference/api/offscreen)

MV3 executable JavaScript and WebAssembly must be packaged with the extension under Chrome Web Store remote-code rules. Share source modules through separate web and extension build outputs. Model downloads require separate policy review, and downloaded data must never introduce executable code. [Remote hosted code rules](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)

## Permissions and form assistance

Propose `sidePanel`, `activeTab`, and `scripting` for the form-assistance build, adding `contextMenus` only when that entry point ships. Add local settings storage if needed. Request clipboard or downloads permissions only for an implemented operation that needs them. Start from access granted when the user invokes Lubo and expand to specific origins only when an independently justified feature requires it. `activeTab` access is temporary, follows explicit invocation, and excludes restricted browser pages. [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), [context menus](https://developer.chrome.com/docs/extensions/reference/api/contextMenus)

File inputs expose files chosen by users. Assigning an arbitrary disk path to their value does not grant file access. Lubo must accept files through a picker, drag-and-drop, or a supported permission-based API. File System Access features require capability checks and a picker/download fallback. A website cannot inspect another tab's form through ordinary page JavaScript. [File input behavior](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file), [File System API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API)

The proposed extension flow is to identify a target field after invocation, collect available constraints, ask the user to confirm missing requirements, transform a selected file locally, then offer explicit attachment. Prototype standard inputs, React-controlled widgets, immediate-upload forms, and cross-origin frames. Some widgets or browser restrictions will require downloading the result and choosing it manually. Cross-origin frames may need additional origin access. Every-site attachment is unproven.

Attaching a result may immediately trigger the destination website's upload handler. Show the destination before attachment and treat attachment as permission to give that site the result. The privacy promise should say that Lubo processes selected files locally and does not receive them. Submission or attachment to a chosen third-party site is a separate user-authorized transfer.

Clipboard reading needs user-facing action and browser-specific permission handling. Clipboard formats and activation rules vary. Begin with Paste and Copy buttons, support available text/image types, and avoid background clipboard monitoring. A context-menu image URL also needs an authorized fetch and may encounter authentication or cross-origin restrictions. [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API)

## PWA and floating window evidence

A manifest can request standalone display, with browser fallback behavior. Installation supplies a convenient app entry point. It does not confer unrestricted filesystem access or an operating-system tray. Prepare offline use with a service worker, versioned assets, optional engine/model packs, and visible readiness status. Browser caches have quotas and may be evicted, so offline availability must be checked rather than assumed. [Manifest display](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display), [storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)

Document Picture-in-Picture supplies an always-on-top HTML window in supporting browsers. It has limited browser availability, requires a secure context, cannot navigate, cannot outlive its opener, and gives the website no control over its screen position. Use it as an optional view onto an existing workspace. Keep ordinary PWA and extension workspace fallbacks. [Document Picture-in-Picture](https://developer.mozilla.org/en-US/docs/Web/API/Document_Picture-in-Picture_API)

## Desktop companion proposal

Tauri can reuse compiled frontend assets while providing a Rust host and platform WebView. Tray entry, a configurable global shortcut, selected-file dialogs, clipboard actions, and an optional always-on-top compact window are suitable candidates. Expose narrow host capabilities per window and operate on user-selected files. The global-shortcut plugin enables no features by default, while always-on-top changes require a specific window permission. [Architecture](https://v2.tauri.app/concept/architecture/), [tray](https://v2.tauri.app/learn/system-tray/), [shortcuts](https://v2.tauri.app/plugin/global-shortcut/), [capabilities](https://v2.tauri.app/security/capabilities/), [window API](https://v2.tauri.app/reference/javascript/api/namespacewindow/)

Actual installer size, idle memory, cold launch, WebGPU availability, drag-and-drop, and shortcut behavior remain unmeasured across operating systems. Code signing and distribution introduce operational work and potentially costs. Desktop filesystem context-menu integration requires separate OS-specific work. Native codecs can be added behind the same operation contract only when measured benefits justify maintaining another implementation.

## Shared architecture and acceptance gates

Keep operation inputs, options, results, warnings, and cancellation independent of the UI and host. Use host adapters for file selection, result saving, clipboard, caching, window control, and attachment. Exchange job identifiers and bounded transferable data between contexts. Avoid copying large files through repeated JSON messages. Keep selected-file bytes out of extension settings storage.

Before approving the extension, verify that losing popup focus preserves the visible workspace, closing a workspace has predictable job behavior, restricted pages fail clearly, and attachment requires explicit user action. Record permissions and network requests during tests. Before approving desktop packaging, measure idle and peak memory, cold and warm launch, local-only processing, and equivalent operation results on Windows and macOS. Browser WebGPU fallback behavior, long-running jobs, and crash recovery require device tests. No companion is implementation-approved by this research alone.
