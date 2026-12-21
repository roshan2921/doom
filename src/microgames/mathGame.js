import * as THREE from 'three';

function createEggGeometry() {
  const points = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.5) * 0.82;
    const sinT = Math.sin(t * Math.PI);
    const taper = 1 - 0.22 * (t - 0.35);
    const r = 0.3 * sinT * taper;
    points.push(new THREE.Vector2(Math.max(0, r), y));
  }
  const geom = new THREE.LatheGeometry(points, 20);
  geom.computeVertexNormals();
  return geom;
}

function createNumberBadgeTexture(text, bg = '#fef3c7', border = '#d97706') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = border;
  ctx.stroke();

  const str = String(text);
  ctx.fillStyle = '#1c1917';
  ctx.font = `800 ${str.length > 1 ? 108 : 132}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, size / 2, size / 2 + 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class JungleMathGame {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onQuestionChange = callbacks.onQuestionChange || (() => {});
    this.onEggCount = callbacks.onEggCount || (() => {});
    this.onCorrect = callbacks.onCorrect || (() => {});
    this.onWrong = callbacks.onWrong || (() => {});
    this.onWin = callbacks.onWin || (() => {});
    this.onGameOver = callbacks.onGameOver || (() => {});

    this.active = false;
    this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'won' | 'gameover'
    this.levelConfig = null;
    this.questionIndex = 0;
    this.lives = 3;
    this.currentProblem = null;
    this.locked = false;
    this.tapCount = 0;

    this.lastTime = 0;
    this.shakeTime = 0;
    this.celebrateTime = 0;
    this.questionElapsed = 0;

    this.visualEggs = [];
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
    this.scene.fog = new THREE.Fog('#0b2217', 18, 36);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this._updateCameraForAspect(width / height);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight('#d9f99d', '#052e16', 1.0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.5);
    keyLight.position.set(6, 14, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    const d = 10;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    this.scene.add(keyLight);
  }

  _updateCameraForAspect(aspect) {
    const scale = aspect < 1 ? 1 / Math.max(aspect, 0.6) : 1;
    this.baseCamPos = new THREE.Vector3(0, 7.2 * scale, 9.6 * scale);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0.35, 0.4);
  }

  _getTenFrameSlotPos(slotIndex) {
    const col = slotIndex % 5; // 0..4
    const row = Math.floor(slotIndex / 5); // 0 (top), 1 (bottom)
    return {
      x: (col - 2) * 1.28,
      z: -1.15 + row * 1.28,
    };
  }

  _initEnvironment() {
    // Lush jungle clearing ground
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(18, 40),
      new THREE.MeshStandardMaterial({ color: '#1e462a', roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Kindergarten 2x5 Wooden Ten-Frame Tray
    const trayMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.85 });
    const slotMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.7 });

    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.28, 3.05), trayMat);
    trayBase.position.set(0, 0.14, -0.51);
    trayBase.castShadow = true;
    trayBase.receiveShadow = true;
    this.scene.add(trayBase);

    // 10 visible Ten-Frame slots (2 rows x 5 columns)
    const slotGeo = new THREE.BoxGeometry(1.06, 0.06, 1.06);
    const ringGeo = new THREE.RingGeometry(0.36, 0.44, 24);
    for (let i = 0; i < 10; i++) {
      const { x, z } = this._getTenFrameSlotPos(i);
      const pad = new THREE.Mesh(slotGeo, slotMat);
      pad.position.set(x, 0.29, z);
      pad.receiveShadow = true;
      this.scene.add(pad);

      const ring = new THREE.Mesh(ringGeo, rimMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.33, z);
      this.scene.add(ring);
    }

    // Decorative jungle trees in background
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 });
    const treePositions = [
      [-6.8, -5.5],
      [6.8, -5.5],
      [-8.2, -1.5],
      [8.2, -1.5],
    ];
    for (const [tx, tz] of treePositions) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 3.6, 10), trunkMat);
      trunk.position.y = 1.8;
      trunk.castShadow = true;
      tree.add(trunk);

      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.2, 8), leafMat);
      crown.position.y = 3.9;
      crown.castShadow = true;
      tree.add(crown);
      this.scene.add(tree);
    }

    this.eggGeo = createEggGeometry();
    this.goldEggMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#f59e0b',
      emissiveIntensity: 0.2,
      roughness: 0.25,
    });
    this.greenEggMat = new THREE.MeshStandardMaterial({
      color: '#bbf7d0',
      emissive: '#22c55e',
      emissiveIntensity: 0.18,
      roughness: 0.25,
    });
    this.countedEggMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#eab308',
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });

    this.visualGroup = new THREE.Group();
    this.scene.add(this.visualGroup);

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

  _generateProblem() {
    const { op, maxVal } = this.levelConfig;
    const useAdd = op === 'add' || (op === 'mix' && Math.random() < 0.5);

    let a, b, answer, symbol;
    if (useAdd) {
      answer = Math.floor(Math.random() * (maxVal - 1)) + 2; // 2..maxVal
      a = Math.floor(Math.random() * (answer - 1)) + 1;
      b = answer - a;
      symbol = '+';
    } else {
      a = Math.floor(Math.random() * (maxVal - 1)) + 2; // 2..maxVal
      b = Math.floor(Math.random() * (a - 1)) + 1;
      answer = a - b;
      symbol = '−';
    }

    const opts = new Set([answer]);
    while (opts.size < 3) {
      const offset = Math.floor(Math.random() * 5) - 2;
      const cand = Math.max(0, Math.min(maxVal + 1, answer + offset));
      if (cand !== answer) opts.add(cand);
    }
    const options = Array.from(opts).sort(() => Math.random() - 0.5);

    return { a, b, symbol, answer, options, isAdd: useAdd };
  }

  _clearVisuals() {
    for (const item of this.visualEggs) {
      if (item.mesh.material !== this.goldEggMat && item.mesh.material !== this.greenEggMat && item.mesh.material !== this.countedEggMat) {
        item.mesh.material.dispose();
      }
    }
    while (this.visualGroup.children.length > 0) {
      this.visualGroup.remove(this.visualGroup.children[0]);
    }
    this.visualEggs = [];
  }

  _nextQuestion() {
    this._clearVisuals();
    this.locked = false;
    this.tapCount = 0;
    this.questionElapsed = 0;
    this.currentProblem = this._generateProblem();
    const { a, b, isAdd, options } = this.currentProblem;

    // Populate the 2x5 Ten-Frame
    if (isAdd) {
      for (let i = 0; i < a + b; i++) {
        const { x, z } = this._getTenFrameSlotPos(i);
        const baseMat = i < a ? this.goldEggMat : this.greenEggMat;
        const mesh = new THREE.Mesh(this.eggGeo, baseMat);
        mesh.position.set(x, 0.72, z);
        mesh.castShadow = true;
        mesh.userData.eggIndex = i;
        this.visualGroup.add(mesh);
        this.visualEggs.push({
          mesh,
          baseX: x,
          baseY: 0.72,
          baseZ: z,
          isTakenAway: false,
          counted: false,
          bounceTime: 0,
          phase: i * 0.45,
        });
      }
    } else {
      // Subtraction: show all 'a' eggs first, then last 'b' eggs hop away!
      for (let i = 0; i < a; i++) {
        const { x, z } = this._getTenFrameSlotPos(i);
        const isTakenAway = i >= a - b;
        const mat = isTakenAway
          ? new THREE.MeshStandardMaterial({
              color: '#fef3c7',
              emissive: '#f59e0b',
              emissiveIntensity: 0.2,
              roughness: 0.25,
              transparent: true,
              opacity: 1,
            })
          : this.goldEggMat;
        const mesh = new THREE.Mesh(this.eggGeo, mat);
        mesh.position.set(x, 0.72, z);
        mesh.castShadow = true;
        if (!isTakenAway) {
          mesh.userData.eggIndex = i;
        }
        this.visualGroup.add(mesh);
        this.visualEggs.push({
          mesh,
          baseX: x,
          baseY: 0.72,
          baseZ: z,
          isTakenAway,
          takeAwayOrder: i - (a - b),
          counted: false,
          bounceTime: 0,
          phase: i * 0.45,
        });
      }
    }

    this.onQuestionChange({
      problem: this.currentProblem,
      questionIndex: this.questionIndex,
      totalQuestions: this.levelConfig.questions,
      lives: this.lives,
    });
  }

  _spawnConfetti() {
    const colors = ['#fde047', '#4ade80', '#38bdf8', '#fb923c', '#f472b6'];
    const geo = new THREE.SphereGeometry(0.11, 8, 8);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((Math.random() - 0.5) * 3.0, 1.4, -1.0);
      const angle = (Math.PI * 2 * i) / 24;
      const speed = 2.5 + Math.random() * 2.5;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.2 + Math.random() * 2.5,
        vz: Math.sin(angle) * speed,
        life: 0.7,
        maxLife: 0.7,
      });
    }
  }

  submitAnswer(value) {
    if (this.state !== 'playing' || this.locked || !this.currentProblem) return;

    if (value === this.currentProblem.answer) {
      this.locked = true;
      this.celebrateTime = 0.75;
      this._spawnConfetti();
      this.onCorrect(value, this.currentProblem);

      setTimeout(() => {
        if (this.state !== 'playing') return;
        this.questionIndex += 1;
        if (this.questionIndex >= this.levelConfig.questions) {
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
    if (this.state === 'playing') {
      this.questionElapsed += dt;
    }

    const jumpBoost = this.celebrateTime > 0 ? Math.sin((this.celebrateTime / 0.75) * Math.PI) * 0.55 : 0;

    for (const item of this.visualEggs) {
      if (item.isTakenAway) {
        // Animate "take away" after 0.55s delay: hop up and fade out!
        const startDelay = 0.55 + item.takeAwayOrder * 0.18;
        if (this.questionElapsed > startDelay) {
          const prog = Math.min((this.questionElapsed - startDelay) / 0.65, 1);
          item.mesh.position.y = item.baseY + Math.sin(prog * Math.PI) * 0.9 + prog * 0.6;
          item.mesh.position.z = item.baseZ - prog * 1.1;
          item.mesh.material.opacity = Math.max(0, 1 - prog);
          item.mesh.scale.setScalar(Math.max(0.01, 1 - prog * 0.45));
          if (prog >= 1) item.mesh.visible = false;
        } else {
          item.mesh.position.y = item.baseY + Math.sin(timeSec * 2.8 + item.phase) * 0.04;
        }
      } else {
        if (item.bounceTime > 0) {
          item.bounceTime = Math.max(0, item.bounceTime - dt);
        }
        const tapBounce = item.bounceTime > 0 ? Math.sin((item.bounceTime / 0.32) * Math.PI) * 0.42 : 0;
        item.mesh.position.y =
          item.baseY + Math.sin(timeSec * 2.8 + item.phase) * 0.04 + jumpBoost + tapBounce;
        item.mesh.rotation.y = timeSec * 0.9 + item.phase;
      }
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
      const intensity = (this.shakeTime / 0.25) * 0.22;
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
      if (!this.active || this.state !== 'playing') return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // Check tap-to-count Ten-Frame eggs
      const eggHits = this.raycaster.intersectObjects(this.visualGroup.children, false);
      if (eggHits.length > 0) {
        const idx = eggHits[0].object.userData.eggIndex;
        if (typeof idx === 'number' && this.visualEggs[idx] && !this.visualEggs[idx].isTakenAway) {
          const item = this.visualEggs[idx];
          item.bounceTime = 0.32;
          if (!item.counted) {
            item.counted = true;
            item.mesh.material = this.countedEggMat;
            this.tapCount += 1;
            this.onEggCount(this.tapCount);
          }
        }
      }
    };
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
  }
}
