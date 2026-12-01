# Changelog

## Unreleased

## 0.4.1

### Added

- Highlight Mermaid source according to the active diagram across all 33 families, including keywords, labels, relationships, and structured values.
- Embed vault `.mmd` diagrams in notes and edit the shared file in the inline or full-screen Live Editor.
- Open standalone `.mmd` files in the full-screen Live Editor and save source edits in the vault.
- Open Advanced Mermaid settings, delete a diagram with undo, and format flowchart source from the Live Editor.
- Preview preset colors in the Live Editor and edit or delete each saved preset from its settings row.
- Animate identified flowchart edges and use local Lucide icons. Edge motion respects the system’s reduced-motion setting.

### Fixed

- Prevent Live Preview from flickering or jumping when scrolling past tall diagrams.

## 0.4.0

### Changed

- Upgrade to Pele 1.13.0. Authored Mermaid palettes now color GitGraph, Mindmap, Timeline, Radar, Treemap, Pie, XY, and Venn diagrams and their exports.
- Choose the diagram and its orientation separately in the Live Editor.
- See descriptive names alongside component syntax and open the selected diagram's reference from **Syntax Docs**.

### Added

- Accept `agentflow` as an Advanced Mermaid declaration alongside `agentflow-beta` in previews, Live Editor, and Canvas export.
- Add per-diagram styles and custom frontmatter for Class, Entity relationship, Requirement, Use case, Packet, Block, Sankey, Pie, Quadrant, XY, and Venn diagrams.
- Insert saved preset classes and category palettes from the Live Editor.
- Highlight Mermaid declarations, keywords, connectors, labels, comments, YAML, and directives in the Live Editor, including incomplete edits.
- Fold indented source with arrows beside block headers or keyboard shortcuts. Guides follow Obsidian’s indent width and stay visible through blank lines in expanded blocks.
- Customize syntax colors and font weights under **Live Editor → Editor appearance → Syntax highlighting**.
- Open the Live Editor in a dedicated tab with **Open full-screen** and use **Return to note** to resume editing in place. The option is enabled by default and can be turned off in Live Editor settings.
- Save the authored diagram body as `.mmd` or `.mermaid` from the Live Editor and Rendered view. Both views group copy actions before save actions and offer Canvas export for Flowcharts and Agentflows.
- Choose the corner and horizontal or vertical arrangement of zoom controls under **General → Zoom controls**.

### Fixed

- Show authored line numbers in syntax errors when family defaults add frontmatter.
- Preserve Sankey link gradient colors in SVG and PNG exports.

## 0.3.4 — 2026-11-20

### Changed

- Added badge icons to the README and refreshed screenshot.
- Use Obsidian's accent fill and text colors for nodes, a neutral base color for subgraphs, the interactive accent for borders and connectors, and muted text for edge labels.

### Fixed

- Keep the Live Editor caret visible when switching between light and dark themes.
- Keep flowchart subgraph titles readable when a connector crosses them in Rendered view and the Live Editor.

## 0.3.3 — 2026-11-19

### Added

- Add a [User Guide](docs/user-guide.md) for installation, editing, styling, and exports, and a [technical reference](docs/technical-reference.md) for configuration and development.
- Add a [contribution guide](CONTRIBUTING.md) with steps for reporting issues, testing changes, and opening pull requests.

### Changed

- Reuse rendered diagrams when alignment, sizing, or colors change.
- Reduce diagram scanning during typing and cursor movement in Live Preview.
- Limit inline edit updates to the affected pane and remove duplicate toolbar and preview refreshes.
- Group settings by task, add dedicated diagram-type and Zoom pages, and put live examples next to the controls they preview.
- Put General settings first, clarify diagram sizing labels, and use the Obsidian accent color for alternate surfaces, borders, and lines.
- Rework the [README](README.md) around installation from the Obsidian community catalog and a copyable first diagram.

### Fixed

- Refresh the Live Editor’s SVG tab after source edits and manual renders.
- Reuse the error action across repeated render failures.

## 0.3.2 — 2026-11-18

### Added

- Export rendered Flowcharts and Agentflows to new `.canvas` files with editable text cards, nested groups, and labeled connections.
- Reuse the vault folder picker, handle filename collisions, and offer to open the saved canvas in a new tab.
- Export Agentflow `refdoc` nodes and Flowchart document shapes as Canvas file cards backed by Markdown notes beside the canvas.
- Reserve filenames across concurrent exports and reuse notes when retrying a partial save in the same dialog.

### Changed

- Remove `!important` overrides using scoped styles for diagram controls, the Live Editor, and export snapshots. Advanced Mermaid manages the zoom buttons, and Pele handles zoom and pan.
- Use `yaml` to parse and serialize frontmatter in tests.

### Fixed

- Keep Canvas save dialogs usable when Obsidian refreshes the diagram’s appearance.
- Keep the configured source font and sticky line numbers when moving the Live Editor to a pop-out window, including with the Minimal theme.
- Create editor widgets and PNG export canvases in their owning windows using Obsidian's DOM helpers.
- Clear a lint false positive on the `style.global` settings declaration.

