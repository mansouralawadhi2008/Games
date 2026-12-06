(function (global) {
  'use strict';

  const SAVE_VERSION = 3;
  const STORAGE_KEY = 'manarat_alfajr_v4_save';
  const ENDINGS_KEY = 'manarat_alfajr_v4_endings';
  const ERROR_LOG = [];

  function logError(context, err) {
    const entry = {
      time: new Date().toISOString(),
      context,
      message: err && err.message ? err.message : String(err)
    };
    ERROR_LOG.push(entry);
    if (ERROR_LOG.length > 50) ERROR_LOG.shift();
    global.MANARAT_ERRORS = ERROR_LOG;
  }

  function sanitizeHeroName(name) {
    if (typeof name !== 'string') return 'سالم';
    const cleaned = name.replace(/[<>"'`\\]/g, '').trim().slice(0, 28);
    return cleaned || 'سالم';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function defaultState() {
    return {
      saveVersion: SAVE_VERSION,
      screen: 'setup',
      heroId: 'trader',
      heroName: 'سالم',
      mode: 'story',
      regionId: 'oasis',
      cityId: 'oasis',
      visitedCities: ['oasis'],
      visitedRegions: ['oasis'],
      playerPos: { x: 16, y: 16 },
      mounted: false,
      mountType: 'camel', // camel | horse
      day: 1,
      age: 14,
      hp: 100,
      maxHp: 100,
      money: 120,
      reputation: 10,
      minReputationSeen: 10,
      quranCount: 1,
      wirdStreak: 0,
      lastWirdDay: 0,
      skills: { commerce: 3, persuasion: 2, combat: 1, blacksmith: 0, carpentry: 0, riding: 1, quran: 1, teaching: 0 },
      shops: 0,
      employees: 0,
      caravanLevel: 1,
      inventory: { dates: 2, wood: 0, iron: 0, silk: 0, spices: 0 },
      marketStock: {
        oasis: { dates: 20, wood: 10, iron: 8, silk: 5, spices: 4 },
        port: { dates: 6, wood: 8, iron: 6, silk: 18, spices: 20 },
        forge_city: { dates: 8, wood: 18, iron: 22, silk: 4, spices: 4 },
        caravan_pass: { dates: 16, wood: 9, iron: 9, silk: 12, spices: 10 }
      },
      npcRel: { mansour: 20, qasim: 10, tariq: 10, fahd: 0, majid: 0, rashid: 0 },
      hadNegativeNpc: false,
      convertedRival: false,
      discoveredPasts: [],
      flags: {},
      triggeredEvents: [],
      plotTriggered: false,
      enemiesDefeated: 0,
      questIdx: 0,
      storyChapter: 1,
      storyCompleted: false,
      weather: 'clear',
      timeOfDay: 0,
      modal: null,
      activeEvent: null,
      quranIdx: 0,
      endingReached: null
    };
  }

  function migrateAndValidate(rawObj) {
    const base = defaultState();
    if (!rawObj || typeof rawObj !== 'object') return base;

    const merged = Object.assign({}, base, rawObj);
    merged.saveVersion = SAVE_VERSION;
    merged.heroName = sanitizeHeroName(merged.heroName);
    merged.day = Math.max(1, Number(merged.day) || 1);
    merged.age = Math.max(10, Math.min(120, Number(merged.age) || 14));
    merged.maxHp = Math.max(50, Number(merged.maxHp) || 100);
    merged.hp = Math.max(0, Math.min(merged.maxHp, Number(merged.hp) || merged.maxHp));
    merged.money = Math.max(0, Number(merged.money) || 0);
    merged.reputation = Math.max(-100, Math.min(200, Number(merged.reputation) || 0));
    merged.quranCount = Math.max(0, Number(merged.quranCount) || 0);
    merged.caravanLevel = Math.max(1, Number(merged.caravanLevel) || 1);
    merged.shops = Math.max(0, Number(merged.shops) || 0);
    merged.employees = Math.max(0, Number(merged.employees) || 0);
    merged.enemiesDefeated = Math.max(0, Number(merged.enemiesDefeated) || 0);
    merged.timeOfDay = ((Number(merged.timeOfDay) || 0) % 4 + 4) % 4;

    if (!rawObj.regionId && rawObj.cityId) merged.regionId = rawObj.cityId;
    if (!merged.regionId) merged.regionId = merged.cityId || 'oasis';
    if (!Array.isArray(merged.visitedCities)) merged.visitedCities = ['oasis'];
    if (!Array.isArray(merged.visitedRegions)) merged.visitedRegions = [merged.regionId];
    if (!Array.isArray(merged.discoveredPasts)) merged.discoveredPasts = [];
    if (!Array.isArray(merged.triggeredEvents)) merged.triggeredEvents = [];
    merged.flags = Object.assign({}, rawObj.flags || {});
    merged.skills = Object.assign({}, base.skills, rawObj.skills || {});
    merged.inventory = Object.assign({}, base.inventory, rawObj.inventory || {});
    merged.npcRel = Object.assign({}, base.npcRel, rawObj.npcRel || {});
    merged.marketStock = Object.assign({}, base.marketStock, rawObj.marketStock || {});
    if (!merged.playerPos || typeof merged.playerPos.x !== 'number' || typeof merged.playerPos.y !== 'number') {
      merged.playerPos = { x: 16, y: 16 };
    }
    return merged;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return migrateAndValidate(parsed);
    } catch (e) {
      logError('loadState', e);
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      const copy = Object.assign({}, state, { saveVersion: SAVE_VERSION });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
      return true;
    } catch (e) {
      logError('saveState', e);
      return false;
    }
  }

  function loadEndings() {
    try {
      const raw = localStorage.getItem(ENDINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      logError('loadEndings', e);
    }
    return [];
  }

  function saveEndings(list) {
    try {
      localStorage.setItem(ENDINGS_KEY, JSON.stringify(list));
    } catch (e) {
      logError('saveEndings', e);
    }
  }

  global.SaveSystem = {
    SAVE_VERSION,
    STORAGE_KEY,
    ENDINGS_KEY,
    defaultState,
    migrateAndValidate,
    loadState,
    saveState,
    loadEndings,
    saveEndings,
    sanitizeHeroName,
    escapeHtml,
    logError
  };
})(window);
