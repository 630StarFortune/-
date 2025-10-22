
import { Component, ChangeDetectionStrategy, input, output, signal, computed, effect, ElementRef, inject, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-image-viewer',
  templateUrl: './image-viewer.component.html',
  imports: [CommonModule],
})
export class ImageViewerComponent {
  images = input.required<string[]>();
  startIndex = input(0);
  close = output<void>();

  currentIndex = signal(0);
  currentImage = computed(() => this.images()[this.currentIndex()]);
  isFullscreen = signal(false);
  
  /**
   * Smartly selects only a few images to preload (current, next, and previous).
   * This prevents the app from freezing when opening the viewer with many images
   * by avoiding the simultaneous loading of all images at once.
   */
  imagesToRender = computed(() => {
    const allImages = this.images();
    const idx = this.currentIndex();
    const len = allImages.length;
    if (len <= 3) return allImages;

    const indices = new Set([idx, (idx - 1 + len) % len, (idx + 1) % len]);
    return Array.from(indices).map(i => allImages[i]);
  });

  private viewerElement = viewChild<ElementRef<HTMLElement>>('viewer');
  private hostElement = inject(ElementRef);

  constructor() {
    this.currentIndex.set(this.startIndex());
    
    // Effect to handle keyboard navigation
    effect((onCleanup) => {
      const handler = this.handleKeydown.bind(this);
      window.addEventListener('keydown', handler);
      onCleanup(() => window.removeEventListener('keydown', handler));
    });
    
    // Effect to handle fullscreen changes
    effect((onCleanup) => {
        const fsChangeHandler = () => this.onFullscreenChange();
        document.addEventListener('fullscreenchange', fsChangeHandler);
        onCleanup(() => document.removeEventListener('fullscreenchange', fsChangeHandler));
    });
  }

  nextImage(): void {
    this.currentIndex.update(i => (i + 1) % this.images().length);
  }

  prevImage(): void {
    this.currentIndex.update(i => (i - 1 + this.images().length) % this.images().length);
  }

  closeViewer(): void {
    if (this.isFullscreen()) {
      document.exitFullscreen();
    }
    this.close.emit();
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      this.nextImage();
    } else if (event.key === 'ArrowLeft') {
      this.prevImage();
    } else if (event.key === 'Escape') {
      this.closeViewer();
    }
  }
  
  toggleFullscreen(): void {
    const elem = this.viewerElement()?.nativeElement;
    if (!elem) return;

    if (!document.fullscreenElement) {
        elem.requestFullscreen().catch(err => {
            alert(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
        });
    } else {
        document.exitFullscreen();
    }
  }

  onFullscreenChange(): void {
      this.isFullscreen.set(!!document.fullscreenElement);
  }
  
  onImageAreaClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const third = rect.width / 3;

    if (clickX < third) {
      this.prevImage();
    } else if (clickX > third * 2) {
      this.nextImage();
    }
  }
}
