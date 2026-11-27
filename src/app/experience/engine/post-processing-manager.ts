import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export class PostProcessingManager {
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private cinematicPass: ShaderPass | null = null;

  initialize(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number
  ): void {
    this.composer = new EffectComposer(renderer);
    this.composer.setPixelRatio(renderer.getPixelRatio());
    this.composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    this.composer.addPass(renderPass);

    // High-threshold subtle bloom so only the Sun and brightest stars glow, keeping planets crisp
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.42, // strength
      0.55, // radius
      0.90  // threshold
    );
    this.composer.addPass(this.bloomPass);

    // Subtle optical vignette & micro film grain
    this.cinematicPass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform float uTime;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec4 base = texture2D(tDiffuse, vUv);
          vec2 centered = vUv - 0.5;
          float vignette = smoothstep(0.92, 0.35, length(centered));
          float grain = (hash(vUv * 512.0 + fract(uTime)) - 0.5) * 0.014;
          vec3 col = base.rgb * mix(0.84, 1.0, vignette) + grain;
          gl_FragColor = vec4(col, base.a);
        }
      `,
    });
    this.composer.addPass(this.cinematicPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  resize(width: number, height: number, pixelRatio: number): void {
    if (!this.composer) return;
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    this.bloomPass?.setSize(width, height);
  }

  render(elapsedSeconds: number): void {
    if (this.cinematicPass) {
      this.cinematicPass.uniforms['uTime'].value = elapsedSeconds;
    }
    this.composer?.render();
  }

  dispose(): void {
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
  }
}
