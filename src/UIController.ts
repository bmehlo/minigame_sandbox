import { AnimationGroup } from '@babylonjs/core';
import { ModelLoader } from './ModelLoader';
import { AnimationController, ActionType } from './AnimationController';
import { SandboxScene } from './SandboxScene';

export class UIController {
  private modelLoader: ModelLoader;
  private animationController: AnimationController;
  private sandboxScene: SandboxScene;
  private actionButtons: Map<ActionType, HTMLButtonElement> = new Map();

  constructor(
    modelLoader: ModelLoader,
    animationController: AnimationController,
    sandboxScene: SandboxScene
  ) {
    this.modelLoader = modelLoader;
    this.animationController = animationController;
    this.sandboxScene = sandboxScene;

    this.setupActionButtons();
    this.setupEnvironmentButtons();
  }

  private setupActionButtons(): void {
    const actions: ActionType[] = ['idle', 'walk', 'run', 'attack', 'block', 'dodge'];

    actions.forEach(action => {
      const btn = document.getElementById(`btn-${action}`) as HTMLButtonElement;
      if (btn) {
        this.actionButtons.set(action, btn);
        btn.addEventListener('click', () => {
          this.animationController.triggerAction(action);
          this.highlightAction(action);
        });
      }
    });
  }

  private setupEnvironmentButtons(): void {
    const toggleGrid = document.getElementById('btn-toggle-grid');
    const resetCamera = document.getElementById('btn-reset-camera');
    const clearModels = document.getElementById('btn-clear-models');

    if (toggleGrid) {
      toggleGrid.addEventListener('click', () => {
        this.sandboxScene.toggleGrid();
      });
    }

    if (resetCamera) {
      resetCamera.addEventListener('click', () => {
        this.sandboxScene.resetCamera();
      });
    }

    if (clearModels) {
      clearModels.addEventListener('click', () => {
        this.modelLoader.clearAllModels();
        this.updateModelList();
        this.updateAnimationList([]);
        this.updateStatus('All models cleared');
      });
    }
  }

  updateAnimationList(animations: AnimationGroup[]): void {
    const container = document.getElementById('animation-list');
    if (!container) return;

    if (animations.length === 0) {
      container.innerHTML = '<p style="color: #666; font-size: 12px;">Load a model to see animations</p>';
      return;
    }

    container.innerHTML = '';

    // Add section for auto-mapped animations
    const mapping = this.animationController.getAnimationMapping();
    const mappedActions = Object.entries(mapping).filter(([_, anim]) => anim);

    if (mappedActions.length > 0) {
      const mappedSection = document.createElement('div');
      mappedSection.innerHTML = '<div style="font-size: 11px; color: #4a9eff; margin-bottom: 5px;">Auto-mapped:</div>';

      mappedActions.forEach(([action, anim]) => {
        const chip = document.createElement('span');
        chip.style.cssText = 'display: inline-block; background: #2a4a3a; padding: 2px 6px; margin: 2px; border-radius: 3px; font-size: 10px;';
        chip.textContent = `${action}: ${anim!.name}`;
        mappedSection.appendChild(chip);
      });

      container.appendChild(mappedSection);
    }

    // Add all animations as buttons
    const allSection = document.createElement('div');
    allSection.innerHTML = '<div style="font-size: 11px; color: #888; margin: 8px 0 5px 0;">All animations:</div>';

    animations.forEach((anim, index) => {
      const btn = document.createElement('button');
      btn.textContent = `${index}: ${anim.name}`;
      btn.addEventListener('click', () => {
        this.animationController.playAnimationByIndex(index, true);
      });
      allSection.appendChild(btn);
    });

    container.appendChild(allSection);
  }

  updateModelList(): void {
    const container = document.getElementById('model-list');
    if (!container) return;

    const models = this.modelLoader.getLoadedModels();

    if (models.size === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = '';

    models.forEach((_model, name) => {
      const item = document.createElement('div');
      item.className = 'model-item';

      const nameSpan = document.createElement('span');
      nameSpan.textContent = name.length > 20 ? name.substring(0, 17) + '...' : name;
      nameSpan.title = name;

      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => {
        this.modelLoader.removeModel(name);
        this.updateModelList();
      });

      item.appendChild(nameSpan);
      item.appendChild(removeBtn);
      container.appendChild(item);
    });
  }

  highlightAction(action: ActionType): void {
    // Remove highlight from all
    this.actionButtons.forEach(btn => btn.classList.remove('active'));

    // Highlight current
    const btn = this.actionButtons.get(action);
    if (btn) {
      btn.classList.add('active');
    }
  }

  private updateStatus(message: string): void {
    const status = document.getElementById('status');
    if (status) {
      status.textContent = message;
    }
  }
}
