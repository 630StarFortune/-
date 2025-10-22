import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImageViewerComponent } from './components/image-viewer/image-viewer.component';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ImageViewerComponent],
})
export class AppComponent {
  images = signal<string[]>([]);
  showViewer = signal(false);
  currentIndex = signal(0);
  isDragging = signal(false);
  isThumbnailsExpanded = signal(false);

  remainingImages = computed(() => this.images().slice(1));

  private async handleFiles(files: FileList): Promise<void> {
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));

    const readFileAsDataURL = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    };

    try {
      const newImages = await Promise.all(imageFiles.map(readFileAsDataURL));
      this.images.update(imgs => [...imgs, ...newImages]);
    } catch (error) {
      console.error("Error reading files:", error);
      // Optionally, show an error message to the user
    }
  }

  async onFileSelect(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    await this.handleFiles(input.files);
    // Reset file input to allow uploading the same file again
    input.value = '';
  }
  
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (event.dataTransfer?.files) {
      await this.handleFiles(event.dataTransfer.files);
    }
  }

  openViewer(index: number): void {
    this.currentIndex.set(index);
    this.showViewer.set(true);
  }

  closeViewer(): void {
    this.showViewer.set(false);
  }

  clearAllImages(): void {
    this.images.set([]);
    this.isThumbnailsExpanded.set(false);
  }

  toggleThumbnails(): void {
    this.isThumbnailsExpanded.update(v => !v);
  }
}