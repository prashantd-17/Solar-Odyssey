import { Component, inject } from '@angular/core';
import { SolarSystemService } from '../../core/services/solar-system.service';
import { ExplorationControlsComponent } from '../../experience/components/exploration-controls/exploration-controls.component';
import { LoadingScreenComponent } from '../../experience/components/loading-screen/loading-screen.component';
import { PlanetInformationComponent } from '../../experience/components/planet-information/planet-information.component';
import { PlanetNavigationComponent } from '../../experience/components/planet-navigation/planet-navigation.component';
import { SolarSceneComponent } from '../../experience/components/solar-scene/solar-scene.component';
import { SpaceHeaderComponent } from '../../experience/components/space-header/space-header.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    SolarSceneComponent,
    SpaceHeaderComponent,
    PlanetNavigationComponent,
    PlanetInformationComponent,
    ExplorationControlsComponent,
    LoadingScreenComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  readonly solarSystem = inject(SolarSystemService);
}