## 0.3.1 — 2026-11-13

### Added

- Render both `mermaid` and `pele` code blocks with Advanced Mermaid, sharing display settings, styles, exports, and inline editor handoff.
- Add Default and Full diagram width options, with Normal, Wide, Maximum, and Full Pane available when Minimal Theme Settings is enabled.
- Add separate light and dark border colors for active, inactive, and Export buttons, plus a shared button corner-radius setting from 0–32 px.
- Expand the built-in preset library to 42 classes, including `PRESET1`–`PRESET8`, `CATEGORY1`–`CATEGORY8`, highlights, notes, statuses, and diagram roles. Existing saved libraries, including empty ones, are preserved.

### Changed

- Default the Live Editor source font size to 10 px, preserving saved sizes and the option to inherit the vault text size.
- Apply custom settings and local overrides to rendered `mermaid` blocks in Live Preview, including when the optional inline editor is disabled.
- Use active Minimal Theme Settings (MTS) values for Normal, Wide, and Maximum. Default preserves native width, Full uses the text column, and Full Pane uses the usable pane width.
- Default to native diagram width with **Fill available space** off. Preserve explicitly saved fill choices and migrate saved orientation-based global widths to Default. Local `max-width=auto` overrides remain available.
- Fit diagrams to their usable pane or Live Editor preview column without changing the note's reading width. In Reading view and rendered Live Preview, zoom and pan use the diagram block; zoom controls appear at the bottom right for left-aligned diagrams and at the bottom left for centered or right-aligned diagrams.
- Use flat styling for Live Editor buttons and dropdowns. Apply Export colors, button font size, and corner radius to Export and its copy and save controls across views.
- Document development builds, validation commands, width inheritance, and the limits of recorded 0.3.0 host acceptance for 0.3.1.

### Fixed

- Treat disabled MTS as absent in Reading view, Live Preview, and settings. Offer only Default and Full, and ignore saved MTS width values.
- Refresh the diagram width choices when settings reopen after MTS is enabled or disabled, including cached settings definitions.

### Removed

- Remove native Mermaid comparison from the Live Editor. Pele and read-only SVG previews remain available.
- Remove the separate Normal, Wide, and Maximum line-width controls. Configure those values in MTS.

## 0.3.0 — 2026-11-07

- Add Live Editor diagram selection for all 33 Pele families, diagram-specific component snippets at the source selection, and frontmatter configuration generation with authored-value preservation and parent undo/redo.
- Add optional custom YAML frontmatter for each diagram family, with source-block overrides, validation, and scoped reset/undo.
- Use Advanced Mermaid consistently in plugin metadata, controls, code identifiers, note directives, and CSS variables.
- Bound diagram source before preprocessing and scan YAML frontmatter without repeated prefix work.
- Keep internal records and machine-specific information out of public source and package artifacts.

- Launch as a desktop-only community plugin candidate with complete bundled license notices and validated release artifacts.

## 0.2.2 — 2026-11-01

- Restore cached Markdown previews when returning from Live Editor to Rendered View. Suspended children retain the latest source and resume after ownership release, including delayed processors and edits before a block.
- Order mode controls as Rendered View, Live Editor, Static Editor, and isolate their input events from note handlers.
- Center Export text within the button at the configured control height.
- Add independent Zoom border, font and background color pairs, plus Use global styles. Dedicated Zoom colors override diagram/editor colors by default.
- Remove the redundant Close Editor button and visible color controls; retain previous saved Close colors as inactive compatibility values.

## 0.2.1 — 2026-11-01

- Add Rendered View beside Live Editor and Static Editor. Closing Live Editor moves the note cursor outside its fence and selects Rendered View.
- Add Tab/Shift+Tab indentation, isolate source editing keys, and preserve the parent viewport during source edits and parent cursor-scroll requests.
- Keep zoom in/out/reset controls visible on every rendered Pele diagram, with a separate control rail and pan after zooming.
- Add Editor style settings under Live editor settings, retaining the source size preference and adding source colors, button size, and paired button text/background colors for active, inactive, Close, and Export controls.
- Match Export typography to editor buttons and reduce status/details text.

## 0.2.0 — 2026-11-01

### Added

- Native settings pages, settings search, control descriptions, paired theme colors, and numeric sliders with inheritance resets.
- Editable preset classes with form/text editors, alpha colors, confirmed deletion, and support for six diagram families.
- Static/Live editor choices for both `pele` and `mermaid` fences, remembered per block within an open note pane.
- Local display/style override insertion with existing-value selection and one parent undo step.

### Changed

- Settings schema 4 preserves earlier preferences and initializes the original eight presets only when a library is absent.
- Presets use validated SVG variables and static CSS for consistent live and exported styles. Inactive Mermaid blocks retain native rendering.

### Fixed

- Custom subgraph fills use their intended full opacity.
- Inserting text before a diagram retains its editor and draft state.
