import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { KeyboardModel } from './model';
import { resolveColorway, resolveSwitch } from './config';
import type { ConfigState, GameData, LayerId, ScreenPoint } from './types';

export interface ShowcaseStats {
  webgl: boolean;
  drawCalls: number;
  triangles: number;
  keyCount: number;
  legendCount: number;
  layerY: Record<LayerId, number>;
  palette: { case: string; keycap: string; modifier: string; accent: string; stem: string };
  camera: {
    position: [number, number, number];
    target: [number, number, number];
    distance: number;
    fov: number;
    aspect: number;
  };
  canvas: { width: number; height: number; cssWidth: number; cssHeight: number; pixelRatio: number };
  explodeT: number;
  explodeTarget: number;
  reducedMotion: boolean;
  geometries: number;
  textures: number;
}

export interface ShowcaseBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

function createFloorAlphaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is unavailable; cannot build the floor alpha map');
  const gradient = ctx.createRadialGradient(256, 256, 28, 256, 256, 256);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.45, '#f0f0f0');
  gradient.addColorStop(0.78, '#8a8a8a');
  gradient.addColorStop(1, '#000000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

export class Showcase {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly model: KeyboardModel;
  readonly data: GameData;

  private readonly defaultDesktopDirection = new THREE.Vector3(0.32, 0.5, 0.8).normalize();
  private readonly defaultMobileDirection = new THREE.Vector3(0.2, 0.78, 0.58).normalize();
  private readonly floorAlpha: THREE.CanvasTexture;
  private readonly viewport = { width: 1, height: 1 };
  private readonly resizeObserver: ResizeObserver;
  private hotspotListener: ((points: Record<string, ScreenPoint>) => void) | null = null;
  private raf = 0;
  private last = 0;
  private explodeT = 0;
  private explodeTarget = 0;
  private reducedMotion = false;
  private initialized = false;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, data: GameData, state: ConfigState, options?: { reducedMotion?: boolean }) {
    this.data = data;
    this.reducedMotion = options?.reducedMotion === true;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 220);
    this.camera.position.set(9, 10, 20);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const environment = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(environment, 0.04).texture;
    this.scene.environmentIntensity = 1.0;
    pmrem.dispose();

    this.floorAlpha = createFloorAlphaTexture();
    this.buildFloor();
    this.buildLights();

    this.model = new KeyboardModel({
      product: data.product,
      layout: data.layout,
      layers: data.layers,
      anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()),
    });
    this.scene.add(this.model.root);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !this.reducedMotion;
    this.controls.dampingFactor = 0.075;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.62;
    this.controls.zoomSpeed = 0.72;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = 1.47;
    this.controls.target.set(0, 0.62, 0);

    this.setColorway(state.colorway);
    this.setSwitch(state.switchId);
    this.setHotspot(state.hotspot);
    this.explodeTarget = state.exploded ? 1 : 0;
    this.explodeT = this.explodeTarget;
    this.model.setExplode(this.explodeT);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    window.addEventListener('resize', this.handleWindowResize);
    canvas.addEventListener('dblclick', this.handleDoubleClick);

    this.resize();
    this.renderFrame();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private buildFloor(): void {
    const material = new THREE.MeshStandardMaterial({
      color: 0x1d1e23,
      metalness: 0.2,
      roughness: 0.58,
      envMapIntensity: 0.55,
      transparent: true,
      alphaMap: this.floorAlpha,
      depthWrite: false,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), material);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  private buildLights(): void {
    const key = new THREE.DirectionalLight(0xfff3e4, 2.9);
    key.position.set(11, 16, 13);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 14;
    key.shadow.camera.bottom = -14;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 60;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 3;
    key.target.position.set(0, 0.5, 0);
    this.scene.add(key, key.target);

    const rim = new THREE.DirectionalLight(0x9fb9ff, 1.2);
    rim.position.set(-12, 8, -9);
    rim.target.position.set(0, 0.5, 0);
    this.scene.add(rim, rim.target);

    const fill = new THREE.DirectionalLight(0xffd8b8, 0.5);
    fill.position.set(-4, 4, 14);
    fill.target.position.set(0, 0.5, 0);
    this.scene.add(fill, fill.target);
  }

  private defaultDirection(mobile: boolean): THREE.Vector3 {
    return (mobile ? this.defaultMobileDirection : this.defaultDesktopDirection).clone();
  }

  private fit(useDefaultDirection: boolean): void {
    const aspect = this.viewport.width / Math.max(1, this.viewport.height);
    const mobile = this.viewport.width < 700 || aspect < 0.9;
    this.camera.aspect = aspect;
    this.camera.fov = mobile ? 34 : 30;
    this.camera.updateProjectionMatrix();

    const currentDirection = this.camera.position.clone().sub(this.controls.target);
    if (currentDirection.lengthSq() < 1e-8) currentDirection.copy(this.defaultDirection(mobile));
    currentDirection.normalize();
    const direction = useDefaultDirection ? this.defaultDirection(mobile) : currentDirection;

    const target = new THREE.Vector3(0, 0.62, 0);
    const fitWidth = mobile ? 18.8 : 20.0;
    const fitHeight = 7.8;
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov) / 2;
    const distanceWidth = fitWidth / (2 * Math.tan(halfFov) * Math.max(0.2, aspect));
    const distanceHeight = fitHeight / (2 * Math.tan(halfFov));
    const distance = Math.max(distanceWidth, distanceHeight);

    const damping = this.controls.enableDamping;
    this.controls.enableDamping = false;
    // Flush any residual damping deltas before applying the new framing.
    this.controls.update();
    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(direction, distance);
    this.controls.minDistance = distance * 0.55;
    this.controls.maxDistance = distance * 1.7;
    this.controls.update();
    this.controls.enableDamping = damping;
    this.camera.updateMatrixWorld();
    this.emitHotspots();
  }

  private resize(): void {
    if (this.disposed) return;
    const parent = this.renderer.domElement.parentElement;
    const width = Math.max(1, Math.round(parent?.clientWidth ?? 1));
    const height = Math.max(1, Math.round(parent?.clientHeight ?? 1));
    this.viewport.width = width;
    this.viewport.height = height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.fit(!this.initialized);
    this.initialized = true;
  }

  private readonly handleWindowResize = (): void => {
    this.resize();
  };

  private readonly handleDoubleClick = (): void => {
    this.resetView();
  };

  private readonly tick = (now: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;

    if (this.reducedMotion) {
      this.explodeT = this.explodeTarget;
    } else {
      const delta = this.explodeTarget - this.explodeT;
      if (Math.abs(delta) < 0.0005) this.explodeT = this.explodeTarget;
      else this.explodeT += delta * (1 - Math.exp(-7 * dt));
    }

    this.model.setExplode(this.explodeT);
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.model.root.updateWorldMatrix(true, true);
    this.emitHotspots();
    this.renderer.render(this.scene, this.camera);
  };

  private renderFrame(): void {
    this.model.setExplode(this.explodeT);
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.model.root.updateWorldMatrix(true, true);
    this.emitHotspots();
    this.renderer.render(this.scene, this.camera);
  }

  private emitHotspots(): void {
    if (!this.hotspotListener) return;
    this.hotspotListener(this.getHotspotPoints());
  }

  private getHotspotPoints(): Record<string, ScreenPoint> {
    const result: Record<string, ScreenPoint> = {};
    const world = new THREE.Vector3();
    for (const [id, anchor] of this.model.anchors) {
      anchor.getWorldPosition(world);
      world.project(this.camera);
      const visible =
        world.z > -1 && world.z < 1 && Math.abs(world.x) <= 0.975 && Math.abs(world.y) <= 0.965;
      result[id] = {
        x: (world.x * 0.5 + 0.5) * this.viewport.width,
        y: (-world.y * 0.5 + 0.5) * this.viewport.height,
        visible,
      };
    }
    return result;
  }

  setHotspotListener(listener: ((points: Record<string, ScreenPoint>) => void) | null): void {
    this.hotspotListener = listener;
    this.emitHotspots();
  }

  setColorway(id: string): void {
    this.model.setColorway(resolveColorway(this.data.product, id));
  }

  setSwitch(id: string): void {
    this.model.setSwitch(resolveSwitch(this.data.product, id));
  }

  setHotspot(id: string | null): void {
    const hotspot = id === null ? null : (this.data.product.hotspots.find((item) => item.id === id) ?? null);
    this.model.setHotspot(hotspot);
  }

  setExploded(on: boolean, instant = false): void {
    this.explodeTarget = on ? 1 : 0;
    if (instant || this.reducedMotion) {
      this.explodeT = this.explodeTarget;
      this.model.setExplode(this.explodeT);
    }
  }

  setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
    this.controls.enableDamping = !on;
    if (on) {
      this.explodeT = this.explodeTarget;
      this.model.setExplode(this.explodeT);
    }
    this.controls.update();
  }

  resetView(): void {
    this.fit(true);
    this.renderFrame();
  }

  getStats(): ShowcaseStats {
    const info = this.renderer.info;
    const position = this.camera.position;
    return {
      webgl: true,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      keyCount: this.model.keycapCount,
      legendCount: this.model.legendCount,
      layerY: this.model.getLayerY(),
      palette: this.model.getPalette(),
      camera: {
        position: [position.x, position.y, position.z],
        target: [this.controls.target.x, this.controls.target.y, this.controls.target.z],
        distance: position.distanceTo(this.controls.target),
        fov: this.camera.fov,
        aspect: this.camera.aspect,
      },
      canvas: {
        width: this.renderer.domElement.width,
        height: this.renderer.domElement.height,
        cssWidth: this.viewport.width,
        cssHeight: this.viewport.height,
        pixelRatio: this.renderer.getPixelRatio(),
      },
      explodeT: this.explodeT,
      explodeTarget: this.explodeTarget,
      reducedMotion: this.reducedMotion,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
    };
  }

  getBounds(): ShowcaseBounds {
    this.model.root.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(this.model.root);
    const minX = box.min.x;
    const maxX = box.max.x;
    const minY = box.min.y;
    const maxY = box.max.y;
    const minZ = box.min.z;
    const maxZ = box.max.z;
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    const corner = new THREE.Vector3();
    for (const x of [minX, maxX]) {
      for (const y of [minY, maxY]) {
        for (const z of [minZ, maxZ]) {
          corner.set(x, y, z).project(this.camera);
          const px = (corner.x * 0.5 + 0.5) * this.viewport.width;
          const py = (-corner.y * 0.5 + 0.5) * this.viewport.height;
          left = Math.min(left, px);
          right = Math.max(right, px);
          top = Math.min(top, py);
          bottom = Math.max(bottom, py);
        }
      }
    }
    return {
      left,
      top,
      right,
      bottom,
      width: right - left,
      height: bottom - top,
    };
  }

  projectHotspot(id: string): ScreenPoint | null {
    const anchor = this.model.anchors.get(id);
    if (!anchor) return null;
    const point = new THREE.Vector3();
    anchor.getWorldPosition(point);
    point.project(this.camera);
    return {
      x: (point.x * 0.5 + 0.5) * this.viewport.width,
      y: (-point.y * 0.5 + 0.5) * this.viewport.height,
      visible: point.z > -1 && point.z < 1 && Math.abs(point.x) <= 0.985 && Math.abs(point.y) <= 0.985,
    };
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    window.removeEventListener('resize', this.handleWindowResize);
    this.renderer.domElement.removeEventListener('dblclick', this.handleDoubleClick);
    this.controls.dispose();
    this.floorAlpha.dispose();
    this.model.dispose();
    this.renderer.dispose();
  }
}
