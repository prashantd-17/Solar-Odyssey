import { Component, inject, signal } from '@angular/core';
import { SolarSystemService } from '../../../core/services/solar-system.service';

@Component({
  selector: 'app-planet-information',
  standalone: true,
  templateUrl: './planet-information.component.html',
  styleUrl: './planet-information.component.scss',
})
export class PlanetInformationComponent {
  readonly solarSystem = inject(SolarSystemService);
  readonly collapsed = signal<boolean>(false);

  toggleCollapsed(): void {
    this.collapsed.update((v) => !v);
  }
}
