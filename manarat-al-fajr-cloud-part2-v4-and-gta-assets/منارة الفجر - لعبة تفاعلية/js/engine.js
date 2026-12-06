(function (global) {
  'use strict';

  const Save = global.SaveSystem;
  const Econ = global.EconomySystem;
  const Iso = global.Iso;
  const CamSys = global.CameraSystem;
  const ColSys = global.CollisionSystem;

  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const banner = document.getElementById('pwa-install-banner');
    if (banner) banner.classList.remove('hidden');
  });

  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              toast(I18N.lang === 'ar' ? 'يتوفر تحديث جديد للعبة — أعد تحميل الصفحة للتحديث' : 'New game update ready — reload to update', 'info');
            }
          });
        });
      }).catch((err) => Save.logError('registerSW', err));
    }
  }

  let state = Save.loadState();
  let unlockedEndings = Save.loadEndings();

  function saveState() {
    state.playerPos = { x: Number(player.x.toFixed(2)), y: Number(player.y.toFixed(2)) };
    state.mounted = !!player.mounted;
    state.mountType = player.mountType || 'camel';
    if (!Save.saveState(state)) {
      toast(I18N.lang === 'ar' ? 'تعذر حفظ التقدم في المتصفح' : 'Failed to save progress', 'error');
    }
  }

  function unlockEnding(id) {
    if (!unlockedEndings.includes(id)) {
      unlockedEndings.push(id);
      Save.saveEndings(unlockedEndings);
    }
  }

  function toast(msg, tone) {
    const box = document.getElementById('toast-box');
    if (!box) return;
    const el = document.createElement('div');
    const cls =
      tone === 'error'
        ? 'bg-red-950/95 border-red-400 text-red-100'
        : tone === 'success'
        ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100'
        : 'bg-slate-900/95 border-amber-400 text-amber-100';
    el.className = `px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold shadow-xl screen-enter ${cls}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function getHero() {
    return GAME_DATA.HEROES.find((h) => h.id === state.heroId) || GAME_DATA.HEROES[0];
  }

  function getCity() {
    return GAME_DATA.CITIES.find((c) => c.id === state.cityId) || GAME_DATA.CITIES[0];
  }

  function getRegion() {
    return global.WorldManager.getRegion(state.regionId || state.cityId || 'oasis');
  }

  function getAgeStageLabel() {
    if (state.age < 23) return I18N.t('stageYouth');
    if (state.age < 46) return I18N.t('stagePrime');
    return I18N.t('stageElder');
  }

  // ==========================================
  // 2.5D WORLD STATE & RUNTIME ENTITIES
  // ==========================================
  global.WorldManager.init();
  let rafId = null;
  let lastFrameMs = 0;
  let keys = {};
  let cam = CamSys.createCamera();
  let player = {
    x: state.playerPos ? state.playerPos.x : 16,
    y: state.playerPos ? state.playerPos.y : 16,
    vx: 0,
    vy: 0,
    dir: 1,
    step: 0,
    radius: 0.34,
    mounted: !!state.mounted,
    mountType: state.mountType || 'camel',
    slashTimer: 0,
    blockTimer: 0,
    dashTimer: 0,
    invuln: 0
  };
  let npcs = [];
  let animals = [];
  let caravans = global.CaravanSystem.createInitialCaravans(state.day);
  let enemies = [];
  let crates = [];
  let particles = [];
  let activeNpcId = null;
  let activeCaravanId = null;
  let nearestInteract = null;
  let lastPortalCooldown = 0;

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    keys = {};
  }

  window.addEventListener('blur', () => { keys = {}; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) keys = {}; });

  function populateCurrentRegion() {
    const reg = getRegion();
    npcs = global.NpcSystem.spawnNpcsForRegion(reg, state.timeOfDay);
    animals = global.AnimalSystem.spawnAnimalsForRegion(reg);
    enemies = global.EnemySystem.spawnEnemiesForRegion(reg, state);
    crates = global.EnemySystem.spawnLootCrates(reg);
    const safePos = global.Pathfinding.findNearestWalkable(reg, player.x, player.y);
    if (ColSys.collidesAt(reg, player.x, player.y, player.radius)) {
      player.x = safePos.x;
      player.y = safePos.y;
    }
    CamSys.snapToWorld(cam, player.x, player.y);
  }

  function enterRegion(regionId, spawnX, spawnY) {
    const reg = global.WorldManager.getRegion(regionId);
    state.regionId = reg.id;
    state.cityId = reg.cityId || state.cityId;
    if (reg.safe && GAME_DATA.CITIES.some((c) => c.id === reg.id) && !state.visitedCities.includes(reg.id)) {
      state.visitedCities.push(reg.id);
      state.reputation += 6;
    }
    if (!state.visitedRegions.includes(reg.id)) {
      state.visitedRegions.push(reg.id);
    }
    player.x = spawnX != null ? spawnX : reg.spawn.x;
    player.y = spawnY != null ? spawnY : reg.spawn.y;
    player.vx = 0;
    player.vy = 0;
    cam.fadeAlpha = 0.85;
    cam.fadeDir = -1;
    lastPortalCooldown = 45;
    populateCurrentRegion();
    saveState();
    toast((I18N.lang === 'ar' ? `دخلت: ${reg.nameAr}` : `Entered: ${reg.nameEn}`), 'info');
    updateLiveHud();
  }

  function initParticles(viewW, viewH) {
    particles = [];
    const w = viewW || 760;
    const h = viewH || 440;
    const count = state.weather === 'rain' ? 70 : state.weather === 'dust' ? 50 : state.weather === 'wind' ? 28 : 0;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 8 + Math.random() * 14,
        spd: state.weather === 'rain' ? 7 + Math.random() * 4 : 2 + Math.random() * 3
      });
    }
  }

  function toggleMount(forcedType) {
    if (forcedType) player.mountType = forcedType;
    player.mounted = !player.mounted;
    player.radius = player.mounted ? 0.42 : 0.34;
    SFX.play('dash');
    toast(
      player.mounted
        ? (I18N.lang === 'ar' ? (player.mountType === 'horse' ? '🐎 ركبت الفرس (سرعة أعلى)' : '🐪 ركبت الجمل (ثبات في الصحراء)') : 'Mounted!')
        : (I18N.lang === 'ar' ? 'ترجّلت عن الدابة' : 'Dismounted'),
      'info'
    );
    saveState();
  }

  function doAttack() {
    if (state.screen !== 'play' || state.modal) return;
    player.slashTimer = 14;
    SFX.play('slash');
    const dmg = 1 + Math.floor((state.skills.combat + state.skills.blacksmith) / 2);
    let killed = 0;
    const reach = player.mounted ? 1.85 : 1.55;
    enemies.forEach((en) => {
      const d = Math.hypot(player.x - en.x, player.y - en.y);
      if (d < reach) {
        en.hp -= dmg;
        en.stagger = 16;
        CamSys.addShake(cam, 7);
        const ang = Math.atan2(en.y - player.y, en.x - player.x);
        ColSys.moveWithCollision(getRegion(), en, Math.cos(ang) * 0.75, Math.sin(ang) * 0.75, en.radius);
      }
    });
    const before = enemies.length;
    enemies = enemies.filter((e) => e.hp > 0);
    killed = before - enemies.length;
    if (killed > 0) {
      SFX.play('coin');
      const reward = killed * (22 + state.skills.commerce * 4);
      state.money += reward;
      state.reputation += killed * 2;
      state.enemiesDefeated += killed;
      toast((I18N.lang === 'ar' ? `هزمت ${killed} من قطاع الطرق (+${reward} دينار)` : `Defeated ${killed} raiders (+${reward} Dinars)`), 'success');
      if (state.questIdx === 1 && state.enemiesDefeated >= 2) {
        state.questIdx = 2;
        SFX.play('levelup');
      }
      saveState();
      updateLiveHud();
    }
  }

  function doBlock() {
    if (state.screen !== 'play' || state.modal) return;
    player.blockTimer = 28;
    SFX.play('block');
  }

  function doDash() {
    if (state.screen !== 'play' || state.modal || player.dashTimer > 0) return;
    player.dashTimer = 14;
    player.invuln = 18;
    SFX.play('dash');
  }

  function handleInteract() {
    if (state.screen !== 'play' || state.modal) return;
    if (!nearestInteract) {
      toast(I18N.lang === 'ar' ? 'اقترب من مبنى أو تاجر أو قافلة للتفاعل' : 'Approach a building, merchant, or caravan to interact', 'info');
      return;
    }
    SFX.play('click');
    if (nearestInteract.kind === 'npc') {
      const npc = nearestInteract.target;
      if (npc.named) {
        activeNpcId = npc.id;
        openModal('npc');
      } else if (npc.isMerchant) {
        openModal('trade');
      } else {
        const msg = I18N.lang === 'ar' ? `${npc.nameAr}: «${npc.actAr} — مرحباً بك في ${getRegion().nameAr}!»` : `${npc.nameEn}: "${npc.actEn} — Welcome!"`;
        toast(msg, 'info');
      }
      return;
    }
    if (nearestInteract.kind === 'caravan') {
      activeCaravanId = nearestInteract.target.id;
      openModal('caravanInspect');
      return;
    }
    if (nearestInteract.kind === 'zone') {
      const z = nearestInteract.target;
      if (z.modal) {
        openModal(z.modal);
      } else if (z.action === 'rest') {
        state.hp = state.maxHp;
        toast(I18N.lang === 'ar' ? 'استرحت في الخان واستعدت كامل صحتك!' : 'Rested at the inn and restored full HP!', 'success');
        SFX.play('success');
        saveState();
        updateLiveHud();
      } else if (z.action === 'stables') {
        openModal('stables');
      } else if (z.action === 'ruin_explore') {
        const bonus = 40 + Math.floor(Math.random() * 45);
        state.money += bonus;
        state.reputation += 4;
        toast(I18N.lang === 'ar' ? `استكشفت الأطلال وعثرت على مخطوطة و${bonus} دينار!` : `Explored ruins and found ${bonus} Dinars!`, 'success');
        SFX.play('coin');
        advanceDays(15);
      }
    }
  }

  function updateLiveHud() {
    const hpEl = document.getElementById('hud-hp');
    const moneyEl = document.getElementById('hud-money');
    const repEl = document.getElementById('hud-rep');
    const regEl = document.getElementById('hud-region');
    if (hpEl) hpEl.textContent = String(state.hp);
    if (moneyEl) moneyEl.textContent = String(state.money);
    if (repEl) repEl.textContent = String(state.reputation);
    if (regEl) {
      const reg = getRegion();
      regEl.textContent = (I18N.lang === 'ar' ? reg.nameAr : reg.nameEn) + (reg.safe ? ' 🛡️' : ' ⚔️');
    }
  }

  function updateInteractButton() {
    const btn = document.getElementById('world-interact-btn');
    if (!btn) return;
    if (!nearestInteract) {
      btn.classList.add('hidden');
      return;
    }
    btn.classList.remove('hidden');
    if (nearestInteract.kind === 'npc') {
      const n = nearestInteract.target;
      btn.textContent = I18N.lang === 'ar' ? `💬 تحدث مع ${n.nameAr}` : `💬 Talk to ${n.nameEn}`;
    } else if (nearestInteract.kind === 'caravan') {
      const c = nearestInteract.target;
      btn.textContent = I18N.lang === 'ar' ? `🐪 تفقد ${c.merchantAr}` : `🐪 Inspect ${c.merchantEn}`;
    } else if (nearestInteract.kind === 'zone') {
      const z = nearestInteract.target;
      btn.textContent = `${z.icon || '🚪'} ${I18N.lang === 'ar' ? z.labelAr : z.labelEn}`;
    }
  }

  function advanceDays(days) {
    const prevAge = state.age;
    state.day += days;
    state.age = getHero().startAge + Math.floor((state.day - 1) / 360);
    state.timeOfDay = (state.timeOfDay + 1) % 4;
    const weathers = ['clear', 'clear', 'wind', 'rain', 'dust'];
    state.weather = weathers[Math.floor(Math.random() * weathers.length)];
    initParticles(760, 440);

    // Passive income from shops, employees, and caravan routes
    const caravanBonus = state.caravanLevel >= 2 ? (state.caravanLevel - 1) * 18 : 0;
    const income = state.shops * (25 + state.skills.commerce * 5) + state.employees * (15 + state.skills.teaching * 6) + caravanBonus;
    if (income > 0) {
      state.money += income;
      toast((I18N.lang === 'ar' ? `أرباح المتاجر والقوافل: +${income} دينار` : `Shop & Caravan Income: +${income} Dinars`), 'success');
    }

    if (state.age > prevAge) {
      SFX.play('levelup');
      toast((I18N.lang === 'ar' ? `أصبحت الآن بعمر ${state.age} سنة!` : `You are now ${state.age} years old!`), 'info');
    }

    if (state.reputation < state.minReputationSeen) state.minReputationSeen = state.reputation;

    const pendingEv = GAME_DATA.EVENTS.find((ev) => state.day >= ev.minDay && !state.triggeredEvents.includes(ev.id));
    if (pendingEv && state.mode === 'story') {
      state.triggeredEvents.push(pendingEv.id);
      state.activeEvent = pendingEv;
      state.modal = 'event';
      saveState();
      render();
      return;
    }

    if (!state.plotTriggered && state.day >= 180 && (state.flags.betrayed_trader || state.flags.corrupt_pact || state.npcRel.qasim < -15)) {
      state.plotTriggered = true;
      SFX.play('plot');
      CamSys.addShake(cam, 12);
      if (state.flags.helped_qasim_ally || state.npcRel.tariq >= 25) {
        state.flags.survived_plot_by_ally = true;
        state.money += 60;
        toast(I18N.lang === 'ar' ? '⚠️ كُشفت مكيدة مدبّرة ضدك، لكن حليفك أنقذك في اللحظة الأخيرة!' : '⚠️ A secret plot struck, but an ally rescued you!', 'success');
      } else {
        state.flags.fell_to_plot = true;
        state.money = Math.max(0, state.money - 80);
        state.hp = Math.max(10, state.hp - 30);
        toast(I18N.lang === 'ar' ? '🗡️ وقعت في مكيدة سرية! خسرت 80 ديناراً و30 صحة.' : '🗡️ Fell into a secret plot! Lost 80 Dinars & 30 HP.', 'error');
      }
    }

    if (state.age >= 75) {
      finishGame();
      return;
    }

    populateCurrentRegion();
    saveState();
    render();
  }

  function finishGame() {
    stopLoop();
    const end = Econ.computeEnding(state);
    state.endingReached = end;
    unlockEnding(end.id);
    state.screen = 'ending';
    saveState();
    render();
  }

  function startEngine() {
    stopLoop();
    if (state.screen !== 'play' || state.modal) return;
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const VW = 760;
    const VH = 440;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = VW * dpr;
    canvas.height = VH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    if (npcs.length === 0) populateCurrentRegion();
    if (particles.length === 0) initParticles(VW, VH);
    lastFrameMs = performance.now();

    function step(nowMs) {
      if (state.screen !== 'play' || state.modal) {
        stopLoop();
        return;
      }
      const dtMs = Math.min(50, Math.max(4, nowMs - lastFrameMs));
      lastFrameMs = nowMs;
      const dtFactor = dtMs / 16.6667;
      const reg = getRegion();

      // Player movement with acceleration & smooth stopping in world tile space
      const mountBonus = player.mounted ? (player.mountType === 'horse' ? 1.55 : 1.35) : 1.0;
      const maxSpd = (0.075 + state.skills.riding * 0.005) * mountBonus * (player.dashTimer > 0 ? 2.0 : 1) * (state.weather === 'dust' ? 0.85 : 1);
      let ix = 0;
      let iy = 0;
      if (keys['ArrowUp'] || keys['KeyW'] || keys['up']) { ix -= 1; iy -= 1; }
      if (keys['ArrowDown'] || keys['KeyS'] || keys['down']) { ix += 1; iy += 1; }
      if (keys['ArrowLeft'] || keys['KeyA'] || keys['left']) { ix -= 1; iy += 1; player.dir = -1; }
      if (keys['ArrowRight'] || keys['KeyD'] || keys['right']) { ix += 1; iy -= 1; player.dir = 1; }

      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
        player.vx += (ix * maxSpd - player.vx) * Math.min(1, 0.35 * dtFactor);
        player.vy += (iy * maxSpd - player.vy) * Math.min(1, 0.35 * dtFactor);
        player.step += (player.mounted ? 0.28 : 0.22) * dtFactor;
      } else {
        player.vx *= Math.pow(0.72, dtFactor);
        player.vy *= Math.pow(0.72, dtFactor);
        if (Math.abs(player.vx) < 0.001) player.vx = 0;
        if (Math.abs(player.vy) < 0.001) player.vy = 0;
      }

      if (player.vx !== 0 || player.vy !== 0) {
        ColSys.moveWithCollision(reg, player, player.vx * dtFactor, player.vy * dtFactor, player.radius);
      }

      if (player.slashTimer > 0) player.slashTimer = Math.max(0, player.slashTimer - dtFactor);
      if (player.blockTimer > 0) player.blockTimer = Math.max(0, player.blockTimer - dtFactor);
      if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dtFactor);
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dtFactor);
      if (lastPortalCooldown > 0) lastPortalCooldown = Math.max(0, lastPortalCooldown - dtFactor);

      // Check physical exit portals between regions
      if (lastPortalCooldown <= 0) {
        const exit = ColSys.checkExitPortal(reg, player.x, player.y);
        if (exit) {
          enterRegion(exit.to, exit.spawnX, exit.spawnY);
          rafId = requestAnimationFrame(step);
          return;
        }
      }

      // Update camera
      CamSys.updateCamera(cam, player.x, player.y, reg, dtFactor);

      // Update living NPCs, animals, caravans, and wilderness enemies
      global.NpcSystem.updateNpcs(npcs, reg, player, state.timeOfDay, dtFactor);
      global.AnimalSystem.updateAnimals(animals, reg, player, dtFactor);
      global.CaravanSystem.updateCaravans(caravans, global.WorldManager, reg.id, enemies, dtFactor);
      global.EnemySystem.updateEnemies(enemies, reg, player, state, dtFactor, (en) => {
        if (player.blockTimer > 0) {
          SFX.play('block');
          en.stagger = 25;
          toast(I18N.lang === 'ar' ? '🛡️ صددت الضربة بنجاح!' : '🛡️ Blocked attack!', 'info');
        } else {
          const dmg = 10 + (reg.dangerLevel || 1) * 3;
          state.hp = Math.max(0, state.hp - dmg);
          player.invuln = 30;
          CamSys.addShake(cam, 10);
          SFX.play('error');
          updateLiveHud();
          if (state.hp <= 0) {
            finishGame();
            return;
          }
        }
      });

      // Loot crates
      for (let i = 0; i < crates.length; i++) {
        const cr = crates[i];
        if (!cr.taken && Math.hypot(player.x - cr.x, player.y - cr.y) < 1.1) {
          cr.taken = true;
          const bonus = 22 + Math.floor(Math.random() * 25);
          state.money += bonus;
          SFX.play('coin');
          toast((I18N.lang === 'ar' ? `وجدت صندوق إمدادات (+${bonus} دينار)` : `Found supply crate (+${bonus} Dinars)`), 'success');
          updateLiveHud();
          saveState();
        }
      }

      // Weather particles
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (state.weather === 'rain') {
          pt.y += pt.spd * dtFactor;
          pt.x -= 1.2 * dtFactor;
        } else {
          pt.x += pt.spd * dtFactor;
          pt.y += 0.4 * dtFactor;
        }
        if (pt.x > VW) pt.x = 0;
        if (pt.x < 0) pt.x = VW;
        if (pt.y > VH) pt.y = 0;
      }

      // Nearest interactable
      nearestInteract = ColSys.findNearestInteractable(reg, player.x, player.y, npcs, caravans, 2.2);
      updateInteractButton();

      // Render 2.5D Isometric Frame
      global.IsoRenderer.renderFrame(ctx, VW, VH, {
        region: reg,
        cam,
        player,
        npcs,
        animals,
        caravans,
        enemies,
        crates,
        state,
        hero: getHero(),
        nearestInteract,
        lang: I18N.lang,
        animTime: nowMs,
        particles
      });

      rafId = requestAnimationFrame(step);
    }

    rafId = requestAnimationFrame(step);
  }

  // ==========================================
  // MODAL & UI RENDERERS
  // ==========================================
  function openModal(modalName) {
    stopLoop();
    state.modal = modalName;
    SFX.play('click');
    render();
  }

  function closeModal() {
    state.modal = null;
    SFX.play('click');
    render();
  }

  function renderSetup() {
    const app = document.getElementById('app');
    const ar = I18N.lang === 'ar';
    const hasSave = !!localStorage.getItem(Save.STORAGE_KEY);

    const heroesHtml = GAME_DATA.HEROES.map((h) => {
      const selected = state.heroId === h.id;
      return `
        <button data-hero="${h.id}" class="text-right p-3 rounded-xl border transition ${selected ? 'border-amber-400 bg-amber-950/40 ring-2' : 'border-white/10 bg-slate-900/80'}">
          <div class="flex items-center gap-3">
            <img src="${h.img}" alt="${ar ? h.nameAr : h.nameEn}" class="w-14 h-14 rounded-lg object-cover pixel-art border border-amber-500/30" />
            <div class="flex-1">
              <div class="font-bold text-amber-300 text-sm">${ar ? h.nameAr : h.nameEn}</div>
              <div class="text-xs text-slate-300 mt-1">${ar ? h.traitsAr : h.traitsEn}</div>
            </div>
          </div>
        </button>`;
    }).join('');

    const modesHtml = GAME_DATA.MODES.map((m) => {
      const selected = state.mode === m.id;
      return `
        <button data-mode="${m.id}" class="text-right p-3 rounded-xl border transition ${selected ? 'border-amber-400 bg-amber-950/40 ring-2' : 'border-white/10 bg-slate-900/80'}">
          <div class="font-bold text-amber-200 text-sm">${ar ? m.nameAr : m.nameEn}</div>
          <div class="text-xs text-slate-300 mt-1">${ar ? m.descAr : m.descEn}</div>
        </button>`;
    }).join('');

    app.innerHTML = `
      <div class="max-w-4xl w-full mx-auto p-4 sm:p-5 screen-enter">
        <div id="pwa-install-banner" class="hidden mb-3 p-3 rounded-xl bg-amber-950/40 border border-amber-400 flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-amber-200">${I18N.t('installBanner')}</span>
          <button id="btn-install-pwa" class="btn-gold px-3 py-1.5 rounded-lg text-xs">${I18N.t('installBtn')}</button>
        </div>

        <div class="p-5 rounded-2xl bg-slate-900/95 gold-frame">
          <div class="flex items-center justify-between gap-2 mb-3">
            <div>
              <h1 class="text-xl sm:text-2xl font-extrabold text-amber-300">${I18N.t('title')}</h1>
              <p class="text-xs text-slate-300 mt-1">${I18N.t('subtitle')}</p>
            </div>
            <button id="btn-lang" class="btn-dark px-3 py-1.5 rounded-lg text-xs font-bold">${I18N.t('langSwitch')}</button>
          </div>

          <div class="mb-4">
            <label class="block text-xs font-bold text-amber-200 mb-1">${I18N.t('enterName')}</label>
            <input id="inp-hero-name" type="text" maxlength="28" value="${Save.escapeHtml(state.heroName)}" class="w-full" />
          </div>

          <div class="mb-4">
            <div class="text-xs font-bold text-amber-200 mb-2">${I18N.t('chooseHero')}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${heroesHtml}</div>
          </div>

          <div class="mb-4">
            <div class="text-xs font-bold text-amber-200 mb-2">${I18N.t('chooseMode')}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${modesHtml}</div>
          </div>

          <div class="flex flex-wrap gap-2">
            <button id="btn-start-new" class="btn-gold px-4 py-2.5 rounded-xl flex-1">${I18N.t('startAdventure')}</button>
            ${hasSave ? `<button id="btn-continue" class="btn-dark px-4 py-2.5 rounded-xl font-bold">${I18N.t('continueAdventure')}</button>` : ''}
            <button id="btn-endings-preview" class="btn-dark px-4 py-2.5 rounded-xl font-bold">${I18N.t('navEndings')} (${unlockedEndings.length}/20)</button>
          </div>
        </div>
      </div>`;

    document.getElementById('btn-lang').onclick = () => { I18N.toggle(); render(); };
    document.querySelectorAll('[data-hero]').forEach((el) => {
      el.onclick = () => { state.heroId = el.getAttribute('data-hero'); SFX.play('click'); render(); };
    });
    document.querySelectorAll('[data-mode]').forEach((el) => {
      el.onclick = () => { state.mode = el.getAttribute('data-mode'); SFX.play('click'); render(); };
    });
    document.getElementById('btn-start-new').onclick = () => {
      const h = GAME_DATA.HEROES.find((x) => x.id === state.heroId) || GAME_DATA.HEROES[0];
      const nameVal = document.getElementById('inp-hero-name').value;
      const prevMode = state.mode;
      state = Save.defaultState();
      state.heroId = h.id;
      state.heroName = Save.sanitizeHeroName(nameVal);
      state.mode = prevMode;
      state.age = h.startAge;
      state.money = h.startMoney;
      state.skills = Object.assign({}, h.baseSkills);
      state.screen = 'play';
      player.x = 16;
      player.y = 16;
      player.mounted = false;
      caravans = global.CaravanSystem.createInitialCaravans(1);
      populateCurrentRegion();
      saveState();
      SFX.play('levelup');
      render();
    };
    const contBtn = document.getElementById('btn-continue');
    if (contBtn) {
      contBtn.onclick = () => {
        state = Save.loadState();
        state.screen = 'play';
        player.x = state.playerPos.x;
        player.y = state.playerPos.y;
        player.mounted = !!state.mounted;
        populateCurrentRegion();
        render();
      };
    }
    document.getElementById('btn-endings-preview').onclick = () => {
      state.screen = 'play';
      state.modal = 'endings';
      render();
    };
    const pwaBtn = document.getElementById('btn-install-pwa');
    if (pwaBtn) {
      pwaBtn.onclick = async () => {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          await deferredInstallPrompt.userChoice;
          deferredInstallPrompt = null;
        } else {
          toast(I18N.t('installInfo'), 'info');
        }
      };
    }
  }

  function renderModal() {
    if (!state.modal) return '';
    const ar = I18N.lang === 'ar';
    const city = getCity();
    let title = '';
    let body = '';

    if (state.modal === 'travel') {
      title = ar ? '🗺️ خريطة العالم والمدن المتصلة' : '🗺️ Interconnected World Map';
      const nodes = Object.values(global.WorldManager.regions || {}).map((r) => {
        const isHere = state.regionId === r.id;
        const canFast = r.safe && state.visitedCities.includes(r.id) && !isHere;
        return `
          <div class="p-3 rounded-xl border ${isHere ? 'border-amber-400 bg-amber-950/40' : 'border-white/10 bg-slate-900/80'} flex items-center justify-between gap-2">
            <div>
              <div class="font-bold text-sm text-amber-200">${ar ? r.nameAr : r.nameEn} ${r.safe ? '🛡️' : '⚔️'}</div>
              <div class="text-xs text-slate-400">${r.safe ? (ar ? 'مدينة آمنة' : 'Safe City') : (ar ? 'منطقة برية خطرة — تحوي قطاع طرق' : 'Dangerous Wilderness')}</div>
            </div>
            ${isHere
              ? `<span class="text-xs font-bold text-emerald-300">${ar ? 'موقعك الحالي' : 'Current'}</span>`
              : canFast
              ? `<button data-fast-travel="${r.id}" class="btn-gold px-3 py-1.5 rounded-lg text-xs">${ar ? 'سفر سريع (30د)' : 'Fast Travel (30d)'}</button>`
              : `<span class="text-xs text-slate-400">${ar ? 'اذهب عبر البوابة سيراً' : 'Walk via Gate'}</span>`}
          </div>`;
      }).join('');
      body = `<p class="text-xs text-slate-300 mb-3">${ar ? 'السفر الأساسي يتم سيراً أو ركوباً عبر بوابات المدن والطرق البرية. السفر السريع متاح للمدن التي زرتها سابقاً فقط.' : 'Normal travel happens physically via city gates and desert trails. Fast travel unlocks for visited cities.'}</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${nodes}</div>`;
    } else if (state.modal === 'trade') {
      title = `${ar ? '🏪 سوق' : '🏪 Market:'} ${ar ? city.nameAr : city.nameEn}`;
      const maxCargo = 12 + (state.caravanLevel - 1) * 10;
      const totalOwned = Object.values(state.inventory).reduce((a, b) => a + b, 0);
      const goodsRows = GAME_DATA.GOODS.map((g) => {
        const price = Econ.getGoodPrice(state, city.id, g.id);
        const owned = state.inventory[g.id] || 0;
        const stock = (state.marketStock[city.id] && state.marketStock[city.id][g.id]) || 0;
        return `
          <div class="p-2.5 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-between gap-2">
            <div>
              <div class="font-bold text-sm text-amber-200">${g.icon} ${ar ? g.nameAr : g.nameEn}</div>
              <div class="text-xs text-slate-400">${ar ? `السعر: ${price} | المخزون: ${stock} | لديك: ${owned}` : `Price: ${price} | Stock: ${stock} | Owned: ${owned}`}</div>
            </div>
            <div class="flex gap-1.5">
              <button data-buy="${g.id}" class="btn-gold px-2.5 py-1 rounded-lg text-xs">${ar ? 'شراء' : 'Buy'}</button>
              <button data-sell="${g.id}" class="btn-dark px-2.5 py-1 rounded-lg text-xs">${ar ? 'بيع' : 'Sell'}</button>
            </div>
          </div>`;
      }).join('');

      const carRows = caravans.map((c) => `
        <div class="p-2 rounded-lg bg-slate-950/80 border border-white/10 text-xs flex justify-between items-center">
          <span>🐪 ${ar ? c.merchantAr : c.merchantEn} (${global.WorldManager.getRegion(c.regionId)[ar ? 'nameAr' : 'nameEn']})</span>
          <span class="text-amber-300">${c.status} | ${c.value} د</span>
        </div>`).join('');

      body = `
        <div class="text-xs text-amber-200 mb-2">${ar ? `الحمولة: ${totalOwned}/${maxCargo} | المتاجر: ${state.shops} | الموظفون: ${state.employees} | مستوى القافلة: ${state.caravanLevel}` : `Cargo: ${totalOwned}/${maxCargo} | Shops: ${state.shops} | Staff: ${state.employees} | Caravan Lv.${state.caravanLevel}`}</div>
        <div class="grid grid-cols-1 gap-2 mb-3">${goodsRows}</div>
        <div class="flex flex-wrap gap-2 mb-3">
          <button id="btn-open-shop" class="btn-gold px-3 py-1.5 rounded-lg text-xs">${ar ? 'فتح متجر (150 د)' : 'Open Shop (150)'}</button>
          <button id="btn-hire-emp" class="btn-dark px-3 py-1.5 rounded-lg text-xs">${ar ? 'تعيين موظف (80 د)' : 'Hire Staff (80)'}</button>
          <button id="btn-upg-caravan" class="btn-dark px-3 py-1.5 rounded-lg text-xs">${ar ? `ترقية القافلة (${state.caravanLevel * 120} د)` : `Upgrade Caravan (${state.caravanLevel * 120})`}</button>
        </div>
        <div class="text-xs font-bold text-slate-300 mb-1">${ar ? 'القوافل النشطة في العالم الآن:' : 'Active World Caravans:'}</div>
        <div class="grid grid-cols-1 gap-1.5">${carRows}</div>`;
    } else if (state.modal === 'caravanInspect') {
      const c = caravans.find((x) => x.id === activeCaravanId) || caravans[0];
      title = `🐪 ${ar ? c.merchantAr : c.merchantEn}`;
      const cargoTxt = Object.entries(c.cargo).filter(([, v]) => v > 0).map(([k, v]) => `${k}: ${v}`).join(' | ');
      body = `
        <div class="space-y-2 text-sm">
          <div>${ar ? 'الحالة:' : 'Status:'} <strong class="text-amber-300">${c.status}</strong></div>
          <div>${ar ? 'المسار:' : 'Route:'} ${c.origin} ↔ ${c.destination}</div>
          <div>${ar ? 'القيمة الاقتصادية:' : 'Value:'} ${c.value} ${ar ? 'دينار' : 'Dinars'} | ${ar ? 'الحراس:' : 'Guards:'} ${c.guards}</div>
          <div>${ar ? 'الحمولة:' : 'Cargo:'} ${cargoTxt}</div>
          <div class="flex gap-2 mt-3">
            <button id="btn-escort-caravan" class="btn-gold px-3 py-2 rounded-xl text-xs">${ar ? 'حراسة القافلة (+35 دينار +سمعة)' : 'Escort Caravan (+35 Dinars)'}</button>
            <button id="btn-trade-caravan" class="btn-dark px-3 py-2 rounded-xl text-xs">${ar ? 'افتح السوق' : 'Open Market'}</button>
          </div>
        </div>`;
    } else if (state.modal === 'stables') {
      title = ar ? '🐪 إسطبل الإبل والخيول' : '🐪 Camel & Horse Stables';
      body = `
        <p class="text-xs text-slate-300 mb-3">${ar ? 'ركوب الدواب يزيد سرعتك في السفر والاستكشاف ويغير أبعاد وحركة الشخصية.' : 'Mounts boost travel speed and agility.'}</p>
        <div class="flex flex-wrap gap-2">
          <button id="btn-mount-camel" class="btn-gold px-4 py-2 rounded-xl text-xs">🐪 ${ar ? 'ركوب الجمل' : 'Ride Camel'}</button>
          <button id="btn-mount-horse" class="btn-gold px-4 py-2 rounded-xl text-xs">🐎 ${ar ? 'ركوب الفرس' : 'Ride Horse'}</button>
          <button id="btn-dismount" class="btn-dark px-4 py-2 rounded-xl text-xs">${ar ? 'الترجل' : 'Dismount'}</button>
        </div>`;
    } else if (state.modal === 'skills') {
      title = I18N.t('navSkills');
      body = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">` + GAME_DATA.SKILLS.map((sk) => `
        <div class="p-3 rounded-xl bg-slate-900/80 border border-white/10 flex justify-between items-center gap-2">
          <div>
            <div class="font-bold text-sm text-amber-200">${ar ? sk.nameAr : sk.nameEn} (Lv.${state.skills[sk.id] || 0})</div>
            <div class="text-xs text-slate-400">${ar ? sk.descAr : sk.descEn}</div>
          </div>
          ${sk.cost > 0 ? `<button data-train="${sk.id}" class="btn-gold px-2.5 py-1.5 rounded-lg text-xs">${sk.cost} د</button>` : `<span class="text-xs text-emerald-300">${ar ? 'من الحلقة' : 'Quran'}</span>`}
        </div>`).join('') + `</div>`;
    } else if (state.modal === 'npc') {
      title = I18N.t('navNpc');
      body = `<div class="grid grid-cols-1 gap-2">` + GAME_DATA.NPCS.map((n) => {
        const rel = state.npcRel[n.id] || 0;
        const pastKnown = state.discoveredPasts.includes(n.id);
        return `
          <div class="p-3 rounded-xl border ${activeNpcId === n.id ? 'border-amber-400 bg-amber-950/40' : 'border-white/10 bg-slate-900/80'}">
            <div class="flex justify-between items-center">
              <div class="font-bold text-sm text-amber-200">${ar ? n.nameAr : n.nameEn} — <span class="text-xs text-slate-300">${ar ? n.roleAr : n.roleEn}</span></div>
              <span class="text-xs font-bold ${rel >= 20 ? 'text-emerald-300' : rel < 0 ? 'text-red-300' : 'text-amber-300'}">${ar ? 'العلاقة:' : 'Rel:'} ${rel}</span>
            </div>
            <div class="text-xs text-slate-300 mt-1">${pastKnown ? (ar ? n.pastAr : n.pastEn) : (ar ? 'ماضٍ خفي — ارفع العلاقة إلى 25+ لكشفه' : 'Hidden past — reach 25+ relation to reveal')}</div>
            <div class="flex gap-2 mt-2">
              <button data-gift="${n.id}" class="btn-gold px-2.5 py-1 rounded-lg text-xs">${ar ? 'هدية (25 د / +12 علاقة)' : 'Gift (25d / +12 Rel)'}</button>
              <button data-persuade="${n.id}" class="btn-dark px-2.5 py-1 rounded-lg text-xs">${ar ? 'تفاوض وإقناع' : 'Persuade'}</button>
            </div>
          </div>`;
      }).join('') + `</div>`;
    } else if (state.modal === 'quran') {
      title = I18N.t('navQuran');
      const q = GAME_DATA.QURAN_TRIALS[state.quranIdx % GAME_DATA.QURAN_TRIALS.length];
      body = `
        <div class="p-3 rounded-xl bg-slate-900/80 border border-amber-500/30 mb-3">
          <div class="text-xs text-emerald-300 mb-1">${ar ? `سورة ${q.surah} | الحفظ الحالي: ${state.quranCount}` : `Surah ${q.surah} | Level: ${state.quranCount}`}</div>
          <div class="text-base font-bold text-amber-200 mb-3">${ar ? q.promptAr : q.promptEn}</div>
          <div class="grid grid-cols-1 gap-2">
            ${q.opts.map((opt, idx) => `<button data-qopt="${idx}" class="btn-dark p-2.5 rounded-xl text-sm font-bold">${opt}</button>`).join('')}
          </div>
        </div>`;
    } else if (state.modal === 'story') {
      const ch = global.StoryModule.getChapter(state.storyChapter);
      title = ch ? (ar ? ch.titleAr : ch.titleEn) : (ar ? 'القصة الأساسية' : 'Main Story');
      if (ch && !state.storyCompleted) {
        body = `
          <p class="text-sm text-slate-200 mb-3">${ar ? ch.promptAr : ch.promptEn}</p>
          <div class="grid grid-cols-1 gap-2">
            ${ch.choices.map((c, idx) => `<button data-story-choice="${idx}" class="btn-gold p-3 rounded-xl text-xs text-right">${ar ? c.labelAr : c.labelEn}</button>`).join('')}
          </div>`;
      } else {
        body = `<p class="text-sm text-emerald-300 font-bold">${ar ? 'أتممت فصول القصة الأساسية بنجاح! واصل استكشاف العالم المفتوح وتحقيق النهايات.' : 'You completed all 3 classic story chapters! Keep exploring the open world.'}</p>`;
      }
    } else if (state.modal === 'event' && state.activeEvent) {
      const ev = state.activeEvent;
      title = ar ? ev.titleAr : ev.titleEn;
      body = `
        <p class="text-sm text-slate-200 mb-3">${ar ? ev.textAr : ev.textEn}</p>
        <div class="grid grid-cols-1 gap-2">
          ${ev.choices.map((c, idx) => `<button data-evchoice="${idx}" class="btn-gold p-3 rounded-xl text-xs text-right">${ar ? c.labelAr : c.labelEn}</button>`).join('')}
        </div>`;
    } else if (state.modal === 'endings') {
      title = `${I18N.t('navEndings')} (${unlockedEndings.length}/20)`;
      body = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">` + GAME_DATA.ENDINGS.map((e) => {
        const unlocked = unlockedEndings.includes(e.id);
        return `
          <div class="p-2.5 rounded-xl border ${unlocked ? 'border-amber-400 bg-amber-950/40' : 'border-white/10 bg-slate-900/80'}">
            <div class="font-bold text-xs ${unlocked ? 'text-amber-300' : 'text-slate-400'}">${e.id}. ${ar ? e.nameAr : e.nameEn} ${unlocked ? '✅' : '🔒'}</div>
            <div class="text-xs text-slate-400 mt-1">${ar ? e.condAr : e.condAr}</div>
          </div>`;
      }).join('') + `</div>`;
    }

    return `
      <div id="modal-overlay" class="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-3">
        <div class="max-w-2xl w-full max-h-[88vh] overflow-y-auto p-4 sm:p-5 rounded-2xl bg-slate-900/95 gold-frame screen-enter">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h2 class="text-base sm:text-lg font-extrabold text-amber-300">${title}</h2>
            <button id="btn-close-modal" class="btn-dark px-3 py-1 rounded-lg text-xs font-bold">${I18N.t('close')}</button>
          </div>
          ${body}
        </div>
      </div>`;
  }

  function renderPlay() {
    const app = document.getElementById('app');
    const ar = I18N.lang === 'ar';
    const reg = getRegion();
    const hero = getHero();
    const timeLabels = [I18N.t('timeDawn'), I18N.t('timeDay'), I18N.t('timeSunset'), I18N.t('timeNight')];
    const weatherLabels = { clear: I18N.t('weatherClear'), rain: I18N.t('weatherRain'), dust: I18N.t('weatherDust'), wind: I18N.t('weatherWind') };

    app.innerHTML = `
      <div class="max-w-6xl w-full mx-auto p-2 sm:p-4 flex flex-col gap-2">
        <!-- Top HUD -->
        <div class="p-2.5 rounded-2xl bg-slate-900/95 gold-frame flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <img src="${hero.img}" alt="hero" class="w-10 h-10 rounded-lg object-cover pixel-art border border-amber-500/30" style="width:40px;height:40px" />
            <div>
              <div class="font-extrabold text-amber-300">${Save.escapeHtml(state.heroName)} • <span id="hud-region">${ar ? reg.nameAr : reg.nameEn} ${reg.safe ? '🛡️' : '⚔️'}</span></div>
              <div class="text-slate-300">${I18N.t('ageLabel')}: ${state.age} (${getAgeStageLabel()}) | ${I18N.t('dayLabel')}: ${state.day} • ${timeLabels[state.timeOfDay]} • ${weatherLabels[state.weather] || ''}</div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 font-bold">
            <span class="px-2 py-1 rounded-lg bg-slate-950/80 border border-white/10">❤️ <span id="hud-hp">${state.hp}</span>/${state.maxHp}</span>
            <span class="px-2 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-amber-300">🪙 <span id="hud-money">${state.money}</span></span>
            <span class="px-2 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-emerald-300">⭐ <span id="hud-rep">${state.reputation}</span></span>
            <button id="btn-mute" class="btn-dark px-2 py-1 rounded-lg">${SFX.muted ? I18N.t('mute') : I18N.t('soundOn')}</button>
            <button id="btn-lang-play" class="btn-dark px-2 py-1 rounded-lg">${I18N.t('langSwitch')}</button>
            <button id="btn-home" class="btn-dark px-2 py-1 rounded-lg">🏠</button>
          </div>
        </div>

        <!-- 2.5D Isometric Canvas -->
        <div class="relative rounded-2xl overflow-hidden gold-frame">
          <canvas id="game-canvas"></canvas>
          <button id="world-interact-btn" class="hidden absolute bottom-4 left-4 btn-gold px-3 py-2 rounded-xl text-xs shadow-xl glow-pulse"></button>
        </div>

        <!-- Mobile & Desktop Controls + Action Bar -->
        <div class="p-2.5 rounded-2xl bg-slate-900/95 gold-frame flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <button data-dpad="left" class="dpad-btn">◀</button>
            <div class="flex flex-col gap-1">
              <button data-dpad="up" class="dpad-btn">▲</button>
              <button data-dpad="down" class="dpad-btn">▼</button>
            </div>
            <button data-dpad="right" class="dpad-btn">▶</button>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button id="btn-atk" class="action-pad-btn btn-gold">${I18N.t('atkBtn')}</button>
            <button id="btn-blk" class="action-pad-btn btn-dark">${I18N.t('blkBtn')}</button>
            <button id="btn-dash" class="action-pad-btn btn-dark">${I18N.t('dashBtn')}</button>
            <button id="btn-mount" class="action-pad-btn btn-dark">🐪 ${ar ? 'ركوب/ترجل' : 'Mount'}</button>
            <button id="btn-next-day" class="action-pad-btn btn-dark">⏳ ${I18N.t('nextDay')}</button>
          </div>
        </div>

        <!-- Navigation Bar -->
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs">
          <button data-open="travel" class="btn-dark p-2.5 rounded-xl font-bold">${I18N.t('navTravel')}</button>
          <button data-open="trade" class="btn-dark p-2.5 rounded-xl font-bold">${I18N.t('navTrade')}</button>
          <button data-open="skills" class="btn-dark p-2.5 rounded-xl font-bold">${I18N.t('navSkills')}</button>
          <button data-open="npc" class="btn-dark p-2.5 rounded-xl font-bold">${I18N.t('navNpc')}</button>
          <button data-open="quran" class="btn-dark p-2.5 rounded-xl font-bold">${I18N.t('navQuran')}</button>
          <button data-open="story" class="btn-dark p-2.5 rounded-xl font-bold">📖 ${ar ? 'فصول القصة' : 'Story Chapters'}</button>
          <button data-open="endings" class="btn-dark p-2.5 rounded-xl font-bold">${I18N.t('navEndings')}</button>
          <button id="btn-finish-life" class="btn-dark p-2.5 rounded-xl font-bold text-amber-300">🏁 ${ar ? 'ختام الرحلة' : 'Finish Journey'}</button>
        </div>
      </div>
      ${renderModal()}
    `;

    // Bind events
    document.getElementById('btn-mute').onclick = () => { SFX.muted = !SFX.muted; render(); };
    document.getElementById('btn-lang-play').onclick = () => { I18N.toggle(); render(); };
    document.getElementById('btn-home').onclick = () => { stopLoop(); saveState(); state.screen = 'setup'; render(); };
    document.getElementById('world-interact-btn').onclick = handleInteract;
    document.getElementById('btn-atk').onclick = doAttack;
    document.getElementById('btn-blk').onclick = doBlock;
    document.getElementById('btn-dash').onclick = doDash;
    document.getElementById('btn-mount').onclick = () => toggleMount();
    document.getElementById('btn-next-day').onclick = () => advanceDays(30);
    document.getElementById('btn-finish-life').onclick = finishGame;

    document.querySelectorAll('[data-open]').forEach((el) => {
      el.onclick = () => openModal(el.getAttribute('data-open'));
    });

    // Pointer Events for mobile D-Pad (prevents stuck movement & scrolling)
    document.querySelectorAll('[data-dpad]').forEach((btn) => {
      const dir = btn.getAttribute('data-dpad');
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[dir] = true; });
      btn.addEventListener('pointerup', () => { keys[dir] = false; });
      btn.addEventListener('pointercancel', () => { keys[dir] = false; });
      btn.addEventListener('pointerleave', () => { keys[dir] = false; });
    });

    const canvas = document.getElementById('game-canvas');
    if (canvas) {
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        CamSys.setZoom(cam, cam.targetZoom + (e.deltaY < 0 ? 0.1 : -0.1));
      }, { passive: false });
    }

    // Modal bindings
    const closeBtn = document.getElementById('btn-close-modal');
    if (closeBtn) closeBtn.onclick = closeModal;

    document.querySelectorAll('[data-fast-travel]').forEach((el) => {
      el.onclick = () => {
        const dest = el.getAttribute('data-fast-travel');
        state.modal = null;
        enterRegion(dest);
        advanceDays(30);
      };
    });
    document.querySelectorAll('[data-buy]').forEach((el) => {
      el.onclick = () => {
        const res = Econ.buyGood(state, getCity().id, el.getAttribute('data-buy'));
        if (res.ok) { SFX.play('coin'); saveState(); render(); }
        else toast(ar ? 'تعذر الشراء (تحقق من المال أو السعة)' : 'Cannot buy (check gold or cargo)', 'error');
      };
    });
    document.querySelectorAll('[data-sell]').forEach((el) => {
      el.onclick = () => {
        const res = Econ.sellGood(state, getCity().id, el.getAttribute('data-sell'));
        if (res.ok) { SFX.play('coin'); saveState(); render(); }
        else toast(ar ? 'لا تملك هذه السلعة' : 'You own none of this good', 'error');
      };
    });
    const shopBtn = document.getElementById('btn-open-shop');
    if (shopBtn) shopBtn.onclick = () => {
      if (state.money >= 150) { state.money -= 150; state.shops += 1; state.reputation += 5; SFX.play('levelup'); saveState(); render(); }
      else toast(ar ? 'تحتاج 150 ديناراً' : 'Need 150 Dinars', 'error');
    };
    const empBtn = document.getElementById('btn-hire-emp');
    if (empBtn) empBtn.onclick = () => {
      if (state.money >= 80) { state.money -= 80; state.employees += 1; SFX.play('coin'); saveState(); render(); }
      else toast(ar ? 'تحتاج 80 ديناراً' : 'Need 80 Dinars', 'error');
    };
    const carBtn = document.getElementById('btn-upg-caravan');
    if (carBtn) carBtn.onclick = () => {
      const cost = state.caravanLevel * 120;
      if (state.money >= cost) { state.money -= cost; state.caravanLevel += 1; SFX.play('levelup'); saveState(); render(); }
      else toast(ar ? `تحتاج ${cost} ديناراً` : `Need ${cost} Dinars`, 'error');
    };
    const escBtn = document.getElementById('btn-escort-caravan');
    if (escBtn) escBtn.onclick = () => {
      state.money += 35;
      state.reputation += 4;
      SFX.play('coin');
      closeModal();
      toast(ar ? 'رافقت القافلة وحميت بضاعتها (+35 دينار)' : 'Escorted caravan (+35 Dinars)', 'success');
    };
    const trCarBtn = document.getElementById('btn-trade-caravan');
    if (trCarBtn) trCarBtn.onclick = () => { state.modal = 'trade'; render(); };

    const mCamel = document.getElementById('btn-mount-camel');
    if (mCamel) mCamel.onclick = () => { player.mounted = false; toggleMount('camel'); closeModal(); };
    const mHorse = document.getElementById('btn-mount-horse');
    if (mHorse) mHorse.onclick = () => { player.mounted = false; toggleMount('horse'); closeModal(); };
    const mDis = document.getElementById('btn-dismount');
    if (mDis) mDis.onclick = () => { player.mounted = false; player.radius = 0.34; closeModal(); };

    document.querySelectorAll('[data-train]').forEach((el) => {
      el.onclick = () => {
        const sid = el.getAttribute('data-train');
        const sk = GAME_DATA.SKILLS.find((x) => x.id === sid);
        if (sk && state.money >= sk.cost) {
          state.money -= sk.cost;
          state.skills[sid] = (state.skills[sid] || 0) + 1;
          SFX.play('levelup');
          saveState();
          render();
        } else {
          toast(ar ? 'المال غير كافٍ للتدريب' : 'Not enough Dinars', 'error');
        }
      };
    });

    document.querySelectorAll('[data-gift]').forEach((el) => {
      el.onclick = () => {
        const nid = el.getAttribute('data-gift');
        if (state.money < 25) { toast(ar ? 'تحتاج 25 ديناراً' : 'Need 25 Dinars', 'error'); return; }
        state.money -= 25;
        const prev = state.npcRel[nid] || 0;
        if (prev < 0) state.hadNegativeNpc = true;
        state.npcRel[nid] = prev + 12;
        if (prev < 0 && state.npcRel[nid] >= 20) state.convertedRival = true;
        if (state.npcRel[nid] >= 25 && !state.discoveredPasts.includes(nid)) state.discoveredPasts.push(nid);
        SFX.play('success');
        saveState();
        render();
      };
    });
    document.querySelectorAll('[data-persuade]').forEach((el) => {
      el.onclick = () => {
        const nid = el.getAttribute('data-persuade');
        const gain = 4 + (state.skills.persuasion || 0) * 2;
        const prev = state.npcRel[nid] || 0;
        if (prev < 0) state.hadNegativeNpc = true;
        state.npcRel[nid] = prev + gain;
        if (prev < 0 && state.npcRel[nid] >= 20) state.convertedRival = true;
        if (state.npcRel[nid] >= 25 && !state.discoveredPasts.includes(nid)) state.discoveredPasts.push(nid);
        SFX.play('click');
        saveState();
        render();
      };
    });

    document.querySelectorAll('[data-qopt]').forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute('data-qopt'));
        const q = GAME_DATA.QURAN_TRIALS[state.quranIdx % GAME_DATA.QURAN_TRIALS.length];
        if (idx === q.a) {
          state.quranCount += 1;
          state.skills.quran = (state.skills.quran || 0) + 1;
          state.reputation += 6;
          state.quranIdx += 1;
          SFX.play('levelup');
          toast(ar ? 'أحسنت! ارتفع حفظك (+6 سمعة)' : 'Correct! Quran Mastery increased (+6 Rep)', 'success');
        } else {
          SFX.play('error');
          toast(ar ? 'حاول مجدداً بتدبر' : 'Try again carefully', 'error');
        }
        saveState();
        render();
      };
    });

    document.querySelectorAll('[data-story-choice]').forEach((el) => {
      el.onclick = () => {
        const ch = global.StoryModule.getChapter(state.storyChapter);
        const choice = ch && ch.choices[Number(el.getAttribute('data-story-choice'))];
        if (!choice) return;
        state.reputation += choice.rep || 0;
        state.money = Math.max(0, state.money + (choice.money || 0));
        if (choice.quran) state.quranCount += choice.quran;
        if (choice.npcId) state.npcRel[choice.npcId] = (state.npcRel[choice.npcId] || 0) + (choice.npcDelta || 0);
        if (choice.flag) state.flags[choice.flag] = true;
        if (state.storyChapter < 3) state.storyChapter += 1;
        else state.storyCompleted = true;
        SFX.play('levelup');
        saveState();
        render();
      };
    });

    document.querySelectorAll('[data-evchoice]').forEach((el) => {
      el.onclick = () => {
        const ev = state.activeEvent;
        const c = ev && ev.choices[Number(el.getAttribute('data-evchoice'))];
        if (!c) return;
        if (c.costMoney && state.money < c.costMoney) { toast(ar ? 'المال غير كافٍ' : 'Not enough gold', 'error'); return; }
        if (c.costMoney) state.money -= c.costMoney;
        if (c.gainMoney) state.money += c.gainMoney;
        if (c.rep) state.reputation += c.rep;
        if (c.flag) state.flags[c.flag] = true;
        if (c.npc) state.npcRel[c.npc.id] = (state.npcRel[c.npc.id] || 0) + c.npc.delta;
        state.activeEvent = null;
        state.modal = null;
        SFX.play('success');
        toast(ar ? c.resultAr : c.resultEn, 'info');
        saveState();
        render();
      };
    });

    if (!state.modal) startEngine();
  }

  function renderEnding() {
    const app = document.getElementById('app');
    const ar = I18N.lang === 'ar';
    const end = state.endingReached || Econ.computeEnding(state);
    app.innerHTML = `
      <div class="max-w-xl w-full mx-auto p-4 my-2 screen-enter">
        <div class="p-5 rounded-2xl bg-slate-900/95 gold-frame text-center">
          <div class="text-xs font-bold text-amber-400 mb-1">${ar ? 'ختام الرحلة' : 'Journey Complete'}</div>
          <h1 class="text-2xl font-extrabold text-amber-300 mb-2">${ar ? end.nameAr : end.nameEn}</h1>
          <p class="text-sm text-slate-300 mb-4">${end.condAr}</p>
          <div class="grid grid-cols-3 gap-2 text-xs mb-4">
            <div class="p-2 rounded-xl bg-slate-950/80">🪙 ${state.money}</div>
            <div class="p-2 rounded-xl bg-slate-950/80">⭐ ${state.reputation}</div>
            <div class="p-2 rounded-xl bg-slate-950/80">📖 ${state.quranCount}</div>
          </div>
          <button id="btn-restart" class="btn-gold px-5 py-2.5 rounded-xl">${ar ? 'بدء رحلة جديدة' : 'Start New Journey'}</button>
        </div>
      </div>`;
    document.getElementById('btn-restart').onclick = () => {
      state.screen = 'setup';
      state.modal = null;
      render();
    };
  }

  function render() {
    if (state.screen === 'play') renderPlay();
    else if (state.screen === 'ending') renderEnding();
    else renderSetup();
  }

  // Global keyboard bindings
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (state.screen === 'play' && !state.modal) {
      if (e.code === 'Space') { e.preventDefault(); doAttack(); }
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doBlock();
      else if (e.code === 'KeyE') doDash();
      else if (e.code === 'KeyF' || e.code === 'Enter') handleInteract();
      else if (e.code === 'KeyM') toggleMount();
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  registerSW();
  render();
})(window);
