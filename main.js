(function (global) {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const settings = {
    mode: "1p",
    aiDiff: "medium",
    time: 60,
    multMode: false,
    multBases: [2, 3, 4, 5],
    qForm: "mental",
    opCount: 2,
    digits: [1, 1, 1, 1],
    ops: ["+", "-", "*", "/"],
    useParens: false,
    charLeft: "cube-guy",
    charRight: "demon",
  };

  const match = {
    active: false,
    roundLocked: false,
    timeLeft: 60,
    scores: { left: 0, right: 0 },
    inputs: { left: "", right: "" },
    question: null,
    timerId: null,
    aiTimerId: null,
    roundTimerId: null,
    countdownTimers: [],
    submittedResult: false,
  };

  const boardFilter = {
    difficulty: "medium",
    time: 60,
    classFilter: "all",
  };

  let arena = null;

  function showScreen(screenId, pose) {
    document.querySelectorAll(".screen").forEach((el) => {
      el.classList.remove("active");
    });
    const target = $(screenId);
    if (target) target.classList.add("active");
    if (arena && pose) arena.setPose(pose);
  }

  function bindSingleSeg(containerId, onSelect) {
    const box = $(containerId);
    if (!box) return;
    box.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      global.WKAudio.click();
      box.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      onSelect(btn.dataset.val, btn);
    });
  }

  function bindMultiSeg(containerId, minSelected, onChange) {
    const box = $(containerId);
    if (!box) return;
    box.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      const activeBtns = box.querySelectorAll("button.active");
      if (btn.classList.contains("active") && activeBtns.length <= minSelected) {
        return;
      }
      global.WKAudio.click();
      btn.classList.toggle("active");
      const vals = Array.from(box.querySelectorAll("button.active")).map((b) => b.dataset.val);
      onChange(vals);
    });
  }

  function updateSettingsVisibility() {
    $("group-ai-diff").classList.toggle("hidden", settings.mode === "2p");
    $("mult-bases-wrap").classList.toggle("hidden", !settings.multMode);
    $("standard-math-settings").classList.toggle("disabled-block", settings.multMode);

    document.querySelectorAll("#digits-rows .digit-row").forEach((row) => {
      const idx = Number(row.dataset.op);
      row.classList.toggle("hidden", idx >= settings.opCount);
    });

    const parenWrap = $("paren-wrap");
    parenWrap.classList.toggle("disabled-block", settings.opCount < 3);
  }

  function initSettingsUI() {
    bindSingleSeg("seg-mode", (val) => {
      settings.mode = val;
      updateSettingsVisibility();
    });
    bindSingleSeg("seg-ai", (val) => {
      settings.aiDiff = val;
    });
    bindSingleSeg("seg-time", (val) => {
      settings.time = Number(val);
    });
    bindSingleSeg("seg-mult-mode", (val) => {
      settings.multMode = val === "on";
      updateSettingsVisibility();
    });
    bindMultiSeg("seg-mult-bases", 1, (vals) => {
      settings.multBases = vals.map(Number);
    });
    bindSingleSeg("seg-qform", (val) => {
      settings.qForm = val;
    });
    bindSingleSeg("seg-opcount", (val) => {
      settings.opCount = Number(val);
      updateSettingsVisibility();
    });
    bindMultiSeg("seg-ops", 1, (vals) => {
      settings.ops = vals;
    });
    bindSingleSeg("seg-paren", (val) => {
      settings.useParens = val === "on";
    });

    document.querySelectorAll("#digits-rows .digit-row").forEach((row) => {
      const opIdx = Number(row.dataset.op);
      const seg = row.querySelector(".segmented");
      seg.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button");
        if (!btn) return;
        global.WKAudio.click();
        seg.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        settings.digits[opIdx] = Number(btn.dataset.val);
      });
    });

    updateSettingsVisibility();
  }

  function renderCharacterGrids() {
    const buildGrid = (gridId, side) => {
      const grid = $(gridId);
      grid.innerHTML = "";
      global.WKCharacters.LIST.forEach((ch) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "char-pill";
        btn.textContent = ch.label;
        const selectedId = side === "left" ? settings.charLeft : settings.charRight;
        if (ch.id === selectedId) btn.classList.add("active");

        btn.addEventListener("click", () => {
          global.WKAudio.click();
          grid.querySelectorAll(".char-pill").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          if (side === "left") settings.charLeft = ch.id;
          else settings.charRight = ch.id;
          arena.setCharacter(side, ch.id);
        });
        grid.appendChild(btn);
      });
    };

    buildGrid("char-grid-left", "left");
    buildGrid("char-grid-right", "right");
  }

  function openCharSelect() {
    const is2P = settings.mode === "2p";
    $("col-char-right").classList.toggle("hidden", !is2P);
    $("ai-char-note").classList.toggle("hidden", is2P);
    $("pre-student-row").classList.toggle("hidden", is2P);
    $("col-char-left").querySelector(".char-card-head").textContent = is2P ? "🩷 左邊玩家" : "🩷 選擇你的角色";

    if (!is2P) {
      const prof = global.WKLeaderboard.loadProfile();
      $("pre-student-name").value = prof.name;
      $("pre-student-class").value = prof.className;
      const list = global.WKCharacters.LIST;
      const randomAi = list[Math.floor(Math.random() * list.length)].id;
      settings.charRight = randomAi;
      arena.setCharacter("right", randomAi);
    }
    renderCharacterGrids();
    showScreen("char-select", "select");
  }

  function buildPortraitTouchPads() {
    const keys = ["1", "2", "3", "C", "4", "5", "6", "0", "7", "8", "9", "✓"];
    document.querySelectorAll(".touch-keys").forEach((container) => {
      const side = container.dataset.player;
      container.innerHTML = "";
      keys.forEach((k) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "touch-key";
        if (k === "C") btn.classList.add("key-c");
        if (k === "✓") btn.classList.add("key-ok");
        btn.textContent = k;
        btn.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          handlePlayerKey(side, k);
        });
        container.appendChild(btn);
      });
    });
  }

  function updateAnswerOutputs() {
    arena.setAnswerDisplay("left", match.inputs.left);
    arena.setAnswerDisplay("right", match.inputs.right);
    $("touch-out-left").textContent = match.inputs.left ? `${match.inputs.left}_` : "_";
    $("touch-out-right").textContent = match.inputs.right ? `${match.inputs.right}_` : "_";
  }

  function updateScoreHUD(bumpSide) {
    $("hud-left-score").textContent = String(match.scores.left);
    $("hud-right-score").textContent = String(match.scores.right);
    if (bumpSide) {
      const chip = $(bumpSide === "left" ? "hud-left" : "hud-right");
      chip.classList.remove("bump");
      void chip.offsetWidth;
      chip.classList.add("bump");
    }
  }

  function clearMatchTimers() {
    clearInterval(match.timerId);
    clearTimeout(match.aiTimerId);
    clearTimeout(match.roundTimerId);
    match.countdownTimers.forEach((id) => clearTimeout(id));
    match.countdownTimers = [];
  }

  function scheduleAI() {
    clearTimeout(match.aiTimerId);
    if (!match.active || match.roundLocked || settings.mode !== "1p") return;

    const baseRanges = {
      easy: [4800, 8400, 0.78],
      medium: [2800, 5400, 0.88],
      hard: [1500, 3200, 0.96],
    };
    const [minMs, maxMs, accuracy] = baseRanges[settings.aiDiff] || baseRanges.medium;
    const complexityBonus = settings.multMode ? 0 : (settings.opCount - 2) * 700;
    const delay = minMs + complexityBonus + Math.random() * (maxMs - minMs);

    match.aiTimerId = setTimeout(() => {
      if (!match.active || match.roundLocked) return;
      if (Math.random() < accuracy) {
        const ansStr = String(match.question.answer);
        match.inputs.right = ansStr;
        updateAnswerOutputs();
        handleRoundWin("right");
      } else {
        const fake = Math.max(0, match.question.answer + (Math.random() < 0.5 ? 1 : -1));
        match.inputs.right = String(fake);
        updateAnswerOutputs();
        global.WKAudio.wrong();
        arena.onWrong("right");
        setTimeout(() => {
          if (match.active && !match.roundLocked) {
            match.inputs.right = "";
            updateAnswerOutputs();
            scheduleAI();
          }
        }, 450);
      }
    }, delay);
  }

  function nextQuestion() {
    if (!match.active) return;
    match.roundLocked = false;
    match.inputs.left = "";
    match.inputs.right = "";
    arena.clearAlarms();
    updateAnswerOutputs();

    match.question = global.WKMathGen.generateQuestion(settings);
    arena.setQuestion(match.question.text, match.question.opCount);
    $("portrait-q-text").textContent = match.question.text;

    scheduleAI();
  }

  function handleRoundWin(winnerSide) {
    if (!match.active || match.roundLocked) return;
    match.roundLocked = true;
    clearTimeout(match.aiTimerId);

    match.scores[winnerSide] += 1;
    updateScoreHUD(winnerSide);

    global.WKAudio.fanfare();
    arena.onRoundWin(winnerSide);

    match.roundTimerId = setTimeout(() => {
      if (match.active) nextQuestion();
    }, 1900);
  }

  function handlePlayerKey(side, key) {
    if (!match.active || match.roundLocked) return;
    if (settings.mode === "1p" && side === "right") return;

    global.WKAudio.click();
    if (key === "C") {
      match.inputs[side] = "";
      updateAnswerOutputs();
      return;
    }

    if (key === "✓") {
      const val = match.inputs[side];
      if (!val) return;
      if (Number(val) === match.question.answer) {
        handleRoundWin(side);
      } else {
        global.WKAudio.wrong();
        arena.onWrong(side);
        match.inputs[side] = "";
        updateAnswerOutputs();
      }
      return;
    }

    if (/^\d$/.test(key) && match.inputs[side].length < 4) {
      match.inputs[side] += key;
      updateAnswerOutputs();
    }
  }

  function finishBattle() {
    match.active = false;
    match.roundLocked = true;
    clearMatchTimers();
    arena.clearAlarms();

    const sL = match.scores.left;
    const sR = match.scores.right;
    const is2P = settings.mode === "2p";

    const emojiEl = $("result-emoji");
    const titleEl = $("result-title");
    const scoresEl = $("result-scores");
    const rankBox = $("rank-entry");

    if (is2P) {
      scoresEl.innerHTML = `<span class="p1-score">左邊玩家 ${sL}</span> : <span class="p2-score">${sR} 右邊玩家</span>`;
      if (sL > sR) {
        emojiEl.textContent = "🎉";
        titleEl.textContent = "左邊玩家獲勝！";
        global.WKAudio.fanfare();
      } else if (sR > sL) {
        emojiEl.textContent = "🎉";
        titleEl.textContent = "右邊玩家獲勝！";
        global.WKAudio.fanfare();
      } else {
        emojiEl.textContent = "🤝";
        titleEl.textContent = "平分秋色！";
        global.WKAudio.correct();
      }
      rankBox.classList.add("hidden");
    } else {
      scoresEl.innerHTML = `<span class="p1-score">你 ${sL}</span> : <span class="p2-score">${sR} AI 電腦</span>`;
      if (sL > sR) {
        emojiEl.textContent = "🏆";
        titleEl.textContent = "你贏了！花園數學冠軍！";
        global.WKAudio.fanfare();
      } else if (sL === sR) {
        emojiEl.textContent = "🤝";
        titleEl.textContent = "平分秋色！";
        global.WKAudio.correct();
      } else {
        emojiEl.textContent = "🤖";
        titleEl.textContent = "AI 獲勝！再挑戰一次？";
        global.WKAudio.sad();
      }

      const q = global.WKLeaderboard.qualifies(sL, settings.aiDiff, settings.time);
      match.submittedResult = false;
      $("rank-entry-feedback").classList.add("hidden");
      $("btn-submit-score").disabled = false;

      if (q.qualifies) {
        $("rank-entry-title").textContent = `🎉 恭喜進入花園排行榜第 ${q.rank} 名！請填寫名字與班別：`;
        const prof = global.WKLeaderboard.loadProfile();
        $("input-student-name").value = prof.name;
        $("input-student-class").value = prof.className;
        rankBox.classList.remove("hidden");
      } else {
        rankBox.classList.add("hidden");
      }
    }

    showScreen("result-screen", "menu");
  }

  function startBattle() {
    clearMatchTimers();
    arena.resetAll();

    match.active = false;
    match.roundLocked = true;
    match.scores.left = 0;
    match.scores.right = 0;
    match.inputs.left = "";
    match.inputs.right = "";
    match.timeLeft = settings.time;

    const is2P = settings.mode === "2p";
    if (!is2P) {
      const preName = $("pre-student-name").value.trim();
      const preClass = $("pre-student-class").value.trim();
      global.WKLeaderboard.saveProfile(preName, preClass);
      $("hud-left-name").textContent = preName
        ? (preClass ? `${preName} (${preClass})` : preName)
        : "你 🧒";
    } else {
      $("hud-left-name").textContent = "左邊玩家 🩷";
    }
    $("hud-right-name").textContent = is2P ? "🩵 右邊玩家" : "AI 電腦 🤖";
    $("touch-pad-right").classList.toggle("hidden", !is2P);
    $("touch-label-left").textContent = is2P ? "🩷 玩家 1" : "🩷 你的輸入";
    $("hud-timer").classList.remove("urgent");
    $("timer-val").textContent = String(match.timeLeft);
    $("portrait-q-text").textContent = "準備…";

    updateScoreHUD();
    updateAnswerOutputs();
    showScreen("battle-screen", "battle");

    // 3 -> 2 -> 1 -> GO!
    const cdBox = $("countdown");
    const cdNum = $("countdown-num");
    cdBox.classList.remove("hidden");

    const steps = [
      { label: "3", sound: 3, delay: 0 },
      { label: "2", sound: 2, delay: 750 },
      { label: "1", sound: 1, delay: 1500 },
      { label: "GO!", sound: 0, delay: 2250 },
    ];

    steps.forEach((st) => {
      const id = setTimeout(() => {
        cdNum.textContent = st.label;
        cdNum.style.animation = "none";
        void cdNum.offsetWidth;
        cdNum.style.animation = "";
        global.WKAudio.countdown(st.sound);
      }, st.delay);
      match.countdownTimers.push(id);
    });

    const startId = setTimeout(() => {
      cdBox.classList.add("hidden");
      match.active = true;
      nextQuestion();

      match.timerId = setInterval(() => {
        if (!match.active) return;
        match.timeLeft -= 1;
        $("timer-val").textContent = String(Math.max(0, match.timeLeft));
        if (match.timeLeft <= 5 && match.timeLeft > 0) {
          $("hud-timer").classList.add("urgent");
          global.WKAudio.tickUrgent();
        }
        if (match.timeLeft <= 0) {
          finishBattle();
        }
      }, 1000);
    }, 3000);
    match.countdownTimers.push(startId);
  }

  function renderLeaderboard() {
    const classes = global.WKLeaderboard.getDistinctClasses(boardFilter.difficulty, boardFilter.time);
    if (boardFilter.classFilter !== "all" && !classes.includes(boardFilter.classFilter)) {
      boardFilter.classFilter = "all";
    }

    const filterBox = $("board-class-filters");
    filterBox.innerHTML = "";
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.dataset.val = "all";
    allBtn.textContent = "全部";
    if (boardFilter.classFilter === "all") allBtn.classList.add("active");
    filterBox.appendChild(allBtn);

    classes.forEach((cls) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.val = cls;
      b.textContent = cls;
      if (boardFilter.classFilter === cls) b.classList.add("active");
      filterBox.appendChild(b);
    });

    const rows = global.WKLeaderboard.getEntries(
      boardFilter.difficulty,
      boardFilter.time,
      boardFilter.classFilter
    );
    const tbody = $("board-tbody");
    const emptyEl = $("board-empty");
    tbody.innerHTML = "";

    if (!rows.length) {
      emptyEl.classList.remove("hidden");
      return;
    }
    emptyEl.classList.add("hidden");

    const medals = ["🥇", "🥈", "🥉"];
    rows.forEach((r, idx) => {
      const tr = document.createElement("tr");
      if (idx === 0) tr.classList.add("top-1");
      const rankText = idx < 3 ? medals[idx] : String(idx + 1);
      tr.innerHTML = `
        <td>${rankText}</td>
        <td></td>
        <td></td>
        <td>${r.score}</td>
        <td>${r.date}</td>
      `;
      tr.children[1].textContent = r.name;
      tr.children[2].textContent = r.className;
      tbody.appendChild(tr);
    });
  }

  function initLeaderboardUI() {
    bindSingleSeg("board-diff", (val) => {
      boardFilter.difficulty = val;
      renderLeaderboard();
    });
    bindSingleSeg("board-time", (val) => {
      boardFilter.time = Number(val);
      renderLeaderboard();
    });
    $("board-class-filters").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      global.WKAudio.click();
      boardFilter.classFilter = btn.dataset.val;
      renderLeaderboard();
    });

    $("btn-submit-score").addEventListener("click", () => {
      if (match.submittedResult) return;
      const name = $("input-student-name").value.trim();
      const className = $("input-student-class").value.trim();
      const fb = $("rank-entry-feedback");
      if (!name || !className) {
        fb.textContent = "請填寫名字和班別！";
        fb.classList.add("error");
        fb.classList.remove("hidden");
        global.WKAudio.wrong();
        return;
      }

      global.WKLeaderboard.addEntry({
        name,
        className,
        score: match.scores.left,
        difficulty: settings.aiDiff,
        time: settings.time,
      });

      match.submittedResult = true;
      $("btn-submit-score").disabled = true;
      fb.textContent = `✅ 已成功為 ${className} ${name} 記錄成績（${match.scores.left} 分）！`;
      fb.classList.remove("error");
      fb.classList.remove("hidden");
      global.WKAudio.correct();
    });
  }

  function initAudioControls() {
    const musicSlider = $("vol-music");
    const sfxSlider = $("vol-sfx");
    musicSlider.value = String(Math.round(global.WKAudio.musicVol * 100));
    sfxSlider.value = String(Math.round(global.WKAudio.sfxVol * 100));

    musicSlider.addEventListener("input", () => {
      global.WKAudio.setMusicVol(Number(musicSlider.value) / 100);
      global.WKAudio.startMusic();
    });
    sfxSlider.addEventListener("input", () => {
      global.WKAudio.setSfxVol(Number(sfxSlider.value) / 100);
    });

    const unlock = () => {
      global.WKAudio.startMusic();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
  }

  function initNavigation() {
    $("btn-play").addEventListener("click", () => {
      global.WKAudio.startMusic();
      global.WKAudio.click();
      showScreen("settings-screen", "settings");
    });

    $("btn-leaderboard").addEventListener("click", () => {
      global.WKAudio.startMusic();
      global.WKAudio.click();
      boardFilter.difficulty = settings.aiDiff;
      boardFilter.time = settings.time;
      document.querySelectorAll("#board-diff button").forEach((b) => {
        b.classList.toggle("active", b.dataset.val === boardFilter.difficulty);
      });
      document.querySelectorAll("#board-time button").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.val) === boardFilter.time);
      });
      renderLeaderboard();
      showScreen("leaderboard-screen", "menu");
    });

    $("btn-settings-back").addEventListener("click", () => {
      global.WKAudio.click();
      showScreen("main-menu", "menu");
    });

    $("btn-to-chars").addEventListener("click", () => {
      global.WKAudio.click();
      openCharSelect();
    });

    $("btn-char-back").addEventListener("click", () => {
      global.WKAudio.click();
      showScreen("settings-screen", "settings");
    });

    $("btn-start-battle").addEventListener("click", () => {
      global.WKAudio.click();
      startBattle();
    });

    $("btn-battle-quit").addEventListener("click", () => {
      global.WKAudio.click();
      match.active = false;
      clearMatchTimers();
      $("countdown").classList.add("hidden");
      arena.resetAll();
      showScreen("main-menu", "menu");
    });

    $("btn-play-again").addEventListener("click", () => {
      global.WKAudio.click();
      startBattle();
    });

    $("btn-back-home").addEventListener("click", () => {
      global.WKAudio.click();
      arena.resetAll();
      showScreen("main-menu", "menu");
    });

    $("btn-board-back").addEventListener("click", () => {
      global.WKAudio.click();
      showScreen("main-menu", "menu");
    });

    // Desktop keyboard support in 1P battle
    window.addEventListener("keydown", (ev) => {
      if (!match.active || match.roundLocked || settings.mode !== "1p") return;
      if (/^\d$/.test(ev.key)) {
        handlePlayerKey("left", ev.key);
      } else if (ev.key === "Backspace" || ev.key === "c" || ev.key === "C" || ev.key === "Escape") {
        handlePlayerKey("left", "C");
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        handlePlayerKey("left", "✓");
      }
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    arena = new global.WKArena3D($("scene-canvas"), handlePlayerKey);
    initAudioControls();
    initSettingsUI();
    buildPortraitTouchPads();
    initLeaderboardUI();
    initNavigation();
  });
})(window);
