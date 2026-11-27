import { Injectable, OnDestroy, signal } from '@angular/core';
import { AMBIENT_AUDIO_PATH } from '../../data/planets.data';

@Injectable({
  providedIn: 'root',
})
export class AudioService implements OnDestroy {
  private audioElement: HTMLAudioElement | null = null;
  private fadeFrameId: number | null = null;
  private readonly targetVolume = 0.34;

  private readonly enabledSignal = signal<boolean>(false);
  private readonly availableSignal = signal<boolean>(true);

  readonly isEnabled = this.enabledSignal.asReadonly();
  readonly isAvailable = this.availableSignal.asReadonly();

  async toggleAudio(): Promise<void> {
    if (this.enabledSignal()) {
      this.disableAudio();
    } else {
      await this.enableAudio();
    }
  }

  async enableAudio(): Promise<void> {
    try {
      const audio = this.ensureAudioElement();
      this.enabledSignal.set(true);
      await audio.play();
      this.rampVolume(this.targetVolume, 900);
    } catch {
      this.enabledSignal.set(false);
      this.availableSignal.set(false);
    }
  }

  disableAudio(): void {
    this.enabledSignal.set(false);
    if (!this.audioElement) {
      return;
    }
    this.rampVolume(0, 550, () => {
      this.audioElement?.pause();
    });
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.audioElement) {
      const audio = new Audio(AMBIENT_AUDIO_PATH);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      this.audioElement = audio;
    }
    return this.audioElement;
  }

  private rampVolume(goal: number, durationMs: number, onComplete?: () => void): void {
    if (this.fadeFrameId !== null) {
      cancelAnimationFrame(this.fadeFrameId);
      this.fadeFrameId = null;
    }
    const audio = this.audioElement;
    if (!audio) {
      return;
    }

    const startVol = audio.volume;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = t * (2 - t);
      audio.volume = Math.max(0, Math.min(1, startVol + (goal - startVol) * eased));
      if (t < 1) {
        this.fadeFrameId = requestAnimationFrame(step);
      } else {
        this.fadeFrameId = null;
        onComplete?.();
      }
    };

    this.fadeFrameId = requestAnimationFrame(step);
  }

  ngOnDestroy(): void {
    if (this.fadeFrameId !== null) {
      cancelAnimationFrame(this.fadeFrameId);
    }
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
      this.audioElement = null;
    }
  }
}
