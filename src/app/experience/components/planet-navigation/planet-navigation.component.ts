import { Component, inject } from '@angular/core';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { ScrollNavigationService } from '../../../core/services/scroll-navigation.service';
import { SolarSystemService } from '../../../core/services/solar-system.service';

@Component({
  selector: 'app-planet-navigation',
  standalone: true,
  templateUrl: './planet-navigation.component.html',
  styleUrl: './planet-navigation.component.scss',
})
export class PlanetNavigationComponent {
  private readonly planetData = inject(PlanetDataService);
  private readonly scrollNav = inject(ScrollNavigationService);
  readonly solarSystem = inject(SolarSystemService);

  readonly planets = this.planetData.getAllPlanets();

  selectPlanet(index: number): void {
    this.scrollNav.goToPlanet(index);
  }
}
