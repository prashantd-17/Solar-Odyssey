import * as THREE from 'three';
import { PlanetDefinition, PlanetId } from '../../core/models/planet.model';
import {
  computeOrbitCurvePoints,
  computePlanetVisualPosition,
} from '../../core/utils/orbital-mechanics.util';
import { AtmosphereManager } from './atmosphere-manager';
import { TextureManager } from './texture-manager';

export interface PlanetSceneNode {
  readonly definition: PlanetDefinition;
  readonly rootGroup: THREE.Group;
  readonly tiltGroup: THREE.Group;
  readonly surfaceMesh: THREE.Mesh;
  readonly cloudMesh?: THREE.Mesh;
  readonly ringMesh?: THREE.Mesh;
  readonly orbitLine: THREE.Line;
  readonly markerMesh: THREE.Mesh;
  readonly worldPosition: THREE.Vector3;
}

export class PlanetManager {
  private readonly nodes = new Map<PlanetId, PlanetSceneNode>();
  private readonly orderedNodes: PlanetSceneNode[] = [];
  private readonly sunPosition = new THREE.Vector3(0, 0, 0);

  buildSolarSystem(
    scene: THREE.Scene,
    planets: readonly PlanetDefinition[],
    textureManager: TextureManager,
    atmosphereManager: AtmosphereManager
  ): void {
    for (const def of planets) {
      const worldPosition = computePlanetVisualPosition(def);
      const rootGroup = new THREE.Group();
      rootGroup.position.copy(worldPosition);

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = THREE.MathUtils.degToRad(def.visual.axialTiltDeg);
      rootGroup.add(tiltGroup);

      // 1. Primary planetary sphere
      const sphereGeo = new THREE.SphereGeometry(def.visual.visualRadius, 72, 54);
      const surfaceMat = this.createPlanetMaterial(def, textureManager);
      const surfaceMesh = new THREE.Mesh(sphereGeo, surfaceMat);
      tiltGroup.add(surfaceMesh);

      // 2. Earth independent cloud deck
      let cloudMesh: THREE.Mesh | undefined;
      if (def.visual.hasClouds && def.textures.clouds) {
        const cloudTex = textureManager.getTexture(def.textures.clouds);
        const cloudGeo = new THREE.SphereGeometry(def.visual.visualRadius * 1.014, 64, 48);
        const cloudMat = new THREE.MeshPhongMaterial({
          map: cloudTex ?? null,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          shininess: 4,
        });
        cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
        tiltGroup.add(cloudMesh);
      }

      // 3. Atmospheric Fresnel scattering halo
      if (def.visual.atmosphereColor && def.visual.atmosphereIntensity) {
        const atmoMesh = atmosphereManager.createAtmosphereMesh({
          radius: def.visual.visualRadius * 1.046,
          colorHex: def.visual.atmosphereColor,
          intensity: def.visual.atmosphereIntensity,
          sunPosition: this.sunPosition,
        });
        rootGroup.add(atmoMesh);
      }

      // 4. Planetary rings (Saturn & Uranus) with radial UVs & planet shadow projection
      let ringMesh: THREE.Mesh | undefined;
      if (
        def.visual.hasRings &&
        def.visual.ringInnerRadius &&
        def.visual.ringOuterRadius &&
        def.textures.ring
      ) {
        ringMesh = this.createRingMesh(
          def.visual.visualRadius,
          def.visual.ringInnerRadius,
          def.visual.ringOuterRadius,
          textureManager.getTexture(def.textures.ring)
        );
        tiltGroup.add(ringMesh);
      }

      // 5. Subtle 3D orbital path ring around the central Sun
      const orbitPoints = computeOrbitCurvePoints(def, 200);
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
      const orbitMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(def.visual.accentHex),
        transparent: true,
        opacity: 0.16,
      });
      const orbitLine = new THREE.Line(orbitGeo, orbitMat);
      scene.add(orbitLine);

