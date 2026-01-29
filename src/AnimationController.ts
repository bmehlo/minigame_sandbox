import {
  Scene,
  TransformNode,
  AnimationGroup,
  Vector3
} from '@babylonjs/core';

export type ActionType = 'idle' | 'walk' | 'run' | 'attack' | 'block' | 'dodge';

interface AnimationMapping {
  idle?: AnimationGroup;
  walk?: AnimationGroup;
  run?: AnimationGroup;
  attack?: AnimationGroup;
  block?: AnimationGroup;
  dodge?: AnimationGroup;
  [key: string]: AnimationGroup | undefined;
}

export class AnimationController {
  private currentModel: TransformNode | null = null;
  private animations: AnimationGroup[] = [];
  private animationMapping: AnimationMapping = {};
  private currentAnimation: AnimationGroup | null = null;
  private currentAction: ActionType = 'idle';
  private isMoving = false;
  private isRunning = false;
  private actionLocked = false;

  constructor(_scene: Scene) {
    // Scene stored for potential future use
  }

  setModel(model: TransformNode, animations: AnimationGroup[]): void {
    // Stop all current animations
    this.stopAll();

    this.currentModel = model;
    this.animations = animations;

    // Auto-map animations based on common naming conventions
    this.autoMapAnimations();

    // Start with idle
    this.playAnimation('idle', true);
  }

  private autoMapAnimations(): void {
    this.animationMapping = {};

    const patterns: { [key: string]: RegExp[] } = {
      idle: [/idle/i, /stand/i, /rest/i],
      walk: [/walk/i, /move/i, /locomotion/i],
      run: [/run/i, /sprint/i, /jog/i],
      attack: [/attack/i, /swing/i, /hit/i, /slash/i, /strike/i],
      block: [/block/i, /defend/i, /guard/i, /shield/i],
      dodge: [/dodge/i, /roll/i, /evade/i, /dash/i]
    };

    for (const anim of this.animations) {
      const name = anim.name.toLowerCase();

      for (const [action, regexes] of Object.entries(patterns)) {
        for (const regex of regexes) {
          if (regex.test(name) && !this.animationMapping[action]) {
            this.animationMapping[action] = anim;
            break;
          }
        }
      }
    }

    // If no idle found, use the first animation
    if (!this.animationMapping.idle && this.animations.length > 0) {
      this.animationMapping.idle = this.animations[0];
    }
  }

  playAnimation(name: string, loop = false): void {
    // Find animation by exact name or mapping
    let anim = this.animationMapping[name];

    if (!anim) {
      anim = this.animations.find(a =>
        a.name.toLowerCase().includes(name.toLowerCase())
      );
    }

    if (!anim) {
      // Try to find by index if name is a number
      const index = parseInt(name);
      if (!isNaN(index) && index >= 0 && index < this.animations.length) {
        anim = this.animations[index];
      }
    }

    if (anim) {
      // Stop current animation
      if (this.currentAnimation) {
        this.currentAnimation.stop();
      }

      // Play new animation
      anim.start(loop, 1.0, anim.from, anim.to, false);
      this.currentAnimation = anim;
    }
  }

  playAnimationByIndex(index: number, loop = false): void {
    if (index >= 0 && index < this.animations.length) {
      const anim = this.animations[index];

      if (this.currentAnimation) {
        this.currentAnimation.stop();
      }

      anim.start(loop, 1.0, anim.from, anim.to, false);
      this.currentAnimation = anim;
    }
  }

  triggerAction(action: ActionType): void {
    if (this.actionLocked) return;

    this.currentAction = action;

    switch (action) {
      case 'idle':
        this.playAnimation('idle', true);
        break;

      case 'walk':
        this.playAnimation('walk', true);
        break;

      case 'run':
        this.playAnimation('run', true);
        break;

      case 'attack':
        this.playOneShot('attack', () => {
          // Return to movement or idle after attack
          if (this.isMoving) {
            this.playAnimation(this.isRunning ? 'run' : 'walk', true);
          } else {
            this.playAnimation('idle', true);
          }
        });
        break;

      case 'block':
        this.playAnimation('block', true);
        break;

      case 'dodge':
        this.playOneShot('dodge', () => {
          if (this.isMoving) {
            this.playAnimation(this.isRunning ? 'run' : 'walk', true);
          } else {
            this.playAnimation('idle', true);
          }
        });
        break;
    }
  }

  private playOneShot(name: string, onComplete: () => void): void {
    const anim = this.animationMapping[name];
    if (!anim) {
      // If animation doesn't exist, just call complete callback
      onComplete();
      return;
    }

    this.actionLocked = true;

    if (this.currentAnimation) {
      this.currentAnimation.stop();
    }

    anim.start(false, 1.0, anim.from, anim.to, false);
    this.currentAnimation = anim;

    // Set up completion handler
    anim.onAnimationGroupEndObservable.addOnce(() => {
      this.actionLocked = false;
      onComplete();
    });
  }

  handleMovement(direction: Vector3, isRunning: boolean): void {
    const wasMoving = this.isMoving;
    const wasRunning = this.isRunning;

    this.isMoving = direction.length() > 0.1;
    this.isRunning = isRunning;

    // Don't interrupt one-shot actions
    if (this.actionLocked) return;

    // State changed - update animation
    if (this.isMoving !== wasMoving || (this.isMoving && this.isRunning !== wasRunning)) {
      if (this.isMoving) {
        this.playAnimation(this.isRunning ? 'run' : 'walk', true);
        this.currentAction = this.isRunning ? 'run' : 'walk';
      } else {
        this.playAnimation('idle', true);
        this.currentAction = 'idle';
      }
    }
  }

  stopAll(): void {
    this.animations.forEach(anim => anim.stop());
    this.currentAnimation = null;
  }

  getCurrentModel(): TransformNode | null {
    return this.currentModel;
  }

  getCurrentAction(): ActionType {
    return this.currentAction;
  }

  getAnimations(): AnimationGroup[] {
    return this.animations;
  }

  getAnimationMapping(): AnimationMapping {
    return this.animationMapping;
  }

  setAnimationMapping(action: ActionType, animation: AnimationGroup): void {
    this.animationMapping[action] = animation;
  }
}
