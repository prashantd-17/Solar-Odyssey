import * as THREE from 'three';
import { ENVIRONMENT_TEXTURES } from '../../data/planets.data';
import { TextureManager } from './texture-manager';

export class LightingManager {
  readonly sunPosition = new THREE.Vector3(0, 0, 0);
  private readonly sunGroup = new THREE.Group();
  private sunMaterial: THREE.ShaderMaterial | null = null;
  private coronaMaterial: THREE.ShaderMaterial | null = null;
  private sunMesh: THREE.Mesh | null = null;
  private coronaMesh: THREE.Mesh | null = null;
  private primaryLight: THREE.PointLight | null = null;
  private fillLight: THREE.HemisphereLight | null = null;

  initialize(scene: THREE.Scene, textureManager: TextureManager): void {
    const sunTex = textureManager.getTexture(ENVIRONMENT_TEXTURES.sunAlbedo);

    // 1. Primary solar point light illuminating all planets in 3D space
    this.primaryLight = new THREE.PointLight(0xfff4e0, 4.2, 1200, 0.06);
    this.primaryLight.position.copy(this.sunPosition);
    scene.add(this.primaryLight);

    // Subtle galactic starlight fill so night hemispheres retain crisp contour without flattening shadows
    this.fillLight = new THREE.HemisphereLight(0x3a5485, 0x0c101c, 0.22);
    scene.add(this.fillLight);

    // 2. Incandescent Sun sphere with animated convective plasma shader & limb darkening
    const sunGeo = new THREE.SphereGeometry(13.5, 64, 48);
    this.sunMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSunMap: { value: sunTex ?? null },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;

        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uSunMap;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;

        void main() {
          vec2 flow1 = vec2(uTime * 0.008, sin(vUv.y * 12.0 + uTime * 0.25) * 0.004);
          vec2 flow2 = vec2(-uTime * 0.005, cos(vUv.x * 16.0 - uTime * 0.2) * 0.004);
          vec3 texA = texture2D(uSunMap, vUv + flow1).rgb;
          vec3 texB = texture2D(uSunMap, vUv * 1.5 + flow2).rgb;
          vec3 plasma = mix(texA, texB, 0.35);

          float ndotv = clamp(dot(normalize(vNormalWorld), normalize(vViewDir)), 0.0, 1.0);
          float limb = pow(ndotv, 0.45);
          vec3 coreBoost = vec3(1.35, 1.12, 0.85) * pow(ndotv, 1.8) * 0.45;
          vec3 rimTint = vec3(1.0, 0.42, 0.08) * (1.0 - limb) * 0.55;

          vec3 color = plasma * (0.75 + 0.65 * limb) + coreBoost + rimTint;
          gl_FragColor = vec4(color * 1.35, 1.0);
        }
      `,
    });

    this.sunMesh = new THREE.Mesh(sunGeo, this.sunMaterial);
    this.sunGroup.add(this.sunMesh);

    // 3. Outer additive GLSL solar corona halo
    const coronaGeo = new THREE.SphereGeometry(22.5, 48, 32);
    this.coronaMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vec3 viewDir = normalize(vViewPosition);
          float fresnel = clamp(dot(vNormal, viewDir), 0.0, 1.0);
          float glow = pow(fresnel, 3.4) * (0.92 + 0.08 * sin(uTime * 1.4));
          vec3 col = mix(vec3(1.0, 0.48, 0.12), vec3(1.0, 0.88, 0.62), fresnel);
          gl_FragColor = vec4(col * glow * 1.15, glow);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    this.coronaMesh = new THREE.Mesh(coronaGeo, this.coronaMaterial);
    this.sunGroup.add(this.coronaMesh);

    this.sunGroup.position.copy(this.sunPosition);
    scene.add(this.sunGroup);
  }

  update(elapsedSeconds: number): void {
    if (this.sunMaterial) {
      this.sunMaterial.uniforms['uTime'].value = elapsedSeconds;
    }
    if (this.coronaMaterial) {
      this.coronaMaterial.uniforms['uTime'].value = elapsedSeconds;
    }
    if (this.sunMesh) {
      this.sunMesh.rotation.y = elapsedSeconds * 0.015;
    }
  }

  dispose(): void {
    this.sunMesh?.geometry.dispose();
    this.sunMaterial?.dispose();
    this.coronaMesh?.geometry.dispose();
    this.coronaMaterial?.dispose();
  }
}
