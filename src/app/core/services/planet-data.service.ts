import { Injectable } from '@angular/core';
import { PLANETS_DATA } from '../../data/planets.data';
import { PlanetDefinition, PlanetId } from '../models/planet.model';
import {
  computeEphemerisForPlanet,
  EphemerisSnapshot,
  REFERENCE_EPOCH_ISO,
} from '../utils/orbital-mechanics.util';

@Injectable({
  providedIn: 'root',
})
export class PlanetDataService {
  private readonly planets: readonly PlanetDefinition[] = PLANETS_DATA;

  getAllPlanets(): readonly PlanetDefinition[] {
    return this.planets;
  }

  getPlanetByIndex(index: number): PlanetDefinition {
    const clamped = Math.max(0, Math.min(this.planets.length - 1, index));
    return this.planets[clamped];
  }

  getPlanetById(id: PlanetId): PlanetDefinition {
    const found = this.planets.find((p) => p.id === id);
    return found ?? this.planets[0];
  }

  getPlanetCount(): number {
    return this.planets.length;
  }

  getEphemeris(planetId: PlanetId): EphemerisSnapshot {
    return computeEphemerisForPlanet(planetId, REFERENCE_EPOCH_ISO);
  }
}
