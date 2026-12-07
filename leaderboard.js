(function (global) {
  "use strict";

  const STORAGE_KEY = "wkgarden.leaderboard.v1";
  const PROFILE_KEY = "wkgarden.studentProfile.v1";
  const MAX_PER_BUCKET = 30;

  function loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveAll(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return { name: "", className: "" };
      const p = JSON.parse(raw);
      return {
        name: typeof p.name === "string" ? p.name : "",
        className: typeof p.className === "string" ? p.className : "",
      };
    } catch (_) {
      return { name: "", className: "" };
    }
  }

  function saveProfile(name, className) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, className }));
    } catch (_) {}
  }

  function bucketEntries(all, difficulty, time) {
    return all
      .filter((e) => e.difficulty === difficulty && Number(e.time) === Number(time))
      .sort((a, b) => b.score - a.score || a.ts - b.ts);
  }

  function qualifies(score, difficulty, time) {
    if (score <= 0) return { qualifies: false, rank: null };
    const bucket = bucketEntries(loadAll(), difficulty, time);
    let rank = 1;
    for (const item of bucket) {
      if (score <= item.score) rank++;
      else break;
    }
    if (rank <= MAX_PER_BUCKET) {
      return { qualifies: true, rank };
    }
    return { qualifies: false, rank: null };
  }

  function addEntry({ name, className, score, difficulty, time }) {
    const cleanName = String(name || "").trim().slice(0, 20);
    const cleanClass = String(className || "").trim().slice(0, 10);
    if (!cleanName || !cleanClass) return null;

    saveProfile(cleanName, cleanClass);

    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;

    const all = loadAll();
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      className: cleanClass,
      score: Number(score) || 0,
      difficulty,
      time: Number(time),
      date: dateStr,
      ts: Date.now(),
    };
    all.push(entry);

    // Keep top MAX_PER_BUCKET per (difficulty, time) bucket
    const grouped = new Map();
    for (const item of all) {
      const k = `${item.difficulty}|${item.time}`;
      if (!grouped.has(k)) grouped.set(k, []);
      grouped.get(k).push(item);
    }
    const trimmed = [];
    for (const items of grouped.values()) {
      items.sort((a, b) => b.score - a.score || a.ts - b.ts);
      trimmed.push(...items.slice(0, MAX_PER_BUCKET));
    }
    saveAll(trimmed);
    return entry;
  }

  function getEntries(difficulty, time, classFilter) {
    let list = bucketEntries(loadAll(), difficulty, time);
    if (classFilter && classFilter !== "all") {
      list = list.filter((e) => e.className.toLowerCase() === classFilter.toLowerCase());
    }
    return list.slice(0, MAX_PER_BUCKET);
  }

  function getDistinctClasses(difficulty, time) {
    const list = bucketEntries(loadAll(), difficulty, time);
    const set = new Set();
    for (const e of list) {
      if (e.className) set.add(e.className);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "zh-Hant"));
  }

  global.WKLeaderboard = {
    loadProfile,
    saveProfile,
    qualifies,
    addEntry,
    getEntries,
    getDistinctClasses,
  };
})(window);
