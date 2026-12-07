(function (global) {
  "use strict";

  const STAGE_X = 4.2;
  const STAGE_Z = 0.6;
  const SIGN_ACCENTS = ["#ff5da2", "#ffd23f", "#38b6ff", "#9b5de5", "#4ade80"];

  function roundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function splitEquation(text) {
    if (text.length <= 15) return [text];
    const eqIdx = text.indexOf("=");
    const ops = [" + ", " − ", " × ", " ÷ "];
    const mid = Math.floor(text.length / 2);
    let bestIdx = -1;
    let bestDist = Infinity;

    for (let i = 3; i < text.length - 3; i++) {
      const sub = text.slice(i, i + 3);
      if (ops.includes(sub) || (i === eqIdx - 1 && text[eqIdx] === "=")) {
        const d = Math.abs(i - mid);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
    }
    if (bestIdx > 0) {
      return [text.slice(0, bestIdx).trim(), text.slice(bestIdx).trim()];
    }
    return [text];
  }

  function makeSymbolTexture(symbol, bgColor, textColor) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");

    ctx.fillStyle = bgColor;
    roundedRectPath(ctx, 14, 14, 228, 228, 42);
    ctx.fill();

    ctx.lineWidth = 14;
    ctx.strokeStyle = "#33325c";
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '800 132px "Baloo 2", "Arial Rounded MT Bold", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol, 128, 134);

    return new THREE.CanvasTexture(c);
  }

  class Signboard3D {
    constructor(scene) {
      this.group = new THREE.Group();
      this.group.position.set(0, 4.7, -1.6);

      // Podium below
      const podium = new THREE.Group();
      podium.position.set(0, -4.7, 0);
      const base1 = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.5, 0.45, 24),
        new THREE.MeshLambertMaterial({ color: "#ffd23f" })
      );
      base1.position.y = 0.22;
      base1.receiveShadow = true;
      const base2 = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 1.9, 0.35, 24),
        new THREE.MeshLambertMaterial({ color: "#ff5da2" })
      );
      base2.position.y = 0.6;
      base2.receiveShadow = true;

      const postMat = new THREE.MeshLambertMaterial({ color: "#7a4e2d" });
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 4.1, 10), postMat);
      postL.position.set(-1.55, 2.35, -0.22);
      postL.castShadow = true;
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 4.1, 10), postMat);
      postR.position.set(1.55, 2.35, -0.22);
      postR.castShadow = true;

      podium.add(base1, base2, postL, postR);
      this.group.add(podium);

      // Canvas texture for question
      this.canvas = document.createElement("canvas");
      this.canvas.width = 1024;
      this.canvas.height = 460;
      this.ctx = this.canvas.getContext("2d");
      this.texture = new THREE.CanvasTexture(this.canvas);

      const frameMat = new THREE.MeshLambertMaterial({ color: "#33325c" });
      const faceMat = new THREE.MeshBasicMaterial({ map: this.texture });
      this.boardGroup = new THREE.Group();

      const board = new THREE.Mesh(new THREE.BoxGeometry(5.3, 2.42, 0.18), [
        frameMat, frameMat, frameMat, frameMat, faceMat, frameMat,
      ]);
      board.castShadow = true;
      this.boardGroup.add(board);

      // Gold ring & pink flower topper
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.08, 12, 24),
        new THREE.MeshLambertMaterial({ color: "#ffd23f" })
      );
      ring.position.set(0, 1.48, 0);
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 12),
        new THREE.MeshLambertMaterial({ color: "#ff5da2" })
      );
      gem.position.set(0, 1.48, 0);
      this.boardGroup.add(ring, gem);

      // Garden corner blossoms on signboard
      for (const sx of [-2.45, 2.45]) {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 10, 8),
          new THREE.MeshLambertMaterial({ color: sx < 0 ? "#ff5da2" : "#38b6ff" })
        );
        fl.position.set(sx, 1.12, 0.12);
        this.boardGroup.add(fl);
      }

      this.group.add(this.boardGroup);
      scene.add(this.group);
      this.setText("準備…", 0);
    }

    setText(text, opCount) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = "#fffdf5";
      roundedRectPath(ctx, 16, 16, w - 32, h - 32, 48);
      ctx.fill();

      ctx.lineWidth = 18;
      ctx.strokeStyle = "#33325c";
      ctx.stroke();

      const accent = SIGN_ACCENTS[Math.abs(opCount || 0) % SIGN_ACCENTS.length];
      ctx.save();
      ctx.setLineDash([28, 18]);
      ctx.lineWidth = 12;
      ctx.strokeStyle = accent;
      roundedRectPath(ctx, 42, 42, w - 84, h - 84, 34);
      ctx.stroke();
      ctx.restore();

      const lines = splitEquation(text);
      ctx.fillStyle = "#33325c";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (lines.length === 1) {
        let fontSize = text.length > 12 ? 96 : 118;
        ctx.font = `900 ${fontSize}px "Baloo 2", "PingFang TC", "Microsoft JhengHei", sans-serif`;
        while (ctx.measureText(lines[0]).width > w - 130 && fontSize > 48) {
          fontSize -= 6;
          ctx.font = `900 ${fontSize}px "Baloo 2", "PingFang TC", "Microsoft JhengHei", sans-serif`;
        }
        ctx.fillText(lines[0], w / 2, h / 2 + 6);
      } else {
        let fontSize = 86;
        ctx.font = `900 ${fontSize}px "Baloo 2", "PingFang TC", "Microsoft JhengHei", sans-serif`;
        const maxW = Math.max(ctx.measureText(lines[0]).width, ctx.measureText(lines[1]).width);
        if (maxW > w - 140) {
          fontSize = Math.max(46, Math.floor(fontSize * ((w - 140) / maxW)));
          ctx.font = `900 ${fontSize}px "Baloo 2", "PingFang TC", "Microsoft JhengHei", sans-serif`;
        }
        ctx.fillText(lines[0], w / 2, h / 2 - fontSize * 0.62);
        ctx.fillText(lines[1], w / 2, h / 2 + fontSize * 0.66);
      }

      this.texture.needsUpdate = true;
    }

    update(t) {
      this.boardGroup.position.y = Math.sin(t * 2.1) * 0.1;
      this.boardGroup.rotation.z = Math.sin(t * 1.4) * 0.015;
    }
  }

  class AnswerDisplay3D {
    constructor(scene, x, z, accentColor) {
      this.group = new THREE.Group();
      this.group.position.set(x, 4.05, z);

      const postMat = new THREE.MeshLambertMaterial({ color: "#33325c" });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.8, 8), postMat);
      post.position.set(0, -2.0, -0.05);
      this.group.add(post);

      this.canvas = document.createElement("canvas");
      this.canvas.width = 512;
      this.canvas.height = 210;
      this.ctx = this.canvas.getContext("2d");
      this.texture = new THREE.CanvasTexture(this.canvas);
      this.accentColor = accentColor;

      const frameMat = new THREE.MeshLambertMaterial({ color: "#33325c" });
      const faceMat = new THREE.MeshBasicMaterial({ map: this.texture });
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.1, 0.12), [
        frameMat, frameMat, frameMat, frameMat, faceMat, frameMat,
      ]);
      this.group.add(board);
      scene.add(this.group);
      this.setValue("");
    }

    setValue(val) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = "#fffdf5";
      roundedRectPath(ctx, 10, 10, w - 20, h - 20, 28);
      ctx.fill();

      ctx.lineWidth = 12;
      ctx.strokeStyle = this.accentColor;
      ctx.stroke();

      ctx.fillStyle = "#33325c";
      ctx.font = '800 110px "Baloo 2", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const display = val ? `${val}_` : "_";
      ctx.fillText(display, w / 2, h / 2 + 6);
      this.texture.needsUpdate = true;
    }
  }

  class Keypad3D {
    constructor(scene, side, x, z, baseColor, onKey) {
      this.side = side;
      this.onKey = onKey;
      this.buttons = [];
      this.group = new THREE.Group();
      this.group.position.set(x, 1.88, z);
      this.group.rotation.x = -0.58;
      this.group.rotation.y = side === "left" ? 0.22 : -0.22;

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(3.1, 3.85, 0.34),
        new THREE.MeshLambertMaterial({ color: baseColor })
      );
      board.castShadow = true;
      board.receiveShadow = true;
      this.group.add(board);

      // Stand base anchoring keypad to the grass
      const stand = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.45, 0.9),
        new THREE.MeshLambertMaterial({ color: "#33325c" })
      );
      stand.position.set(0, -1.78, -0.25);
      stand.rotation.x = 0.58;
      this.group.add(stand);

      const layout = [
        ["1", "2", "3"],
        ["4", "5", "6"],
        ["7", "8", "9"],
        ["C", "0", "✓"],
      ];

      layout.forEach((row, r) => {
        row.forEach((key, c) => {
          const bg = key === "C" ? "#ff9f1c" : key === "✓" ? "#4ade80" : "#ffffff";
          const fg = key === "C" ? "#ffffff" : "#33325c";
          const tex = makeSymbolTexture(key, bg, fg);
          const sideMat = new THREE.MeshLambertMaterial({ color: bg });
          const faceMat = new THREE.MeshBasicMaterial({ map: tex });
          const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.82, 0.24), [
            sideMat, sideMat, sideMat, sideMat, faceMat, sideMat,
          ]);
          keyMesh.position.set((c - 1) * 0.96, (1.5 - r) * 0.92, 0.25);
          keyMesh.userData = { side, key, baseZ: 0.25, bounce: 0 };
          this.group.add(keyMesh);
          this.buttons.push(keyMesh);
        });
      });

      scene.add(this.group);
    }

    pressKey(key) {
      const mesh = this.buttons.find((b) => b.userData.key === key);
      if (mesh) {
        mesh.userData.bounce = 1;
      }
    }

    setVisible(v) {
      this.group.visible = v;
    }

    update(dt) {
      for (const b of this.buttons) {
        if (b.userData.bounce > 0) {
          b.userData.bounce = Math.max(0, b.userData.bounce - dt * 6);
          b.position.z = b.userData.baseZ - Math.sin(b.userData.bounce * Math.PI) * 0.14;
        } else {
          b.position.z = b.userData.baseZ;
        }
      }
    }
  }

  class AuraDisc {
    constructor(scene, x, z) {
      this.mesh = new THREE.Mesh(
        new THREE.RingGeometry(1.9, 2.75, 32),
        new THREE.MeshBasicMaterial({
          color: "#ef4444",
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
        })
      );
      this.mesh.rotation.x = -Math.PI / 2;
      this.mesh.position.set(x, 0.39, z);
      scene.add(this.mesh);
      this.flashTimer = 0;
      this.alarmActive = false;
    }

    flash() {
      this.flashTimer = 0.45;
    }

    startAlarm() {
      this.alarmActive = true;
    }

    stopAlarm() {
      this.alarmActive = false;
    }

    update(t, dt) {
      if (this.flashTimer > 0) {
        this.flashTimer = Math.max(0, this.flashTimer - dt);
        this.mesh.material.opacity = (this.flashTimer / 0.45) * 0.85;
      } else if (this.alarmActive) {
        this.mesh.material.opacity = 0.35 + Math.abs(Math.sin(t * 9)) * 0.55;
      } else {
        this.mesh.material.opacity = 0;
      }
    }
  }

  class ConfettiSystem {
    constructor(scene) {
      this.count = 150;
      const geo = new THREE.PlaneGeometry(0.24, 0.14);
      const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      this.mesh = new THREE.InstancedMesh(geo, mat, this.count);
      this.mesh.visible = false;
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

      const palette = ["#ff5da2", "#ffd23f", "#38b6ff", "#4ade80", "#9b5de5", "#ff9f1c"];
      this.particles = [];
      const dummy = new THREE.Object3D();
      for (let i = 0; i < this.count; i++) {
        this.mesh.setColorAt(i, new THREE.Color(palette[i % palette.length]));
        this.particles.push({
          x: 0, y: 0, z: 0,
          vx: 0, vy: 0, vz: 0,
          rx: 0, ry: 0, rz: 0,
          vrx: 0, vry: 0, vrz: 0,
          life: 0, maxLife: 1,
        });
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        this.mesh.setMatrixAt(i, dummy.matrix);
      }
      this.mesh.instanceColor.needsUpdate = true;
      this.dummy = dummy;
      this.active = false;
      scene.add(this.mesh);
    }

    burst(cx, cz) {
      this.active = true;
      this.mesh.visible = true;
      for (const p of this.particles) {
        p.x = cx + (Math.random() - 0.5) * 0.8;
        p.y = 2.0 + Math.random() * 0.5;
        p.z = cz + (Math.random() - 0.5) * 0.8;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 4.5;
        p.vx = Math.cos(angle) * speed;
        p.vy = 6.0 + Math.random() * 5.5;
        p.vz = Math.sin(angle) * speed;
        p.rx = Math.random() * Math.PI;
        p.ry = Math.random() * Math.PI;
        p.rz = Math.random() * Math.PI;
        p.vrx = (Math.random() - 0.5) * 14;
        p.vry = (Math.random() - 0.5) * 14;
        p.vrz = (Math.random() - 0.5) * 14;
        p.maxLife = 1.5 + Math.random() * 0.9;
        p.life = p.maxLife;
      }
    }

    update(dt) {
      if (!this.active) return;
      let anyAlive = false;
      const d = this.dummy;
      for (let i = 0; i < this.count; i++) {
        const p = this.particles[i];
        if (p.life > 0) {
          anyAlive = true;
          p.life -= dt;
          p.vy -= 14 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.rx += p.vrx * dt;
          p.ry += p.vry * dt;
          p.rz += p.vrz * dt;
          const s = Math.max(0, Math.min(1, p.life / 0.45));
          d.position.set(p.x, p.y, p.z);
          d.rotation.set(p.rx, p.ry, p.rz);
          d.scale.set(s, s, s);
        } else {
          d.scale.set(0, 0, 0);
        }
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
      }
      this.mesh.instanceMatrix.needsUpdate = true;
      if (!anyAlive) {
        this.active = false;
        this.mesh.visible = false;
      }
    }
  }

  class FryingPanSystem {
    constructor(scene, onImpact) {
      this.onImpact = onImpact;
      this.group = new THREE.Group();
      this.group.visible = false;

      const panMat = new THREE.MeshLambertMaterial({ color: "#d5dde5" });
      const rimMat = new THREE.MeshLambertMaterial({ color: "#9aa4af" });
      const gripMat = new THREE.MeshLambertMaterial({ color: "#33325c" });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.98, 0.34, 24), panMat);
      base.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.09, 10, 24), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.16;

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 1.55), rimMat);
      handle.position.set(0, 0.1, 1.78);
      handle.castShadow = true;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.65), gripMat);
      grip.position.set(0, 0.1, 2.35);

      this.group.add(base, rim, handle, grip);
      scene.add(this.group);

      // Golden shockwave ring
      this.ring = new THREE.Mesh(
        new THREE.RingGeometry(0.7, 1.25, 28),
        new THREE.MeshBasicMaterial({ color: "#ffcf3f", transparent: true, opacity: 0, side: THREE.DoubleSide })
      );
      this.ring.rotation.x = -Math.PI / 2;
      this.ring.visible = false;
      scene.add(this.ring);

      this.phase = "idle";
      this.vy = 0;
      this.restTimer = 0;
      this.ringTimer = 0;
      this.targetSide = "right";
    }

    drop(side, x, z) {
      this.targetSide = side;
      this.group.position.set(x, 14, z);
      this.group.rotation.y = 0;
      this.group.visible = true;
      this.phase = "fall";
      this.vy = 0;
    }

    update(dt) {
      if (this.ringTimer > 0) {
        this.ringTimer = Math.max(0, this.ringTimer - dt);
        const prog = 1 - this.ringTimer / 0.5;
        const sc = 1 + prog * 2.6;
        this.ring.scale.set(sc, sc, sc);
        this.ring.material.opacity = (1 - prog) * 0.9;
        if (this.ringTimer <= 0) this.ring.visible = false;
      }

      if (this.phase === "idle") return;

      if (this.phase === "fall") {
        this.vy += 60 * dt;
        this.group.position.y -= this.vy * dt;
        this.group.rotation.y += dt * 2;
        if (this.group.position.y <= 1.55) {
          this.group.position.y = 1.55;
          this.phase = "rest";
          this.restTimer = 0.75;
          this.ring.position.set(this.group.position.x, 0.42, this.group.position.z);
          this.ring.scale.set(1, 1, 1);
          this.ring.visible = true;
          this.ringTimer = 0.5;
          if (this.onImpact) this.onImpact(this.targetSide);
        }
      } else if (this.phase === "rest") {
        this.restTimer -= dt;
        if (this.restTimer <= 0) {
          this.phase = "rise";
          this.vy = 18;
        }
      } else if (this.phase === "rise") {
        this.group.position.y += this.vy * dt;
        this.group.rotation.y += dt * 5;
        if (this.group.position.y > 14.5) {
          this.phase = "idle";
          this.group.visible = false;
        }
      }
    }
  }

  class GardenArena3D {
    constructor(canvas, onKeypadInput) {
      this.canvas = canvas;
      this.onKeypadInput = onKeypadInput;

      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color("#87d4ff");
      this.scene.fog = new THREE.Fog("#a6e3ff", 28, 72);

      this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
      this.camPos = new THREE.Vector3(0, 8.2, 16.5);
      this.camLook = new THREE.Vector3(0, 1.8, 0);
      this.pose = "menu";
      this.shakeMag = 0;

      this._setupLights();
      this._buildGardenWorld();

      this.signboard = new Signboard3D(this.scene);
      this.displays = {
        left: new AnswerDisplay3D(this.scene, -6.1, 0.4, "#ff5da2"),
        right: new AnswerDisplay3D(this.scene, 6.1, 0.4, "#38b6ff"),
      };
      this.auras = {
        left: new AuraDisc(this.scene, -STAGE_X, STAGE_Z),
        right: new AuraDisc(this.scene, STAGE_X, STAGE_Z),
      };
      this.keypads = {
        left: new Keypad3D(this.scene, "left", -6.1, 2.0, "#ff5da2", onKeypadInput),
        right: new Keypad3D(this.scene, "right", 6.1, 2.0, "#38b6ff", onKeypadInput),
      };

      this.confetti = new ConfettiSystem(this.scene);
      this.fryingPan = new FryingPanSystem(this.scene, (loserSide) => {
        if (this.chars[loserSide]) this.chars[loserSide].hit(1.1);
        this.shake(0.42);
        if (global.WKAudio) global.WKAudio.clang();
      });

      this.chars = { left: null, right: null };
      this.setCharacter("left", "cube-guy");
      this.setCharacter("right", "demon");

      this._raycaster = new THREE.Raycaster();
      this._pointer = new THREE.Vector2();
      this._bindPointer();
      this._handleResize();
      window.addEventListener("resize", () => this._handleResize());

      this._clock = new THREE.Clock();
      this._animate();
    }

    _setupLights() {
      const hemi = new THREE.HemisphereLight("#ffffff", "#5ea844", 0.9);
      this.scene.add(hemi);

      const sun = new THREE.DirectionalLight("#fff7e0", 1.15);
      sun.position.set(10, 18, 12);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 45;
      sun.shadow.camera.left = -16;
      sun.shadow.camera.right = 16;
      sun.shadow.camera.top = 14;
      sun.shadow.camera.bottom = -12;
      this.scene.add(sun);
    }

    _buildGardenWorld() {
      // Rolling grassy meadow
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(46, 48),
        new THREE.MeshLambertMaterial({ color: "#6ac44d" })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.scene.add(ground);

      // Garden tan path leading to central podium
      const path = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 22),
        new THREE.MeshLambertMaterial({ color: "#e8cf9b" })
      );
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, 0.02, 7.5);
      path.receiveShadow = true;
      this.scene.add(path);

      // Left & Right Battle Stages with floral rims
      this._buildStage(-STAGE_X, STAGE_Z, "#ff5da2", "#ffc2dc");
      this._buildStage(STAGE_X, STAGE_Z, "#38b6ff", "#bfe8ff");

      // Sun (clearly visible in upper sky)
      const sunOrb = new THREE.Mesh(
        new THREE.SphereGeometry(1.75, 20, 16),
        new THREE.MeshBasicMaterial({ color: "#ffe066" })
      );
      sunOrb.position.set(-10.5, 9.2, -21);
      this.scene.add(sunOrb);

      // Low-poly Clouds
      this.clouds = [];
      const cloudCoords = [
        [-9.5, 7.6, -15, 0.95],
        [0.8, 9.2, -18, 1.15],
        [10.2, 7.4, -15, 0.9],
        [-17, 7.2, -10, 0.85],
        [17, 7.8, -11, 0.95],
      ];
      const cloudMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
      for (const [cx, cy, cz, sc] of cloudCoords) {
        const cg = new THREE.Group();
        cg.position.set(cx, cy, cz);
        cg.scale.setScalar(sc);
        const puffs = [
          [0, 0, 0, 1.3],
          [-1.1, -0.25, 0.1, 0.95],
          [1.1, -0.2, -0.1, 1.0],
          [0.3, 0.55, 0.15, 0.9],
        ];
        for (const [px, py, pz, r] of puffs) {
          const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
          m.position.set(px, py, pz);
          cg.add(m);
        }
        this.scene.add(cg);
        this.clouds.push({ mesh: cg, baseX: cx, speed: 0.25 + Math.random() * 0.2, phase: Math.random() * 6 });
      }

      // Trees & Bushes around the garden perimeter
      const treeCoords = [
        [-11.5, -5.5, 1.15],
        [-9.2, -9.5, 1.0],
        [-14.0, 2.0, 1.1],
        [11.5, -5.5, 1.2],
        [9.0, -9.8, 0.95],
        [14.2, 1.8, 1.05],
        [-5.2, -11.5, 1.1],
        [5.5, -11.2, 1.1],
      ];
      for (const [tx, tz, sc] of treeCoords) {
        this._addVoxelTree(tx, tz, sc);
      }

      // Garden picket fences
      for (let i = -3; i <= 3; i++) {
        if (Math.abs(i) <= 1) continue;
        this._addFence(i * 2.8, -6.5);
      }

      // Colorful 3D Garden Flowers & Mushrooms & Purple Crystals & Chests
      const flowerColors = ["#ff5da2", "#ffd23f", "#c77dff", "#ff7b54", "#ffffff", "#38b6ff"];
      for (let i = 0; i < 46; i++) {
        const ang = (i / 46) * Math.PI * 2;
        const rad = 7.2 + (i % 4) * 2.4 + Math.random() * 1.4;
        const fx = Math.cos(ang) * rad;
        const fz = Math.sin(ang) * rad - 1.0;
        if (Math.abs(fx) < 2.3 && fz > 0) continue; // Keep path clear
        this._addFlower(fx, fz, flowerColors[i % flowerColors.length]);
      }

      // Crystals & Treasure Chests & Rocks
      this._addCrystal(-7.8, -3.2);
      this._addCrystal(7.8, -3.2);
      this._addChest(-8.4, -1.6, 0.4);
      this._addChest(8.4, -1.6, -0.4);

      const rockCoords = [[-10.2, 3.5], [10.4, 3.2], [-6.8, -7.2], [7.0, -7.4]];
      for (const [rx, rz] of rockCoords) {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.65, 0),
          new THREE.MeshLambertMaterial({ color: "#7f8c9a" })
        );
        rock.position.set(rx, 0.35, rz);
        rock.castShadow = true;
        this.scene.add(rock);
      }

      // Floating 3D Math Symbols & Garden Petals in the sky
      this.floaters = [];
      const symList = [
        { sym: "+", color: "#ff5da2", pos: [-8.5, 6.2, -10.5] },
        { sym: "−", color: "#4ade80", pos: [8.8, 5.8, -10.0] },
        { sym: "×", color: "#9b5de5", pos: [5.8, 7.4, -12.5] },
        { sym: "÷", color: "#38b6ff", pos: [-5.8, 7.3, -12.0] },
        { sym: "?", color: "#ffd23f", pos: [0.0, 8.1, -12.5] },
      ];
      for (const item of symList) {
        const tex = makeSymbolTexture(item.sym, item.color, "#ffffff");
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.76, 0.76),
          new THREE.MeshBasicMaterial({ map: tex })
        );
        cube.position.set(...item.pos);
        this.scene.add(cube);
        this.floaters.push({ mesh: cube, baseY: item.pos[1], phase: Math.random() * 6 });
      }

      // Floating butterflies / petals
      const petalColors = ["#ff8fab", "#ffe066", "#cdb4db", "#bde0fe"];
      for (let i = 0; i < 12; i++) {
        const petal = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.08, 0.24),
          new THREE.MeshBasicMaterial({ color: petalColors[i % petalColors.length] })
        );
        const px = (Math.random() - 0.5) * 18;
        const py = 2.4 + Math.random() * 4.5;
        const pz = (Math.random() - 0.5) * 10 - 1;
        petal.position.set(px, py, pz);
        this.scene.add(petal);
        this.floaters.push({ mesh: petal, baseY: py, phase: Math.random() * 6, spin: 1.5 });
      }
    }

    _buildStage(x, z, ringColor, topColor) {
      const group = new THREE.Group();
      group.position.set(x, 0, z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.05, 2.25, 0.34, 28),
        new THREE.MeshLambertMaterial({ color: ringColor })
      );
      base.position.y = 0.17;
      base.receiveShadow = true;
      base.castShadow = true;

      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(1.78, 1.78, 0.08, 28),
        new THREE.MeshLambertMaterial({ color: topColor })
      );
      top.position.y = 0.35;
      top.receiveShadow = true;

      group.add(base, top);

      // Tiny garden blossoms ringing the stage edge
      const blossomColors = ["#ffd23f", "#ffffff", "#ff8fab", "#a9def9"];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const f = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 6),
          new THREE.MeshLambertMaterial({ color: blossomColors[i % blossomColors.length] })
        );
        f.position.set(Math.cos(a) * 2.05, 0.34, Math.sin(a) * 2.05);
        group.add(f);
      }

      this.scene.add(group);
    }

    _addVoxelTree(x, z, scale) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.scale.setScalar(scale);

      const trunk = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 2.1, 0.65),
        new THREE.MeshLambertMaterial({ color: "#7f4f24" })
      );
      trunk.position.y = 1.05;
      trunk.castShadow = true;

      const crown1 = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.6, 2.1),
        new THREE.MeshLambertMaterial({ color: "#4d9e36" })
      );
      crown1.position.y = 2.6;
      crown1.castShadow = true;

      const crown2 = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 1.4),
        new THREE.MeshLambertMaterial({ color: "#65b849" })
      );
      crown2.position.y = 3.7;
      crown2.castShadow = true;

      g.add(trunk, crown1, crown2);
      this.scene.add(g);
    }

    _addFlower(x, z, petalColor) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      const stem = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.42, 0.08),
        new THREE.MeshLambertMaterial({ color: "#3b8c2a" })
      );
      stem.position.y = 0.21;

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.2, 0.32),
        new THREE.MeshLambertMaterial({ color: petalColor })
      );
      head.position.y = 0.48;

      const center = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.24, 0.14),
        new THREE.MeshLambertMaterial({ color: "#ffd23f" })
      );
      center.position.y = 0.5;

      g.add(stem, head, center);
      this.scene.add(g);
    }

    _addFence(x, z) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const wood = new THREE.MeshLambertMaterial({ color: "#b07d4f" });
      for (const px of [-0.9, 0.9]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 0.2), wood);
        post.position.set(px, 0.52, 0);
        post.castShadow = true;
        g.add(post);
      }
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.12), wood);
      rail1.position.set(0, 0.72, 0);
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.12), wood);
      rail2.position.set(0, 0.36, 0);
      g.add(rail1, rail2);
      this.scene.add(g);
    }

    _addCrystal(x, z) {
      const mat = new THREE.MeshLambertMaterial({ color: "#9b5de5" });
      const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mat);
      c1.position.set(x, 0.55, z);
      c1.scale.set(0.7, 1.5, 0.7);
      c1.castShadow = true;
      this.scene.add(c1);
    }

    _addChest(x, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.65, 0.65),
        new THREE.MeshLambertMaterial({ color: "#9c5a25" })
      );
      box.position.y = 0.32;
      box.castShadow = true;
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.14, 0.68),
        new THREE.MeshLambertMaterial({ color: "#ffd23f" })
      );
      band.position.y = 0.45;
      g.add(box, band);
      this.scene.add(g);
    }

    setCharacter(side, charId) {
      if (this.chars[side]) {
        this.scene.remove(this.chars[side].mesh);
      }
      const ch = global.WKCharacters.createCharacter(charId);
      const x = side === "left" ? -STAGE_X : STAGE_X;
      ch.mesh.position.set(x, 0.38, STAGE_Z);
      ch.mesh.rotation.y = side === "left" ? 0.25 : -0.25;
      this.scene.add(ch.mesh);
      this.chars[side] = ch;
    }

    setPose(pose) {
      this.pose = pose;
    }

    setQuestion(text, opCount) {
      this.signboard.setText(text, opCount);
    }

    setAnswerDisplay(side, val) {
      if (this.displays[side]) this.displays[side].setValue(val);
    }

    onWrong(side) {
      if (this.auras[side]) this.auras[side].flash();
    }

    onRoundWin(winnerSide) {
      const loserSide = winnerSide === "left" ? "right" : "left";
      const wx = winnerSide === "left" ? -STAGE_X : STAGE_X;
      const lx = loserSide === "left" ? -STAGE_X : STAGE_X;

      this.confetti.burst(wx, STAGE_Z);
      if (this.chars[winnerSide]) this.chars[winnerSide].celebrate(2.1);

      if (this.auras[loserSide]) this.auras[loserSide].startAlarm();
      this.fryingPan.drop(loserSide, lx, STAGE_Z);
    }

    clearAlarms() {
      this.auras.left.stopAlarm();
      this.auras.right.stopAlarm();
    }

    resetAll() {
      this.clearAlarms();
      if (this.chars.left) this.chars.left.resetPose();
      if (this.chars.right) this.chars.right.resetPose();
      this.setAnswerDisplay("left", "");
      this.setAnswerDisplay("right", "");
      this.setQuestion("準備…", 0);
    }

    shake(amount) {
      this.shakeMag = Math.max(this.shakeMag, amount);
    }

    _bindPointer() {
      this.canvas.addEventListener("pointerdown", (ev) => {
        if (this.pose !== "battle") return;
        const rect = this.canvas.getBoundingClientRect();
        this._pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        this._pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

        this._raycaster.setFromCamera(this._pointer, this.camera);
        const targets = [
          ...this.keypads.left.buttons,
          ...this.keypads.right.buttons,
        ];
        const hits = this._raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData;
          if (ud && ud.side && ud.key && this.keypads[ud.side].group.visible) {
            this.keypads[ud.side].pressKey(ud.key);
            if (this.onKeypadInput) this.onKeypadInput(ud.side, ud.key);
          }
        }
      });
    }

    _handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();

      // Show 3D keypads on desktop/landscape; hide in narrow portrait where HTML touch pads take over
      const isPortraitOrNarrow = h > w || w <= 820;
      this.keypads.left.setVisible(!isPortraitOrNarrow);
      this.keypads.right.setVisible(!isPortraitOrNarrow);
    }

    _updateCamera(t, dt) {
      const desiredPos = new THREE.Vector3();
      const desiredLook = new THREE.Vector3();

      const aspect = this.camera.aspect || 1.6;
      if (this.pose === "menu") {
        const ang = t * 0.16;
        const rad = aspect < 1.0 ? 20.5 : 16.5;
        desiredPos.set(Math.sin(ang) * rad, 8.0, Math.cos(ang) * rad);
        desiredLook.set(0, 2.2, -1.0);
      } else if (this.pose === "select") {
        const pull = aspect < 1.25 ? 18.5 : 15.8;
        desiredPos.set(0, 6.1, pull);
        desiredLook.set(0, 0.15, 0.0);
      } else if (this.pose === "battle") {
        const pullBack = aspect < 1.0 ? 20.0 : Math.max(14.8, 21.8 / Math.max(0.9, aspect));
        desiredPos.set(0, 6.2, pullBack);
        desiredLook.set(0, 2.4, -0.3);
      } else {
        desiredPos.set(0, 6.8, 16.0);
        desiredLook.set(0, 2.0, 0);
      }

      const lerpAlpha = Math.min(1, dt * 4.2);
      this.camPos.lerp(desiredPos, lerpAlpha);
      this.camLook.lerp(desiredLook, lerpAlpha);

      this.camera.position.copy(this.camPos);
      if (this.shakeMag > 0.001) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeMag;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeMag;
        this.shakeMag = Math.max(0, this.shakeMag - dt * 1.4);
      }
      this.camera.lookAt(this.camLook);
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(0.05, this._clock.getDelta());
      const t = this._clock.elapsedTime;

      this._updateCamera(t, dt);
      this.signboard.update(t);
      this.keypads.left.update(dt);
      this.keypads.right.update(dt);
      this.auras.left.update(t, dt);
      this.auras.right.update(t, dt);
      this.confetti.update(dt);
      this.fryingPan.update(dt);

      if (this.chars.left) this.chars.left.update(t, dt, 0);
      if (this.chars.right) this.chars.right.update(t, dt, 1.7);

      for (const c of this.clouds) {
        c.mesh.position.x = c.baseX + Math.sin(t * c.speed + c.phase) * 1.2;
      }
      for (const f of this.floaters) {
        f.mesh.position.y = f.baseY + Math.sin(t * 1.8 + f.phase) * 0.35;
        f.mesh.rotation.y += dt * (f.spin || 0.7);
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.WKArena3D = GardenArena3D;
})(window);
