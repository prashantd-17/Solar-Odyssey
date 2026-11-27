# Asset Attribution, Scientific Sources & Licensing — SOLAR ODYSSEY

## 1. Bundled Planetary & Environment Textures
All default planetary surface maps, bump/elevation maps, specular masks, cloud layers, night-side city lights, planetary ring maps, and deep-space nebula textures included in `src/assets/textures/` are custom-synthesized equirectangular maps generated specifically for **SOLAR ODYSSEY** and released under the **MIT License** for unrestricted local and production use without external runtime dependencies.

## 2. Optional Photographic Texture Sources (`scripts/download-textures.*`)
When running `npm run textures:download`, optional 2K photographic equirectangular maps are fetched from:
- **Solar System Scope Texture Collection** (`https://www.solarsystemscope.com/textures/`), based on **NASA / JPL** elevation and imagery data, licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**.
- **NASA Visible Earth & NASA 3D Resources** (`https://visibleearth.nasa.gov/`, `https://science.nasa.gov/3d-resources/`), public domain imagery courtesy of NASA/JPL-Caltech.

## 3. Astronomical Telemetry & Orbital Mechanics Data
- Planetary physical parameters (equatorial diameter, mean orbital distance in AU and km, sidereal rotation period, orbital period, mean temperature, axial obliquity, surface gravity, and confirmed moon counts) are sourced from **NASA JPL Planetary Fact Sheets** (`https://nssdc.gsfc.nasa.gov/planetary/factsheet/`).
- J2000.0 Keplerian mean orbital elements used in `src/app/core/utils/orbital-mechanics.util.ts` follow **JPL Approximate Positions of the Planets** (`Standish / JPL Solar System Dynamics`).

## 4. Open-Source Software Libraries
- **Angular 22** — MIT License
- **Three.js** — MIT License
- **GSAP & ScrollTrigger** — Standard GSAP No-Charge License (`https://gsap.com/standard-license/`)
- **Lenis** — MIT License
