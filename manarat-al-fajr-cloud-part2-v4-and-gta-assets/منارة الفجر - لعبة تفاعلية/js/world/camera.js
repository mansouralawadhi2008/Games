(function (global) {
  'use strict';

  function createCamera() {
    return {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      zoom: 1.05,
      targetZoom: 1.05,
      minZoom: 0.7,
      maxZoom: 1.65,
      shake: 0,
      shakeX: 0,
      shakeY: 0,
      fadeAlpha: 0,
      fadeDir: 0
    };
  }

  function snapToWorld(cam, wx, wy) {
    const raw = global.Iso.worldToIsoRaw(wx, wy, 0);
    cam.x = raw.x;
    cam.y = raw.y;
    cam.targetX = raw.x;
    cam.targetY = raw.y;
  }

  function setZoom(cam, nextZoom) {
    cam.targetZoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, nextZoom));
  }

  function addShake(cam, amount) {
    cam.shake = Math.min(18, Math.max(cam.shake, amount));
  }

  function updateCamera(cam, targetWx, targetWy, region, dtFactor) {
    const raw = global.Iso.worldToIsoRaw(targetWx, targetWy, 0);
    cam.targetX = raw.x;
    cam.targetY = raw.y;

    // Clamp camera target to isometric bounds of the region
    if (region) {
      const halfW = (region.width + region.height) * global.Iso.TILE_W * 0.25;
      const minY = -40;
      const maxY = (region.width + region.height) * global.Iso.TILE_H * 0.5 + 40;
      cam.targetX = Math.max(-halfW, Math.min(halfW, cam.targetX));
      cam.targetY = Math.max(minY, Math.min(maxY, cam.targetY));
    }

    const lerp = Math.min(1, 0.14 * dtFactor);
    cam.x += (cam.targetX - cam.x) * lerp;
    cam.y += (cam.targetY - cam.y) * lerp;
    cam.zoom += (cam.targetZoom - cam.zoom) * lerp;

    if (cam.shake > 0.2) {
      cam.shakeX = (Math.random() - 0.5) * 2 * cam.shake;
      cam.shakeY = (Math.random() - 0.5) * 2 * cam.shake;
      cam.shake *= Math.pow(0.84, dtFactor);
    } else {
      cam.shake = 0;
      cam.shakeX = 0;
      cam.shakeY = 0;
    }

    if (cam.fadeDir !== 0) {
      cam.fadeAlpha += cam.fadeDir * 0.06 * dtFactor;
      if (cam.fadeAlpha >= 1) {
        cam.fadeAlpha = 1;
        cam.fadeDir = -1;
      } else if (cam.fadeAlpha <= 0) {
        cam.fadeAlpha = 0;
        cam.fadeDir = 0;
      }
    }
  }

  global.CameraSystem = {
    createCamera,
    snapToWorld,
    setZoom,
    addShake,
    updateCamera
  };
})(window);
