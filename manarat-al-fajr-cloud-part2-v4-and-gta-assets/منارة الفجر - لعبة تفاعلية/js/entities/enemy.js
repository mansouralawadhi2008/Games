(function (global) {
  'use strict';

  // Bandits & Raiders ONLY spawn in dangerous (unsafe) wilderness regions, never in safe city streets.

  function spawnEnemiesForRegion(region, state) {
    if (!region || region.safe) return [];
    const list = [];
    const baseCount = (state.mode === 'survival' ? 5 : 3) + (region.dangerLevel || 1);
    for (let i = 0; i < baseCount; i++) {
      // Spawn away from region entry roads
      const rx = (i % 2 === 0 ? 3 + Math.random() * 7 : region.width - 10 + Math.random() * 7);
      const ry = 3 + Math.random() * (region.height - 6);
      const pos = global.Pathfinding.findNearestWalkable(region, rx, ry);
      const maxHp = 2 + Math.floor(state.age / 22) + (region.dangerLevel || 1);
      list.push({
        id: `${region.id}_en_${i}`,
        x: pos.x,
        y: pos.y,
        homeX: pos.x,
        homeY: pos.y,
        hp: maxHp,
        maxHp,
        spd: (state.mode === 'survival' ? 0.048 : 0.038) + Math.random() * 0.008,
        stagger: 0,
        hitCd: 0,
        state: 'patrol', // patrol | pursue | retreat
        patrolAng: Math.random() * Math.PI * 2,
        dir: 1,
        step: 0,
        radius: 0.34
      });
    }
    return list;
  }

  function spawnLootCrates(region) {
    if (region.safe) return [];
    const spots = [
      { x: 5.5, y: 6.5 },
      { x: region.width - 6.5, y: region.height - 6.5 },
      { x: 14.5, y: 10.5 }
    ];
    return spots.map((s, idx) => {
      const p = global.Pathfinding.findNearestWalkable(region, s.x, s.y);
      return { id: `${region.id}_crate_${idx}`, x: p.x, y: p.y, taken: false };
    });
  }

  function updateEnemies(enemies, region, player, state, dtFactor, onPlayerHit) {
    for (let i = 0; i < enemies.length; i++) {
      const en = enemies[i];
      if (en.hitCd > 0) en.hitCd = Math.max(0, en.hitCd - dtFactor);
      if (en.stagger > 0) {
        en.stagger = Math.max(0, en.stagger - dtFactor);
        continue;
      }

      const dist = Math.hypot(player.x - en.x, player.y - en.y);
      // Retreat if very low HP
      if (en.hp <= 1 && en.maxHp >= 3 && dist < 8) {
        en.state = 'retreat';
      } else if (dist < 7.5) {
        en.state = 'pursue';
      } else {
        en.state = 'patrol';
      }

      if (en.state === 'pursue') {
        const ang = Math.atan2(player.y - en.y, player.x - en.x);
        const mx = Math.cos(ang) * en.spd * dtFactor;
        const my = Math.sin(ang) * en.spd * dtFactor;
        en.dir = mx >= 0 ? 1 : -1;
        global.CollisionSystem.moveWithCollision(region, en, mx, my, en.radius);
        en.step += 0.18 * dtFactor;
      } else if (en.state === 'retreat') {
        const ang = Math.atan2(en.y - player.y, en.x - player.x);
        const mx = Math.cos(ang) * en.spd * 1.15 * dtFactor;
        const my = Math.sin(ang) * en.spd * 1.15 * dtFactor;
        en.dir = mx >= 0 ? 1 : -1;
        global.CollisionSystem.moveWithCollision(region, en, mx, my, en.radius);
        en.step += 0.2 * dtFactor;
      } else {
        en.patrolAng += 0.015 * dtFactor;
        const mx = Math.cos(en.patrolAng) * (en.spd * 0.45) * dtFactor;
        const my = Math.sin(en.patrolAng) * (en.spd * 0.45) * dtFactor;
        en.dir = mx >= 0 ? 1 : -1;
        global.CollisionSystem.moveWithCollision(region, en, mx, my, en.radius);
        en.step += 0.09 * dtFactor;
      }

      // Attack player if in melee reach
      if (dist < 0.85 && en.hitCd <= 0 && player.invuln <= 0) {
        en.hitCd = 55;
        onPlayerHit(en);
      }
    }
  }

  global.EnemySystem = {
    spawnEnemiesForRegion,
    spawnLootCrates,
    updateEnemies
  };
})(window);
