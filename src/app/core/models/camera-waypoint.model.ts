export type Vector3Tuple = readonly [number, number, number];

export interface CameraWaypoint {
  readonly planetId: string;
  /** Offset from the planet's 3D world center where the camera settles */
  readonly cameraOffset: Vector3Tuple;
  /** Offset from the planet's 3D world center where the camera looks */
  readonly lookAtOffset: Vector3Tuple;
  /** Intermediate world-space control points traversed when arriving from the previous planet */
  readonly approachControlPoints: readonly Vector3Tuple[];
  /** Field of view in degrees at this destination */
  readonly fov: number;
}
