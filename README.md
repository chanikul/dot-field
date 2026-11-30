<div align="center">

# ✦ Dot Field

### Turn any image into a living field of dots.

**Plain WebGL. Zero dependencies. About 4 KB gzipped.**

[![Try the Studio](https://img.shields.io/badge/Try_the-Studio-27c552?style=for-the-badge)](https://chanikul.github.io/dot-field/)
[![Quick Start](https://img.shields.io/badge/Quick-Start-0a0b0c?style=for-the-badge)](#-quick-start)
[![Licence: MIT](https://img.shields.io/badge/Licence-MIT-7ff0c4?style=for-the-badge)](LICENSE)

![dependencies](https://img.shields.io/badge/dependencies-0-27c552)
![size](https://img.shields.io/badge/engine-~4_KB_gzipped-27c552)
![WebGL](https://img.shields.io/badge/WebGL-1-informational)
![TypeScript](https://img.shields.io/badge/TypeScript-ready-3178c6)
![React](https://img.shields.io/badge/React-component_included-61dafb)

<img src="docs/demo.gif" alt="Dot Field drawing a flower and the words dot field as drifting dots" width="720">

</div>

---

## ✨ What it does

Give Dot Field an image, or a word, and it redraws it as thousands of small square dots on a tilted grid.

- 🧲 **Dots gather on the lines.** Outlines, veins and creases get the density, so shapes stay readable.
- 🍃 **Dots shed and drift.** A share of them leaves home, streams downwind, fades and respawns.
- 🖱️ **The cursor nudges them.** Nearby dots lean away as you pass over.
- 🎚️ **Four ways to play.** On hover, always, always-but-pause-on-hover, or a still frame.
- 🎨 **Your colours.** A four-stop ramp from shadow to highlight, with a directional light across the image.
- 💤 **Free when idle.** The render loop stops whenever nothing is moving or the canvas is off screen.

## 🎞️ Examples

Same engine, four different motions. **[See them running live →](https://chanikul.github.io/dot-field/examples.html)**

<table>
<tr>
<td align="center"><img src="docs/examples/tree.gif" alt="A tree drawn in amber dots with leaves blowing off sideways" width="200"><br><b>Tree</b><br><sub>Leaves torn off by a gust</sub></td>
<td align="center"><img src="docs/examples/owl.gif" alt="A barn owl drawn in ivory dots, almost still" width="200"><br><b>Owl</b><br><sub>Almost still, feathers falling</sub></td>
<td align="center"><img src="docs/examples/microchip.gif" alt="A microchip drawn in blue dots on a square grid" width="200"><br><b>Microchip</b><br><sub>Square grid, hard ticks</sub></td>
<td align="center"><img src="docs/examples/jellyfish.gif" alt="A jellyfish drawn in violet and cyan dots, swaying" width="200"><br><b>Jellyfish</b><br><sub>Everything sways and trails</sub></td>
</tr>
</table>

The settings that set them apart:

| | Tree | Owl | Microchip | Jellyfish |
|---|---|---|---|---|
| `wind` (direction) | 10° (sideways) | 262° (down) | 0° (along the traces) | 276° (down) |
| `shed` (dots that leave) | 0.2 | 0.07 | 0.14 | 0.28 |
| `speed` | 0.45 | 0.22 | 1.3 | 0.16 |
| `flutter` (sway) | 0.01 | 0.012 | 0 | 0.07 |
| `fps` | 16 (stepped) | 60 (smooth) | 10 (ticking) | 60 (smooth) |
| `gridAngle` | 60° | 45° | 0° | 90° |

The full settings for each are on the [examples page](https://chanikul.github.io/dot-field/examples.html) under "Settings", and in [`examples.html`](examples.html).

---

## 🎛️ The Studio

`index.html` is a single-page studio for tuning a look. Set a canvas size, load an image, move the dials, then copy ready-to-paste code. There is nothing to install: open the file in a browser, or use the [live version](https://chanikul.github.io/dot-field/).

<div align="center">
<img src="docs/screenshot.jpg" alt="The Dot Field Studio: a preview canvas on the left, settings on the right, generated code underneath" width="820">
</div>

| In the Studio | What you get |
|---|---|
| **Canvas** | Size presets or any custom width and height, corner radius, arch top |
| **Image** | PNG, JPG, WebP or SVG; fill or fit; scale, position, contrast, invert |
| **Dots** | Count, size, grid angle, dashes, how strongly dots follow lines and edges |
| **Motion** | Play mode, wind direction, shedding, speed, flutter, cursor push, step rate |
| **Colour** | Palettes or four custom stops, background, shading strength, light direction |
| **Code out** | A self-contained HTML snippet, a React component, or the settings alone |

## 🚀 Quick Start

### Option 1: paste from the Studio

Tune a look, open the **HTML snippet** tab, and paste the result into your page. It is self-contained.

### Option 2: plain JavaScript

```html
<div style="position:relative; width:400px; aspect-ratio:4/5; background:#030404">
  <canvas id="dots" style="position:absolute; inset:0; width:100%; height:100%"></canvas>
</div>

<script type="module">
  import { createDotField } from "./dist/dot-field.js";

  createDotField(document.getElementById("dots"), {
    image: "/images/leaf.png",
    play: "pause",
  });
</script>
```

### Option 3: React

Copy `src/dot-field.ts` and `src/DotField.tsx` into your project.

```tsx
<div style={{ position: "relative", width: 400, aspectRatio: "4 / 5", background: "#030404" }}>
  <DotField src="/images/leaf.png" play="pause" />
</div>
```

### A word in place of an image

`DotFieldWordmark` draws text in the typeface it inherits from the page, so it stays crisp at any width.

```tsx
<div style={{ position: "relative", width: "100%", aspectRatio: "4 / 1" }} aria-hidden="true">
  <DotFieldWordmark text="hello" play="always" count={32000} areaRef={518400} detail={1100} edge={0.35} />
</div>
```

## 🖼️ Choosing an image

| Do | Why |
|---|---|
| Use a **light subject on a dark background** | Brightness decides where dots go. For dark artwork on light, set `invert: true`. |
| Pick a **strong outline with clear lines** | Details finer than one dot, about 3 px, merge together. |
| Serve it from the **same site** as the page | The engine reads the image's pixels, which browsers block across sites. |
| Keep it **small**, around 640 px | The engine only samples a compact brightness map. |

## ⚙️ Options

Every option is optional. The Studio's **Settings only** tab writes this object for you.

<details>
<summary><b>Image</b></summary>

| Option | Default | What it does |
|---|---|---|
| `image` | `null` | URL, `<img>` or `<canvas>` to draw. |
| `fit` | `"cover"` | `"cover"` fills the canvas and crops; `"contain"` shows the whole image. |
| `imageScale` | `1` | Scales the image inside the canvas. |
| `offsetX`, `offsetY` | `0` | Moves the image, as a fraction of the canvas (-0.5 to 0.5). |
| `invert` | `false` | For dark artwork on a light background. |
| `blackPoint` | `0.04` | Ignores areas darker than this. |
| `gamma` | `1` | Contrast of the brightness map. |

</details>

<details>
<summary><b>Dots</b></summary>

| Option | Default | What it does |
|---|---|---|
| `count` | `9000` | Number of dots. |
| `areaRef` | `0` | Canvas area in CSS px² that `count` was tuned for. When set, the count shrinks on smaller canvases. |
| `detail` | `480` | Long side of the brightness map. Raise it for wide canvases with fine shapes such as lettering. |
| `edge` | `0.75` | 0 follows brightness; 1 gathers dots on lines and edges. |
| `cell` | `3` | Dot pitch in CSS px. |
| `gridAngle` | `60` | Tilt of the dot grid, in degrees. |
| `dash` | `0.2` | Share of dots offset half a step, so neighbours merge into dashes. |

</details>

<details>
<summary><b>Motion</b></summary>

| Option | Default | What it does |
|---|---|---|
| `play` | `"hover"` | `"hover"` moves while hovered. `"pause"` always moves and stops while hovered. `"always"` never stops. `"frozen"` is a still image. |
| `wind` | `155` | Direction dots drift, in degrees (0 = right, 90 = up). |
| `shed` | `0.22` | Share of dots that leave home and drift. |
| `speed` | `1` | Drift speed. |
| `flutter` | `0.02` | How much the whole shape sways. |
| `fps` | `20` | Updates per second, for a stepped look. 60 or more is smooth. |
| `push` | `0.035` | How far the cursor pushes dots aside. |
| `trigger` | the canvas | Element whose hover or focus drives `play`, for example the card around the canvas. |

</details>

<details>
<summary><b>Colour</b></summary>

| Option | Default | What it does |
|---|---|---|
| `colors` | green ramp | Four colours: shadow, mid, light, hot. |
| `shading` | `0.8` | Strength of the directional light across the image. |
| `light` | `45` | Direction the light comes from, in degrees. |

</details>

<details>
<summary><b>Callbacks and return value</b></summary>

| | |
|---|---|
| `onReady` | Called once the first frame of dots has been drawn. |
| Return value | `{ update(options), render(), destroy() }`, or `null` when WebGL is unavailable. |

</details>

## 🧠 How it works

| Step | What happens |
|---|---|
| **1. Read** | The image is drawn to a small off-screen canvas and turned into a brightness map. |
| **2. Find the lines** | An edge pass marks outlines and creases, so dots can favour them. |
| **3. Scatter** | Particles are placed at random, weighted by brightness and edges. Each keeps a home position. |
| **4. Draw** | One WebGL draw call renders every particle as a point, snapped to a tilted grid in the vertex shader. |
| **5. Move** | The shader offsets particles over time: sway for the whole shape, drift for the ones that shed. |

## ⚡ Performance and accessibility

- **One draw call per canvas**, and none at all while nothing is moving.
- **Stops off screen.** An `IntersectionObserver` pauses any canvas that is scrolled out of view.
- **Respects reduced motion.** Visitors with that setting turned on get a still frame.
- **Graceful without WebGL.** `createDotField` returns `null`, so you can leave a still image in place.
- **Put a still image underneath** anything above the fold, so the frame paints immediately. The React component fades the canvas in over it.
- **Mind the limit.** Browsers allow roughly 16 WebGL canvases per page, so use a handful, not dozens.

## 📁 What's in this repo

| File | What it is |
|---|---|
| `index.html` | The Studio, a single self-contained page |
| `dist/dot-field.js` | The engine as a plain JavaScript module |
| `src/dot-field.ts` | The same engine in TypeScript |
| `src/DotField.tsx` | React component for an image |
| `src/DotFieldWordmark.tsx` | React component for a word |
| `examples.html` | Four live examples, each with its own settings |
| `docs/examples/` | The example images and recordings |

## 🤝 Contributing

Issues and pull requests are welcome. If you build something with Dot Field, open an issue and share it.

## 📄 Licence

[MIT](LICENSE). Use it in personal and commercial projects.
