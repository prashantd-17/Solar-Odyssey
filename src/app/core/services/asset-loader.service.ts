import { Injectable, computed, signal } from '@angular/core';
import { AssetLoadProgress } from '../models/loading-state.model';

@Injectable({
  providedIn: 'root',
})
export class AssetLoaderService {
  private readonly stateSignal = signal<AssetLoadProgress>({
    status: 'idle',
    percentage: 0,
    loadedCount: 0,
    totalCount: 0,
    currentAsset: 'Initializing navigation systems...',
    failedAssets: [],
  });

  private readonly retryCounterSignal = signal<number>(0);

  readonly progress = this.stateSignal.asReadonly();
  readonly retryAttempt = this.retryCounterSignal.asReadonly();
  readonly isReady = computed(() => this.stateSignal().status === 'ready');
  readonly hasError = computed(() => this.stateSignal().status === 'error');

  startLoading(totalCount: number): void {
    this.stateSignal.set({
      status: 'loading',
      percentage: 0,
      loadedCount: 0,
      totalCount,
      currentAsset: 'Preparing planetary texture manifests...',
      failedAssets: [],
    });
  }

  updateAssetProgress(loadedCount: number, totalCount: number, assetPath: string): void {
    const pct = totalCount > 0 ? Math.min(100, Math.round((loadedCount / totalCount) * 100)) : 100;
    const label = assetPath.split('/').pop() ?? assetPath;
    this.stateSignal.update((prev) => ({
      ...prev,
      status: 'loading',
      percentage: pct,
      loadedCount,
      totalCount,
      currentAsset: label,
    }));
  }

  recordAssetFailure(assetPath: string): void {
    this.stateSignal.update((prev) => ({
      ...prev,
      failedAssets: prev.failedAssets.includes(assetPath)
        ? prev.failedAssets
        : [...prev.failedAssets, assetPath],
    }));
  }

  completeLoading(): void {
    const current = this.stateSignal();
    if (current.failedAssets.length > 0) {
      this.stateSignal.set({
        ...current,
        status: 'error',
        errorMessage: `Failed to load ${current.failedAssets.length} critical planetary texture asset(s).`,
      });
      return;
    }

    this.stateSignal.set({
      ...current,
      status: 'ready',
      percentage: 100,
      currentAsset: 'Telemetry online. Ready for launch.',
    });
  }

  failWithError(message: string): void {
    this.stateSignal.update((prev) => ({
      ...prev,
      status: 'error',
      errorMessage: message,
    }));
  }

  triggerRetry(): void {
    this.retryCounterSignal.update((n) => n + 1);
  }
}
