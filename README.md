# SOLAR ODYSSEY — Immersive 3D Solar System Exploration Website

A production-quality, interactive 3D space exploration web application built with **Angular 22**, **TypeScript**, **Three.js**, **GSAP**, **ScrollTrigger**, and **Lenis**.

Visitors embark on a continuous, scroll-driven cinematic voyage through a persistent 3D Solar System—beginning at **Earth** and traveling along collision-safe 3D spline trajectories past **Mercury**, **Venus**, **Mars**, **Jupiter**, **Saturn**, **Uranus**, and **Neptune**.

---

## Architecture & Key Engineering Highlights

### 1. Persistent 3D Solar System (`src/app/experience/engine/`)
- **Central Sun & Lighting (`lighting-manager.ts`)**: Incandescent solar photosphere with animated GLSL convective granulation, limb darkening, additive solar corona halo, and a central `THREE.PointLight` illuminating every planet's day and night hemispheres.
- **Realistic Planetary Rendering (`planet-manager.ts` & `atmosphere-manager.ts`)**:
  - **Earth**: High-resolution continental/ocean day albedo, custom GLSL night-side city lights along the twilight terminator, ocean specular reflections, terrain bump relief, independently rotating alpha cloud layer, and Fresnel Rayleigh blue atmospheric scattering.
  - **Mercury & Mars**: Cratered silicate / iron-oxide terrain with bump relief, Valles Marineris canyon detail, and polar ice caps.
  - **Venus**: Super-rotating golden sulfuric cloud bands, retrograde axial rotation (`177.36°`), and warm atmospheric haze.
  - **Jupiter**: Detailed zonal belts/zones, turbulent eddies, and the Great Red Spot.
  - **Saturn & Uranus**: Custom radial-UV ring geometries displaying the Cassini Division and Encke Gap, complete with a **custom GLSL planet-on-ring shadow projection shader** and accurate axial inclinations (`26.73°` for Saturn, `97.77°` for Uranus).
  - **Neptune**: Deep azure-cobalt methane bands, high-altitude white cirrus streaks, and the Great Dark Spot.
- **Deep Space Environment (`starfield-manager.ts`)**: Celestial Milky Way / nebula dome, 8,800 multi-spectral twinkling stars (O/B/A/F/G/K classes), and interplanetary cosmic dust.
- **Post-Processing (`post-processing-manager.ts`)**: `EffectComposer` with high-threshold `UnrealBloomPass` (so only the Sun and brightest stars bloom while planetary surfaces remain sharp), subtle vignette/film grain, and `ACESFilmicToneMapping`.

### 2. Single-Source-of-Truth Scroll & Camera Choreography (`scroll-director.ts` & `camera-controller.ts`)
- **Single Master ScrollTrigger + Lenis**: One `ScrollTrigger` instance (`scrub: 1.15`) synchronized with Lenis smooth scrolling drives the entire 8-planet journey—preventing competing camera tweens, flickering, or abrupt visibility toggles.
- **3D Orbital Arrangement & Curved Paths**: Planets occupy distinct 3D orbital radii and inclinations around the central Sun `(0, 0, 0)`. Camera movement follows a centripetal `CatmullRomCurve3` with spherical collision-clearance guards around the Sun and every planet.
- **Bidirectional & Direct Navigation**: Smooth forward scrolling, reverse scrolling, keyboard shortcuts (`ArrowLeft` / `ArrowRight`, `PageUp` / `PageDown`, keys `1`–`8`), left-side orbital timeline clicks, and the **Solar Directory** modal all traverse the exact same continuous 3D camera path.

---

## Project Structure

```text
solar-odyssey/
├── angular.json
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── README.md
├── ATTRIBUTIONS.md
├── scripts/
│   ├── download-textures.js
│   └── download-textures.ps1
└── src/
    ├── index.html
    ├── main.ts
    ├── styles.scss
    ├── assets/
    │   ├── audio/deep-space-ambient.wav
    │   └── textures/{sun,earth,mercury,venus,mars,jupiter,saturn,uranus,neptune,environment}/
    └── app/
        ├── app.component.ts
        ├── app.config.ts
        ├── app.routes.ts
        ├── core/
        │   ├── models/
        │   ├── services/
        │   └── utils/orbital-mechanics.util.ts
        ├── data/planets.data.ts
        ├── experience/
        │   ├── components/
        │   │   ├── solar-scene/
        │   │   ├── space-header/
        │   │   ├── planet-navigation/
        │   │   ├── planet-information/
        │   │   ├── exploration-controls/
        │   │   └── loading-screen/
        │   └── engine/
        │       ├── scene-manager.ts
        │       ├── camera-controller.ts
        │       ├── scroll-director.ts
        │       ├── planet-manager.ts
        │       ├── lighting-manager.ts
        │       ├── atmosphere-manager.ts
        │       ├── starfield-manager.ts
        │       ├── texture-manager.ts
        │       └── post-processing-manager.ts
        └── pages/home/
```

---

## Installation & Running Locally

### Prerequisites
- **Node.js** `>= 20.19` or `>= 22.12`
- **npm** `>= 10.x`

### Quick Start
```bash
# 1. Extract the archive and enter the project directory
cd solar-odyssey

# 2. Install dependencies
npm install

# 3. Start the Angular 22 development server
npm start
```
Open `http://localhost:4200/` in a WebGL2-enabled browser.

### Production Build
```bash
npm run build
```

### Optional: Fetch External 2K Photographic Maps
All required textures are bundled in `src/assets/textures/` so the app runs offline immediately. To optionally fetch external 2K photographic maps from Solar System Scope / NASA mirrors:
```bash
npm run textures:download
```
