import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';
import { SolarSystemService } from './solar-system.service';

@Injectable({
  providedIn: 'root',
})
export class ScrollNavigationService {
  private readonly solarSystem = inject(SolarSystemService);
  private readonly navigateSubject = new Subject<number>();

  readonly navigateToIndex$ = this.navigateSubject.asObservable();

  goToPlanet(index: number): void {
    const clamped = Math.max(0, Math.min(this.solarSystem.totalPlanets - 1, index));
    this.solarSystem.setDirectoryOpen(false);
    this.navigateSubject.next(clamped);
  }

  nextPlanet(): void {
    const next = Math.min(
      this.solarSystem.totalPlanets - 1,
      this.solarSystem.activePlanetIndex() + 1
    );
    this.goToPlanet(next);
  }

  previousPlanet(): void {
    const prev = Math.max(0, this.solarSystem.activePlanetIndex() - 1);
    this.goToPlanet(prev);
  }
}
