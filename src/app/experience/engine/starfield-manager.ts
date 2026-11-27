import * as THREE from 'three';
import { ENVIRONMENT_TEXTURES } from '../../data/planets.data';
import { TextureManager } from './texture-manager';

export class StarfieldManager {
  private nebulaDome: THREE.Mesh | null = null;
  private starPoints: THREE.Points | null = null;
  private dustPoints: THREE.Points | null = null;
  private starMaterial: THREE.ShaderMaterial | null = null;

  initialize(scene: THREE.Scene, textureManager: TextureManager, isMobile: boolean): void {
    // 1. Deep space nebula & Milky Way celestial dome
    const nebulaTex = textureManager.getTexture(ENVIRONMENT_TEXTURES.deepSpaceNebula);
    const domeGeo = new THREE.SphereGeometry(960, 48, 32);
    const domeMat = new THREE.MeshBasicMaterial({
      map: nebulaTex ?? null,
      side: THREE.BackSide,
      depthWrite: false,
      color: 0xdbe6ff,
    });
    this.nebulaDome = new THREE.Mesh(domeGeo, domeMat);
    scene.add(this.nebulaDome);

    // 2. Multi-spectral twinkling starfield
    const starCount = isMobile ? 4200 : 8800;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);

    const spectralPalette = [
      new THREE.Color(0xcad8ff), // O/B blue-white
      new THREE.Color(0xf4f7ff), // A/F white
      new THREE.Color(0xfff1d6), // G yellow-white
      new THREE.Color(0xffd2a1), // K warm orange
    ];

    for (let i = 0; i < starCount; i++) {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const r = 460 + Math.random() * 440;
      const s = Math.sqrt(Math.max(0, 1 - u * u));

      positions[i * 3] = r * s * Math.cos(theta);
      positions[i * 3 + 1] = r * u;
      positions[i * 3 + 2] = r * s * Math.sin(theta);

      const c = spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
      const brightness = 0.65 + Math.random() * 0.35;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;

      sizes[i] = Math.pow(Math.random(), 2.8) * 3.4 + 0.9;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.starMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vColor = aColor;
          vTwinkle = 0.78 + 0.22 * sin(uTime * 1.6 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (380.0 / max(80.0, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vec2 cxy = 2.0 * gl_PointCoord - 1.0;
          float r2 = dot(cxy, cxy);
          if (r2 > 1.0) discard;
          float falloff = exp(-r2 * 3.4);
          gl_FragColor = vec4(vColor * vTwinkle, falloff);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.starPoints = new THREE.Points(starGeo, this.starMaterial);
    scene.add(this.starPoints);

    // 3. Subtle interplanetary cosmic dust for parallax depth cues
    const dustCount = isMobile ? 450 : 1100;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const radius = 25 + Math.random() * 340;
      const angle = Math.random() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(angle) * radius;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 75;
      dustPos[i * 3 + 2] = Math.sin(angle) * radius;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x7ea6e0,
      size: 0.45,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(this.dustPoints);
  }

  update(elapsedSeconds: number): void {
    if (this.starMaterial) {
      this.starMaterial.uniforms['uTime'].value = elapsedSeconds;
    }
    if (this.nebulaDome) {
      this.nebulaDome.rotation.y = elapsedSeconds * 0.0012;
    }
    if (this.starPoints) {
      this.starPoints.rotation.y = elapsedSeconds * 0.0018;
    }
  }

  dispose(): void {
    if (this.nebulaDome) {
      this.nebulaDome.geometry.dispose();
      (this.nebulaDome.material as THREE.Material).dispose();
    }
    if (this.starPoints) {
      this.starPoints.geometry.dispose();
      this.starMaterial?.dispose();
    }
    if (this.dustPoints) {
      this.dustPoints.geometry.dispose();
      (this.dustPoints.material as THREE.Material).dispose();
    }
  }
}
