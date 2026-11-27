import * as THREE from 'three';
import { PlanetDefinition } from '../../core/models/planet.model';
import { ENVIRONMENT_TEXTURES } from '../../data/planets.data';

export interface TextureProgressCallbacks {
  onStart: (total: number) => void;
  onProgress: (loaded: number, total: number, url: string) => void;
  onError: (url: string) => void;
}

export class TextureManager {
  private readonly cache = new Map<string, THREE.Texture>();
  private maxAnisotropy = 4;

  setMaxAnisotropy(value: number): void {
    this.maxAnisotropy = Math.max(1, Math.min(8, value));
  }

  collectRequiredUrls(planets: readonly PlanetDefinition[]): string[] {
    const urls = new Set<string>([
      ENVIRONMENT_TEXTURES.sunAlbedo,
      ENVIRONMENT_TEXTURES.deepSpaceNebula,
    ]);

    for (const p of planets) {
      urls.add(p.textures.albedo);
      if (p.textures.bump) urls.add(p.textures.bump);
      if (p.textures.specular) urls.add(p.textures.specular);
      if (p.textures.clouds) urls.add(p.textures.clouds);
      if (p.textures.night) urls.add(p.textures.night);
      if (p.textures.ring) urls.add(p.textures.ring);
    }

    return Array.from(urls);
  }

  async preloadAll(
    planets: readonly PlanetDefinition[],
    callbacks: TextureProgressCallbacks
  ): Promise<void> {
    const urls = this.collectRequiredUrls(planets);
    const total = urls.length;
    let loaded = 0;

    callbacks.onStart(total);

    const srgbPaths = new Set<string>([
      ENVIRONMENT_TEXTURES.sunAlbedo,
      ENVIRONMENT_TEXTURES.deepSpaceNebula,
      ...planets.flatMap((p) =>
        [p.textures.albedo, p.textures.clouds, p.textures.night, p.textures.ring].filter(
          (v): v is string => Boolean(v)
        )
      ),
    ]);

    const loader = new THREE.TextureLoader();

    const tasks = urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const existing = this.cache.get(url);
          if (existing) {
            loaded++;
            callbacks.onProgress(loaded, total, url);
            resolve();
            return;
          }

          loader.load(
            url,
            (texture) => {
              texture.colorSpace = srgbPaths.has(url)
                ? THREE.SRGBColorSpace
                : THREE.NoColorSpace;
              texture.anisotropy = this.maxAnisotropy;
              texture.wrapS = url.includes('_ring')
                ? THREE.ClampToEdgeWrapping
                : THREE.RepeatWrapping;
              texture.wrapT = THREE.ClampToEdgeWrapping;
              texture.needsUpdate = true;
              this.cache.set(url, texture);
              loaded++;
              callbacks.onProgress(loaded, total, url);
              resolve();
            },
            undefined,
            () => {
              callbacks.onError(url);
              resolve();
            }
          );
        })
    );

    await Promise.all(tasks);
  }

  getTexture(url: string): THREE.Texture | undefined {
    return this.cache.get(url);
  }

  dispose(): void {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
  }
}
