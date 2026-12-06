(function (global) {
  'use strict';

  // Canonical 2.5D Isometric Projection System
  // World coordinates (wx, wy) are in tile units (1.0 = 1 tile).
  // wz is vertical elevation in tile units (positive = up).
  const TILE_W = 64;
  const TILE_H = 32;
  const ELEV_SCALE = 36;

  const Iso = {
    TILE_W,
    TILE_H,
    ELEV_SCALE,

    worldToScreen(wx, wy, wz, cam, viewW, viewH) {
      const z = wz || 0;
      const zoom = (cam && cam.zoom) || 1;
      const cx = (cam && cam.x) || 0;
      const cy = (cam && cam.y) || 0;
      const shakeX = (cam && cam.shakeX) || 0;
      const shakeY = (cam && cam.shakeY) || 0;

      const isoX = (wx - wy) * (TILE_W * 0.5);
      const isoY = (wx + wy) * (TILE_H * 0.5) - z * ELEV_SCALE;

      return {
        x: (isoX - cx) * zoom + viewW * 0.5 + shakeX,
        y: (isoY - cy) * zoom + viewH * 0.5 + shakeY
      };
    },

    worldToIsoRaw(wx, wy, wz) {
      const z = wz || 0;
      return {
        x: (wx - wy) * (TILE_W * 0.5),
        y: (wx + wy) * (TILE_H * 0.5) - z * ELEV_SCALE
      };
    },

    screenToWorld(sx, sy, cam, viewW, viewH) {
      const zoom = (cam && cam.zoom) || 1;
      const cx = (cam && cam.x) || 0;
      const cy = (cam && cam.y) || 0;
      const shakeX = (cam && cam.shakeX) || 0;
      const shakeY = (cam && cam.shakeY) || 0;

      const isoX = (sx - viewW * 0.5 - shakeX) / zoom + cx;
      const isoY = (sy - viewH * 0.5 - shakeY) / zoom + cy;

      const halfW = TILE_W * 0.5;
      const halfH = TILE_H * 0.5;
      const wx = (isoX / halfW + isoY / halfH) * 0.5;
      const wy = (isoY / halfH - isoX / halfW) * 0.5;
      return { x: wx, y: wy };
    },

    // Depth key based on foot position in isometric space (wx + wy).
    // For buildings spanning [bx..bx+bw, by..by+bd], use their front-most / center-sorted plane.
    getDepthKey(wx, wy, bias) {
      return wx + wy + (bias || 0);
    },

    getVisibleTileBounds(cam, viewW, viewH, mapW, mapH, pad) {
      const p = pad == null ? 3 : pad;
      const corners = [
        this.screenToWorld(0, 0, cam, viewW, viewH),
        this.screenToWorld(viewW, 0, cam, viewW, viewH),
        this.screenToWorld(0, viewH, cam, viewW, viewH),
        this.screenToWorld(viewW, viewH, cam, viewW, viewH)
      ];
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < corners.length; i++) {
        if (corners[i].x < minX) minX = corners[i].x;
        if (corners[i].y < minY) minY = corners[i].y;
        if (corners[i].x > maxX) maxX = corners[i].x;
        if (corners[i].y > maxY) maxY = corners[i].y;
      }
      return {
        minX: Math.max(0, Math.floor(minX) - p),
        minY: Math.max(0, Math.floor(minY) - p),
        maxX: Math.min(mapW - 1, Math.ceil(maxX) + p),
        maxY: Math.min(mapH - 1, Math.ceil(maxY) + p)
      };
    }
  };

  global.Iso = Iso;
})(window);
