(function (global) {
  'use strict';

  // Full Caravan Simulation System:
  // Multiple simultaneous caravans with IDs, origin, destination, route, cargo, guards, economic value, risk, and status.

  const ROUTES = [
    {
      id: 'route_oasis_port',
      origin: 'oasis',
      destination: 'port',
      regions: ['oasis', 'wild_south', 'port'],
      cargo: { dates: 6, wood: 2, silk: 0, spices: 0, iron: 0 },
      value: 260,
      risk: 0.25,
      merchantAr: 'قافلة التمور الساحلية',
      merchantEn: 'Coastal Dates Caravan'
    },
    {
      id: 'route_forge_oasis',
      origin: 'forge_city',
      destination: 'oasis',
      regions: ['forge_city', 'wild_west', 'oasis'],
      cargo: { iron: 5, wood: 4, dates: 0, silk: 0, spices: 0 },
      value: 410,
      risk: 0.45,
      merchantAr: 'قافلة الحديد والخشب',
      merchantEn: 'Iron & Cedar Caravan'
    },
    {
      id: 'route_pass_oasis',
      origin: 'caravan_pass',
      destination: 'oasis',
      regions: ['caravan_pass', 'wild_east', 'oasis'],
      cargo: { silk: 4, spices: 3, dates: 2, iron: 0, wood: 0 },
      value: 635,
      risk: 0.55,
      merchantAr: 'قافلة الحرير والتوابل الكبرى',
      merchantEn: 'Grand Silk & Spice Caravan'
    }
  ];

  function createInitialCaravans(day) {
    return ROUTES.map((rt, idx) => {
      const startRegionId = rt.regions[idx % rt.regions.length];
      const reg = global.WorldManager.getRegion(startRegionId);
      const wp = reg.caravanWaypoints && reg.caravanWaypoints[0] ? reg.caravanWaypoints[0] : reg.spawn;
      return {
        id: 'caravan_' + (idx + 1),
        routeId: rt.id,
        origin: rt.origin,
        destination: rt.destination,
        regions: rt.regions.slice(),
        regionIndex: rt.regions.indexOf(startRegionId),
        regionId: startRegionId,
        direction: 1, // 1 forward, -1 return
        x: wp.x,
        y: wp.y,
        wpIndex: 0,
        departureDay: day,
        etaDays: 30,
        cargo: Object.assign({}, rt.cargo),
        merchantAr: rt.merchantAr,
        merchantEn: rt.merchantEn,
        guards: 2 + idx,
        animals: 3 + idx,
        value: rt.value,
        risk: rt.risk,
        status: 'traveling', // traveling | resting | trading | under_attack
        restTimer: 0,
        dir: 1,
        step: 0,
        isPlayerEscort: false
      };
    });
  }

  function updateCaravans(caravans, worldManager, currentRegionId, enemies, dtFactor) {
    for (let i = 0; i < caravans.length; i++) {
      const c = caravans[i];
      const reg = worldManager.getRegion(c.regionId);
      if (!reg) continue;

      if (c.restTimer > 0) {
        c.restTimer -= dtFactor;
        if (c.restTimer <= 0) {
          c.status = 'traveling';
        }
        continue;
      }

      // Check if under attack in dangerous wilderness
      if (!reg.safe && c.regionId === currentRegionId && enemies && enemies.length > 0) {
        const threat = enemies.find((e) => Math.hypot(e.x - c.x, e.y - c.y) < 3.5);
        if (threat) {
          c.status = 'under_attack';
          // Guards fight back slowly
          if (Math.random() < 0.02 * dtFactor) {
            threat.hp -= 1;
          }
          continue;
        }
      }
      c.status = 'traveling';

      const waypoints = reg.caravanWaypoints || [reg.spawn];
      const targetWp = waypoints[c.wpIndex] || waypoints[0];
      const dx = targetWp.x - c.x;
      const dy = targetWp.y - c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.45) {
        c.wpIndex += c.direction;
        if (c.wpIndex >= waypoints.length || c.wpIndex < 0) {
          // Transition to next region along route
          c.regionIndex += c.direction;
          if (c.regionIndex >= c.regions.length || c.regionIndex < 0) {
            // Reached destination! Unload/trade & reverse
            c.direction *= -1;
            c.regionIndex += c.direction * 2;
            c.regionIndex = Math.max(0, Math.min(c.regions.length - 1, c.regionIndex));
            c.status = 'trading';
            c.restTimer = 140;
          }
          const nextRegId = c.regions[c.regionIndex];
          const nextReg = worldManager.getRegion(nextRegId);
          c.regionId = nextRegId;
          const nextWps = nextReg.caravanWaypoints || [nextReg.spawn];
          c.wpIndex = c.direction > 0 ? 0 : nextWps.length - 1;
          const entryWp = nextWps[c.wpIndex];
          c.x = entryWp.x;
          c.y = entryWp.y;
          c.etaDays = Math.max(5, c.etaDays - 10);
        }
      } else {
        const spd = 0.036 * dtFactor;
        const mx = (dx / dist) * spd;
        const my = (dy / dist) * spd;
        c.dir = mx >= 0 ? 1 : -1;
        global.CollisionSystem.moveWithCollision(reg, c, mx, my, 0.48);
        c.step += 0.12 * dtFactor;
      }
    }
  }

  global.CaravanSystem = {
    ROUTES,
    createInitialCaravans,
    updateCaravans
  };
})(window);