      // 6. Subtle orbital position beacon node just beneath the planet
      const markerGeo = new THREE.RingGeometry(
        def.visual.visualRadius * 1.25,
        def.visual.visualRadius * 1.33,
        48
      );
      markerGeo.rotateX(-Math.PI / 2);
      const markerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.visual.accentHex),
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const markerMesh = new THREE.Mesh(markerGeo, markerMat);
      markerMesh.position.y = -def.visual.visualRadius * 1.15;
      rootGroup.add(markerMesh);

      scene.add(rootGroup);

      const node: PlanetSceneNode = {
        definition: def,
        rootGroup,
        tiltGroup,
        surfaceMesh,
        cloudMesh,
        ringMesh,
        orbitLine,
        markerMesh,
        worldPosition,
      };
      this.nodes.set(def.id, node);
      this.orderedNodes.push(node);
    }
  }

  getNodeById(id: PlanetId): PlanetSceneNode | undefined {
    return this.nodes.get(id);
  }

  getAllNodes(): readonly PlanetSceneNode[] {
    return this.orderedNodes;
  }

  update(deltaSeconds: number, activePlanetIndex: number): void {
    const dt = Math.min(deltaSeconds, 0.05);

    for (let i = 0; i < this.orderedNodes.length; i++) {
      const node = this.orderedNodes[i];
      const dir = node.definition.visual.retrograde ? -1 : 1;
      const speed = node.definition.visual.rotationSpeedRadPerSec * dir;

      node.surfaceMesh.rotation.y += speed * dt;

      if (node.cloudMesh) {
        const mult = node.definition.visual.cloudRotationMultiplier ?? 1.35;
        node.cloudMesh.rotation.y += speed * mult * dt;
      }

      const isActive = i === activePlanetIndex;
      const orbitMat = node.orbitLine.material as THREE.LineBasicMaterial;
      const targetOrbitOpacity = isActive ? 0.36 : 0.13;
      orbitMat.opacity += (targetOrbitOpacity - orbitMat.opacity) * Math.min(1, dt * 6);

      const markerMat = node.markerMesh.material as THREE.MeshBasicMaterial;
      const targetMarkerOpacity = isActive ? 0.28 : 0.08;
      markerMat.opacity += (targetMarkerOpacity - markerMat.opacity) * Math.min(1, dt * 6);
    }
  }

  private createPlanetMaterial(
    def: PlanetDefinition,
    textureManager: TextureManager
  ): THREE.Material {
    const albedo = textureManager.getTexture(def.textures.albedo);
    const bump = def.textures.bump ? textureManager.getTexture(def.textures.bump) : undefined;
    const specular = def.textures.specular
      ? textureManager.getTexture(def.textures.specular)
      : undefined;
    const night = def.textures.night ? textureManager.getTexture(def.textures.night) : undefined;

    const material = new THREE.MeshPhongMaterial({
      map: albedo ?? null,
      bumpMap: bump ?? null,
      bumpScale: def.visual.bumpScale,
      specularMap: specular ?? null,
      specular: new THREE.Color(specular ? 0x6b8cae : 0x11151c),
      shininess: def.visual.shininess,
    });

    // For Earth, inject custom night-side city lights into the Phong fragment shader
    if (def.visual.hasNightLights && night) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms['uNightMap'] = { value: night };
        shader.uniforms['uSunPos'] = { value: this.sunPosition };

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
             varying vec3 vPlanetWorldPos;
             varying vec3 vPlanetWorldNormal;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             vec4 customWorldPos = modelMatrix * vec4(transformed, 1.0);
             vPlanetWorldPos = customWorldPos.xyz;
             vPlanetWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
             uniform sampler2D uNightMap;
             uniform vec3 uSunPos;
             varying vec3 vPlanetWorldPos;
             varying vec3 vPlanetWorldNormal;`
          )
          .replace(
            '#include <dithering_fragment>',
            `vec3 sunDir = normalize(uSunPos - vPlanetWorldPos);
             float ndotl = dot(normalize(vPlanetWorldNormal), sunDir);
             float nightFactor = smoothstep(0.16, -0.22, ndotl);
             vec3 cityLights = texture2D(uNightMap, vMapUv).rgb * nightFactor * 1.45;
             gl_FragColor.rgb += cityLights;
             #include <dithering_fragment>`
          );
      };
      material.customProgramCacheKey = () => 'earth-day-night-shader';
    }

    return material;
  }

  private createRingMesh(
    planetRadius: number,
    innerRadius: number,
    outerRadius: number,
    ringTexture: THREE.Texture | undefined
  ): THREE.Mesh {
    const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 128, 4);
    geometry.rotateX(-Math.PI / 2);

    // Map U radially from innerRadius (0.0) to outerRadius (1.0)
    const pos = geometry.attributes['position'];
    const uv = geometry.attributes['uv'];
    const v3 = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const radialDist = Math.sqrt(v3.x * v3.x + v3.z * v3.z);
      const u = THREE.MathUtils.clamp(
        (radialDist - innerRadius) / (outerRadius - innerRadius),
        0,
        1
      );
      const v = (Math.atan2(v3.z, v3.x) + Math.PI) / (Math.PI * 2);
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uRingMap: { value: ringTexture ?? null },
        uPlanetRadius: { value: planetRadius },
        uSunPos: { value: this.sunPosition },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vPlanetCenter;

        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vPlanetCenter = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uRingMap;
        uniform float uPlanetRadius;
        uniform vec3 uSunPos;

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vPlanetCenter;

        void main() {
          vec4 texColor = texture2D(uRingMap, vec2(vUv.x, 0.5));
          if (texColor.a < 0.02) discard;

          // Compute shadow cast by the planet sphere onto the ring plane
          vec3 toSun = normalize(uSunPos - vWorldPos);
          vec3 relPos = vWorldPos - vPlanetCenter;
          float proj = dot(relPos, toSun);
          float shadowFactor = 1.0;
          if (proj < 0.0) {
            vec3 closest = relPos - toSun * proj;
            float distToAxis = length(closest);
            shadowFactor = smoothstep(uPlanetRadius * 0.92, uPlanetRadius * 1.06, distToAxis);
          }

          float shade = mix(0.14, 1.0, shadowFactor);
          gl_FragColor = vec4(texColor.rgb * shade, texColor.a * 0.94);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    return new THREE.Mesh(geometry, material);
  }

  dispose(): void {
    for (const node of this.orderedNodes) {
      node.surfaceMesh.geometry.dispose();
      (node.surfaceMesh.material as THREE.Material).dispose();
      if (node.cloudMesh) {
        node.cloudMesh.geometry.dispose();
        (node.cloudMesh.material as THREE.Material).dispose();
      }
      if (node.ringMesh) {
        node.ringMesh.geometry.dispose();
        (node.ringMesh.material as THREE.Material).dispose();
      }
      node.orbitLine.geometry.dispose();
      (node.orbitLine.material as THREE.Material).dispose();
      node.markerMesh.geometry.dispose();
      (node.markerMesh.material as THREE.Material).dispose();
    }
    this.nodes.clear();
    this.orderedNodes.length = 0;
  }
}
