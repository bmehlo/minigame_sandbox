import {
  Scene,
  SceneLoader,
  TransformNode,
  AnimationGroup,
  Vector3
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export interface LoadedModel {
  rootNode: TransformNode;
  animations: AnimationGroup[];
  name: string;
}

export class ModelLoader {
  private scene: Scene;
  private loadedModels: Map<string, LoadedModel> = new Map();

  onModelLoaded?: (model: TransformNode, animations: AnimationGroup[]) => void;

  constructor(scene: Scene) {
    this.scene = scene;
    this.setupDragDrop();
    this.setupFileInput();
  }

  private setupDragDrop(): void {
    const dropzone = document.getElementById('dropzone');
    const app = document.getElementById('app');

    if (!app || !dropzone) return;

    let dragCounter = 0;

    app.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragCounter++;
      dropzone.classList.add('active');
    });

    app.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter === 0) {
        dropzone.classList.remove('active');
      }
    });

    app.addEventListener('dragover', (e) => {
      e.preventDefault();
    });

    app.addEventListener('drop', async (e) => {
      e.preventDefault();
      dragCounter = 0;
      dropzone.classList.remove('active');

      const files = e.dataTransfer?.files;
      if (files) {
        for (const file of Array.from(files)) {
          if (file.name.endsWith('.glb') || file.name.endsWith('.gltf')) {
            await this.loadFromFile(file);
          }
        }
      }
    });
  }

  private setupFileInput(): void {
    const input = document.getElementById('model-input') as HTMLInputElement;
    if (!input) return;

    input.addEventListener('change', async () => {
      const files = input.files;
      if (files) {
        for (const file of Array.from(files)) {
          await this.loadFromFile(file);
        }
      }
      input.value = ''; // Reset for re-selecting same file
    });
  }

  async loadFromFile(file: File): Promise<LoadedModel | null> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const blob = new Blob([arrayBuffer]);
      const url = URL.createObjectURL(blob);

      const result = await SceneLoader.ImportMeshAsync(
        '',
        '',
        url,
        this.scene,
        undefined,
        '.glb'
      );

      URL.revokeObjectURL(url);

      // Create root node to hold all meshes
      const rootNode = new TransformNode(file.name, this.scene);
      result.meshes.forEach(mesh => {
        if (!mesh.parent) {
          mesh.parent = rootNode;
        }
      });

      // Position at origin
      rootNode.position = Vector3.Zero();

      // Auto-scale if too large or too small
      this.autoScale(rootNode);

      const loadedModel: LoadedModel = {
        rootNode,
        animations: result.animationGroups,
        name: file.name
      };

      this.loadedModels.set(file.name, loadedModel);

      // Notify listeners
      if (this.onModelLoaded) {
        this.onModelLoaded(rootNode, result.animationGroups);
      }

      return loadedModel;
    } catch (error) {
      console.error('Failed to load model:', error);
      this.updateStatus(`Error loading ${file.name}`);
      return null;
    }
  }

  async loadFromUrl(url: string, name: string): Promise<LoadedModel | null> {
    try {
      const result = await SceneLoader.ImportMeshAsync(
        '',
        url,
        '',
        this.scene
      );

      const rootNode = new TransformNode(name, this.scene);
      result.meshes.forEach(mesh => {
        if (!mesh.parent) {
          mesh.parent = rootNode;
        }
      });

      rootNode.position = Vector3.Zero();
      this.autoScale(rootNode);

      const loadedModel: LoadedModel = {
        rootNode,
        animations: result.animationGroups,
        name
      };

      this.loadedModels.set(name, loadedModel);

      if (this.onModelLoaded) {
        this.onModelLoaded(rootNode, result.animationGroups);
      }

      return loadedModel;
    } catch (error) {
      console.error('Failed to load model from URL:', error);
      return null;
    }
  }

  private autoScale(node: TransformNode): void {
    // Get bounding info
    let minY = Infinity;
    let maxY = -Infinity;
    let maxExtent = 0;

    node.getChildMeshes().forEach(mesh => {
      mesh.refreshBoundingInfo({ applySkeleton: true });
      const bounds = mesh.getBoundingInfo();
      const min = bounds.boundingBox.minimumWorld;
      const max = bounds.boundingBox.maximumWorld;

      minY = Math.min(minY, min.y);
      maxY = Math.max(maxY, max.y);

      const extent = Math.max(
        max.x - min.x,
        max.y - min.y,
        max.z - min.z
      );
      maxExtent = Math.max(maxExtent, extent);
    });

    // Scale to reasonable size (target ~2 units tall)
    const targetSize = 2;
    if (maxExtent > 0 && (maxExtent > targetSize * 2 || maxExtent < targetSize * 0.5)) {
      const scale = targetSize / maxExtent;
      node.scaling = new Vector3(scale, scale, scale);
    }

    // Position so bottom is at y=0
    if (isFinite(minY)) {
      node.position.y = -minY * node.scaling.y;
    }
  }

  removeModel(name: string): void {
    const model = this.loadedModels.get(name);
    if (model) {
      model.animations.forEach(anim => anim.dispose());
      model.rootNode.dispose();
      this.loadedModels.delete(name);
    }
  }

  clearAllModels(): void {
    this.loadedModels.forEach((_, name) => this.removeModel(name));
    this.loadedModels.clear();
  }

  getLoadedModels(): Map<string, LoadedModel> {
    return this.loadedModels;
  }

  private updateStatus(message: string): void {
    const status = document.getElementById('status');
    if (status) {
      status.textContent = message;
    }
  }
}
