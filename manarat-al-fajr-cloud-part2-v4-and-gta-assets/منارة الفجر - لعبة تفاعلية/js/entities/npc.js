(function (global) {
  'use strict';

  const NAMED_ROLE_MAP = {
    mansour: 'scholar',
    qasim: 'merchant',
    tariq: 'guard',
    fahd: 'craftsman',
    majid: 'harbor',
    rashid: 'guide'
  };

  const AMBIENT_NAMES_AR = ['أحمد', 'سعيد', 'خالد', 'عمر', 'يوسف', 'إبراهيم', 'ناصر', 'سلمان', 'زياد', 'مروان'];
  const AMBIENT_NAMES_EN = ['Ahmad', 'Saeed', 'Khalid', 'Omar', 'Yusuf', 'Ibrahim', 'Nasser', 'Salman', 'Ziyad', 'Marwan'];

  function spawnNpcsForRegion(region, timeOfDay) {
    const npcs = [];
    // 1. Named story NPCs belonging to this city
    const named = (global.GAME_DATA.NPCS || []).filter((n) => n.city === region.id);
    named.forEach((n, idx) => {
      const role = NAMED_ROLE_MAP[n.id] || 'citizen';
      const sched = global.ScheduleSystem.getScheduleTarget(role, timeOfDay, 15, 15, idx + 1);
      const pos = global.Pathfinding.findNearestWalkable(region, sched.x, sched.y);
      npcs.push({
        id: n.id,
        named: true,
        nameAr: n.nameAr,
        nameEn: n.nameEn,
        roleAr: n.roleAr,
        roleEn: n.roleEn,
        role,
        color: n.color,
        x: pos.x,
        y: pos.y,
        homeX: pos.x,
        homeY: pos.y,
        targetX: pos.x,
        targetY: pos.y,
        path: [],
        dir: 1,
        facing: 'se',
        step: 0,
        waitTimer: 40 + idx * 15,
        radius: 0.32,
        actAr: sched.actAr,
        actEn: sched.actEn,
        seed: idx + 1
      });
    });

    // 2. Ambient living inhabitants (only in cities, performance-aware cap)
    if (region.safe) {
      const ambientCount = region.id === 'oasis' ? 8 : 5;
      const roles = ['citizen', 'merchant', 'guard', 'citizen', 'scholar', 'citizen', 'guard', 'merchant'];
      const colors = ['#d97706', '#0284c7', '#475569', '#059669', '#7c3aed', '#b45309', '#1d4ed8', '#9a3412'];
      for (let i = 0; i < ambientCount; i++) {
        const role = roles[i % roles.length];
        const homeX = 5 + ((i * 5) % (region.width - 10));
        const homeY = 5 + ((i * 7) % (region.height - 10));
        const sched = global.ScheduleSystem.getScheduleTarget(role, timeOfDay, homeX, homeY, i + 10);
        const pos = global.Pathfinding.findNearestWalkable(region, sched.x, sched.y);
        npcs.push({
          id: `${region.id}_npc_${i}`,
          named: false,
          isMerchant: role === 'merchant',
          nameAr: AMBIENT_NAMES_AR[i % AMBIENT_NAMES_AR.length],
          nameEn: AMBIENT_NAMES_EN[i % AMBIENT_NAMES_EN.length],
          roleAr: role === 'merchant' ? 'تاجر' : role === 'guard' ? 'حارس' : role === 'scholar' ? 'طالب علم' : 'من السكان',
          roleEn: role === 'merchant' ? 'Merchant' : role === 'guard' ? 'Guard' : role === 'scholar' ? 'Scholar' : 'Resident',
          role,
          color: colors[i % colors.length],
          x: pos.x,
          y: pos.y,
          homeX: pos.x,
          homeY: pos.y,
          targetX: pos.x,
          targetY: pos.y,
          path: [],
          dir: 1,
          facing: 'se',
          step: Math.random() * 6,
          waitTimer: 30 + Math.floor(Math.random() * 90),
          radius: 0.30,
          actAr: sched.actAr,
          actEn: sched.actEn,
          seed: i + 10
        });
      }
    }

    return npcs;
  }

  function updateNpcs(npcs, region, player, timeOfDay, dtFactor) {
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      // React slightly to player if very close
      const distToPlayer = Math.hypot(player.x - n.x, player.y - n.y);
      if (distToPlayer < 1.6 && n.named) {
        n.dir = player.x >= n.x ? 1 : -1;
        continue;
      }

      if (n.waitTimer > 0) {
        n.waitTimer -= dtFactor;
        if (n.waitTimer <= 0) {
          const sched = global.ScheduleSystem.getScheduleTarget(n.role, timeOfDay, n.homeX, n.homeY, n.seed + Math.floor(Math.random() * 7));
          const goal = global.Pathfinding.findNearestWalkable(region, sched.x, sched.y);
          n.actAr = sched.actAr;
          n.actEn = sched.actEn;
          n.path = global.Pathfinding.findPath(region, n.x, n.y, goal.x, goal.y, 450);
          if (n.path.length === 0) n.waitTimer = 80;
        }
        continue;
      }

      if (n.path && n.path.length > 0) {
        const next = n.path[0];
        const dx = next.x - n.x;
        const dy = next.y - n.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.18) {
          n.path.shift();
          if (n.path.length === 0) {
            n.waitTimer = 110 + Math.random() * 140;
          }
        } else {
          const spd = 0.032 * dtFactor;
          let mx = (dx / dist) * spd;
          let my = (dy / dist) * spd;

          // Simple NPC-to-NPC separation so they don't stack
          for (let j = 0; j < npcs.length; j++) {
            if (i === j) continue;
            const o = npcs[j];
            const odx = n.x - o.x;
            const ody = n.y - o.y;
            const od = Math.hypot(odx, ody);
            if (od > 0.01 && od < 0.7) {
              mx += (odx / od) * 0.015 * dtFactor;
              my += (ody / od) * 0.015 * dtFactor;
            }
          }

          n.dir = mx >= 0 ? 1 : -1;
          n.facing = Math.abs(mx) > Math.abs(my) ? (mx >= 0 ? 'ne' : 'sw') : (my >= 0 ? 'se' : 'nw');
          global.CollisionSystem.moveWithCollision(region, n, mx, my, n.radius);
          n.step += 0.14 * dtFactor;
        }
      } else {
        n.waitTimer = 90 + Math.random() * 100;
      }
    }
  }

  global.NpcSystem = { spawnNpcsForRegion, updateNpcs };
})(window);
