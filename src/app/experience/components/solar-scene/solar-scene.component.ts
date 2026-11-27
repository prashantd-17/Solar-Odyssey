import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AssetLoaderService } from '../../../core/services/asset-loader.service';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { ScrollNavigationService } from '../../../core/services/scroll-navigation.service';
import { SolarSystemService } from '../../../core/services/solar-system.service';
import { SceneManager } from '../../engine/scene-manager';

@Component({
  selector: 'app-solar-scene',
  standalone: true,
  templateUrl: './solar-scene.component.html',
  styleUrl: './solar-scene.component.scss',
})
export class SolarSceneComponent implements AfterViewInit, OnDestroy {
  @ViewChild('webglCanvas', { static: true })
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

  @ViewChild('scrollTrack', { static: true })
  private readonly scrollTrackRef!: ElementRef<HTMLElement>;

  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly planetData = inject(PlanetDataService);
  private readonly assetLoader = inject(AssetLoaderService);
  private readonly solarSystem = inject(SolarSystemService);
  private readonly scrollNav = inject(ScrollNavigationService);

  private sceneManager: SceneManager | null = null;
  private lastRetryCount = 0;

  readonly planets = this.planetData.getAllPlanets();
  readonly contextLost = signal<boolean>(false);

  private readonly onResizeBound = () => this.handleResize();
  private readonly onPointerMoveBound = (e: PointerEvent) => this.handlePointerMove(e);
  private readonly onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
  private readonly onVisibilityChangeBound = () => this.handleVisibilityChange();

  constructor() {
    effect(() => {
      const attempt = this.assetLoader.retryAttempt();
      if (attempt > this.lastRetryCount) {
        this.lastRetryCount = attempt;
        void this.bootScene();
      }
    });

    effect(() => {
      const reduced = this.solarSystem.prefersReducedMotion();
      this.sceneManager?.setReducedMotion(reduced);
    });
  }

  ngAfterViewInit(): void {
    this.scrollNav.navigateToIndex$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((index) => {
        this.sceneManager?.navigateToPlanet(index, this.solarSystem.prefersReducedMotion());
      });

    window.addEventListener('resize', this.onResizeBound, { passive: true });
    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('keydown', this.onKeyDownBound);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);

    void this.bootScene();
  }

  private async bootScene(): Promise<void> {
    if (this.sceneManager) {
      this.sceneManager.dispose();
      this.sceneManager = null;
    }

    const canvas = this.canvasRef.nativeElement;
    const track = this.scrollTrackRef.nativeElement;
    const manager = new SceneManager();
    this.sceneManager = manager;
    manager.setReducedMotion(this.solarSystem.prefersReducedMotion());

    try {
      await this.ngZone.runOutsideAngular(async () => {
        await manager.initialize(canvas, track, this.planets, {
          textureCallbacks: {
            onStart: (total) => {
              this.ngZone.run(() => this.assetLoader.startLoading(total));
            },
            onProgress: (loaded, total, url) => {
              this.ngZone.run(() => this.assetLoader.updateAssetProgress(loaded, total, url));
            },
            onError: (url) => {
              this.ngZone.run(() => this.assetLoader.recordAssetFailure(url));
            },
          },
          onScrollStateChange: (state) => {
            this.ngZone.run(() => {
              this.solarSystem.setScrollMetrics(
                state.rawProgress,
                state.activePlanetIndex,
                state.legProgress,
                state.isTransitioning
              );
            });
          },
          onContextLost: () => {
            this.ngZone.run(() => this.contextLost.set(true));
          },
          onContextRestored: () => {
            this.ngZone.run(() => this.contextLost.set(false));
          },
        });
      });

      this.assetLoader.completeLoading();
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Unable to initialize WebGL 3D solar system context.';
      this.assetLoader.failWithError(msg);
    }
  }

  private handleResize(): void {
    this.solarSystem.refreshReducedMotionPreference();
    this.sceneManager?.resize();
  }

  private handlePointerMove(event: PointerEvent): void {
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    this.sceneManager?.setPointerNormalized(nx, ny);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.assetLoader.isReady()) return;

    if (event.key === 'Escape' && this.solarSystem.isDirectoryOpen()) {
      event.preventDefault();
      this.solarSystem.setDirectoryOpen(false);
      return;
    }

    if (this.solarSystem.isDirectoryOpen()) return;

    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault();
      this.scrollNav.nextPlanet();
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      this.scrollNav.previousPlanet();
    } else if (/^[1-8]$/.test(event.key)) {
      event.preventDefault();
      this.scrollNav.goToPlanet(Number(event.key) - 1);
    }
  }

  private handleVisibilityChange(): void {
    if (document.hidden) {
      this.sceneManager?.pause();
    } else {
      this.sceneManager?.resume();
    }
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);
    this.sceneManager?.dispose();
    this.sceneManager = null;
  }
}
