export type LoadingStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AssetLoadProgress {
  readonly status: LoadingStatus;
  readonly percentage: number;
  readonly loadedCount: number;
  readonly totalCount: number;
  readonly currentAsset: string;
  readonly failedAssets: readonly string[];
  readonly errorMessage?: string;
}
