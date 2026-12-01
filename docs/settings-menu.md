# Settings menu

Open **Settings → Community plugins → Advanced Mermaid** and select the plugin's settings.
Changes save automatically.

## Menu structure

Obsidian renders native groups and named sub-pages, in this order:

1. **General** contains **About**, **Zoom controls**, **Preset classes**, and **Help**. Open **About** to see the installed version.
2. **Live Editor** covers activation, layout, and source options. Open **Editor appearance** for fonts and button colors or **Preview timing** for the preview delay.
3. **Diagram Display** covers alignment, maximum width, and maximum height.
4. **Diagram Styles** provides theme inheritance, shared defaults under **All diagrams**, and overrides under **By diagram type**.

Use Obsidian's **Search settings** to look up controls by name or by terms such as `text wrap`, `line thickness`, and `zoom colors`. Select **Show example** in **Diagram Display**, **All diagrams**, or a diagram type page to see your changes. **All diagrams** previews the shared defaults. Each diagram type page previews its own styles and frontmatter.

Use **Back** or press **Alt + Left Arrow** from a page outside a text field. Focus returns to the entry you opened.

## Display

| Control | New-configuration default | Behavior |
| --- | --- | --- |
| Diagram alignment | Center | Places the diagram left, center, or right. |
| Diagram max width | Default | With Minimal Theme Settings enabled, choose Default, Normal, Wide, Maximum, or Full Pane. When absent or disabled, choose Default or Full. Default preserves native sizing. Full uses the text column as its width limit, and Full Pane uses the usable pane width. The Live editor uses its preview column as the boundary. |
| Diagram max height | By orientation | Short (30vh), Medium (50vh), Tall (75vh), None, or Custom. By orientation uses None for landscape/square diagrams and Medium for portrait diagrams. |
| Maintain aspect ratio | On | Fits proportionally within the size limits. Turning it off allows independent width/height fitting when both dimensions are bounded. |
| Fill available space | Off | Enable to enlarge smaller diagrams up to the selected limits. Default width retains native sizing. |

Custom heights accept positive decimal lengths in `vh`, `px`, or `rem`, such as `50vh`, `400px`, or `30rem`. Percentages, expressions, zero, negative, and unitless values are rejected. The reset icon beside **Diagram max height** restores orientation defaults.

A diagram's `%% advanced-mermaid:` comment overrides the corresponding global display values. Changing global settings does not rewrite these comments.

Normal, Wide, and Maximum use the active values selected in Minimal Theme Settings. Configure those values in that plugin. Saved MTS presets use Default while MTS is absent or disabled, and saved Full Pane selections use Full.

## Styles

**Follow Obsidian theme** is on by default. Turning it off uses Pele's inherited color defaults while retaining custom light/dark values. Fonts continue to inherit Obsidian's local font families.

Open **All diagrams** to edit common colors, local fonts, label size, corner radius, and shared element defaults. Each color occupies one row with Light/Dark selectors and independent resets. Text fields accept hex, RGB/RGBA, or HSL/HSLA and save as hex with alpha. Empty overrides inherit. Base label sizes accept 4–128 px and corner radii accept 0–32 px. Pixel-size controls combine numeric inputs, sliders, and resets. Fractional style sizes are supported.

Under **By diagram type**, choose from 27 diagram families. Open a family such as **Flowchart** and turn off **Use styles from All diagrams** to edit its overrides. Empty values inherit from **All diagrams**. Turning inheritance back on retains your custom values. Specialized controls depend on the family. **Nodes**, **Edges**, and **Subgraphs** have their own pages under **All diagrams** and **Flowchart**.

Open **Advanced** for the eight category colors. On each diagram type page, **Advanced** also contains **Use custom frontmatter** (off by default) and the **Custom frontmatter** YAML field. Frontmatter can apply while styles inherit from **All diagrams**. Valid YAML saves automatically. Invalid drafts show an error and retain the last saved configuration. Disabling the toggle retains the saved YAML. Optional `---` delimiters are accepted. For example, open **Flowchart → Advanced** and enter the following YAML.

```yaml
config:
  flowchart:
    nodeSpacing: 75
    rankSpacing: 100
```

When enabled, these defaults apply to all diagrams in the selected family in Reading view, Live Preview, and exports. Frontmatter authored in a Live editor or source block overrides matching keys recursively. Omitted keys inherit, while lists, scalar values and `null` replace their defaults. Source init directives and diagram-body statements retain the renderer's normal precedence. The plugin merges defaults when it prepares the diagram for rendering.

Use normal Mermaid frontmatter keys such as `title` and `config`, including the correctly capitalized family key (`gitGraph`, `treeView`, `journey`, or `swimlane`, for example). Options take effect when supported by Pele 1.13.0. Configurations are limited to 50,000 characters and bounded nesting. Combined render input also follows the renderer's source limit.

