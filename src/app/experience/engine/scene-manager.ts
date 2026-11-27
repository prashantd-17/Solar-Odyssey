import * as THREE from 'three';
import { PlanetDefinition } from '../../core/models/planet.model';
import { AtmosphereManager } from './atmosphere-manager';
import { CameraController } from './camera-controller';
import { LightingManager } from './lighting-manager';
import { PlanetManager } from './planet-manager';
import { PostProcessingManager } from './post-processing-manager';
import { ScrollDirector, ScrollDirectorState } from './scroll-director';
import { StarfieldManager } from './starfield-manager';
import { TextureManager, TextureProgressCallbacks } from './texture-manager';

export interface SceneManagerHooks {
  readonly textureCallbacks: TextureProgressCallbacks;
  readonly onScrollStateChange: (state: ScrollDirectorState) => void;
  readonly onContextLost?: () => void;
  readonly onContextRestored?: () => void;
}

export class SceneManager {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private cameraController: CameraController | null = null;
  private scrollDirector: ScrollDirector | null = null;

  private readonly textureManager = new TextureManager();
  private readonly lightingManager = new LightingManager();
  private readonly atmosphereManager = new AtmosphereManager();
  private readonly starfieldManager = new StarfieldManager();
  private readonly planetManager = new PlanetManager();
  private readonly postProcessing = new PostProcessingManager();

  private rafId: number | null = null;
  private readonly clock = new THREE.Clock();
  private isPaused = false;
  private isDisposed = false;
  private latestState: ScrollDirectorState = {
    rawProgress: 0,
    cameraSplineProgress: 0,
    activePlanetIndex: 0,
    legProgress: 0,
    isTransitioning: false,
  };

  private canvasElement: HTMLCanvasElement | null = null;
  private handleContextLostRef: ((e: Event) => void) | null = null;
  private handleContextRestoredRef: (() => void) | null = null;

  async initialize(
    canvas: HTMLCanvasElement,
    scrollTrack: HTMLElement,
    planets: readonly PlanetDefinition[],
    hooks: SceneManagerHooks
  ): Promise<void> {
    this.canvasElement = canvas;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const isMobile = width < 768;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020409);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.textureManager.setMaxAnisotropy(this.renderer.capabilities.getMaxAnisotropy());

    this.handleContextLostRef = (event: Event) => {
      event.preventDefault();
      this.pause();
      hooks.onContextLost?.();
    };
    this.handleContextRestoredRef = () => {
      this.resume();
      hooks.onContextRestored?.();
    };
    canvas.addEventListener('webglcontextlost', this.handleContextLostRef, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestoredRef, false);

    // 1. Preload all planetary, cloud, ring, solar, and environment textures
    await this.textureManager.preloadAll(planets, hooks.textureCallbacks);
    if (this.isDisposed) return;

    // 2. Initialize lighting, central Sun, deep space starfield, and all 8 planets
    this.lightingManager.initialize(this.scene, this.textureManager);
    this.starfieldManager.initialize(this.scene, this.textureManager, isMobile);
    this.planetManager.buildSolarSystem(
      this.scene,
      planets,
      this.textureManager,
      this.atmosphereManager
    );

    // 3. Initialize central CameraController & spline waypoints
    this.cameraController = new CameraController(width / Math.max(1, height));
    this.cameraController.initializePaths(planets, this.planetManager.getAllNodes());

    // 4. Initialize post-processing pipeline
    this.postProcessing.initialize(
      this.renderer,
      this.scene,
      this.cameraController.camera,
      width,
      height
    );

    // 5. Initialize single master ScrollDirector (Lenis + GSAP ScrollTrigger)
    this.scrollDirector = new ScrollDirector(planets.length, (state) => {
      this.latestState = state;
      hooks.onScrollStateChange(state);
    });
    this.scrollDirector.initialize(scrollTrack);

    // 6. Start single unified requestAnimationFrame render loop
    this.clock.start();
    this.startLoop();
  }

  navigateToPlanet(index: number, immediate = false): void {
    this.scrollDirector?.scrollToPlanet(index, immediate);
  }

  setPointerNormalized(x: number, y: number): void {
    this.cameraController?.setPointerNormalized(x, y);
  }

  setReducedMotion(reduced: boolean): void {
    this.cameraController?.setReducedMotion(reduced);
  }

  resize(): void {
    if (!this.renderer || !this.cameraController) return;
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    const isMobile = width < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.cameraController.resize(width / height);
    this.postProcessing.resize(width, height, dpr);
    this.scrollDirector?.refresh();
  }

  pause(): void {
    this.isPaused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resume(): void {
    if (!this.isPaused || this.isDisposed) return;
    this.isPaused = false;
    this.clock.getDelta();
    this.startLoop();
  }

  private startLoop(): void {
    if (this.rafId !== null) return;

    const tick = () => {
      if (this.isPaused || this.isDisposed) {
        this.rafId = null;
        return;
      }

      const delta = this.clock.getDelta();
      const elapsed = this.clock.elapsedTime;

      this.lightingManager.update(elapsed);
      this.starfieldManager.update(elapsed);
      this.planetManager.update(delta, this.latestState.activePlanetIndex);
      this.cameraController?.update(this.latestState.cameraSplineProgress, delta);
      this.postProcessing.render(elapsed);

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose(): void {
    this.isDisposed = true;
    this.pause();

    if (this.canvasElement && this.handleContextLostRef) {
      this.canvasElement.removeEventListener('webglcontextlost', this.handleContextLostRef);
    }
    if (this.canvasElement && this.handleContextRestoredRef) {
      this.canvasElement.removeEventListener('webglcontextrestored', this.handleContextRestoredRef);
    }

    this.scrollDirector?.destroy();
    this.planetManager.dispose();
    this.atmosphereManager.dispose();
    this.starfieldManager.dispose();
    this.lightingManager.dispose();
    this.postProcessing.dispose();
    this.textureManager.dispose();
    this.renderer?.dispose();
    this.renderer = null;
    this.scene = null;
  }
}
