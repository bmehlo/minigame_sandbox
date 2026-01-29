import { Vector3 } from '@babylonjs/core';
import { ActionType } from './AnimationController';

interface KeyState {
  [key: string]: boolean;
}

export class InputManager {
  private canvas: HTMLCanvasElement;
  private keys: KeyState = {};
  private mouseButtons: KeyState = {};

  // Virtual joystick state
  private joystickActive = false;
  private joystickStart = { x: 0, y: 0 };
  private joystickCurrent = { x: 0, y: 0 };
  private joystickTouchId: number | null = null;

  // Callbacks
  onAction?: (action: ActionType) => void;
  onMovement?: (direction: Vector3, isRunning: boolean) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    this.setupKeyboardInput();
    this.setupMouseInput();
    this.setupTouchInput();
  }

  private setupKeyboardInput(): void {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      // Action triggers
      if (e.code === 'Space' && this.onAction) {
        e.preventDefault();
        this.onAction('dodge');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  private setupMouseInput(): void {
    this.canvas.addEventListener('mousedown', (e) => {
      this.mouseButtons[`mouse${e.button}`] = true;

      // Left click = attack, right click = block
      if (e.button === 0 && this.onAction) {
        this.onAction('attack');
      } else if (e.button === 2 && this.onAction) {
        this.onAction('block');
      }
    });

    this.canvas.addEventListener('mouseup', (e) => {
      this.mouseButtons[`mouse${e.button}`] = false;

      // Release block on right mouse up
      if (e.button === 2 && this.onAction) {
        // Return to idle or movement
        this.onAction('idle');
      }
    });

    // Prevent context menu on right click
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  private setupTouchInput(): void {
    const joystickZone = document.getElementById('joystick-zone');
    const actionButtons = document.querySelectorAll('.action-btn');
    const mobileControls = document.getElementById('mobile-controls');

    // Show mobile controls on touch devices
    if ('ontouchstart' in window && mobileControls) {
      mobileControls.style.display = 'block';
    }

    if (joystickZone) {
      joystickZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        this.joystickActive = true;
        this.joystickTouchId = touch.identifier;
        this.joystickStart = { x: touch.clientX, y: touch.clientY };
        this.joystickCurrent = { x: touch.clientX, y: touch.clientY };
      });

      joystickZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const touch of Array.from(e.touches)) {
          if (touch.identifier === this.joystickTouchId) {
            this.joystickCurrent = { x: touch.clientX, y: touch.clientY };
          }
        }
      });

      joystickZone.addEventListener('touchend', (e) => {
        for (const touch of Array.from(e.changedTouches)) {
          if (touch.identifier === this.joystickTouchId) {
            this.joystickActive = false;
            this.joystickTouchId = null;
          }
        }
      });
    }

    // Action buttons
    actionButtons.forEach(btn => {
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const action = (btn as HTMLElement).dataset.action as ActionType;
        if (action && this.onAction) {
          this.onAction(action);
        }
      });
    });
  }

  update(): void {
    // Calculate movement direction from keyboard
    let moveX = 0;
    let moveZ = 0;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ -= 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;

    // Add virtual joystick input
    if (this.joystickActive) {
      const dx = this.joystickCurrent.x - this.joystickStart.x;
      const dy = this.joystickCurrent.y - this.joystickStart.y;
      const maxDistance = 50;

      moveX += Math.max(-1, Math.min(1, dx / maxDistance));
      moveZ -= Math.max(-1, Math.min(1, dy / maxDistance)); // Invert Y for world coords
    }

    // Normalize if diagonal
    const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (length > 1) {
      moveX /= length;
      moveZ /= length;
    }

    const direction = new Vector3(moveX, 0, moveZ);
    const isRunning = this.keys['ShiftLeft'] || this.keys['ShiftRight'] || length > 0.7;

    if (this.onMovement) {
      this.onMovement(direction, isRunning);
    }
  }

  isKeyPressed(code: string): boolean {
    return !!this.keys[code];
  }

  isMouseButtonPressed(button: number): boolean {
    return !!this.mouseButtons[`mouse${button}`];
  }
}
