import { Engine, Scene, Vector3, Color4, HemisphericLight, DirectionalLight, ShadowGenerator } from '@babylonjs/core';
import { SandboxScene } from './SandboxScene';
import { ModelLoader } from './ModelLoader';
import { AnimationController } from './AnimationController';
import { InputManager } from './InputManager';
import { UIController } from './UIController';

class DungeonCrawlerSandbox {
  private engine: Engine;
  private scene: Scene;
  private sandboxScene: SandboxScene;
  private modelLoader: ModelLoader;
  private animationController: AnimationController;
  private inputManager: InputManager;
  private uiController: UIController;

  constructor() {
    const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;

    this.engine = new Engine(canvas, true, {
      preserveDrawingBuffer: true,
      stencil: true
    });

    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.1, 0.1, 0.15, 1);

    this.setupLighting();

    this.sandboxScene = new SandboxScene(this.scene);
    this.modelLoader = new ModelLoader(this.scene);
    this.animationController = new AnimationController(this.scene);
    this.inputManager = new InputManager(canvas);
    this.uiController = new UIController(
      this.modelLoader,
      this.animationController,
      this.sandboxScene
    );

    this.setupEventBindings();
    this.startRenderLoop();

    this.updateStatus('Ready - Drop or load a model');
  }

  private setupLighting(): void {
    // Ambient light for overall illumination
    const hemiLight = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), this.scene);
    hemiLight.intensity = 0.6;
    hemiLight.groundColor = new Color4(0.2, 0.2, 0.3, 1) as any;

    // Directional light for shadows and depth
    const dirLight = new DirectionalLight('dirLight', new Vector3(-1, -2, -1), this.scene);
    dirLight.position = new Vector3(10, 20, 10);
    dirLight.intensity = 0.8;

    // Shadow generator
    const shadowGen = new ShadowGenerator(1024, dirLight);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurKernel = 32;

    this.scene.metadata = this.scene.metadata || {};
    this.scene.metadata.shadowGenerator = shadowGen;
  }

  private setupEventBindings(): void {
    // Model loaded event
    this.modelLoader.onModelLoaded = (model, animations) => {
      this.animationController.setModel(model, animations);
      this.uiController.updateAnimationList(animations);

      // Add to shadow caster
      const shadowGen = this.scene.metadata?.shadowGenerator as ShadowGenerator;
      if (shadowGen) {
        model.getChildMeshes().forEach(mesh => {
          shadowGen.addShadowCaster(mesh);
          mesh.receiveShadows = true;
        });
      }

      this.updateStatus(`Loaded: ${model.name} (${animations.length} animations)`);
    };

    // Input events -> Animation triggers
    this.inputManager.onAction = (action) => {
      this.animationController.triggerAction(action);
      this.uiController.highlightAction(action);
    };

    this.inputManager.onMovement = (direction, isRunning) => {
      this.animationController.handleMovement(direction, isRunning);

      // Move the actual model
      const model = this.animationController.getCurrentModel();
      if (model && direction.length() > 0.1) {
        const speed = isRunning ? 0.15 : 0.08;
        model.position.addInPlace(direction.scale(speed));

        // Rotate to face movement direction
        const angle = Math.atan2(direction.x, direction.z);
        model.rotation.y = angle;
      }
    };

    // Window resize
    window.addEventListener('resize', () => {
      this.engine.resize();
    });
  }

  private startRenderLoop(): void {
    this.engine.runRenderLoop(() => {
      this.inputManager.update();
      this.scene.render();
    });
  }

  private updateStatus(message: string): void {
    const status = document.getElementById('status');
    if (status) {
      status.textContent = message;
    }
  }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  new DungeonCrawlerSandbox();
});
