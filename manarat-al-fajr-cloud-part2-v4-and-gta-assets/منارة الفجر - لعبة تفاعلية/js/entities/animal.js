(function (global) {
  'use strict';

  function spawnAnimalsForRegion(region) {
    const animals = [];
    const count = region.safe ? 2 : 4;
    const kinds = region.id === 'port' ? ['goat', 'seabird'] : region.safe ? ['camel', 'goat'] : ['gazelle', 'camel'];
    for (let i = 0; i < count; i++) {
      const kind = kinds[i % kinds.length];
      const rx = 4 + Math.random() * (region.width - 8);
      const ry = 4 + Math.random() * (region.height - 8);
      const pos = global.Pathfinding.findNearestWalkable(region, rx, ry);
      animals.push({
        id: `${region.id}_ani_${i}`,
        kind,
        x: pos.x,
        y: pos.y,
        dir: Math.random() > 0.5 ? 1 : -1,
        vx: 0,
        vy: 0,
        step: Math.random() * 6,
        waitTimer: 40 + Math.random() * 90,
        targetX: pos.x,
        targetY: pos.y,
        radius: 0.28
      });
    }
    return animals;
  }

  function updateAnimals(animals, region, player, dtFactor) {
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      const distPlayer = Math.hypot(player.x - a.x, player.y - a.y);
      // Gazelles flee when player gets close
      if (a.kind === 'gazelle' && distPlayer < 3.0) {
        const ang = Math.atan2(a.y - player.y, a.x - player.x);
        const mx = Math.cos(ang) * 0.065 * dtFactor;
        const my = Math.sin(ang) * 0.065 * dtFactor;
        a.dir = mx >= 0 ? 1 : -1;
        global.CollisionSystem.moveWithCollision(region, a, mx, my, a.radius);
        a.step += 0.25 * dtFactor;
        continue;
      }

      if (a.waitTimer > 0) {
        a.waitTimer -= dtFactor;
        if (a.waitTimer <= 0) {
          const nx = Math.max(2, Math.min(region.width - 3, a.x + (Math.random() - 0.5) * 6));
          const ny = Math.max(2, Math.min(region.height - 3, a.y + (Math.random() - 0.5) * 6));
          const goal = global.Pathfinding.findNearestWalkable(region, nx, ny);
          a.targetX = goal.x;
          a.targetY = goal.y;
        }
      } else {
        const dx = a.targetX - a.x;
        const dy = a.targetY - a.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.25) {
          a.waitTimer = 70 + Math.random() * 110;
        } else {
          const spd = 0.025 * dtFactor;
          const mx = (dx / d) * spd;
          const my = (dy / d) * spd;
          a.dir = mx >= 0 ? 1 : -1;
          const res = global.CollisionSystem.moveWithCollision(region, a, mx, my, a.radius);
          if (res.blocked) a.waitTimer = 60;
          a.step += 0.14 * dtFactor;
        }
      }
    }
  }

  global.AnimalSystem = { spawnAnimalsForRegion, updateAnimals };
})(window);
