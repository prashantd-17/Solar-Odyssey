import { Component, inject } from '@angular/core';
import { AudioService } from '../../../core/services/audio.service';
import { ScrollNavigationService } from '../../../core/services/scroll-navigation.service';
import { SolarSystemService } from '../../../core/services/solar-system.service';

@Component({
  selector: 'app-space-header',
  standalone: true,
  templateUrl: './space-header.component.html',
  styleUrl: './space-header.component.scss',
})
export class SpaceHeaderComponent {
  readonly solarSystem = inject(SolarSystemService);
  readonly audioService = inject(AudioService);
  private readonly scrollNav = inject(ScrollNavigationService);

  resetToEarth(): void {
    this.scrollNav.goToPlanet(0);
  }

  toggleExploreMenu(): void {
    this.solarSystem.toggleDirectory();
  }

  async toggleAudio(): Promise<void> {
    await this.audioService.toggleAudio();
  }
}
