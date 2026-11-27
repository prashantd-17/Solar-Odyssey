import * as THREE from 'three';
import { PlanetDefinition } from '../models/planet.model';

export interface EphemerisSnapshot {
  readonly epochLabel: string;
  readonly julianDate: number;
  readonly heliocentricLongitudeDeg: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * J2000 Keplerian mean orbital elements (mean longitude L0 at J2000.0 and daily motion n in deg/day)
 * Used to compute genuine heliocentric ecliptic longitudes for a documented reference epoch,
 * kept strictly separate from the compressed logarithmic 3D visual scale.
 */
const J2000_ELEMENTS: Record<string, { l0: number; dailyMotion: number }> = {
  mercury: { l0: 252.25084, dailyMotion: 4.0923344368 },
  venus: { l0: 181.97973, dailyMotion: 1.6021302244 },
  earth: { l0: 100.46435, dailyMotion: 0.985609101 },
  mars: { l0: 355.45332, dailyMotion: 0.5240207766 },
  jupiter: { l0: 34.40438, dailyMotion: 0.08309121 },
  saturn: { l0: 49.94432, dailyMotion: 0.03345965 },
  uranus: { l0: 313.23218, dailyMotion: 0.01173129 },
  neptune: { l0: 304.88003, dailyMotion: 0.00598103 },
};

export const REFERENCE_EPOCH_ISO = '2026-11-27T00:00:00Z';

export function computeJulianDate(isoDate: string = REFERENCE_EPOCH_ISO): number {
  const ms = Date.parse(isoDate);
  return ms / 86400000 + 2440587.5;
}

export function computeEphemerisForPlanet(
  planetId: string,
  isoDate: string = REFERENCE_EPOCH_ISO
): EphemerisSnapshot {
  const jd = computeJulianDate(isoDate);
  const daysSinceJ2000 = jd - 2451545.0;
  const elem = J2000_ELEMENTS[planetId] ?? { l0: 0, dailyMotion: 0 };
  const rawLon = (elem.l0 + elem.dailyMotion * daysSinceJ2000) % 360;
  const normalizedLon = rawLon < 0 ? rawLon + 360 : rawLon;
  return {
    epochLabel: '27 NOV 2026 · 00:00 UTC (J2000 Keplerian)',
    julianDate: Number(jd.toFixed(2)),
    heliocentricLongitudeDeg: Number(normalizedLon.toFixed(2)),
  };
}

/**
 * Computes the compressed 3D visual world position for a planet on its inclined orbital ring
 * around the central Sun at (0, 0, 0).
 */
export function computePlanetVisualPosition(planet: PlanetDefinition): THREE.Vector3 {
  const angle = planet.visual.initialOrbitalAngleDeg * DEG_TO_RAD;
  const inclination = planet.visual.orbitalInclinationDeg * DEG_TO_RAD;
  const radius = planet.visual.visualOrbitRadius;

  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const y = Math.sin(angle) * Math.sin(inclination) * radius;

  return new THREE.Vector3(x, y, z);
}

/**
 * Generates closed 3D orbital ellipse/circle points around the central Sun at (0, 0, 0)
 * matching each planet's visual orbital radius and inclination.
 */
export function computeOrbitCurvePoints(
  planet: PlanetDefinition,
  segments = 180
): THREE.Vector3[] {
  const inclination = planet.visual.orbitalInclinationDeg * DEG_TO_RAD;
  const radius = planet.visual.visualOrbitRadius;
  const points: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const y = Math.sin(theta) * Math.sin(inclination) * radius;
    points.push(new THREE.Vector3(x, y, z));
  }

  return points;
}

export function formatAngleDeg(rad: number): string {
  const deg = ((rad * RAD_TO_DEG) % 360 + 360) % 360;
  return `${deg.toFixed(1)}°`;
}
