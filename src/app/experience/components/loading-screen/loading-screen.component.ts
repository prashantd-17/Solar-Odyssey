import { Component, inject } from '@angular/core';
import { AssetLoaderService } from '../../../core/services/asset-loader.service';

@Component({
  selector: 'app-loading-screen',
  standalone: true,
  templateUrl: './loading-screen.component.html',
  styleUrl: './loading-screen.component.scss',
})
export class LoadingScreenComponent {
  readonly assetLoader = inject(AssetLoaderService);

  retry(): void {
    this.assetLoader.triggerRetry();
  }
}
