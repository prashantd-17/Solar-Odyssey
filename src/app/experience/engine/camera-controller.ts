import * as THREE from 'three';
import { PlanetDefinition } from '../../core/models/planet.model';
import { PlanetSceneNode } from './planet-manager';

interface CelestialCollider {
  readonly center: THREE.Vector3;
  readonly safeRadius: number;
}

export class CameraController {
  readonly camera: THREE.PerspectiveCamera;

  private positionSpline: THREE.CatmullRomCurve3 | null = null;
  private lookAtSpline: THREE.CatmullRomCurve3 | null = null;
  private planetFovs: number[] = [];
  private colliders: CelestialCollider[] = [];

  private readonly currentPos = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();
  private readonly desiredPos = new THREE.Vector3();
  private readonly desiredLookAt = new THREE.Vector3();

  private pointerNdcX = 0;
  private pointerNdcY = 0;
  private smoothedPointerX = 0;
  private smoothedPointerY = 0;
  private reducedMotion = false;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.25, 2200);
  }

  initializePaths(
    planets: readonly PlanetDefinition[],
    nodes: readonly PlanetSceneNode[]
  ): void {
    // Register spherical collision envelopes for the central Sun + all 8 planets
    this.colliders = [
      { center: new THREE.Vector3(0, 0, 0), safeRadius: 25.0 },
      ...nodes.map((node) => ({
        center: node.worldPosition.clone(),
        safeRadius: node.definition.visual.visualRadius * 1.72,
      })),
    ];

    const rawPosPoints: THREE.Vector3[] = [];
    const rawLookPoints: THREE.Vector3[] = [];
    this.planetFovs = planets.map((p) => p.waypoint.fov);

    for (let i = 0; i < planets.length; i++) {
      const planet = planets[i];
      const node = nodes[i];
      const pPos = node.worldPosition;

      const settleCamPos = new THREE.Vector3(
        pPos.x + planet.waypoint.cameraOffset[0],
        pPos.y + planet.waypoint.cameraOffset[1],
        pPos.z + planet.waypoint.cameraOffset[2]
      );
      const settleLookPos = new THREE.Vector3(
        pPos.x + planet.waypoint.lookAtOffset[0],
        pPos.y + planet.waypoint.lookAtOffset[1],
        pPos.z + planet.waypoint.lookAtOffset[2]
      );

      if (i > 0) {
        const prevSettleCam = rawPosPoints[rawPosPoints.length - 1];
        const prevSettleLook = rawLookPoints[rawLookPoints.length - 1];
        const transitPoints = planet.waypoint.approachControlPoints.map((pt) =>
          this.enforceClearance(new THREE.Vector3(pt[0], pt[1], pt[2]))
        );

        const count = transitPoints.length;
        for (let k = 0; k < count; k++) {
          const frac = (k + 1) / (count + 1);
          rawPosPoints.push(transitPoints[k]);
          rawLookPoints.push(prevSettleLook.clone().lerp(settleLookPos, frac));
        }

        // Add subtle pre-arrival approach anchor so arrival velocity decelerates smoothly
        const preArrivalCam = settleCamPos
          .clone()
          .lerp(transitPoints[transitPoints.length - 1] ?? prevSettleCam, 0.14);
        rawPosPoints.push(this.enforceClearance(preArrivalCam));
        rawLookPoints.push(settleLookPos.clone());
      }

      rawPosPoints.push(this.enforceClearance(settleCamPos));
      rawLookPoints.push(settleLookPos);
    }

    this.positionSpline = new THREE.CatmullRomCurve3(rawPosPoints, false, 'centripetal', 0.45);
    this.lookAtSpline = new THREE.CatmullRomCurve3(rawLookPoints, false, 'centripetal', 0.45);

    // Initialize camera directly at Earth's starting viewpoint
    const startPos = this.positionSpline.getPointAt(0);
    const startLook = this.lookAtSpline.getPointAt(0);
    this.currentPos.copy(startPos);
    this.currentLookAt.copy(startLook);
    this.camera.position.copy(startPos);
    this.camera.lookAt(startLook);
  }

  setPointerNormalized(x: number, y: number): void {
    this.pointerNdcX = THREE.MathUtils.clamp(x, -1, 1);
    this.pointerNdcY = THREE.MathUtils.clamp(y, -1, 1);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(cameraPathProgress: number, deltaSeconds: number): void {
    if (!this.positionSpline || !this.lookAtSpline) {
      return;
    }

    const u = THREE.MathUtils.clamp(cameraPathProgress, 0, 1);
    this.positionSpline.getPointAt(u, this.desiredPos);
    this.lookAtSpline.getPointAt(u, this.desiredLookAt);

    // Enforce planetary & solar clearance on evaluated spline point
    this.enforceClearance(this.desiredPos);

    const dt = Math.min(deltaSeconds, 0.05);
    const damping = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 9.5);

    this.currentPos.lerp(this.desiredPos, damping);
    this.currentLookAt.lerp(this.desiredLookAt, damping);

    // Subtle pointer parallax micro-offset
    const targetPx = this.reducedMotion ? 0 : this.pointerNdcX;
    const targetPy = this.reducedMotion ? 0 : this.pointerNdcY;
    this.smoothedPointerX += (targetPx - this.smoothedPointerX) * damping;
    this.smoothedPointerY += (targetPy - this.smoothedPointerY) * damping;

    const forward = this.currentLookAt.clone().sub(this.currentPos).normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    const finalPos = this.currentPos
      .clone()
      .addScaledVector(right, this.smoothedPointerX * 0.65)
      .addScaledVector(up, this.smoothedPointerY * 0.42);

    this.enforceClearance(finalPos);

    this.camera.position.copy(finalPos);
    this.camera.lookAt(this.currentLookAt);

    // Smoothly interpolate FOV across planetary destinations
    if (this.planetFovs.length > 1) {
      const scaled = u * (this.planetFovs.length - 1);
      const idx0 = Math.floor(scaled);
      const idx1 = Math.min(this.planetFovs.length - 1, idx0 + 1);
      const frac = scaled - idx0;
      const targetFov = THREE.MathUtils.lerp(this.planetFovs[idx0], this.planetFovs[idx1], frac);
      if (Math.abs(this.camera.fov - targetFov) > 0.01) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, damping);
        this.camera.updateProjectionMatrix();
      }
    }
  }

  private enforceClearance(point: THREE.Vector3): THREE.Vector3 {
    for (const c of this.colliders) {
      const offset = point.clone().sub(c.center);
      const dist = offset.length();
      if (dist < c.safeRadius) {
        if (dist < 0.0001) {
          point.set(c.center.x, c.center.y + c.safeRadius, c.center.z);
        } else {
          offset.normalize().multiplyScalar(c.safeRadius);
          point.copy(c.center).add(offset);
        }
      }
    }
    return point;
  }
}
