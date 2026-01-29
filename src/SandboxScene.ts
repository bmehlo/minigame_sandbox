import {
  Scene,
  ArcRotateCamera,
  Vector3,
  MeshBuilder,
  StandardMaterial,
  Color3,
  DynamicTexture,
  Mesh
} from '@babylonjs/core';

export class SandboxScene {
  private scene: Scene;
  private camera: ArcRotateCamera;
  private gridMesh: Mesh;
  private gridVisible = true;

  constructor(scene: Scene) {
    this.scene = scene;
    this.camera = this.createCamera();
    this.createFloor();
    this.gridMesh = this.createGrid();
  }

  private createCamera(): ArcRotateCamera {
    // Top-down isometric-style camera
    const camera = new ArcRotateCamera(
      'camera',
      -Math.PI / 4,      // Alpha (horizontal rotation)
      Math.PI / 3,       // Beta (vertical angle - tilted for top-down)
      15,                // Radius (distance)
      Vector3.Zero(),    // Target
      this.scene
    );

    camera.lowerBetaLimit = 0.3;
    camera.upperBetaLimit = Math.PI / 2.2;
    camera.lowerRadiusLimit = 5;
    camera.upperRadiusLimit = 50;

    camera.wheelPrecision = 20;
    camera.panningSensibility = 100;

    const canvas = this.scene.getEngine().getRenderingCanvas();
    camera.attachControl(canvas, true);

    // Enable panning with right click
    camera.panningAxis = new Vector3(1, 0, 1);

    return camera;
  }

  private createFloor(): Mesh {
    const floor = MeshBuilder.CreateGround('floor', {
      width: 50,
      height: 50
    }, this.scene);

    const material = new StandardMaterial('floorMat', this.scene);
    material.diffuseColor = new Color3(0.15, 0.15, 0.2);
    material.specularColor = new Color3(0.1, 0.1, 0.1);
    floor.material = material;
    floor.receiveShadows = true;

    return floor;
  }

  private createGrid(): Mesh {
    const gridSize = 50;
    const gridLines = 50;

    // Create dynamic texture for grid
    const textureSize = 1024;
    const texture = new DynamicTexture('gridTexture', textureSize, this.scene, false);
    const ctx = texture.getContext();

    // Fill background transparent
    ctx.clearRect(0, 0, textureSize, textureSize);

    // Draw grid lines
    const cellSize = textureSize / gridLines;
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.3)';
    ctx.lineWidth = 1;

    for (let i = 0; i <= gridLines; i++) {
      const pos = i * cellSize;

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, textureSize);
      ctx.stroke();

      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(textureSize, pos);
      ctx.stroke();
    }

    // Draw center lines thicker
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.6)';
    ctx.lineWidth = 2;
    const center = textureSize / 2;

    ctx.beginPath();
    ctx.moveTo(center, 0);
    ctx.lineTo(center, textureSize);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, center);
    ctx.lineTo(textureSize, center);
    ctx.stroke();

    texture.update();

    // Create grid mesh
    const grid = MeshBuilder.CreateGround('grid', {
      width: gridSize,
      height: gridSize
    }, this.scene);
    grid.position.y = 0.01; // Slightly above floor

    const gridMat = new StandardMaterial('gridMat', this.scene);
    gridMat.diffuseTexture = texture;
    gridMat.diffuseTexture.hasAlpha = true;
    gridMat.useAlphaFromDiffuseTexture = true;
    gridMat.emissiveTexture = texture;
    gridMat.disableLighting = true;
    grid.material = gridMat;

    return grid;
  }

  toggleGrid(): void {
    this.gridVisible = !this.gridVisible;
    this.gridMesh.setEnabled(this.gridVisible);
  }

  resetCamera(): void {
    this.camera.alpha = -Math.PI / 4;
    this.camera.beta = Math.PI / 3;
    this.camera.radius = 15;
    this.camera.target = Vector3.Zero();
  }

  getCamera(): ArcRotateCamera {
    return this.camera;
  }

  focusOnPosition(position: Vector3): void {
    this.camera.target = position.clone();
  }
}
