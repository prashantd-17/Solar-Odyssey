import { Component, inject } from '@angular/core';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { ScrollNavigationService } from '../../../core/services/scroll-navigation.service';
import { SolarSystemService } from '../../../core/services/solar-system.service';

@Component({
  selector: 'app-exploration-controls',
  standalone: true,
  templateUrl: './exploration-controls.component.html',
  styleUrl: './exploration-controls.component.scss',
})
export class ExplorationControlsComponent {
  private readonly planetData = inject(PlanetDataService);
  private readonly scrollNav = inject(ScrollNavigationService);
  readonly solarSystem = inject(SolarSystemService);

  readonly planets = this.planetData.getAllPlanets();

  goPrevious(): void {
    this.scrollNav.previousPlanet();
  }

  goNext(): void {
    this.scrollNav.nextPlanet();
  }

  selectPlanet(index: number): void {
    this.scrollNav.goToPlanet(index);
  }

  closeDirectory(): void {
    this.solarSystem.setDirectoryOpen(false);
  }
}