For Class diagrams, `config.class.hideEmptyMembersBox` controls empty member compartments. Use `config.er.rankSpacing` to change the spacing between ER ranks and a `direction` statement in the diagram body to set their direction. Use Case reads `config.usecase.nodeSpacing` and `rankSpacing`. Requirement diagrams accept a frontmatter `title` and the shared style controls. Pele 1.13.0 determines the size of requirement boxes using its own layout rules.

Set `config.packet.bitsPerRow` to control how a packet wraps and `config.block.padding` to change the space around block content. Set `config.sankey.linkColor` to `gradient` or `source` to control the colors of Sankey links.

Pie, XY, and Venn use the category colors on their **Advanced** pages. The corresponding Mermaid palette variables in `config.themeVariables` can override those colors for an individual diagram. Use `config.pie.textPosition` to position slice labels, `config.xyChart` for chart dimensions and orientation, and `config.quadrantChart` for title, axis, quadrant, and point label sizes. [Pele palette variables](https://pele.run/theming#series-palettes)

- **Reset shared styles** clears the defaults set under **All diagrams**.
- Each diagram type has a labeled reset such as **Reset Flowchart styles**. It clears that type's overrides and custom frontmatter and restores inheritance from **All diagrams**.
- **Undo reset** appears beside the reset confirmation and restores the previous values during that settings session.

Settings inherit through theme → global → diagram type → local. Authored Mermaid styles retain precedence. [Settings precedence](technical-reference.md#settings-and-precedence) · [Preset classes](preset-classes.md)

### Override reference

Defaults below describe a new configuration with **Follow Obsidian theme** enabled. Overrides start empty, so effective colors depend on the active theme. **Use styles from All diagrams** starts enabled. Light and dark color values inherit independently.

| Setting | Description | Default |
| --- | --- | --- |
| Diagram background | Background behind the diagram. | Inherit Obsidian primary background |
| Primary text | Main diagram labels and text. | Inherit Obsidian text on accent |
| Secondary text | Muted or supporting text. | Inherit Obsidian muted text |
| Lines and connectors | Connecting lines and arrows. | Inherit Obsidian interactive accent |
| Primary surface | Main shape and panel surface color. | Inherit Obsidian accent color |
| Secondary surface | Alternate shape and panel surface color. | Inherit Obsidian base color (`--color-base-50`) |
| Borders | General outline and border color. | Inherit Obsidian interactive accent |
| Accent | Highlight and emphasis color. | Inherit Obsidian interactive accent |
| Error color | Error-related diagram color. | Inherit Obsidian error text color |
| Text on light fills | Contrast text used on light authored fills. | Inherit renderer value |
| Text on dark fills | Contrast text used on dark authored fills. | Inherit renderer value |
| Category color 1–8 | Eight palette slots for categories or data series; assignment depends on diagram type. | Inherit renderer palette |
| Diagram font source | Choose inherited text font or a custom local font family. | Use Obsidian font; types use global font |
| Monospace font source | Choose inherited monospace font or a custom local font family. | Use Obsidian font; types use global font |
| Corner radius | Rounding of supported corners, from 0–32px. | Empty; inherit |
| Base label size | Measured base text size, from 4–128px. | Empty; inherit |
| Text weights | Informational row for title, heading, and bold weights; editing is unavailable. | Renderer weights; no override |
| Shared element defaults | Open **Nodes**, **Edges**, or **Subgraphs** to edit defaults for matching elements in **All diagrams** and **Flowchart**. | Empty, inherit |
| Node fill | Interior color of nodes. | Empty; inherit |
| Node border | Outline color of nodes. | Empty; inherit |
| Node text | Text color inside nodes. | Empty; inherit |
| Edge label fill | Background behind connector labels. | Empty; inherit |
| Edge label text | Text color of connector labels. | Empty; inherit secondary text |
| Edge label border | Outline color around connector labels. | Empty; inherit |
| Subgraph fill | Interior color of subgraph containers. | Empty; inherit |
| Subgraph border | Outline color of subgraph containers. | Empty; inherit |
| Subgraph text | Text color of subgraph labels. | Empty; inherit |
| Node border width | Node outline thickness, from 0–20px. | Empty; inherit |
| Edge width | Connector stroke thickness, from 0–20px. | Empty; inherit |
| Edge label border width | Connector-label outline thickness, from 0–20px. | Empty; inherit |
| Subgraph border width | Subgraph outline thickness, from 0–20px. | Empty; inherit |
| Reset shared styles | Clears shared overrides and offers **Undo reset**. | Action |

## Live Editor

| Control | Default | Behavior |
| --- | --- | --- |
| Enable inline editor | On | Enables inline editing for eligible top-level `pele` and `mermaid` fences in Live Preview. |
| Enable full-screen editor | On | Shows **Open full-screen** in the Live Editor. You can move the active editor to a dedicated tab while its note stays open in Live Preview. |
| Show line numbers | On | Shows source line numbers. |
| Wrap source | Off | Wraps long source lines. |
| Open editor | Manual | Choose Manual or Focused block activation. |
| Editor layout | Auto | Choose Auto, Side by side, or Stacked. Narrow panes can force stacking even when Side by side is selected. |
| Preview timing → Preview delay | 250 milliseconds | Accepts whole numbers from 100 to 1000. Source edits save immediately. |
| Editor appearance | Opens a page | Source, editor button, and Export styles. |

### Editor appearance

Live Editor buttons use flat styling with distinct selected states and visible keyboard focus.

| Control | Default | Behavior |
| --- | --- | --- |
| Source font size | 10 px | 8–40 px integer input and slider. Reset or leave empty to inherit the vault text size. Applies to Mermaid and CSS source. |
| Source font color | Inherit | Paired light and dark colors. A custom source color also applies to tokens that have no color override for that theme. |
| Syntax highlighting | Opens a page | Choose light and dark colors and a font weight from 100 to 900 for each Mermaid and CSS token category. Frontmatter keys and values have separate controls. Reset either color or choose **Default** weight to restore the inherited style. |
| Source background color | Inherit | Paired controls for the source background and line-number gutter. |
| Line number font size | Use source font size | 8–40 px integer input and slider. Reset to use the source font size. |
| Line number font color | Inherit | Paired light and dark colors. Reset either color to use the theme’s muted text color. |
| Indent guide color | Inherit | Paired light/dark colors for source indentation guides. Reset either color to inherit the theme border color. |
| Expand/collapse arrow color | Inherit | Paired light/dark colors for source fold arrows. Reset either color to inherit the theme’s muted text color. |
| Button font size | Empty; inherit interface size | 8–40 px integer input, slider, and reset for editor buttons and export controls. |
| Button corner radius | Empty; inherit theme radius | 0–32 px slider and input for Active, Inactive, and Export buttons and Live editor dropdowns. |
| Button font colors → Active buttons / Inactive buttons / Export button | Inherit | One pair of light/dark color controls per row. Export inherits inactive colors unless separately overridden. |
| Button background colors → Active buttons / Inactive buttons / Export button | Inherit | Same controls for button backgrounds. |
| Button border colors → Active buttons / Inactive buttons / Export button | Inherit | Adds a 1 px border for each configured theme. Export inherits the inactive border if set. |

Live editor dropdowns use the inactive button font, background, and border colors. **Export** and its copy and save buttons use the Export colors, shared button font size, and corner radius in all views. All color fields accept hex, RGB/RGBA and HSL/HSLA with alpha. Empty values inherit independently by theme; invalid drafts retain the saved value. These preferences update open editors and are independent of diagram styles. The page uses Obsidian's usual settings back navigation and search. Close Editor and its settings are no longer displayed; old Close color values remain stored but inactive.

The inline editor opens for complete, top-level `mermaid` and `pele` blocks in Live Preview. [Live editor workflow and shortcuts](user-guide.md#edit-and-preview-a-diagram) · [Draft recovery](user-guide.md#recover-a-style-draft)

## Zoom controls

**Zoom button placement** sets the viewport corner and defaults to **Bottom left**. **Zoom button orientation** arranges the buttons in a row (**Horizontal**, the default) or column (**Vertical**). These settings apply across Pele views and are independent of diagram alignment.

**Zoom border color**, **Zoom font color**, and **Zoom background color** apply to Zoom controls in every Pele view. Empty values use the Obsidian interface colors. Turn on **Use inherited colors** to take colors from diagram and editor styles. Saved Zoom overrides are retained and reappear when the toggle is off.

## Preset classes

Select **Edit** or **Delete** on a saved alias, or use **Create preset** for a new entry. The form and **Edit preset text** dialog save a complete validated library. Deletion requires confirmation. **Show generated code** displays the saved library as read-only text. [Preset class syntax and supported diagram types](preset-classes.md)

The plugin uses the 42 built-in classes when a vault has no saved preset library. An explicit empty library stays empty after reload. Existing display/style/editor settings and newer-schema overwrite protection remain.

## Help

This settings page explains display directives and constrained style comments. The interactive **Local override** selector lives in the inline editor. It inserts missing syntax using the current effective value or selects an existing value without replacement. Style targeting offers Both themes, Light, and Dark. Invalid/conflicting drafts and malformed comments block insertion; valid insertions are one parent-editor undo step.

An open example refreshes as you change settings. Collapsing it or leaving the page releases the renderer.

This guide describes the available controls. Behavior on untested Obsidian versions and devices requires separate validation.
