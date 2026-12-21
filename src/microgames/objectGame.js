import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function createBeachBallTexture() {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const colors = ['#ef4444', '#ffffff', '#3b82f6', '#facc15', '#22c55e', '#ffffff'];
  const stripeW = width / colors.length;
  colors.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(idx * stripeW, 0, stripeW + 1, height);
  });

  // White polar caps
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height * 0.14);
  ctx.fillRect(0, height * 0.86, width, height * 0.14);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildBallMesh() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: createBeachBallTexture(),
    roughness: 0.25,
    metalness: 0.05,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.82, 28, 28), mat);
  sphere.position.y = 0.84;
  sphere.castShadow = true;
  group.add(sphere);
  return group;
}

function buildChairMesh() {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#c27832', roughness: 0.72 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 });

  // Seat
  const seat = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.15, 1.08, 3, 0.04), woodMat);
  seat.position.set(0, 0.72, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // Four legs
  const legGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.72, 10);
  const legOffsets = [
    [-0.44, -0.4],
    [0.44, -0.4],
    [-0.44, 0.4],
    [0.44, 0.4],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, darkWoodMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  // Backrest posts
  const postGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.08, 10);
  for (const px of [-0.44, 0.44]) {
    const post = new THREE.Mesh(postGeo, darkWoodMat);
    post.position.set(px, 1.26, -0.42);
    post.castShadow = true;
    group.add(post);
  }

  // Backrest slats
  const slatGeo = new RoundedBoxGeometry(0.96, 0.22, 0.1, 2, 0.03);
  for (const sy of [1.14, 1.56]) {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(0, sy, -0.42);
    slat.castShadow = true;
    group.add(slat);
  }

  return group;
}

function buildCupMesh() {
  const group = new THREE.Group();
  const cupMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.22 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.25 });
  const drinkMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.35 });

  // Mug body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.45, 1.18, 28), cupMat);
  body.position.y = 0.59;
  body.castShadow = true;
  group.add(body);

  // Rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.055, 12, 28), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.17;
  group.add(rim);

  // Drink inside
  const drink = new THREE.Mesh(new THREE.CircleGeometry(0.49, 24), drinkMat);
  drink.rotation.x = -Math.PI / 2;
  drink.position.y = 1.16;
  group.add(drink);

  // Handle
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.075, 12, 24, Math.PI * 1.1),
    cupMat
  );
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.5, 0.62, 0);
  handle.castShadow = true;
  group.add(handle);

  return group;
}

function buildBookMesh() {
  const group = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ color: '#6366f1', roughness: 0.55 });
  const spineMat = new THREE.MeshStandardMaterial({ color: '#4338ca', roughness: 0.6 });
  const pagesMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3 });

  const book = new THREE.Group();
  book.position.y = 0.82;
  book.rotation.x = -0.35;

  // Pages block
  const pages = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.44, 0.32), pagesMat);
  pages.position.x = 0.03;
  pages.castShadow = true;
  book.add(pages);

  // Front & back covers
  const coverGeo = new RoundedBoxGeometry(1.22, 1.54, 0.06, 2, 0.02);
  const frontCover = new THREE.Mesh(coverGeo, coverMat);
  frontCover.position.z = 0.19;
  frontCover.castShadow = true;
  book.add(frontCover);

  const backCover = new THREE.Mesh(coverGeo, coverMat);
  backCover.position.z = -0.19;
  backCover.castShadow = true;
  book.add(backCover);

  // Spine
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.12, 1.54, 0.44, 2, 0.03), spineMat);
  spine.position.x = -0.57;
  spine.castShadow = true;
  book.add(spine);

  // Gold label emblem on front cover
  const label = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.42, 0.03, 2, 0.01), goldMat);
  label.position.set(0.05, 0.2, 0.225);
  book.add(label);

  group.add(book);
  return group;
}

