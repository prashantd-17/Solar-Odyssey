import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollDirectorState {
  readonly rawProgress: number;
  readonly cameraSplineProgress: number;
  readonly activePlanetIndex: number;
  readonly legProgress: number;
  readonly isTransitioning: boolean;
}

export class ScrollDirector {
  private lenis: Lenis | null = null;
  private masterTrigger: ScrollTrigger | null = null;
  private tickerCallback: ((time: number) => void) | null = null;
  private readonly planetCount: number;
  private readonly onUpdateState: (state: ScrollDirectorState) => void;

  constructor(planetCount: number, onUpdateState: (state: ScrollDirectorState) => void) {
    this.planetCount = planetCount;
    this.onUpdateState = onUpdateState;
  }

  initialize(triggerElement: HTMLElement): void {
    this.destroy();

    // 1. Initialize Lenis smooth scrolling
    this.lenis = new Lenis({
      duration: 1.25,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    });

    this.lenis.on('scroll', () => {
      ScrollTrigger.update();
    });

    this.tickerCallback = (time: number) => {
      this.lenis?.raf(time * 1000);
    };
    gsap.ticker.add(this.tickerCallback);
    gsap.ticker.lagSmoothing(0);

    // 2. Single master GSAP ScrollTrigger — single source of truth for the entire journey
    this.masterTrigger = ScrollTrigger.create({
      trigger: triggerElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.15,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const mapped = this.mapScrollProgress(self.progress);
        this.onUpdateState(mapped);
      },
    });

    // Emit initial state at Earth (progress = 0)
    this.onUpdateState(this.mapScrollProgress(0));
  }

  scrollToPlanet(index: number, immediate = false): void {
    if (!this.masterTrigger) {
      return;
    }
    const clamped = Math.max(0, Math.min(this.planetCount - 1, index));
    const segments = Math.max(1, this.planetCount - 1);
    const targetProgress = clamped / segments;

    const startY = this.masterTrigger.start;
    const endY = this.masterTrigger.end;
    const targetScrollY = startY + (endY - startY) * targetProgress;

    if (this.lenis) {
      this.lenis.scrollTo(targetScrollY, {
        immediate,
        duration: immediate ? 0 : 1.85,
        easing: (t: number) =>
          t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
      });
    } else {
      window.scrollTo({
        top: targetScrollY,
        behavior: immediate ? 'auto' : 'smooth',
      });
    }
  }

  refresh(): void {
    ScrollTrigger.refresh();
  }

  /**
   * Maps global scroll progress [0..1] into:
   * - Dwell plateaus around each planet destination so the visitor can inspect each world
   * - Smooth ease-in-out transit curves between consecutive waypoints
   * - Hysteresis-free active planet index calculation for clean forward & reverse scrolling
   */
  private mapScrollProgress(rawProgress: number): ScrollDirectorState {
    const p = Math.max(0, Math.min(1, rawProgress));
    const segments = Math.max(1, this.planetCount - 1);
    const scaled = p * segments;
    const segmentIndex = Math.min(segments - 1, Math.floor(scaled));
    const localT = scaled - segmentIndex;

    // Dwell zone at start/end of each leg (18% dwell at departure, 64% transit, 18% dwell at arrival)
    const dwellEdge = 0.18;
    let shapedLocal = 0;
    let isTransitioning = false;

    if (localT <= dwellEdge) {
      shapedLocal = 0;
      isTransitioning = false;
    } else if (localT >= 1 - dwellEdge) {
      shapedLocal = 1;
      isTransitioning = false;
    } else {
      const u = (localT - dwellEdge) / (1 - 2 * dwellEdge);
      // Quintic smootherstep for cinema-grade acceleration & deceleration
      shapedLocal = u * u * u * (u * (u * 6 - 15) + 10);
      isTransitioning = true;
    }

    const cameraSplineProgress = (segmentIndex + shapedLocal) / segments;
    const activePlanetIndex = Math.min(
      this.planetCount - 1,
      Math.max(0, Math.round(scaled))
    );

    return {
      rawProgress: p,
      cameraSplineProgress,
      activePlanetIndex,
      legProgress: localT,
      isTransitioning,
    };
  }

  destroy(): void {
    if (this.tickerCallback) {
      gsap.ticker.remove(this.tickerCallback);
      this.tickerCallback = null;
    }
    if (this.masterTrigger) {
      this.masterTrigger.kill();
      this.masterTrigger = null;
    }
    if (this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
  }
}
