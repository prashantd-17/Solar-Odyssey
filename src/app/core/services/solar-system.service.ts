import { Injectable, computed, inject, signal } from '@angular/core';
import { PlanetDataService } from './planet-data.service';

@Injectable({
  providedIn: 'root',
})
export class SolarSystemService {
  private readonly planetData = inject(PlanetDataService);

  private readonly activeIndexSignal = signal<number>(0);
  private readonly journeyProgressSignal = signal<number>(0);
  private readonly legProgressSignal = signal<number>(0);
  private readonly isTransitioningSignal = signal<boolean>(false);
  private readonly isDirectoryOpenSignal = signal<boolean>(false);
  private readonly reducedMotionSignal = signal<boolean>(this.detectReducedMotion());

  readonly activePlanetIndex = this.activeIndexSignal.asReadonly();
  readonly journeyProgress = this.journeyProgressSignal.asReadonly();
  readonly legProgress = this.legProgressSignal.asReadonly();
  readonly isTransitioning = this.isTransitioningSignal.asReadonly();
  readonly isDirectoryOpen = this.isDirectoryOpenSignal.asReadonly();
  readonly prefersReducedMotion = this.reducedMotionSignal.asReadonly();

  readonly activePlanet = computed(() =>
    this.planetData.getPlanetByIndex(this.activeIndexSignal())
  );

  readonly activeEphemeris = computed(() =>
    this.planetData.getEphemeris(this.activePlanet().id)
  );

  readonly totalPlanets = this.planetData.getPlanetCount();

  setScrollMetrics(
    journeyProgress: number,
    activeIndex: number,
    legProgress: number,
    isTransitioning: boolean
  ): void {
    this.journeyProgressSignal.set(journeyProgress);
    if (this.activeIndexSignal() !== activeIndex) {
      this.activeIndexSignal.set(activeIndex);
    }
    this.legProgressSignal.set(legProgress);
    this.isTransitioningSignal.set(isTransitioning);
  }

  setDirectoryOpen(open: boolean): void {
    this.isDirectoryOpenSignal.set(open);
  }

  toggleDirectory(): void {
    this.isDirectoryOpenSignal.update((v) => !v);
  }

  refreshReducedMotionPreference(): void {
    this.reducedMotionSignal.set(this.detectReducedMotion());
  }

  private detectReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
}