function buildAppleMesh() {
  const group = new THREE.Group();
  const appleMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    roughness: 0.22,
    metalness: 0.05,
  });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.55 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.74, 28, 24), appleMat);
  body.scale.set(1.06, 0.92, 1.06);
  body.position.y = 0.72;
  body.castShadow = true;
  group.add(body);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.36, 10), stemMat);
  stem.position.set(0.02, 1.44, 0);
  stem.rotation.z = -0.18;
  stem.castShadow = true;
  group.add(stem);

  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), leafMat);
  leaf.scale.set(1.3, 0.25, 0.7);
  leaf.position.set(0.24, 1.48, 0);
  leaf.rotation.z = 0.45;
  leaf.castShadow = true;
  group.add(leaf);

  return group;
}

const OBJECT_BUILDERS = {
  ball: buildBallMesh,
  chair: buildChairMesh,
  cup: buildCupMesh,
  book: buildBookMesh,
  apple: buildAppleMesh,
};

export class ObjectIdentifyGame {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onQuestionChange = callbacks.onQuestionChange || (() => {});
    this.onObjectTap = callbacks.onObjectTap || (() => {});
    this.onCorrect = callbacks.onCorrect || (() => {});
    this.onWrong = callbacks.onWrong || (() => {});
    this.onWin = callbacks.onWin || (() => {});
    this.onGameOver = callbacks.onGameOver || (() => {});

    this.active = false;
    this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'won' | 'gameover'
    this.levelConfig = null;
    this.queue = [];
    this.questionIndex = 0;
    this.lives = 3;
    this.currentItem = null;
    this.locked = false;

    this.lastTime = 0;
    this.shakeTime = 0;
    this.celebrateTime = 0;
    this.tapBounceTime = 0;
    this.currentMesh = null;
    this.particles = [];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this._initScene();
    this._initEnvironment();
    this._bindEvents();

