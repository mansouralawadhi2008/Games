(function (global) {
  'use strict';

  // Physical collision & interaction zone system in world tile coordinates.
  // Supports AABB rectangles, solid tiles (water/cliffs/walls), and sliding resolution.

  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return (dx * dx + dy * dy) < (r * r);
  }

  function isTileSolid(region, tx, ty) {
    if (!region) return true;
    if (tx < 0 || ty < 0 || tx >= region.width || ty >= region.height) return true;
    const tile = region.tiles[ty * region.width + tx];
    // Tile types: 0=sand, 1=road, 2=plaza, 3=grass, 4=water(solid), 5=rock/wall(solid), 6=bridge/dock(walkable), 7=farm
    return tile === 4 || tile === 5;
  }

  function collidesAt(region, wx, wy, radius) {
    if (!region) return true;
    const r = radius || 0.34;

    // Region boundaries
    if (wx - r < 0.3 || wy - r < 0.3 || wx + r > region.width - 0.3 || wy + r > region.height - 0.3) {
      return true;
    }

    // Tile-based solid check (4 corners of bounding circle)
    const minTx = Math.floor(wx - r);
    const maxTx = Math.floor(wx + r);
    const minTy = Math.floor(wy - r);
    const maxTy = Math.floor(wy + r);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (isTileSolid(region, tx, ty)) {
          if (circleIntersectsRect(wx, wy, r, { x: tx, y: ty, w: 1, h: 1 })) {
            return true;
          }
        }
      }
    }

    // Solid colliders (buildings, walls, fences, trees, rocks, market stalls, stationary carts)
    const colliders = region.colliders || [];
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (circleIntersectsRect(wx, wy, r, c)) {
        return true;
      }
    }

    return false;
  }

  // Smooth wall-sliding movement: resolves X and Y independently, with sub-stepping for fast dashes
  function moveWithCollision(region, entity, dx, dy, radius) {
    const r = radius || entity.radius || 0.34;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-6) return { x: entity.x, y: entity.y, blocked: false };

    const steps = Math.max(1, Math.ceil(dist / 0.2));
    const stepX = dx / steps;
    const stepY = dy / steps;
    let nx = entity.x;
    let ny = entity.y;
    let blocked = false;

    for (let s = 0; s < steps; s++) {
      if (Math.abs(stepX) > 1e-6) {
        if (!collidesAt(region, nx + stepX, ny, r)) {
          nx += stepX;
        } else {
          blocked = true;
        }
      }
      if (Math.abs(stepY) > 1e-6) {
        if (!collidesAt(region, nx, ny + stepY, r)) {
          ny += stepY;
        } else {
          blocked = true;
        }
      }
    }

    entity.x = nx;
    entity.y = ny;
    return { x: nx, y: ny, blocked };
  }

  function findNearestInteractable(region, wx, wy, npcs, caravans, maxDist) {
    const limit = maxDist || 2.1;
    let best = null;
    let bestD = limit;

    // 1. Named & shopkeeper NPCs
    if (npcs) {
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        const d = Math.hypot(wx - n.x, wy - n.y);
        if (d < bestD) {
          bestD = d;
          best = { kind: 'npc', target: n, dist: d, x: n.x, y: n.y };
        }
      }
    }

    // 2. Active caravans
    if (caravans) {
      for (let i = 0; i < caravans.length; i++) {
        const c = caravans[i];
        if (c.regionId !== region.id) continue;
        const d = Math.hypot(wx - c.x, wy - c.y);
        if (d < bestD + 0.5) {
          bestD = d;
          best = { kind: 'caravan', target: c, dist: d, x: c.x, y: c.y };
        }
      }
    }

    // 3. Building doors / interaction zones
    const zones = region.interactables || [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const d = Math.hypot(wx - z.x, wy - z.y);
      if (d < (z.radius || limit) && d < bestD + 0.3) {
        bestD = d;
        best = { kind: 'zone', target: z, dist: d, x: z.x, y: z.y };
      }
    }

    return best;
  }

  function checkExitPortal(region, wx, wy) {
    const exits = region.exits || [];
    for (let i = 0; i < exits.length; i++) {
      const ex = exits[i];
      if (wx >= ex.x && wx <= ex.x + ex.w && wy >= ex.y && wy <= ex.y + ex.h) {
        return ex;
      }
    }
    return null;
  }

  global.CollisionSystem = {
    isTileSolid,
    collidesAt,
    moveWithCollision,
    findNearestInteractable,
    checkExitPortal
  };
})(window);
