(function (global) {
  'use strict';

  // Grid-based A* pathfinding for NPCs, Caravans, and Enemies.
  // Ensures entities navigate around buildings, walls, and water.

  function buildWalkableGrid(region) {
    const w = region.width;
    const h = region.height;
    const grid = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const solid = global.CollisionSystem.collidesAt(region, x + 0.5, y + 0.5, 0.32);
        grid[y * w + x] = solid ? 1 : 0;
      }
    }
    region._walkGrid = grid;
    return grid;
  }

  function isCellWalkable(region, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= region.width || ty >= region.height) return false;
    const grid = region._walkGrid || buildWalkableGrid(region);
    return grid[ty * region.width + tx] === 0;
  }

  function findNearestWalkable(region, wx, wy) {
    const sx = Math.max(0, Math.min(region.width - 1, Math.floor(wx)));
    const sy = Math.max(0, Math.min(region.height - 1, Math.floor(wy)));
    if (isCellWalkable(region, sx, sy)) return { x: sx + 0.5, y: sy + 0.5 };
    for (let r = 1; r <= 5; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (isCellWalkable(region, sx + dx, sy + dy)) {
            return { x: sx + dx + 0.5, y: sy + dy + 0.5 };
          }
        }
      }
    }
    return { x: sx + 0.5, y: sy + 0.5 };
  }

  function findPath(region, startWx, startWy, goalWx, goalWy, maxNodes) {
    const w = region.width;
    const h = region.height;
    const grid = region._walkGrid || buildWalkableGrid(region);
    const start = findNearestWalkable(region, startWx, startWy);
    const goal = findNearestWalkable(region, goalWx, goalWy);

    const sx = Math.floor(start.x);
    const sy = Math.floor(start.y);
    const gx = Math.floor(goal.x);
    const gy = Math.floor(goal.y);

    if (sx === gx && sy === gy) return [{ x: goal.x, y: goal.y }];

    const startIdx = sy * w + sx;
    const goalIdx = gy * w + gx;
    const limit = maxNodes || 900;

    const open = [startIdx];
    const inOpen = new Uint8Array(w * h);
    const closed = new Uint8Array(w * h);
    const gScore = new Float32Array(w * h);
    const fScore = new Float32Array(w * h);
    const cameFrom = new Int32Array(w * h);
    gScore.fill(1e9);
    fScore.fill(1e9);
    cameFrom.fill(-1);

    gScore[startIdx] = 0;
    fScore[startIdx] = Math.abs(gx - sx) + Math.abs(gy - sy);
    inOpen[startIdx] = 1;

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]
    ];

    let iterations = 0;
    while (open.length > 0 && iterations < limit) {
      iterations++;
      let bestPos = 0;
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
      }
      const cur = open[bestPos];
      open[bestPos] = open[open.length - 1];
      open.pop();
      inOpen[cur] = 0;

      if (cur === goalIdx) {
        const path = [];
        let p = cur;
        while (p !== -1 && p !== startIdx) {
          const px = p % w;
          const py = Math.floor(p / w);
          path.push({ x: px + 0.5, y: py + 0.5 });
          p = cameFrom[p];
        }
        path.reverse();
        return path;
      }

      closed[cur] = 1;
      const cx = cur % w;
      const cy = Math.floor(cur / w);

      for (let d = 0; d < dirs.length; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (closed[nIdx] || grid[nIdx] === 1) continue;
        // Prevent diagonal corner cutting
        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          if (grid[cy * w + nx] === 1 || grid[ny * w + cx] === 1) continue;
        }
        // Slight preference for road tiles (tile === 1)
        const tileType = region.tiles[nIdx];
        const costMul = tileType === 1 || tileType === 2 ? 0.85 : 1.0;
        const tentativeG = gScore[cur] + dirs[d][2] * costMul;
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = cur;
          gScore[nIdx] = tentativeG;
          fScore[nIdx] = tentativeG + Math.hypot(gx - nx, gy - ny);
          if (!inOpen[nIdx]) {
            open.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }

    return [];
  }

  global.Pathfinding = {
    buildWalkableGrid,
    isCellWalkable,
    findNearestWalkable,
    findPath
  };
})(window);
