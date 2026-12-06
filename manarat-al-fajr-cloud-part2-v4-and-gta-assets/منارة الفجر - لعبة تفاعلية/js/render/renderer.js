(function (global) {
  'use strict';

  // 2.5D Isometric Renderer with separate layers, foot-position depth sorting,
  // HiDPI scaling, directional shadows, day/night lantern lighting, and sprite integration.

  const Assets = {
    caravanImg: null,
    palmImg: null,
    loaded: false,
    init() {
      if (this.loaded) return;
      this.loaded = true;
      const cImg = new Image();
      cImg.src = 'assets/sprites/caravan_wagon.png';
      cImg.onload = () => { this.caravanImg = cImg; };
      const pImg = new Image();
      pImg.src = 'assets/sprites/env_palm.png';
      pImg.onload = () => { this.palmImg = pImg; };
    }
  };

  const TILE_COLORS = {
    oasis: {
      0: ['#d8b97c', '#caa868'], // sand
      1: ['#b58d52', '#a07a42'], // road
      2: ['#d6cab0', '#bfb296'], // plaza
      3: ['#3b7d44', '#2e6636'], // grass
      4: ['#1d6fa5', '#155885'], // water
      5: ['#6b5a47', '#534435'], // wall
      6: ['#8b5a2b', '#734820'], // bridge/dock
      7: ['#4a7c38', '#3c682c']  // farm
    },
    port: {
      0: ['#dfd1b2', '#cfc09d'],
      1: ['#a89b84', '#948770'],
      2: ['#cbd5e1', '#b4c0cf'],
      3: ['#478559', '#386b46'],
      4: ['#0e7490', '#0b5c73'],
      5: ['#64748b', '#475569'],
      6: ['#925e32', '#784b26'],
      7: ['#4d7c49', '#3d633a']
    },
    forge: {
      0: ['#b69d82', '#a3896e'],
      1: ['#7c6f64', '#685d53'],
      2: ['#94a3b8', '#7d8ca1'],
      3: ['#4f6f42', '#3f5a34'],
      4: ['#1e5f74', '#164959'],
      5: ['#475569', '#334155'],
      6: ['#784b2a', '#5f3a1f'],
      7: ['#576e42', '#445733']
    },
    pass: {
      0: ['#cfa968', '#be9755'],
      1: ['#a37d44', '#8f6c38'],
      2: ['#cbb894', '#b8a37d'],
      3: ['#4c7a3f', '#3c6231'],
      4: ['#1b6b8f', '#135270'],
      5: ['#78634a', '#5e4c38'],
      6: ['#855429', '#6b421f'],
      7: ['#537838', '#415e2b']
    },
    wild: {
      0: ['#d4b274', '#c29e5e'],
      1: ['#aa844a', '#96723c'],
      2: ['#a8a29e', '#8e8884'],
      3: ['#3f7a42', '#306132'],
      4: ['#196d94', '#125372'],
      5: ['#6e5c4b', '#564739'],
      6: ['#825329', '#69411f'],
      7: ['#4b7738', '#3a5e2a']
    }
  };

  function drawIsoDiamond(ctx, sx, sy, w, h, fill, stroke) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + hw, sy + hh);
    ctx.lineTo(sx, sy + h);
    ctx.lineTo(sx - hw, sy + hh);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawTerrain(ctx, region, cam, viewW, viewH, animTime) {
    const bounds = global.Iso.getVisibleTileBounds(cam, viewW, viewH, region.width, region.height, 2);
    const palette = TILE_COLORS[region.theme] || TILE_COLORS.oasis;
    const zoom = cam.zoom;
    const tw = global.Iso.TILE_W * zoom;
    const th = global.Iso.TILE_H * zoom;

    for (let ty = bounds.minY; ty <= bounds.maxY; ty++) {
      for (let tx = bounds.minX; tx <= bounds.maxX; tx++) {
        const tile = region.tiles[ty * region.width + tx];
        const p = global.Iso.worldToScreen(tx, ty, 0, cam, viewW, viewH);
        const pair = palette[tile] || palette[0];
        let col = ((tx + ty) & 1) === 0 ? pair[0] : pair[1];

        if (tile === 4) {
          // Animated water shimmer
          const wave = Math.sin(animTime * 0.004 + tx * 0.7 + ty * 0.5);
          col = wave > 0.25 ? '#2684bd' : pair[((tx + ty) & 1)];
        }

        drawIsoDiamond(ctx, p.x, p.y, tw + 0.8, th + 0.8, col, 'rgba(0,0,0,0.06)');

        // Wall / cliff block extrusion
        if (tile === 5) {
          const eh = 18 * zoom;
          ctx.fillStyle = '#473a2c';
          ctx.beginPath();
          ctx.moveTo(p.x - tw * 0.5, p.y + th * 0.5);
          ctx.lineTo(p.x, p.y + th);
          ctx.lineTo(p.x, p.y + th - eh);
          ctx.lineTo(p.x - tw * 0.5, p.y + th * 0.5 - eh);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#362c21';
          ctx.beginPath();
          ctx.moveTo(p.x + tw * 0.5, p.y + th * 0.5);
          ctx.lineTo(p.x, p.y + th);
          ctx.lineTo(p.x, p.y + th - eh);
          ctx.lineTo(p.x + tw * 0.5, p.y + th * 0.5 - eh);
          ctx.closePath();
          ctx.fill();

          drawIsoDiamond(ctx, p.x, p.y - eh, tw, th, '#75624e', 'rgba(0,0,0,0.2)');
        }
      }
    }

    // Draw exit portal markers on the ground
    (region.exits || []).forEach((ex) => {
      const cx = ex.x + ex.w * 0.5;
      const cy = ex.y + ex.h * 0.5;
      const sp = global.Iso.worldToScreen(cx, cy, 0.05, cam, viewW, viewH);
      const pulse = 0.65 + 0.35 * Math.sin(animTime * 0.005);
      ctx.save();
      ctx.fillStyle = `rgba(232, 184, 91, ${0.28 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y + 10 * zoom, 24 * zoom, 12 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(253, 230, 138, ${0.8 * pulse})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });
  }

  function shadeHex(hex, factor) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function drawIsoBuilding(ctx, b, cam, viewW, viewH, lang, nearInteract, timeOfDay) {
    const zoom = cam.zoom;
    const pTop = global.Iso.worldToScreen(b.x, b.y, 0, cam, viewW, viewH);
    const pRight = global.Iso.worldToScreen(b.x + b.w, b.y, 0, cam, viewW, viewH);
    const pFront = global.Iso.worldToScreen(b.x + b.w, b.y + b.d, 0, cam, viewW, viewH);
    const pLeft = global.Iso.worldToScreen(b.x, b.y + b.d, 0, cam, viewW, viewH);
    const hPx = (b.h || 2.0) * global.Iso.ELEV_SCALE * zoom;

    // Directional ground shadow (cast to the right-bottom)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.moveTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x + 18 * zoom, pRight.y + 8 * zoom);
    ctx.lineTo(pFront.x + 18 * zoom, pFront.y + 8 * zoom);
    ctx.lineTo(pFront.x, pFront.y);
    ctx.closePath();
    ctx.fill();

    const wallBase = b.wallColor || '#e8d6b8';
    // Left wall (facing SW)
    ctx.fillStyle = shadeHex(wallBase, 0.86);
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pFront.x, pFront.y);
    ctx.lineTo(pFront.x, pFront.y - hPx);
    ctx.lineTo(pLeft.x, pLeft.y - hPx);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Right wall (facing SE)
    ctx.fillStyle = shadeHex(wallBase, 0.72);
    ctx.beginPath();
    ctx.moveTo(pFront.x, pFront.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - hPx);
    ctx.lineTo(pFront.x, pFront.y - hPx);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Roof
    const roofCol = b.roofColor || '#b45309';
    ctx.fillStyle = roofCol;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y - hPx);
    ctx.lineTo(pRight.x, pRight.y - hPx);
    ctx.lineTo(pFront.x, pFront.y - hPx);
    ctx.lineTo(pLeft.x, pLeft.y - hPx);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.stroke();

    // Door on front-left wall
    const doorX = (pLeft.x + pFront.x) * 0.5;
    const doorY = (pLeft.y + pFront.y) * 0.5;
    ctx.fillStyle = '#3b2412';
    ctx.fillRect(doorX - 7 * zoom, doorY - 22 * zoom, 14 * zoom, 22 * zoom);
    ctx.strokeStyle = '#d9a441';
    ctx.strokeRect(doorX - 7 * zoom, doorY - 22 * zoom, 14 * zoom, 22 * zoom);

    // Night lit windows
    if (timeOfDay >= 2) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(doorX - 20 * zoom, doorY - hPx * 0.65, 7 * zoom, 8 * zoom);
      ctx.fillRect(doorX + 14 * zoom, doorY - hPx * 0.65, 7 * zoom, 8 * zoom);
    }

    // Architectural details
    const roofCenterX = (pTop.x + pFront.x) * 0.5;
    const roofCenterY = (pTop.y + pFront.y) * 0.5 - hPx;
    if (b.kind === 'mosque') {
      // Golden dome + minaret
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(roofCenterX, roofCenterY - 6 * zoom, 18 * zoom, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f3e3c3';
      ctx.fillRect(pTop.x + 10 * zoom, pTop.y - hPx - 36 * zoom, 12 * zoom, 40 * zoom);
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(pTop.x + 16 * zoom, pTop.y - hPx - 36 * zoom, 7 * zoom, Math.PI, 0);
      ctx.fill();
    } else if (b.kind === 'forge') {
      // Chimney + glowing ember
      ctx.fillStyle = '#334155';
      ctx.fillRect(roofCenterX - 6 * zoom, roofCenterY - 22 * zoom, 12 * zoom, 24 * zoom);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(roofCenterX, roofCenterY - 24 * zoom, 4 * zoom, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'market') {
      // Striped bazaar awning
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(doorX - 24 * zoom, doorY - 30 * zoom, 48 * zoom, 8 * zoom);
    }

    // Floating label if interactive
    if (b.labelAr) {
      const label = lang === 'ar' ? b.labelAr : b.labelEn;
      ctx.save();
      ctx.font = `bold ${Math.max(10, Math.round(11 * zoom))}px Tahoma, sans-serif`;
      const tw = ctx.measureText(label).width;
      const ly = roofCenterY - (b.kind === 'mosque' ? 32 : 18) * zoom;
      ctx.fillStyle = nearInteract ? 'rgba(232, 184, 91, 0.96)' : 'rgba(10, 15, 31, 0.78)';
      ctx.fillRect(roofCenterX - tw * 0.5 - 7, ly - 11, tw + 14, 18);
      ctx.fillStyle = nearInteract ? '#111629' : '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, roofCenterX, ly - 2);
      ctx.restore();
    }
  }

  function drawPixelCharacter(ctx, sx, sy, zoom, opts) {
    const s = zoom;
    const step = Math.sin(opts.step || 0);
    const legOff = Math.abs(step) > 0.1 ? step * 4 * s : 0;
    const dir = opts.dir || 1;
    const cloak = opts.cloak || '#b45309';
    const accent = opts.accent || '#fde68a';
    const isElder = opts.age >= 46;
    const isYouth = opts.age && opts.age < 20;
    const scaleH = isYouth ? 0.88 : 1.0;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, scaleH);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 11 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mount (camel/horse) if mounted
    if (opts.mounted) {
      ctx.fillStyle = opts.mountType === 'horse' ? '#5c3a21' : '#c99b56';
      ctx.fillRect(-16 * s, -16 * s, 32 * s, 12 * s);
      ctx.fillRect(10 * s * dir, -26 * s, 8 * s, 14 * s);
      // Legs
      ctx.fillRect(-12 * s, -5 * s + legOff * 0.5, 4 * s, 8 * s);
      ctx.fillRect(8 * s, -5 * s - legOff * 0.5, 4 * s, 8 * s);
      ctx.translate(0, -14 * s);
    }

    // Legs
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(-5 * s, -10 * s + legOff * 0.5, 4 * s, 10 * s);
    ctx.fillRect(1 * s, -10 * s - legOff * 0.5, 4 * s, 10 * s);

    // Robe / tunic
    ctx.fillStyle = cloak;
    ctx.fillRect(-8 * s, -26 * s, 16 * s, 17 * s);
    // Belt / sash
    ctx.fillStyle = accent;
    ctx.fillRect(-8 * s, -16 * s, 16 * s, 3 * s);

    // Head
    ctx.fillStyle = '#eab686';
    ctx.fillRect(-5 * s, -36 * s, 10 * s, 10 * s);
    // Turban / Keffiyeh
    ctx.fillStyle = isElder ? '#f8fafc' : accent;
    ctx.fillRect(-6 * s, -40 * s, 12 * s, 6 * s);
    if (isElder) {
      // White beard
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-4 * s, -29 * s, 8 * s, 4 * s);
    }

    // Shield or Sword flash
    if (opts.blocking) {
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(10 * s * dir, -20 * s, 8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (opts.slashing) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.arc(6 * s * dir, -20 * s, 20 * s, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
      ctx.stroke();
    }

    ctx.restore();

    // Nameplate
    if (opts.label) {
      ctx.save();
      ctx.font = `bold ${Math.max(10, Math.round(10 * zoom))}px Tahoma, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(8, 12, 26, 0.78)';
      const w = ctx.measureText(opts.label).width + 10;
      ctx.fillRect(sx - w * 0.5, sy - 54 * zoom * scaleH, w, 14);
      ctx.fillStyle = opts.labelColor || '#f8fafc';
      ctx.fillText(opts.label, sx, sy - 44 * zoom * scaleH);
      ctx.restore();
    }
  }

  function drawProp(ctx, prop, sx, sy, zoom, animTime) {
    if (prop.kind === 'palm') {
      if (Assets.palmImg) {
        const frame = Math.floor(animTime / 240) % 4;
        const dw = 68 * zoom;
        const dh = 68 * zoom;
        ctx.drawImage(Assets.palmImg, frame * 128, 0, 128, 128, sx - dw * 0.5, sy - dh + 10 * zoom, dw, dh);
      } else {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx - 3 * zoom, sy - 28 * zoom, 6 * zoom, 28 * zoom);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(sx, sy - 30 * zoom, 14 * zoom, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.kind === 'stall') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(sx - 16 * zoom, sy - 14 * zoom, 32 * zoom, 14 * zoom);
      ctx.fillStyle = prop.tint || '#dc2626';
      ctx.fillRect(sx - 18 * zoom, sy - 24 * zoom, 36 * zoom, 10 * zoom);
    } else if (prop.kind === 'well') {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 4 * zoom, 14 * zoom, 9 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 6 * zoom, 9 * zoom, 5 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'lantern') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 2 * zoom, sy - 22 * zoom, 4 * zoom, 22 * zoom);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(sx, sy - 24 * zoom, 4 * zoom, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'rock') {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 6 * zoom, 14 * zoom, 10 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'anvil') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 10 * zoom, sy - 10 * zoom, 20 * zoom, 10 * zoom);
    } else if (prop.kind === 'crate') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(sx - 10 * zoom, sy - 14 * zoom, 20 * zoom, 14 * zoom);
      ctx.strokeStyle = '#fde68a';
      ctx.strokeRect(sx - 10 * zoom, sy - 14 * zoom, 20 * zoom, 14 * zoom);
    }
  }

  function drawCaravan(ctx, c, sx, sy, zoom, animTime) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2 * zoom, 28 * zoom, 10 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();

    if (Assets.caravanImg) {
      const frame = Math.floor(animTime / 180) % 4;
      const dw = 76 * zoom;
      const dh = 56 * zoom;
      ctx.translate(sx, sy);
      if (c.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(Assets.caravanImg, frame * 128, 0, 128, 96, -dw * 0.5, -dh + 8 * zoom, dw, dh);
    } else {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(sx - 22 * zoom, sy - 24 * zoom, 44 * zoom, 18 * zoom);
      ctx.fillStyle = '#e7d5b8';
      ctx.fillRect(sx - 18 * zoom, sy - 34 * zoom, 36 * zoom, 12 * zoom);
    }
    ctx.restore();

    const tag = c.status === 'under_attack' ? '⚠️' : '🐪';
    ctx.save();
    ctx.font = `bold ${Math.max(10, Math.round(10 * zoom))}px Tahoma, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(tag, sx, sy - 48 * zoom);
    ctx.restore();
  }

  function drawAnimal(ctx, a, sx, sy, zoom) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1 * zoom, 8 * zoom, 4 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();

    const col = a.kind === 'camel' ? '#c99b56' : a.kind === 'gazelle' ? '#d97706' : a.kind === 'seabird' ? '#f8fafc' : '#94a3b8';
    ctx.fillStyle = col;
    ctx.fillRect(sx - 7 * zoom, sy - 12 * zoom, 14 * zoom, 8 * zoom);
    ctx.fillRect(sx + (a.dir > 0 ? 5 : -8) * zoom, sy - 17 * zoom, 4 * zoom, 7 * zoom);
    ctx.restore();
  }

  function drawAtmosphere(ctx, viewW, viewH, state, region, cam, particles) {
    // Weather particles
    if (particles && particles.length > 0) {
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (state.weather === 'rain') {
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - 4, pt.y + pt.len);
          ctx.stroke();
        } else if (state.weather === 'dust') {
          ctx.fillStyle = 'rgba(217, 169, 98, 0.35)';
          ctx.fillRect(pt.x, pt.y, 4, 3);
        } else if (state.weather === 'wind') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.fillRect(pt.x, pt.y, 8, 1.5);
        }
      }
      ctx.restore();
    }

    // Day/night overlay
    let overlay = null;
    if (state.timeOfDay === 0) overlay = 'rgba(255, 190, 120, 0.08)'; // Dawn
    else if (state.timeOfDay === 2) overlay = 'rgba(217, 119, 6, 0.16)'; // Sunset
    else if (state.timeOfDay === 3) overlay = 'rgba(8, 14, 38, 0.48)'; // Night

    if (overlay) {
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // Night lantern radial glow
    if (state.timeOfDay >= 2 && region && region.props) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < region.props.length; i++) {
        const pr = region.props[i];
        if (pr.kind !== 'lantern') continue;
        const sp = global.Iso.worldToScreen(pr.x, pr.y, 0.5, cam, viewW, viewH);
        const rad = 70 * cam.zoom;
        const grad = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, rad);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.42)');
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Region transition fade
    if (cam.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(7, 11, 23, ${cam.fadeAlpha})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  function renderFrame(ctx, viewW, viewH, worldCtx) {
    Assets.init();
    const { region, cam, player, npcs, animals, caravans, enemies, crates, state, hero, nearestInteract, lang, animTime, particles } = worldCtx;

    ctx.clearRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(0, 0, viewW, viewH);

    // Layer 1: Terrain, roads, water, exits
    drawTerrain(ctx, region, cam, viewW, viewH, animTime);

    // Layer 2: Depth-sorted 2.5D renderables (buildings, props, NPCs, animals, caravans, enemies, crates, player)
    const renderList = [];

    (region.buildings || []).forEach((b) => {
      // Depth key at the front/center-bottom foot plane of the building
      const depth = global.Iso.getDepthKey(b.x + b.w * 0.5, b.y + b.d * 0.5, 0.05);
      const isNear = nearestInteract && nearestInteract.kind === 'zone' && nearestInteract.target.id === b.id + '_door';
      renderList.push({
        depth,
        draw: () => drawIsoBuilding(ctx, b, cam, viewW, viewH, lang, isNear, state.timeOfDay)
      });
    });

    (region.props || []).forEach((pr) => {
      const sp = global.Iso.worldToScreen(pr.x, pr.y, 0, cam, viewW, viewH);
      if (sp.x < -80 || sp.x > viewW + 80 || sp.y < -80 || sp.y > viewH + 80) return;
      renderList.push({
        depth: global.Iso.getDepthKey(pr.x, pr.y, 0),
        draw: () => drawProp(ctx, pr, sp.x, sp.y, cam.zoom, animTime)
      });
    });

    (crates || []).forEach((cr) => {
      if (cr.taken) return;
      const sp = global.Iso.worldToScreen(cr.x, cr.y, 0, cam, viewW, viewH);
      renderList.push({
        depth: global.Iso.getDepthKey(cr.x, cr.y, 0),
        draw: () => drawProp(ctx, { kind: 'crate' }, sp.x, sp.y, cam.zoom, animTime)
      });
    });

    (animals || []).forEach((a) => {
      const sp = global.Iso.worldToScreen(a.x, a.y, 0, cam, viewW, viewH);
      renderList.push({
        depth: global.Iso.getDepthKey(a.x, a.y, 0),
        draw: () => drawAnimal(ctx, a, sp.x, sp.y, cam.zoom)
      });
    });

    (caravans || []).forEach((c) => {
      if (c.regionId !== region.id) return;
      const sp = global.Iso.worldToScreen(c.x, c.y, 0, cam, viewW, viewH);
      renderList.push({
        depth: global.Iso.getDepthKey(c.x, c.y, 0.1),
        draw: () => drawCaravan(ctx, c, sp.x, sp.y, cam.zoom, animTime)
      });
    });

    (npcs || []).forEach((n) => {
      const sp = global.Iso.worldToScreen(n.x, n.y, 0, cam, viewW, viewH);
      if (sp.x < -60 || sp.x > viewW + 60 || sp.y < -60 || sp.y > viewH + 60) return;
      renderList.push({
        depth: global.Iso.getDepthKey(n.x, n.y, 0),
        draw: () => drawPixelCharacter(ctx, sp.x, sp.y, cam.zoom, {
          dir: n.dir,
          step: n.step,
          cloak: n.color,
          accent: n.named ? '#fde68a' : '#e2e8f0',
          label: n.named ? (lang === 'ar' ? n.nameAr : n.nameEn) : null,
          labelColor: '#fde68a'
        })
      });
    });

    (enemies || []).forEach((en) => {
      const sp = global.Iso.worldToScreen(en.x, en.y, 0, cam, viewW, viewH);
      renderList.push({
        depth: global.Iso.getDepthKey(en.x, en.y, 0),
        draw: () => {
          drawPixelCharacter(ctx, sp.x, sp.y, cam.zoom, {
            dir: en.dir,
            step: en.step,
            cloak: '#7f1d1d',
            accent: '#fca5a5',
            label: lang === 'ar' ? 'قاطع طريق' : 'Raider',
            labelColor: '#fca5a5'
          });
          // Enemy HP bar
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(sp.x - 14 * cam.zoom, sp.y - 62 * cam.zoom, 28 * cam.zoom, 4);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(sp.x - 14 * cam.zoom, sp.y - 62 * cam.zoom, 28 * cam.zoom * Math.max(0, en.hp / en.maxHp), 4);
        }
      });
    });

    // Player
    const pScreen = global.Iso.worldToScreen(player.x, player.y, 0, cam, viewW, viewH);
    renderList.push({
      depth: global.Iso.getDepthKey(player.x, player.y, 0),
      draw: () => drawPixelCharacter(ctx, pScreen.x, pScreen.y, cam.zoom, {
        dir: player.dir,
        step: player.step,
        cloak: hero.cloakColor,
        accent: hero.accentColor,
        age: state.age,
        mounted: player.mounted,
        mountType: player.mountType,
        blocking: player.blockTimer > 0,
        slashing: player.slashTimer > 0,
        label: state.heroName,
        labelColor: '#fde68a'
      })
    });

    // Sort back-to-front by isometric foot depth
    renderList.sort((a, b) => a.depth - b.depth);
    for (let i = 0; i < renderList.length; i++) {
      renderList[i].draw();
    }

    // Layer 3: Weather, lighting, region transition fade
    drawAtmosphere(ctx, viewW, viewH, state, region, cam, particles);
  }

  global.IsoRenderer = { renderFrame };
})(window);
