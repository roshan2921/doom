import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const GRID_SIZE = 17;
const HALF_GRID = (GRID_SIZE - 1) / 2;
const BASE_STEP_MS = 155;
const MIN_STEP_MS = 82;
const SPEED_STEP_MS = 2.5;

const DIRS = {
  UP: { x: 0, z: -1 },
  DOWN: { x: 0, z: 1 },
  LEFT: { x: -1, z: 0 },
  RIGHT: { x: 1, z: 0 },
};

function isOpposite(a, b) {
  return a.x === -b.x && a.z === -b.z;
}

function gridToWorld(gx, gz) {
  return {
    x: gx - HALF_GRID,
    z: gz - HALF_GRID,
  };
}

function createEggGeometry() {
  const points = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.5) * 0.92;
    const sinT = Math.sin(t * Math.PI);
    const taper = 1 - 0.22 * (t - 0.35);
    const r = 0.35 * sinT * taper;
    points.push(new THREE.Vector2(Math.max(0, r), y));
  }
  const geom = new THREE.LatheGeometry(points, 24);
  geom.computeVertexNormals();
  return geom;
}

function createLetterTexture(letter) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Uniform bright cream-amber badge so no hint is given for which letter is next
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#d97706';
  ctx.stroke();

  const str = String(letter);
  ctx.fillStyle = '#1c1917';
  ctx.font = `800 ${str.length > 1 ? 104 : 132}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, size / 2, size / 2 + 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createJungleBoardTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const cellPx = size / GRID_SIZE;
  for (let z = 0; z < GRID_SIZE; z++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const isEven = (x + z) % 2 === 0;
      ctx.fillStyle = isEven ? '#1e462a' : '#255332';
      ctx.fillRect(x * cellPx, z * cellPx, cellPx + 0.5, cellPx + 0.5);

      // Subtle mossy grass speckles
      ctx.fillStyle = isEven ? 'rgba(134, 239, 172, 0.06)' : 'rgba(20, 83, 45, 0.16)';
      for (let s = 0; s < 5; s++) {
        const sx = (x + ((s * 0.37 + 0.15) % 0.85)) * cellPx;
        const sy = (z + ((s * 0.53 + 0.2) % 0.85)) * cellPx;
        ctx.fillRect(sx, sy, 4, 4);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export class SnakeGame {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onScoreChange = callbacks.onScoreChange || (() => {});
    this.onGameOver = callbacks.onGameOver || (() => {});
    this.onEat = callbacks.onEat || (() => {});
    this.onWin = callbacks.onWin || (() => {});

    this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'gameover' | 'won'
    this.score = 0;
    this.baseStepMs = BASE_STEP_MS;
    this.stepMs = BASE_STEP_MS;
    this.progressiveSpeed = true;
    this.targets = null;
    this.targetIndex = 0;
    this.accumulator = 0;
    this.lastTime = 0;
    this.shakeTime = 0;
    this.eatPulseTime = 0;

    this.snake = [];
    this.prevSnake = [];
    this.direction = DIRS.RIGHT;
    this.inputQueue = [];
    this.eggs = [];
    this.particles = [];
    this.rings = [];
    this.tongueGroup = null;

    this._initScene();
    this._initBoard();
    this._initJungleDecor();
    this._initEggMesh();
    this._resetState();
    this._bindEvents();

    this.lastTime = performance.now();
    this._animate = this._animate.bind(this);
    this._rafId = requestAnimationFrame(this._animate);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b2217');
    this.scene.fog = new THREE.Fog('#0b2217', 26, 48);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this._updateCameraForAspect(width / height);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Warm sunlit jungle lighting
    const hemi = new THREE.HemisphereLight('#d9f99d', '#052e16', 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.55);
    keyLight.position.set(9, 19, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    const d = 14;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#4ade80', 0.45);
    rimLight.position.set(-10, 8, -12);
    this.scene.add(rimLight);
  }

  _updateCameraForAspect(aspect) {
    const scale = aspect < 1 ? 1 / Math.max(aspect, 0.55) : 1;
    this.baseCamPos = new THREE.Vector3(0, 17.8 * scale, 13.8 * scale);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0, 0.4);
  }

  _initBoard() {
    const boardGroup = new THREE.Group();

    // Jungle grass playing surface
    const floorGeo = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE);
    const floorMat = new THREE.MeshStandardMaterial({
      map: createJungleBoardTexture(),
      roughness: 0.9,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    boardGroup.add(floor);

    // Outer jungle ground plane extending past the wooden border
    const groundGeo = new THREE.PlaneGeometry(60, 60);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#0e291b',
      roughness: 1,
      metalness: 0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    ground.receiveShadow = true;
    boardGroup.add(ground);

    // Earthy base slab under the board
    const baseGeo = new THREE.BoxGeometry(GRID_SIZE + 1.1, 0.75, GRID_SIZE + 1.1);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#3b2414',
      roughness: 0.85,
      metalness: 0.05,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.38;
    base.receiveShadow = true;
    boardGroup.add(base);

    // Wooden log border rails
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#6b4226',
      roughness: 0.8,
      metalness: 0.05,
    });
    const mossPostMat = new THREE.MeshStandardMaterial({
      color: '#4d7c0f',
      roughness: 0.75,
    });

    const railRadius = 0.28;
    const offset = GRID_SIZE / 2 + railRadius * 0.95;
    const nsLogGeo = new THREE.CylinderGeometry(railRadius, railRadius, GRID_SIZE + 0.6, 14);
    const ewLogGeo = new THREE.CylinderGeometry(railRadius, railRadius, GRID_SIZE + 0.6, 14);

    const northLog = new THREE.Mesh(nsLogGeo, woodMat);
    northLog.rotation.z = Math.PI / 2;
    northLog.position.set(0, 0.24, -offset);
    northLog.castShadow = true;
    northLog.receiveShadow = true;
    boardGroup.add(northLog);

    const southLog = new THREE.Mesh(nsLogGeo, woodMat);
    southLog.rotation.z = Math.PI / 2;
    southLog.position.set(0, 0.24, offset);
    southLog.castShadow = true;
    southLog.receiveShadow = true;
    boardGroup.add(southLog);

    const westLog = new THREE.Mesh(ewLogGeo, woodMat);
    westLog.rotation.x = Math.PI / 2;
    westLog.position.set(-offset, 0.24, 0);
    westLog.castShadow = true;
    westLog.receiveShadow = true;
    boardGroup.add(westLog);

    const eastLog = new THREE.Mesh(ewLogGeo, woodMat);
    eastLog.rotation.x = Math.PI / 2;
    eastLog.position.set(offset, 0.24, 0);
    eastLog.castShadow = true;
    eastLog.receiveShadow = true;
    boardGroup.add(eastLog);

    // Corner wooden stumps with mossy caps
    const postGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.75, 12);
    const capGeo = new THREE.SphereGeometry(0.4, 10, 8);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(sx * offset, 0.34, sz * offset);
        post.castShadow = true;
        post.receiveShadow = true;
        boardGroup.add(post);

        const cap = new THREE.Mesh(capGeo, mossPostMat);
        cap.scale.set(1, 0.35, 1);
        cap.position.set(sx * offset, 0.7, sz * offset);
        boardGroup.add(cap);
      }
    }

    this.scene.add(boardGroup);

    // Containers for snake, particles, and celebration rings
    this.snakeGroup = new THREE.Group();
    this.scene.add(this.snakeGroup);

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    this.ringGroup = new THREE.Group();
    this.scene.add(this.ringGroup);

    // Reference-style beveled-cube snake geometry & materials
    this.snakeBlockGeo = new RoundedBoxGeometry(0.92, 0.84, 0.92, 4, 0.14);
    this.snakeMat = new THREE.MeshStandardMaterial({
      color: '#1f7a6e',
      roughness: 0.45,
      metalness: 0.06,
    });
    this.snakeAltMat = new THREE.MeshStandardMaterial({
      color: '#1b6d62',
      roughness: 0.45,
      metalness: 0.06,
    });
    this.eyeWhiteMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.2,
    });
    this.eyePupilMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.2,
    });
    this.mouthMat = new THREE.MeshStandardMaterial({
      color: '#a7f3d0',
      roughness: 0.3,
    });
  }

  _initJungleDecor() {
    const decorGroup = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.75 });
    const rockMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });

    const createPalmTree = (x, z, height = 4.2, scale = 1) => {
      const tree = new THREE.Group();
      tree.position.set(x, -0.3, z);

      // Curved trunk made of 3 stacked segments
      const segGeo = new THREE.CylinderGeometry(0.2 * scale, 0.28 * scale, height / 3, 10);
      for (let i = 0; i < 3; i++) {
        const seg = new THREE.Mesh(segGeo, trunkMat);
        seg.position.set(i * 0.12 * scale, (i + 0.5) * (height / 3), 0);
        seg.rotation.z = -0.08 * i;
        seg.castShadow = true;
        tree.add(seg);
      }

      // Leafy fronds radiating from top
      const topX = 0.28 * scale;
      const topY = height;
      const frondGeo = new THREE.ConeGeometry(0.55 * scale, 2.1 * scale, 6);
      for (let i = 0; i < 6; i++) {
        const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? leafMat1 : leafMat2);
        const angle = (i / 6) * Math.PI * 2;
        frond.position.set(
          topX + Math.cos(angle) * 0.85 * scale,
          topY - 0.15 * scale,
          Math.sin(angle) * 0.85 * scale
        );
        frond.rotation.z = -Math.PI / 2.4;
        frond.rotation.order = 'YXZ';
        frond.rotation.y = -angle;
        frond.castShadow = true;
        tree.add(frond);
      }
      decorGroup.add(tree);
    };

    const createBush = (x, z, s = 1) => {
      const bush = new THREE.Group();
      bush.position.set(x, -0.25, z);
      const puffs = [
        { ox: 0, oy: 0.45, oz: 0, r: 0.65 },
        { ox: 0.45, oy: 0.35, oz: 0.25, r: 0.48 },
        { ox: -0.4, oy: 0.35, oz: -0.2, r: 0.5 },
      ];
      puffs.forEach((p, idx) => {
        const m = new THREE.Mesh(
          new THREE.DodecahedronGeometry(p.r * s, 1),
          idx === 1 ? leafMat2 : leafMat1
        );
        m.position.set(p.ox * s, p.oy * s, p.oz * s);
        m.castShadow = true;
        m.receiveShadow = true;
        bush.add(m);
      });
      decorGroup.add(bush);
    };

    const createRock = (x, z, s = 1) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * s, 0), rockMat);
      rock.position.set(x, -0.05, z);
      rock.scale.set(1.2, 0.7, 1.0);
      rock.rotation.set(0.2, x, 0.1);
      rock.castShadow = true;
      rock.receiveShadow = true;
      decorGroup.add(rock);
    };

    // Trees outside the board perimeter
    createPalmTree(-10.8, -10.5, 4.4, 1.05);
    createPalmTree(11.0, -10.2, 4.8, 1.1);
    createPalmTree(-11.2, 9.8, 3.9, 0.95);
    createPalmTree(10.8, 10.2, 4.1, 1.0);
    createPalmTree(-12.2, -1.5, 4.5, 1.0);
    createPalmTree(12.2, 1.2, 4.2, 0.95);

    // Bushes and rocks around the wooden frame
    createBush(-10.2, -6.2, 1.0);
    createBush(10.3, -5.8, 1.1);
    createBush(-10.5, 4.8, 1.15);
    createBush(10.4, 5.5, 0.95);
    createBush(-5.5, -10.8, 1.0);
    createBush(5.8, -10.6, 1.1);

    createRock(-10.4, 1.2, 0.9);
    createRock(10.5, -2.1, 1.05);
    createRock(2.5, -10.7, 0.85);
    createRock(-3.2, 10.6, 0.8);

    this.scene.add(decorGroup);
  }

  _initEggMesh() {
    this.eggGeo = createEggGeometry();
    this.eggMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#f59e0b',
      emissiveIntensity: 0.16,
      roughness: 0.25,
      metalness: 0.05,
    });
    this.eggGroup = new THREE.Group();
    this.scene.add(this.eggGroup);
  }

  _clearEggs() {
    for (const egg of this.eggs) {
      this.eggGroup.remove(egg.mesh);
      if (egg.sprite) {
        if (egg.sprite.material.map) {
          egg.sprite.material.map.dispose();
        }
        egg.sprite.material.dispose();
        this.eggGroup.remove(egg.sprite);
      }
    }
    this.eggs = [];
  }

  _createEggEntity(gx, gz, label, orderIndex) {
    const mesh = new THREE.Mesh(this.eggGeo, this.eggMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const pos = gridToWorld(gx, gz);
    mesh.position.set(pos.x, 0.48, pos.z);
    this.eggGroup.add(mesh);

    let sprite = null;
    if (label !== null) {
      const spriteMat = new THREE.SpriteMaterial({
        map: createLetterTexture(label),
        transparent: true,
        depthTest: false,
      });
      sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(1.08, 1.08, 1);
      sprite.renderOrder = 10;
      sprite.position.set(pos.x, 1.5, pos.z);
      this.eggGroup.add(sprite);
    }

    return { x: gx, z: gz, label, orderIndex, mesh, sprite };
  }

  _createHeadMesh() {
    const head = new THREE.Group();

    const block = new THREE.Mesh(this.snakeBlockGeo, this.snakeMat);
    block.castShadow = true;
    block.receiveShadow = true;
    head.add(block);

    // Side eyes matching the reference snake (white ring + dark pupil)
    const whiteRingGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18);
    const pupilGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16);
    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.455, 0.08, 0.14);
      eyeGroup.rotation.z = Math.PI / 2;

      const white = new THREE.Mesh(whiteRingGeo, this.eyeWhiteMat);
      const pupil = new THREE.Mesh(pupilGeo, this.eyePupilMat);
      pupil.position.y = side * 0.01;
      eyeGroup.add(white);
      eyeGroup.add(pupil);
      head.add(eyeGroup);
    }

    // Clean subtle mouth line on the front (+Z)
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.03), this.mouthMat);
    mouth.position.set(0, -0.14, 0.455);
    head.add(mouth);

    return head;
  }

  _createBodyMesh(index) {
    const mesh = new THREE.Mesh(
      this.snakeBlockGeo,
      index % 2 === 0 ? this.snakeMat : this.snakeAltMat
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  _syncSnakeMeshes() {
    while (this.snakeGroup.children.length < this.snake.length) {
      const idx = this.snakeGroup.children.length;
      const mesh = idx === 0 ? this._createHeadMesh() : this._createBodyMesh(idx);
      this.snakeGroup.add(mesh);
    }
    while (this.snakeGroup.children.length > this.snake.length) {
      const last = this.snakeGroup.children[this.snakeGroup.children.length - 1];
      this.snakeGroup.remove(last);
    }
  }

  _resetState() {
    const center = Math.floor(GRID_SIZE / 2);
    this.snake = [
      { x: center, z: center },
      { x: center - 1, z: center },
      { x: center - 2, z: center },
    ];
    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.direction = DIRS.RIGHT;
    this.inputQueue = [];
    this.score = 0;
    this.targetIndex = 0;
    this.stepMs = this.baseStepMs;
    this.accumulator = 0;
    this.shakeTime = 0;
    this.eatPulseTime = 0;

    this._syncSnakeMeshes();
    this._spawnEggs();
    this._updateSnakeVisuals(1, 0);
    this.onScoreChange(0);
  }

  _getFreeCells(extraBlocked = [], excludeRowZ = null) {
    const occupied = new Set(this.snake.map((s) => `${s.x},${s.z}`));
    for (const b of extraBlocked) {
      occupied.add(`${b.x},${b.z}`);
    }
    for (const e of this.eggs) {
      occupied.add(`${e.x},${e.z}`);
    }
    const freeCells = [];
    for (let z = 0; z < GRID_SIZE; z++) {
      if (excludeRowZ !== null && z === excludeRowZ) continue;
      for (let x = 0; x < GRID_SIZE; x++) {
        if (!occupied.has(`${x},${z}`)) {
          freeCells.push({ x, z });
        }
      }
    }
    return freeCells;
  }

  _spawnEggs() {
    this._clearEggs();
    const head = this.snake[0];
    const frontBuffer = [
      { x: head.x + this.direction.x, z: head.z + this.direction.z },
      { x: head.x + this.direction.x * 2, z: head.z + this.direction.z * 2 },
    ];
    // In learning modes, keep the snake's starting row completely clear of eggs
    const freeCells = this._getFreeCells(frontBuffer, this.targets ? head.z : null);
    if (freeCells.length === 0) return;

    if (this.targets) {
      for (let i = 0; i < this.targets.length && freeCells.length > 0; i++) {
        const pickIdx = Math.floor(Math.random() * freeCells.length);
        const pick = freeCells.splice(pickIdx, 1)[0];
        this.eggs.push(this._createEggEntity(pick.x, pick.z, this.targets[i], i));
      }
    } else {
      const pick = freeCells[Math.floor(Math.random() * freeCells.length)];
      this.eggs.push(this._createEggEntity(pick.x, pick.z, null, 0));
    }
  }

  _spawnCelebration(worldX, worldZ) {
    // 1. Colorful jungle confetti burst
    const colors = ['#fde047', '#4ade80', '#38bdf8', '#fb923c', '#f472b6'];
    const geo = new THREE.SphereGeometry(0.095, 8, 8);
    for (let i = 0; i < 22; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(worldX, 0.5, worldZ);
      const angle = (Math.PI * 2 * i) / 22 + Math.random() * 0.25;
      const speed = 2.4 + Math.random() * 2.8;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.0 + Math.random() * 2.4,
        vz: Math.sin(angle) * speed,
        life: 0.65,
        maxLife: 0.65,
      });
    }

    // 2. Expanding celebration shockwave ring on the grass
    const ringGeo = new THREE.RingGeometry(0.25, 0.42, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(worldX, 0.05, worldZ);
    this.ringGroup.add(ringMesh);
    this.rings.push({
      mesh: ringMesh,
      life: 0.48,
      maxLife: 0.48,
    });

    // 3. Trigger happy wave along snake body
    this.eatPulseTime = 0.55;
  }

  start(options = {}) {
    this.setActive(true);
    this.baseStepMs = options.baseStepMs ?? BASE_STEP_MS;
    this.progressiveSpeed = options.progressiveSpeed ?? true;
    this.targets = Array.isArray(options.targets) ? [...options.targets] : null;
    this._resetState();
    this.state = 'playing';
  }

  setActive(isActive) {
    this.renderer.domElement.classList.toggle('hidden', !isActive);
  }

  resetToIdle() {
    this.targets = null;
    this.baseStepMs = BASE_STEP_MS;
    this.progressiveSpeed = true;
    this._resetState();
    this.state = 'idle';
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused';
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.lastTime = performance.now();
      this.state = 'playing';
    }
  }

  queueDirection(dir) {
    if (this.state !== 'playing') return;
    const lastPlanned =
      this.inputQueue.length > 0 ? this.inputQueue[this.inputQueue.length - 1] : this.direction;
    if (dir === lastPlanned || isOpposite(dir, lastPlanned)) return;
    if (this.inputQueue.length < 2) {
      this.inputQueue.push(dir);
    }
  }

  _pickSafeRerouteDir(head) {
    const candidates = Object.values(DIRS).filter((d) => !isOpposite(d, this.direction));
    const valid = candidates.filter((d) => {
      const nx = head.x + d.x;
      const nz = head.z + d.z;
      return nx >= 0 && nx < GRID_SIZE && nz >= 0 && nz < GRID_SIZE;
    });
    if (valid.length === 0) return this.direction;

    const bodySet = new Set(this.snake.slice(0, -1).map((s) => `${s.x},${s.z}`));
    const scored = valid.map((d) => {
      const nx = head.x + d.x;
      const nz = head.z + d.z;
      let score = 0;

      const egg = this.eggs.find((e) => e.x === nx && e.z === nz);
      if (egg && this.targets && egg.orderIndex !== this.targetIndex) {
        score += 100;
      }
      if (bodySet.has(`${nx},${nz}`)) {
        score += 50;
      }
      // Prefer turning inward toward the center of the board
      score += Math.hypot(nx - HALF_GRID, nz - HALF_GRID) * 0.1;
      return { d, score };
    });

    scored.sort((a, b) => a.score - b.score);
    return scored[0].d;
  }

  _step() {
    if (this.inputQueue.length > 0) {
      this.direction = this.inputQueue.shift();
    }

    const head = this.snake[0];
    let nextHead = {
      x: head.x + this.direction.x,
      z: head.z + this.direction.z,
    };

    const hitsWall =
      nextHead.x < 0 || nextHead.x >= GRID_SIZE || nextHead.z < 0 || nextHead.z >= GRID_SIZE;

    if (hitsWall) {
      if (this.targets) {
        // Learning mode: reroute cleanly along the board instead of dying
        this.direction = this._pickSafeRerouteDir(head);
        this.inputQueue = [];
        nextHead = {
          x: head.x + this.direction.x,
          z: head.z + this.direction.z,
        };
      } else {
        this._triggerGameOver('Hit the jungle wall');
        return;
      }
    }

    const hitEggIndex = this.eggs.findIndex((e) => e.x === nextHead.x && e.z === nextHead.z);
    const hitEgg = hitEggIndex >= 0 ? this.eggs[hitEggIndex] : null;

    if (hitEgg && this.targets && hitEgg.orderIndex !== this.targetIndex) {
      const expected = this.targets[this.targetIndex];
      this._triggerGameOver(`Wrong order! Find ${expected} first`);
      return;
    }

    const willEat = Boolean(hitEgg);

    // Self collision: only fatal in Classic Snake; in learning mode, only wrong-order eggs kill
    if (!this.targets) {
      const checkLength = willEat ? this.snake.length : this.snake.length - 1;
      for (let i = 0; i < checkLength; i++) {
        if (this.snake[i].x === nextHead.x && this.snake[i].z === nextHead.z) {
          this._triggerGameOver('Ran into yourself');
          return;
        }
      }
    }

    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.snake.unshift(nextHead);

    if (willEat) {
      const worldEgg = gridToWorld(hitEgg.x, hitEgg.z);
      this._spawnCelebration(worldEgg.x, worldEgg.z);
      const eatenLabel = hitEgg.label;

      this.eggGroup.remove(hitEgg.mesh);
      if (hitEgg.sprite) {
        if (hitEgg.sprite.material.map) {
          hitEgg.sprite.material.map.dispose();
        }
        hitEgg.sprite.material.dispose();
        this.eggGroup.remove(hitEgg.sprite);
      }
      this.eggs.splice(hitEggIndex, 1);

      this.score += 1;
      if (this.progressiveSpeed) {
        this.stepMs = Math.max(MIN_STEP_MS, this.baseStepMs - this.score * SPEED_STEP_MS);
      }
      this.onScoreChange(this.score);
      this.onEat(eatenLabel);
      this._syncSnakeMeshes();

      if (this.targets) {
        this.targetIndex += 1;
        if (this.targetIndex >= this.targets.length) {
          this.state = 'won';
          this.onWin(this.score);
          return;
        }
      } else {
        this._spawnEggs();
      }
    } else {
      this.snake.pop();
    }
  }

  _triggerGameOver(reason) {
    this.state = 'gameover';
    this.shakeTime = 0.28;
    this.onGameOver(this.score, reason);
  }

  _updateSnakeVisuals(t) {
    const count = this.snake.length;
    if (count === 0) return;

    const pulseProgress = this.eatPulseTime > 0 ? 1 - this.eatPulseTime / 0.55 : -1;

    for (let i = 0; i < count; i++) {
      const mesh = this.snakeGroup.children[i];
      if (!mesh) continue;

      const curr = this.snake[i];
      const prev = this.prevSnake[Math.min(i, this.prevSnake.length - 1)] || curr;

      const gx = THREE.MathUtils.lerp(prev.x, curr.x, t);
      const gz = THREE.MathUtils.lerp(prev.z, curr.z, t);
      const pos = gridToWorld(gx, gz);

      // Celebration bounce wave traveling down the snake after eating an egg
      let pulseBoost = 0;
      if (pulseProgress >= 0) {
        const wavePos = pulseProgress * (count + 2);
        const dist = Math.abs(i - wavePos);
        if (dist < 1.6) {
          pulseBoost = Math.cos((dist / 1.6) * (Math.PI / 2)) * 0.22;
        }
      }

      mesh.position.set(pos.x, 0.42 + pulseBoost * 0.5, pos.z);
      mesh.scale.setScalar(1 + pulseBoost * 0.25);

      if (i === 0) {
        mesh.rotation.y = Math.atan2(this.direction.x, this.direction.z);
      } else {
        const ahead = this.snake[i - 1];
        const dx = ahead.x - curr.x;
        const dz = ahead.z - curr.z;
        if (dx !== 0 || dz !== 0) {
          mesh.rotation.y = Math.atan2(dx, dz);
        }
      }
    }
  }

  _updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particleGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 10.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
      p.mesh.material.opacity = ratio;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.ringGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      const scale = 1 + progress * 3.8;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - progress) * 0.9;
    }

    if (this.eatPulseTime > 0) {
      this.eatPulseTime = Math.max(0, this.eatPulseTime - dt);
    }
  }

  _animate(now) {
    this._rafId = requestAnimationFrame(this._animate);
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    const timeSec = now * 0.001;

    if (this.state === 'playing') {
      this.accumulator += dt * 1000;
      while (this.accumulator >= this.stepMs && this.state === 'playing') {
        this.accumulator -= this.stepMs;
        this._step();
      }
      const alpha = this.state === 'playing' ? Math.min(this.accumulator / this.stepMs, 1) : 1;
      this._updateSnakeVisuals(alpha, timeSec);
    } else {
      this._updateSnakeVisuals(1, timeSec);
    }

    // All eggs gently bob uniformly (no hint for which letter is next)
    for (let i = 0; i < this.eggs.length; i++) {
      const egg = this.eggs[i];
      const floatY = Math.sin(timeSec * 3.0 + i * 0.9) * 0.065;
      egg.mesh.position.y = 0.48 + floatY;
      egg.mesh.rotation.y = timeSec * 1.1 + i * 0.5;
      if (egg.sprite) {
        egg.sprite.position.y = 1.5 + floatY;
      }
    }

    this._updateEffects(dt);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const intensity = (this.shakeTime / 0.28) * 0.28;
      this.camera.position.set(
        this.baseCamPos.x + (Math.random() - 0.5) * intensity,
        this.baseCamPos.y + (Math.random() - 0.5) * intensity,
        this.baseCamPos.z + (Math.random() - 0.5) * intensity
      );
    } else {
      this.camera.position.copy(this.baseCamPos);
    }

    this.renderer.render(this.scene, this.camera);
  }

  _bindEvents() {
    this._onResize = () => {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this._updateCameraForAspect(width / height);
      this.renderer.setSize(width, height);
    };
    window.addEventListener('resize', this._onResize);

    let touchStartX = 0;
    let touchStartY = 0;
    this._onTouchStart = (e) => {
      if (e.touches.length > 0) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    };
    this._onTouchEnd = (e) => {
      if (this.state !== 'playing' || e.changedTouches.length === 0) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        this.queueDirection(dx > 0 ? DIRS.RIGHT : DIRS.LEFT);
      } else {
        this.queueDirection(dy > 0 ? DIRS.DOWN : DIRS.UP);
      }
    };

    const dom = this.renderer.domElement;
    dom.addEventListener('touchstart', this._onTouchStart, { passive: true });
    dom.addEventListener('touchend', this._onTouchEnd, { passive: true });
  }

  dispose() {
    cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}

export { DIRS };
