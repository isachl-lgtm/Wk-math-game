(function (global) {
  "use strict";

  const CHARACTERS = [
    { id: "cube-guy", label: "🧔 方塊阿哥", skin: "#f4c29f", shirt: "#e63946", pants: "#2b4c7e", hair: "#6b4423", style: "human" },
    { id: "cube-woman", label: "👩 方塊大姐", skin: "#f6c9ad", shirt: "#ff5da2", pants: "#5f4bb6", hair: "#3d2314", style: "longhair" },
    { id: "steve", label: "⛏️ 史蒂夫", skin: "#d99b72", shirt: "#00b4d8", pants: "#3a3f8f", hair: "#4a2c18", style: "human" },
    { id: "skeleton", label: "💀 骷髏人", skin: "#e8e8e8", shirt: "#cfd4da", pants: "#adb5bd", hair: "#dcdcdc", style: "skeleton" },
    { id: "zombie", label: "🧟 殭屍", skin: "#6ab04c", shirt: "#22a6b3", pants: "#30336b", hair: "#4a7c34", style: "zombie" },
    { id: "goblin", label: "👺 哥布林", skin: "#78c850", shirt: "#8d5524", pants: "#5c3a21", hair: "#4b7d32", style: "ears", earColor: "#78c850" },
    { id: "yeti", label: "❄️ 雪怪", skin: "#d6f0ff", shirt: "#f8fcff", pants: "#b8e1ff", hair: "#ffffff", style: "horns", hornColor: "#74c0fc" },
    { id: "demon", label: "👹 惡魔", skin: "#d63031", shirt: "#6c1d24", pants: "#2d1418", hair: "#2d1418", style: "horns", hornColor: "#ffd23f" },
    { id: "cat", label: "🐱 貓咪", skin: "#ffb347", shirt: "#ffca7a", pants: "#f59f35", hair: "#ffb347", style: "cat" },
    { id: "dog", label: "🐶 狗狗", skin: "#d49b62", shirt: "#e3b481", pants: "#b57c45", hair: "#9c6230", style: "dog" },
    { id: "pig", label: "🐷 豬豬", skin: "#ffa8c5", shirt: "#ff8fb3", pants: "#f47ba2", hair: "#ffa8c5", style: "pig" },
    { id: "sheep", label: "🐑 綿羊", skin: "#f1e3d3", shirt: "#ffffff", pants: "#dcd6cf", hair: "#ffffff", style: "sheep" },
    { id: "wolf", label: "🐺 野狼", skin: "#9aa5b1", shirt: "#7b8794", pants: "#52606d", hair: "#616e7c", style: "wolf" },
    { id: "horse", label: "🐴 馬兒", skin: "#a05a2c", shirt: "#8c4a1f", pants: "#6e3814", hair: "#2f1b0c", style: "horse" },
  ];

  function makeFaceTexture(cfg) {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext("2d");

    ctx.fillStyle = cfg.skin;
    ctx.fillRect(0, 0, 16, 16);

    // Hair fringe on top
    ctx.fillStyle = cfg.hair;
    if (cfg.style !== "skeleton" && cfg.style !== "pig" && cfg.style !== "sheep") {
      ctx.fillRect(0, 0, 16, 4);
    }

    // Eyes
    if (cfg.style === "skeleton" || cfg.style === "zombie") {
      ctx.fillStyle = cfg.style === "skeleton" ? "#22223b" : "#1b4332";
      ctx.fillRect(3, 6, 3, 3);
      ctx.fillRect(10, 6, 3, 3);
    } else if (cfg.style === "demon") {
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(3, 6, 3, 2);
      ctx.fillRect(10, 6, 3, 2);
      ctx.fillStyle = "#111";
      ctx.fillRect(4, 6, 1, 2);
      ctx.fillRect(11, 6, 1, 2);
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(3, 6, 3, 3);
      ctx.fillRect(10, 6, 3, 3);
      ctx.fillStyle = "#1f2244";
      ctx.fillRect(4, 7, 2, 2);
      ctx.fillRect(10, 7, 2, 2);
    }

    // Nose / Snout / Mouth
    if (cfg.style === "pig") {
      ctx.fillStyle = "#ff6b9c";
      ctx.fillRect(5, 9, 6, 4);
      ctx.fillStyle = "#8a2346";
      ctx.fillRect(6, 10, 1, 2);
      ctx.fillRect(9, 10, 1, 2);
    } else if (cfg.style === "cat") {
      ctx.fillStyle = "#ff6b9c";
      ctx.fillRect(7, 9, 2, 2);
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(6, 11, 4, 1);
    } else if (cfg.style === "dog" || cfg.style === "wolf" || cfg.style === "horse") {
      ctx.fillStyle = "#3b2314";
      ctx.fillRect(6, 9, 4, 3);
    } else if (cfg.style === "skeleton") {
      ctx.fillStyle = "#343a40";
      ctx.fillRect(5, 11, 6, 2);
    } else {
      ctx.fillStyle = "#c97b63";
      ctx.fillRect(6, 11, 4, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  function mat(color) {
    return new THREE.MeshLambertMaterial({ color });
  }

  function createCharacter(charId) {
    const cfg = CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
    const root = new THREE.Group();
    const rig = new THREE.Group();
    root.add(rig);

    const skinMat = mat(cfg.skin);
    const shirtMat = mat(cfg.shirt);
    const pantsMat = mat(cfg.pants);
    const hairMat = mat(cfg.hair);

    // Legs (pivot at hip y = 0.72)
    const legGeo = new THREE.BoxGeometry(0.34, 0.72, 0.34);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(-0.2, 0.36, 0);
    legL.castShadow = true;
    const legR = new THREE.Mesh(legGeo, pantsMat);
    legR.position.set(0.2, 0.36, 0);
    legR.castShadow = true;
    rig.add(legL, legR);

    // Torso
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.88, 0.46), shirtMat);
    body.position.set(0, 1.16, 0);
    body.castShadow = true;
    rig.add(body);

    // Sheep fluffy wool overlay
    if (cfg.style === "sheep") {
      const wool = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.6), mat("#ffffff"));
      wool.position.set(0, 1.16, 0);
      wool.castShadow = true;
      rig.add(wool);
    }

    // Arms (pivot at shoulder y = 1.52)
    const armGeo = new THREE.BoxGeometry(0.28, 0.76, 0.3);
    armGeo.translate(0, -0.32, 0);
    const armL = new THREE.Mesh(armGeo, cfg.style === "skeleton" ? skinMat : shirtMat);
    armL.position.set(-0.56, 1.52, 0);
    armL.castShadow = true;
    const armR = new THREE.Mesh(armGeo, cfg.style === "skeleton" ? skinMat : shirtMat);
    armR.position.set(0.56, 1.52, 0);
    armR.castShadow = true;
    rig.add(armL, armR);

    // Head group (center y = 2.02)
    const head = new THREE.Group();
    head.position.set(0, 2.02, 0);
    rig.add(head);

    const faceTex = makeFaceTexture(cfg);
    const headMats = [
      skinMat,
      skinMat,
      cfg.style === "skeleton" ? skinMat : hairMat,
      skinMat,
      new THREE.MeshLambertMaterial({ map: faceTex }),
      cfg.style === "skeleton" ? skinMat : hairMat,
    ];
    const headCube = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.84), headMats);
    headCube.castShadow = true;
    head.add(headCube);

    // Style-specific details
    if (cfg.style === "longhair") {
      const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.24), hairMat);
      backHair.position.set(0, -0.18, -0.38);
      head.add(backHair);
    } else if (cfg.style === "cat" || cfg.style === "wolf") {
      const earGeo = new THREE.BoxGeometry(0.2, 0.24, 0.14);
      const eL = new THREE.Mesh(earGeo, hairMat);
      eL.position.set(-0.28, 0.52, 0.05);
      const eR = new THREE.Mesh(earGeo, hairMat);
      eR.position.set(0.28, 0.52, 0.05);
      head.add(eL, eR);
    } else if (cfg.style === "dog") {
      const earGeo = new THREE.BoxGeometry(0.16, 0.42, 0.24);
      const eL = new THREE.Mesh(earGeo, hairMat);
      eL.position.set(-0.48, 0.04, 0.05);
      const eR = new THREE.Mesh(earGeo, hairMat);
      eR.position.set(0.48, 0.04, 0.05);
      head.add(eL, eR);
    } else if (cfg.style === "horns") {
      const hornMat = mat(cfg.hornColor || "#ffd23f");
      const hGeo = new THREE.BoxGeometry(0.14, 0.34, 0.14);
      const hL = new THREE.Mesh(hGeo, hornMat);
      hL.position.set(-0.28, 0.54, 0.08);
      hL.rotation.z = 0.25;
      const hR = new THREE.Mesh(hGeo, hornMat);
      hR.position.set(0.28, 0.54, 0.08);
      hR.rotation.z = -0.25;
      head.add(hL, hR);
    } else if (cfg.style === "ears") {
      const earMat = mat(cfg.earColor || cfg.skin);
      const eGeo = new THREE.BoxGeometry(0.28, 0.14, 0.12);
      const eL = new THREE.Mesh(eGeo, earMat);
      eL.position.set(-0.52, 0.08, 0);
      eL.rotation.z = 0.25;
      const eR = new THREE.Mesh(eGeo, earMat);
      eR.position.set(0.52, 0.08, 0);
      eR.rotation.z = -0.25;
      head.add(eL, eR);
    } else if (cfg.style === "horse") {
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.32), skinMat);
      snout.position.set(0, -0.18, 0.52);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.36), hairMat);
      mane.position.set(0, 0.22, -0.44);
      head.add(snout, mane);
    }

    // Animation controller
    let state = "idle";
    let stateTimer = 0;

    function celebrate(dur = 2.1) {
      state = "celebrate";
      stateTimer = dur;
    }

    function hit(dur = 1.1) {
      state = "hit";
      stateTimer = dur;
    }

    function resetPose() {
      state = "idle";
      stateTimer = 0;
      rig.position.set(0, 0, 0);
      rig.rotation.set(0, 0, 0);
      rig.scale.set(1, 1, 1);
      armL.rotation.set(0, 0, 0);
      armR.rotation.set(0, 0, 0);
      legL.rotation.set(0, 0, 0);
      legR.rotation.set(0, 0, 0);
      head.rotation.set(0, 0, 0);
    }

    function update(t, dt, phaseOffset) {
      const ph = t + (phaseOffset || 0);
      if (stateTimer > 0) {
        stateTimer -= dt;
        if (stateTimer <= 0) {
          resetPose();
        }
      }

      if (state === "celebrate") {
        const jump = Math.abs(Math.sin(ph * 10)) * 0.55;
        rig.position.y = jump;
        rig.rotation.set(0, Math.sin(ph * 6) * 0.25, 0);
        rig.scale.set(1, 1, 1);
        armL.rotation.x = -Math.PI * 0.85 + Math.sin(ph * 16) * 0.35;
        armR.rotation.x = -Math.PI * 0.85 - Math.sin(ph * 16) * 0.35;
        armL.rotation.z = 0.25;
        armR.rotation.z = -0.25;
        head.rotation.y = Math.sin(ph * 8) * 0.2;
      } else if (state === "hit") {
        // Initial squash then flat on back
        const progress = 1 - Math.max(0, stateTimer) / 1.1;
        if (progress < 0.25) {
          const s = progress / 0.25;
          rig.scale.set(1 + 0.35 * s, 1 - 0.6 * s, 1 + 0.35 * s);
          rig.rotation.x = -s * 0.6;
        } else if (progress < 0.82) {
          rig.scale.set(1.15, 0.72, 1.15);
          rig.rotation.x = -Math.PI / 2;
          rig.position.y = 0.35;
        } else {
          const r = (progress - 0.82) / 0.18;
          rig.scale.set(1.15 - 0.15 * r, 0.72 + 0.28 * r, 1.15 - 0.15 * r);
          rig.rotation.x = -Math.PI / 2 * (1 - r);
          rig.position.y = 0.35 * (1 - r);
        }
        armL.rotation.z = 0.7;
        armR.rotation.z = -0.7;
      } else {
        // Idle garden bounce
        rig.position.y = Math.sin(ph * 2.6) * 0.05;
        rig.rotation.set(0, 0, 0);
        rig.scale.set(1, 1, 1);
        armL.rotation.x = Math.sin(ph * 2.6) * 0.12;
        armR.rotation.x = -Math.sin(ph * 2.6) * 0.12;
        armL.rotation.z = 0.08;
        armR.rotation.z = -0.08;
        head.rotation.y = Math.sin(ph * 1.3) * 0.12;
        head.rotation.z = Math.sin(ph * 1.9) * 0.04;
      }
    }

    return {
      id: cfg.id,
      label: cfg.label,
      mesh: root,
      celebrate,
      hit,
      resetPose,
      update,
    };
  }

  global.WKCharacters = {
    LIST: CHARACTERS,
    createCharacter,
  };
})(window);
