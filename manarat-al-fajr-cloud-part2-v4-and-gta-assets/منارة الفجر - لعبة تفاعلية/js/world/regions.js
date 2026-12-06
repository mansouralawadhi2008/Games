(function (global) {
  'use strict';

  // Tile IDs:
  // 0: sand, 1: road, 2: plaza/stone, 3: grass/oasis, 4: water(solid), 5: cliff/wall(solid), 6: dock/bridge(walkable), 7: farm

  function createGrid(w, h, fill) {
    const arr = new Uint8Array(w * h);
    arr.fill(fill || 0);
    return arr;
  }

  function paintRect(tiles, w, h, x0, y0, rw, rh, val) {
    for (let y = Math.max(0, y0); y < Math.min(h, y0 + rh); y++) {
      for (let x = Math.max(0, x0); x < Math.min(w, x0 + rw); x++) {
        tiles[y * w + x] = val;
      }
    }
  }

  function addBuilding(region, cfg) {
    region.buildings.push(cfg);
    // Solid footprint collider
    region.colliders.push({
      x: cfg.x + 0.08,
      y: cfg.y + 0.08,
      w: cfg.w - 0.16,
      h: cfg.d - 0.16,
      kind: 'building',
      id: cfg.id
    });
    if (cfg.modal || cfg.action) {
      region.interactables.push({
        id: cfg.id + '_door',
        x: cfg.doorX != null ? cfg.doorX : cfg.x + cfg.w * 0.5,
        y: cfg.doorY != null ? cfg.doorY : cfg.y + cfg.d + 0.75,
        radius: 2.0,
        labelAr: cfg.labelAr,
        labelEn: cfg.labelEn,
        icon: cfg.icon || '🚪',
        modal: cfg.modal || null,
        action: cfg.action || null,
        merchantId: cfg.merchantId || null
      });
    }
  }

  function addProp(region, kind, x, y, solidRadius, extra) {
    const prop = Object.assign({ kind, x, y }, extra || {});
    region.props.push(prop);
    if (solidRadius > 0) {
      region.colliders.push({
        x: x - solidRadius,
        y: y - solidRadius,
        w: solidRadius * 2,
        h: solidRadius * 2,
        kind
      });
    }
  }

  function buildOasis() {
    const w = 32, h = 32;
    const tiles = createGrid(w, h, 0);
    // Main crossroads
    paintRect(tiles, w, h, 14, 1, 4, 30, 1);
    paintRect(tiles, w, h, 1, 14, 30, 4, 1);
    // Central plaza
    paintRect(tiles, w, h, 12, 12, 8, 8, 2);
    // Oasis water & greenery (SE)
    paintRect(tiles, w, h, 20, 20, 8, 8, 3);
    paintRect(tiles, w, h, 22, 22, 4, 4, 4);
    paintRect(tiles, w, h, 20, 27, 6, 3, 7);
    // Mosque courtyard (N)
    paintRect(tiles, w, h, 11, 3, 10, 8, 2);
    // Market square (E)
    paintRect(tiles, w, h, 20, 10, 9, 8, 2);
    // Perimeter walls with 3 open gates (W, S, E)
    paintRect(tiles, w, h, 0, 0, w, 1, 5);
    paintRect(tiles, w, h, 0, h - 1, w, 1, 5);
    paintRect(tiles, w, h, 0, 0, 1, h, 5);
    paintRect(tiles, w, h, w - 1, 0, 1, h, 5);
    // Open gates
    paintRect(tiles, w, h, 0, 14, 1, 4, 1);      // West gate -> wild_west
    paintRect(tiles, w, h, w - 1, 14, 1, 4, 1);  // East gate -> wild_east
    paintRect(tiles, w, h, 14, h - 1, 4, 1, 1);  // South gate -> wild_south

    const r = {
      id: 'oasis',
      cityId: 'oasis',
      nameAr: 'واحة النور (العاصمة)',
      nameEn: 'Oasis of Light',
      safe: true,
      theme: 'oasis',
      width: w,
      height: h,
      tiles,
      buildings: [],
      colliders: [],
      interactables: [],
      props: [],
      exits: [
        { x: 0, y: 14, w: 1.3, h: 4, to: 'wild_west', spawnX: 25.5, spawnY: 14, labelAr: 'الممر الصخري (نحو مدينة الصناع)', labelEn: 'Rocky Pass (to Artisans Citadel)' },
        { x: 30.7, y: 14, w: 1.3, h: 4, to: 'wild_east', spawnX: 2.5, spawnY: 14, labelAr: 'درب القوافل الشرقي', labelEn: 'Eastern Caravan Trail' },
        { x: 14, y: 30.7, w: 4, h: 1.3, to: 'wild_south', spawnX: 14, spawnY: 2.5, labelAr: 'طريق الساحل (نحو ميناء المرجان)', labelEn: 'Coastal Road (to Coral Harbor)' }
      ],
      caravanWaypoints: [
        { x: 2, y: 15.5 }, { x: 15.5, y: 15.5 }, { x: 24, y: 15.5 }, { x: 29.5, y: 15.5 }
      ],
      spawn: { x: 16, y: 16 }
    };

    // Buildings
    addBuilding(r, { id: 'oasis_mosque', x: 13, y: 3, w: 6, d: 4, h: 2.8, kind: 'mosque', style: 'oasis', roofColor: '#d9a441', wallColor: '#f0dfc2', labelAr: 'المسجد الجامع وحلقة القرآن', labelEn: 'Grand Mosque & Quran Circle', icon: '🕌', modal: 'quran' });
    addBuilding(r, { id: 'oasis_bazaar', x: 22, y: 8, w: 5, d: 4, h: 2.1, kind: 'market', style: 'oasis', roofColor: '#b45309', wallColor: '#e8d4b4', labelAr: 'سوق الواحة الرئيسي', labelEn: 'Oasis Grand Bazaar', icon: '🏪', modal: 'trade', merchantId: 'qasim' });
    addBuilding(r, { id: 'oasis_workshop', x: 5, y: 8, w: 5, d: 4, h: 2.0, kind: 'workshop', style: 'oasis', roofColor: '#9a3412', wallColor: '#dfd0b8', labelAr: 'ساحة المهن والتدريب', labelEn: 'Crafts & Training Guild', icon: '⚒️', modal: 'skills' });
    addBuilding(r, { id: 'oasis_stables', x: 4, y: 20, w: 5, d: 4, h: 1.9, kind: 'stables', style: 'oasis', roofColor: '#78350f', wallColor: '#d6c19e', labelAr: 'إسطبل الإبل والخيول', labelEn: 'Camel & Horse Stables', icon: '🐪', action: 'stables' });
    addBuilding(r, { id: 'oasis_inn', x: 10, y: 20, w: 4, d: 3.5, h: 2.2, kind: 'inn', style: 'oasis', roofColor: '#92400e', wallColor: '#ead9bd', labelAr: 'خان المسافرين (استراحة)', labelEn: 'Travelers Inn (Rest)', icon: '🛏️', action: 'rest' });
    // Residential houses
    addBuilding(r, { id: 'oasis_house1', x: 4, y: 3, w: 4, d: 3.5, h: 1.8, kind: 'house', style: 'oasis', roofColor: '#c29b61', wallColor: '#e9d8bc', labelAr: 'حي السكن الغربي', labelEn: 'West Residence' });
    addBuilding(r, { id: 'oasis_house2', x: 23, y: 3, w: 4, d: 3.5, h: 1.8, kind: 'house', style: 'oasis', roofColor: '#c29b61', wallColor: '#e9d8bc', labelAr: 'حي السكن الشرقي', labelEn: 'East Residence' });

    // Market stalls, lanterns, palms
    addProp(r, 'stall', 21, 13, 0.5, { tint: '#dc2626' });
    addProp(r, 'stall', 24, 13, 0.5, { tint: '#2563eb' });
    addProp(r, 'stall', 27, 13, 0.5, { tint: '#059669' });
    addProp(r, 'well', 16, 15, 0.65, {});
    addProp(r, 'lantern', 12, 12, 0.25, {});
    addProp(r, 'lantern', 19, 12, 0.25, {});
    addProp(r, 'lantern', 12, 19, 0.25, {});
    addProp(r, 'lantern', 19, 19, 0.25, {});
    addProp(r, 'palm', 20, 21, 0.4, {});
    addProp(r, 'palm', 27, 21, 0.4, {});
    addProp(r, 'palm', 27, 26, 0.4, {});
    addProp(r, 'palm', 3, 18, 0.4, {});
    return r;
  }

  function buildPort() {
    const w = 30, h = 30;
    const tiles = createGrid(w, h, 2);
    // Sand & coastal strip
    paintRect(tiles, w, h, 0, 0, w, 20, 0);
    // Main coastal road from north gate
    paintRect(tiles, w, h, 13, 0, 4, 21, 1);
    paintRect(tiles, w, h, 4, 12, 22, 4, 1);
    // Harbor stone plaza
    paintRect(tiles, w, h, 8, 16, 14, 5, 2);
    // Sea water along south
    paintRect(tiles, w, h, 0, 21, w, 9, 4);
    // Walkable wooden docks extending into the sea
    paintRect(tiles, w, h, 7, 21, 3, 6, 6);
    paintRect(tiles, w, h, 14, 21, 3, 7, 6);
    paintRect(tiles, w, h, 21, 21, 3, 5, 6);

    paintRect(tiles, w, h, 0, 0, w, 1, 5);
    paintRect(tiles, w, h, 13, 0, 4, 1, 1); // North gate

    const r = {
      id: 'port',
      cityId: 'port',
      nameAr: 'ميناء المرجان',
      nameEn: 'Coral Harbor',
      safe: true,
      theme: 'port',
      width: w,
      height: h,
      tiles,
      buildings: [],
      colliders: [],
      interactables: [],
      props: [],
      exits: [
        { x: 13, y: 0, w: 4, h: 1.3, to: 'wild_south', spawnX: 14, spawnY: 25.5, labelAr: 'طريق الساحل (شمالاً نحو الواحة)', labelEn: 'Coastal Road (North to Oasis)' }
      ],
      caravanWaypoints: [
        { x: 14.5, y: 2 }, { x: 14.5, y: 14 }, { x: 10, y: 18 }, { x: 20, y: 18 }
      ],
      spawn: { x: 15, y: 14 }
    };

    addBuilding(r, { id: 'port_spice_market', x: 5, y: 6, w: 5, d: 4, h: 2.0, kind: 'market', style: 'port', roofColor: '#0284c7', wallColor: '#f1f5f9', labelAr: 'سوق التوابل والحرير', labelEn: 'Spice & Silk Market', icon: '🏺', modal: 'trade', merchantId: 'majid' });
    addBuilding(r, { id: 'port_warehouse', x: 20, y: 6, w: 5, d: 4, h: 2.2, kind: 'warehouse', style: 'port', roofColor: '#0369a1', wallColor: '#e2e8f0', labelAr: 'مستودعات التجار', labelEn: 'Merchant Warehouses', icon: '📦', modal: 'trade' });
    addBuilding(r, { id: 'port_harbormaster', x: 19, y: 16, w: 4, d: 3.5, h: 2.3, kind: 'guild', style: 'port', roofColor: '#0f766e', wallColor: '#f8fafc', labelAr: 'ديوان الميناء والربان', labelEn: 'Harbor Master Office', icon: '⚓', modal: 'travel' });
    addBuilding(r, { id: 'port_inn', x: 4, y: 15, w: 4, d: 3.5, h: 2.0, kind: 'inn', style: 'port', roofColor: '#1d4ed8', wallColor: '#e2e8f0', labelAr: 'استراحة البحارة', labelEn: 'Sailors Inn', icon: '🛏️', action: 'rest' });

    addProp(r, 'stall', 10, 17, 0.5, { tint: '#0ea5e9' });
    addProp(r, 'stall', 13, 17, 0.5, { tint: '#f59e0b' });
    addProp(r, 'crate', 8, 23, 0.4, {});
    addProp(r, 'crate', 15, 24, 0.4, {});
    addProp(r, 'lantern', 8, 21, 0.25, {});
    addProp(r, 'lantern', 15, 21, 0.25, {});
    addProp(r, 'palm', 3, 4, 0.4, {});
    addProp(r, 'palm', 26, 4, 0.4, {});
    return r;
  }

  function buildForgeCity() {
    const w = 30, h = 30;
    const tiles = createGrid(w, h, 2);
    paintRect(tiles, w, h, 1, 1, w - 2, h - 2, 0);
    paintRect(tiles, w, h, 13, 4, 4, 22, 1);
    paintRect(tiles, w, h, 4, 13, 26, 4, 1);
    paintRect(tiles, w, h, 10, 10, 10, 10, 2);
    // Stone citadel walls
    paintRect(tiles, w, h, 0, 0, w, 1, 5);
    paintRect(tiles, w, h, 0, h - 1, w, 1, 5);
    paintRect(tiles, w, h, 0, 0, 1, h, 5);
    paintRect(tiles, w, h, w - 1, 0, 1, h, 5);
    paintRect(tiles, w, h, w - 1, 13, 1, 4, 1); // East gate -> wild_west

    const r = {
      id: 'forge_city',
      cityId: 'forge_city',
      nameAr: 'مدينة الصنّاع',
      nameEn: 'Artisans Citadel',
      safe: true,
      theme: 'forge',
      width: w,
      height: h,
      tiles,
      buildings: [],
      colliders: [],
      interactables: [],
      props: [],
      exits: [
        { x: 28.7, y: 13, w: 1.3, h: 4, to: 'wild_west', spawnX: 2.5, spawnY: 14, labelAr: 'الممر الصخري (شرقاً نحو الواحة)', labelEn: 'Rocky Pass (East to Oasis)' }
      ],
      caravanWaypoints: [
        { x: 27, y: 15 }, { x: 15, y: 15 }, { x: 15, y: 8 }
      ],
      spawn: { x: 15, y: 15 }
    };

    addBuilding(r, { id: 'forge_smith', x: 5, y: 6, w: 5, d: 4, h: 2.3, kind: 'forge', style: 'forge', roofColor: '#7f1d1d', wallColor: '#cbd5e1', labelAr: 'حي الحدادة والمصاهر', labelEn: 'Blacksmith District', icon: '⚒️', modal: 'skills', merchantId: 'fahd' });
    addBuilding(r, { id: 'forge_carpentry', x: 20, y: 6, w: 5, d: 4, h: 2.1, kind: 'workshop', style: 'forge', roofColor: '#78350f', wallColor: '#d6d3d1', labelAr: 'ورش النجارة والعربات', labelEn: 'Carpentry Workshops', icon: '🪵', modal: 'skills' });
    addBuilding(r, { id: 'forge_market', x: 5, y: 19, w: 5, d: 4, h: 2.0, kind: 'market', style: 'forge', roofColor: '#b45309', wallColor: '#e2e8f0', labelAr: 'سوق الحرفيين والمعادن', labelEn: 'Craft & Iron Market', icon: '🏪', modal: 'trade' });
    addBuilding(r, { id: 'forge_warehouse', x: 20, y: 19, w: 5, d: 4, h: 2.0, kind: 'warehouse', style: 'forge', roofColor: '#475569', wallColor: '#cbd5e1', labelAr: 'مستودعات الخامات', labelEn: 'Material Warehouses', icon: '📦', modal: 'trade' });

    addProp(r, 'anvil', 11, 11, 0.45, {});
    addProp(r, 'lantern', 10, 10, 0.25, {});
    addProp(r, 'lantern', 19, 10, 0.25, {});
    addProp(r, 'lantern', 10, 19, 0.25, {});
    addProp(r, 'rock', 3, 25, 0.6, {});
    return r;
  }

  function buildCaravanPass() {
    const w = 30, h = 30;
    const tiles = createGrid(w, h, 0);
    paintRect(tiles, w, h, 0, 13, 28, 4, 1);
    paintRect(tiles, w, h, 13, 0, 4, 26, 1);
    paintRect(tiles, w, h, 9, 9, 12, 10, 2);
    paintRect(tiles, w, h, 0, 0, w, 1, 5);
    paintRect(tiles, w, h, 13, 0, 4, 1, 1); // North gate -> wild_ruins
    paintRect(tiles, w, h, 0, 13, 1, 4, 1); // West gate -> wild_east

    const r = {
      id: 'caravan_pass',
      cityId: 'caravan_pass',
      nameAr: 'معبر القوافل البعيد',
      nameEn: 'Distant Caravan Pass',
      safe: true,
      theme: 'pass',
      width: w,
      height: h,
      tiles,
      buildings: [],
      colliders: [],
      interactables: [],
      props: [],
      exits: [
        { x: 0, y: 13, w: 1.3, h: 4, to: 'wild_east', spawnX: 25.5, spawnY: 14, labelAr: 'درب القوافل (غرباً نحو الواحة)', labelEn: 'Caravan Trail (West to Oasis)' },
        { x: 13, y: 0, w: 4, h: 1.3, to: 'wild_ruins', spawnX: 14, spawnY: 25.5, labelAr: 'أطلال المنارة القديمة (شمالاً)', labelEn: 'Ancient Beacon Ruins (North)' }
      ],
      caravanWaypoints: [
        { x: 2, y: 15 }, { x: 15, y: 15 }, { x: 15, y: 2 }
      ],
      spawn: { x: 15, y: 15 }
    };

    addBuilding(r, { id: 'pass_exchange', x: 6, y: 5, w: 5, d: 4, h: 2.1, kind: 'market', style: 'pass', roofColor: '#a16207', wallColor: '#ebd8b7', labelAr: 'مركز تبادل القوافل', labelEn: 'Caravan Exchange Center', icon: '🐪', modal: 'trade', merchantId: 'rashid' });
    addBuilding(r, { id: 'pass_guardpost', x: 19, y: 5, w: 4, d: 3.5, h: 2.3, kind: 'guild', style: 'pass', roofColor: '#4338ca', wallColor: '#e2e8f0', labelAr: 'نقطة الحراسة والأمن', labelEn: 'Frontier Guard Post', icon: '🛡️', modal: 'skills' });
    addBuilding(r, { id: 'pass_camp', x: 6, y: 20, w: 5, d: 3.5, h: 1.7, kind: 'inn', style: 'pass', roofColor: '#9a3412', wallColor: '#f3e2c7', labelAr: 'مخيم التجار والاستراحة', labelEn: 'Merchant Camp & Rest', icon: '⛺', action: 'rest' });
    addBuilding(r, { id: 'pass_stables', x: 19, y: 20, w: 5, d: 3.5, h: 1.9, kind: 'stables', style: 'pass', roofColor: '#78350f', wallColor: '#d9c5a0', labelAr: 'مربط القوافل', labelEn: 'Caravan Stables', icon: '🐎', action: 'stables' });

    addProp(r, 'stall', 11, 11, 0.5, { tint: '#d97706' });
    addProp(r, 'stall', 18, 11, 0.5, { tint: '#7c3aed' });
    addProp(r, 'lantern', 10, 10, 0.25, {});
    addProp(r, 'lantern', 19, 10, 0.25, {});
    addProp(r, 'palm', 26, 24, 0.4, {});
    return r;
  }

  function buildWilderness(cfg) {
    const w = 28, h = 28;
    const tiles = createGrid(w, h, 0);
    // Winding or cross road
    if (cfg.axis === 'ns') {
      paintRect(tiles, w, h, 12, 0, 4, h, 1);
    } else {
      paintRect(tiles, w, h, 0, 12, w, 4, 1);
    }
    // Small oasis rest stop in center-side
    paintRect(tiles, w, h, 18, 17, 6, 6, 3);
    paintRect(tiles, w, h, 20, 19, 2, 2, 4);

    // Rocky ridges
    paintRect(tiles, w, h, 3, 3, 4, 3, 5);
    paintRect(tiles, w, h, 21, 4, 3, 4, 5);
    if (cfg.ruins) {
      paintRect(tiles, w, h, 8, 7, 10, 8, 2);
    }

    const r = {
      id: cfg.id,
      cityId: cfg.nearestCity,
      nameAr: cfg.nameAr,
      nameEn: cfg.nameEn,
      safe: false,
      theme: 'wild',
      width: w,
      height: h,
      tiles,
      buildings: [],
      colliders: [],
      interactables: [],
      props: [],
      exits: cfg.exits,
      caravanWaypoints: cfg.axis === 'ns'
        ? [{ x: 14, y: 2 }, { x: 14, y: 14 }, { x: 14, y: 26 }]
        : [{ x: 2, y: 14 }, { x: 14, y: 14 }, { x: 26, y: 14 }],
      spawn: { x: 14, y: 14 },
      dangerLevel: cfg.dangerLevel || 1
    };

    if (cfg.ruins) {
      addBuilding(r, { id: cfg.id + '_ruin', x: 10, y: 8, w: 4, d: 3, h: 1.8, kind: 'ruin', style: 'ruin', roofColor: '#64748b', wallColor: '#94a3b8', labelAr: 'أطلال المنارة الأثرية', labelEn: 'Ancient Beacon Ruins', icon: '🏛️', action: 'ruin_explore' });
    } else {
      addBuilding(r, { id: cfg.id + '_camp', x: 5, y: 18, w: 4, d: 3, h: 1.5, kind: 'inn', style: 'pass', roofColor: '#92400e', wallColor: '#e7d5b8', labelAr: 'محطة استراحة القوافل', labelEn: 'Caravan Rest Stop', icon: '⛺', action: 'rest' });
    }

    addProp(r, 'palm', 18, 18, 0.4, {});
    addProp(r, 'palm', 23, 21, 0.4, {});
    addProp(r, 'rock', 8, 5, 0.55, {});
    addProp(r, 'rock', 19, 9, 0.55, {});
    addProp(r, 'rock', 6, 23, 0.55, {});
    return r;
  }

  function createAllRegions() {
    const map = {};
    map.oasis = buildOasis();
    map.port = buildPort();
    map.forge_city = buildForgeCity();
    map.caravan_pass = buildCaravanPass();

    map.wild_south = buildWilderness({
      id: 'wild_south',
      nearestCity: 'oasis',
      axis: 'ns',
      dangerLevel: 1,
      nameAr: 'طريق الساحل والواحة',
      nameEn: 'Coastal & Oasis Road',
      exits: [
        { x: 12, y: 0, w: 4, h: 1.3, to: 'oasis', spawnX: 16, spawnY: 28.5, labelAr: 'واحة النور (شمالاً)', labelEn: 'Oasis of Light (North)' },
        { x: 12, y: 26.7, w: 4, h: 1.3, to: 'port', spawnX: 15, spawnY: 2.5, labelAr: 'ميناء المرجان (جنوباً)', labelEn: 'Coral Harbor (South)' }
      ]
    });

    map.wild_west = buildWilderness({
      id: 'wild_west',
      nearestCity: 'forge_city',
      axis: 'ew',
      dangerLevel: 2,
      nameAr: 'الممر الصخري الغربي',
      nameEn: 'Western Rocky Pass',
      exits: [
        { x: 0, y: 12, w: 1.3, h: 4, to: 'forge_city', spawnX: 27, spawnY: 15, labelAr: 'مدينة الصناع (غرباً)', labelEn: 'Artisans Citadel (West)' },
        { x: 26.7, y: 12, w: 1.3, h: 4, to: 'oasis', spawnX: 2.5, spawnY: 16, labelAr: 'واحة النور (شرقاً)', labelEn: 'Oasis of Light (East)' }
      ]
    });

    map.wild_east = buildWilderness({
      id: 'wild_east',
      nearestCity: 'caravan_pass',
      axis: 'ew',
      dangerLevel: 2,
      nameAr: 'درب القوافل الشرقي',
      nameEn: 'Eastern Caravan Trail',
      exits: [
        { x: 0, y: 12, w: 1.3, h: 4, to: 'oasis', spawnX: 29, spawnY: 16, labelAr: 'واحة النور (غرباً)', labelEn: 'Oasis of Light (West)' },
        { x: 26.7, y: 12, w: 1.3, h: 4, to: 'caravan_pass', spawnX: 2.5, spawnY: 15, labelAr: 'معبر القوافل البعيد (شرقاً)', labelEn: 'Distant Caravan Pass (East)' }
      ]
    });

    map.wild_ruins = buildWilderness({
      id: 'wild_ruins',
      nearestCity: 'caravan_pass',
      axis: 'ns',
      ruins: true,
      dangerLevel: 3,
      nameAr: 'أطلال المنارة القديمة',
      nameEn: 'Ancient Beacon Ruins',
      exits: [
        { x: 12, y: 26.7, w: 4, h: 1.3, to: 'caravan_pass', spawnX: 15, spawnY: 2.5, labelAr: 'معبر القوافل البعيد (جنوباً)', labelEn: 'Distant Caravan Pass (South)' }
      ]
    });

    // Precompute A* walkable grids for every region
    Object.keys(map).forEach((k) => {
      if (global.Pathfinding) global.Pathfinding.buildWalkableGrid(map[k]);
    });
    return map;
  }

  global.RegionBuilder = { createAllRegions };
})(window);