    this.renderer.domElement.classList.add('hidden');
    this.lastTime = performance.now();
    this._animate = this._animate.bind(this);
    this._rafId = requestAnimationFrame(this._animate);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b2217');
    this.scene.fog = new THREE.Fog('#0b2217', 16, 34);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    this._updateCameraForAspect(width / height);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight('#ecfccb', '#052e16', 1.1);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.55);
    keyLight.position.set(5, 11, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    this.scene.add(keyLight);
  }

  _updateCameraForAspect(aspect) {
    const scale = aspect < 1 ? 1 / Math.max(aspect, 0.65) : 1;
    this.baseCamPos = new THREE.Vector3(0, 3.6 * scale, 6.2 * scale);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0.85, 0);
  }

  _initEnvironment() {
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(16, 40),
      new THREE.MeshStandardMaterial({ color: '#1e462a', roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Wooden display pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.65, 0.34, 28),
      new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.82 })
    );
    pedestal.position.y = 0.17;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    this.scene.add(pedestal);

    const topPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.28, 1.28, 0.05, 28),
      new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.88 })
    );
    topPad.position.y = 0.35;
    topPad.receiveShadow = true;
    this.scene.add(topPad);

    // Background trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 });
    const treePositions = [
      [-5.2, -4.8],
      [5.2, -4.8],
      [-6.8, -1.2],
      [6.8, -1.2],
    ];
    for (const [tx, tz] of treePositions) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.2, 10), trunkMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      tree.add(trunk);

      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.0, 8), leafMat);
      crown.position.y = 3.5;
      crown.castShadow = true;
      tree.add(crown);
      this.scene.add(tree);
    }

    this.objectGroup = new THREE.Group();
    this.objectGroup.position.y = 0.38;
    this.scene.add(this.objectGroup);

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);
  }

  setActive(isActive) {
    this.active = isActive;
    this.renderer.domElement.classList.toggle('hidden', !isActive);
    if (!isActive) {
      this.state = 'idle';
    }
  }

  start(levelConfig) {
    this.levelConfig = levelConfig;
    this.queue = [...levelConfig.items].sort(() => Math.random() - 0.5);
    this.questionIndex = 0;
    this.lives = 3;
    this.locked = false;
    this.state = 'playing';
    this.setActive(true);
    this._nextQuestion();
  }

  pause() {
    if (this.state === 'playing') this.state = 'paused';
  }

  resume() {
    if (this.state === 'paused') {
      this.lastTime = performance.now();
      this.state = 'playing';
    }
  }

  _clearObject() {
    while (this.objectGroup.children.length > 0) {
      this.objectGroup.remove(this.objectGroup.children[0]);
    }
    this.currentMesh = null;
  }

  _nextQuestion() {
    this._clearObject();
    this.locked = false;
    this.tapBounceTime = 0;

    const item = this.queue[this.questionIndex];
    this.currentItem = item;

    const builder = OBJECT_BUILDERS[item.id];
    if (builder) {
      this.currentMesh = builder();
      this.objectGroup.add(this.currentMesh);
    }

    // Build 3 unique options including the correct one
    const distractors = this.levelConfig.items
      .filter((it) => it.id !== item.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 2);
    const options = [item, ...distractors].sort(() => Math.random() - 0.5);

    this.onQuestionChange({
      item,
      options,
      questionIndex: this.questionIndex,
      totalQuestions: this.queue.length,
      lives: this.lives,
    });
  }

  _spawnConfetti() {
    const colors = ['#fde047', '#4ade80', '#38bdf8', '#fb923c', '#f472b6'];
    const geo = new THREE.SphereGeometry(0.09, 8, 8);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((Math.random() - 0.5) * 1.6, 1.5, 0);
      const angle = (Math.PI * 2 * i) / 24;
      const speed = 2.0 + Math.random() * 2.2;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.0 + Math.random() * 2.2,
        vz: Math.sin(angle) * speed,
        life: 0.7,
        maxLife: 0.7,
      });
    }
  }

  submitAnswer(selectedId) {
    if (this.state !== 'playing' || this.locked || !this.currentItem) return;

    if (selectedId === this.currentItem.id) {
      this.locked = true;
      this.celebrateTime = 0.75;
      this._spawnConfetti();
      this.onCorrect(this.currentItem);

      setTimeout(() => {
        if (this.state !== 'playing') return;
        this.questionIndex += 1;
        if (this.questionIndex >= this.queue.length) {
          this.state = 'won';
          this.onWin();
        } else {
          this._nextQuestion();
        }
      }, 950);
    } else {
      this.lives -= 1;
      this.shakeTime = 0.25;
      this.onWrong(this.lives);
      if (this.lives <= 0) {
        this.state = 'gameover';
        this.onGameOver('Out of hearts!');
      }
    }
  }

  _animate(now) {
    this._rafId = requestAnimationFrame(this._animate);
    if (!this.active) return;

    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    const timeSec = now * 0.001;

    if (this.currentMesh) {
      if (this.tapBounceTime > 0) {
        this.tapBounceTime = Math.max(0, this.tapBounceTime - dt);
      }
      const tapBounce = this.tapBounceTime > 0 ? Math.sin((this.tapBounceTime / 0.35) * Math.PI) * 0.45 : 0;
      const celebrateBounce =
        this.celebrateTime > 0 ? Math.sin((this.celebrateTime / 0.75) * Math.PI) * 0.55 : 0;

      this.currentMesh.position.y = Math.sin(timeSec * 2.2) * 0.05 + tapBounce + celebrateBounce;
      this.currentMesh.rotation.y = timeSec * 0.85;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particleGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
      p.mesh.material.opacity = ratio;
    }

    if (this.celebrateTime > 0) this.celebrateTime = Math.max(0, this.celebrateTime - dt);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const intensity = (this.shakeTime / 0.25) * 0.18;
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

    this._onPointerDown = (e) => {
      if (!this.active || this.state !== 'playing' || !this.currentMesh) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const hits = this.raycaster.intersectObjects(this.objectGroup.children, true);
      if (hits.length > 0) {
        this.tapBounceTime = 0.35;
        this.onObjectTap(this.currentItem);
      }
    };
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
  }
}
