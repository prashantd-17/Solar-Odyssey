import { CameraWaypoint } from './camera-waypoint.model';

export type PlanetId =
  | 'earth'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export interface PlanetTelemetry {
  readonly planetType: string;
  readonly distanceFromSunAu: string;
  readonly distanceFromSunKm: string;
  readonly diameterKm: string;
  readonly rotationPeriod: string;
  readonly orbitalPeriod: string;
  readonly meanTemperature: string;
  readonly confirmedMoons: string;
  readonly axialTiltDeg: number;
  readonly surfaceGravity: string;
}

export interface PlanetTextureSet {
  readonly albedo: string;
  readonly bump?: string;
  readonly specular?: string;
  readonly clouds?: string;
  readonly night?: string;
  readonly ring?: string;
}

export interface PlanetVisualConfig {
  readonly visualRadius: number;
  readonly visualOrbitRadius: number;
  readonly orbitalInclinationDeg: number;
  readonly initialOrbitalAngleDeg: number;
  readonly rotationSpeedRadPerSec: number;
  readonly retrograde: boolean;
  readonly axialTiltDeg: number;
  readonly bumpScale: number;
  readonly shininess: number;
  readonly accentHex: string;
  readonly atmosphereColor?: string;
  readonly atmosphereIntensity?: number;
  readonly hasRings?: boolean;
  readonly ringInnerRadius?: number;
  readonly ringOuterRadius?: number;
  readonly hasClouds?: boolean;
  readonly cloudRotationMultiplier?: number;
  readonly hasNightLights?: boolean;
}

export interface PlanetDefinition {
  readonly id: PlanetId;
  readonly index: number;
  readonly code: string;
  readonly name: string;
  readonly subtitle: string;
  readonly category: string;
  readonly editorialHeadline: readonly [string, string];
  readonly description: string;
  readonly keyFact: string;
  readonly telemetry: PlanetTelemetry;
  readonly textures: PlanetTextureSet;
  readonly visual: PlanetVisualConfig;
  readonly waypoint: CameraWaypoint;
}
