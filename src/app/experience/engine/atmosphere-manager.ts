import * as THREE from 'three';

export interface AtmosphereOptions {
  readonly radius: number;
  readonly colorHex: string;
  readonly intensity: number;
  readonly sunPosition: THREE.Vector3;
}

export class AtmosphereManager {
  private readonly materials: THREE.ShaderMaterial[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];

  createAtmosphereMesh(options: AtmosphereOptions): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(options.radius, 64, 48);
    const color = new THREE.Color(options.colorHex);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: color },
        uIntensity: { value: options.intensity },
        uSunPosition: { value: options.sunPosition.clone() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormalWorld;
        varying vec3 vWorldPos;
        varying vec3 vViewDir;

        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform vec3 uSunPosition;

        varying vec3 vNormalWorld;
        varying vec3 vWorldPos;
        varying vec3 vViewDir;

        void main() {
          vec3 N = normalize(vNormalWorld);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(uSunPosition - vWorldPos);

          // BackSide shell rim scattering
          float viewRim = clamp(1.0 + dot(N, V), 0.0, 1.0);
          float fresnel = pow(viewRim, 3.2);

          // Strongest scattering on sunlit limb and twilight terminator
          float sunFacing = smoothstep(-0.35, 0.75, dot(-N, L));
          float alpha = fresnel * (0.18 + 0.82 * sunFacing) * uIntensity;

          vec3 scatterColor = mix(uColor * 0.75, uColor * 1.35 + vec3(0.12), sunFacing);
          gl_FragColor = vec4(scatterColor, clamp(alpha, 0.0, 0.92));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
    });

    this.geometries.push(geometry);
    this.materials.push(material);

    return new THREE.Mesh(geometry, material);
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}
