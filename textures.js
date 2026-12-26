/* IRONWRECK — Procedural PBR Textures, Sky Dome, Environment Map & Effect Sprites */
window.IRONWRECK = window.IRONWRECK || {};

(function (IW) {
  function seededNoise(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { c, ctx: c.getContext('2d') };
  }

  function toTexture(canvas, repeatX, repeatY, isSRGB) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
    if (isSRGB !== false) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  function createConcreteTextures(repeat) {
    const size = 512;
    const rand = seededNoise(101);
    const diff = makeCanvas(size, size);
    const bump = makeCanvas(size, size);
    const ctx = diff.ctx;
    const bctx = bump.ctx;

    ctx.fillStyle = '#5c5e5a';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Subtle concrete mottling patches
    for (let i = 0; i < 42; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 30 + rand() * 90;
      const shade = 72 + Math.floor(rand() * 34);
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, `rgba(${shade},${shade - 2},${shade - 6},0.28)`);
      grad.addColorStop(1, 'rgba(92,94,90,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    // Aggregate speckle & grit
    for (let i = 0; i < 12000; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = rand() > 0.5 ? 255 : 15;
      const a = 0.03 + rand() * 0.09;
      ctx.fillStyle = `rgba(${v},${v},${v - 4},${a})`;
      ctx.fillRect(x, y, 2, 2);
      const bv = Math.floor(90 + rand() * 90);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }

    // Expansion joints (2x2 slab grid)
    ctx.strokeStyle = 'rgba(26,28,26,0.72)';
    ctx.lineWidth = 4;
    bctx.strokeStyle = '#222222';
    bctx.lineWidth = 5;
    for (const pos of [0, 256]) {
      ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(size, pos); ctx.stroke();
      bctx.beginPath(); bctx.moveTo(pos, 0); bctx.lineTo(pos, size); bctx.stroke();
      bctx.beginPath(); bctx.moveTo(0, pos); bctx.lineTo(size, pos); bctx.stroke();
    }
    // Highlighted slab bevels
    ctx.strokeStyle = 'rgba(180,180,170,0.16)';
    ctx.lineWidth = 2;
    for (const pos of [3, 259]) {
      ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(size, pos); ctx.stroke();
    }

    // Hairline cracks
    ctx.strokeStyle = 'rgba(25,26,25,0.55)';
    ctx.lineWidth = 1.4;
    for (let c = 0; c < 6; c++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      bctx.beginPath();
      bctx.moveTo(cx, cy);
      for (let s = 0; s < 10; s++) {
        cx += (rand() - 0.5) * 42;
        cy += (rand() - 0.5) * 42;
        ctx.lineTo(cx, cy);
        bctx.lineTo(cx, cy);
      }
      ctx.stroke();
      bctx.stroke();
    }

    // Dust & oil stains
    for (let i = 0; i < 8; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 14 + rand() * 34;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(32,29,24,0.34)');
      g.addColorStop(1, 'rgba(32,29,24,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    const rough = makeCanvas(size, size);
    const rctx = rough.ctx;
    rctx.fillStyle = '#d4d4d4';
    rctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 16; i++) {
      const rx = rand() * size;
      const ry = rand() * size;
      const rr = 18 + rand() * 52;
      const rg = rctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
      rg.addColorStop(0, 'rgba(78,78,78,0.65)');
      rg.addColorStop(1, 'rgba(212,212,212,0)');
      rctx.fillStyle = rg;
      rctx.beginPath(); rctx.arc(rx, ry, rr, 0, Math.PI * 2); rctx.fill();
    }

    return {
      map: toTexture(diff.c, repeat, repeat, true),
      bumpMap: toTexture(bump.c, repeat, repeat, false),
      roughnessMap: toTexture(rough.c, repeat, repeat, false),
    };
  }

  function createAsphaltTextures(repeatX, repeatY) {
    const w = 512, h = 512;
    const rand = seededNoise(202);
    const diff = makeCanvas(w, h);
    const bump = makeCanvas(w, h);
    const rough = makeCanvas(w, h);
    const ctx = diff.ctx;
    const bctx = bump.ctx;
    const rctx = rough.ctx;

    ctx.fillStyle = '#202226';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#707070';
    bctx.fillRect(0, 0, w, h);
    rctx.fillStyle = '#c8c8c8';
    rctx.fillRect(0, 0, w, h);

    // Subtle tire wear polish strips (lower roughness for realistic specular reflection!)
    for (const tx of [125, 385]) {
      const g = ctx.createLinearGradient(tx - 55, 0, tx + 55, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(8,9,12,0.52)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(tx - 55, 0, 110, h);

      const rg = rctx.createLinearGradient(tx - 55, 0, tx + 55, 0);
      rg.addColorStop(0, 'rgba(110,110,110,0)');
      rg.addColorStop(0.5, 'rgba(72,72,72,0.85)');
      rg.addColorStop(1, 'rgba(110,110,110,0)');
      rctx.fillStyle = rg;
      rctx.fillRect(tx - 55, 0, 110, h);
    }

    // Damp micro-puddles for dramatic golden-hour reflections
    for (let i = 0; i < 6; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const pr = 26 + rand() * 54;
      const pg = rctx.createRadialGradient(px, py, 4, px, py, pr);
      pg.addColorStop(0, 'rgba(42,42,42,0.88)');
      pg.addColorStop(0.65, 'rgba(65,65,65,0.45)');
      pg.addColorStop(1, 'rgba(200,200,200,0)');
      rctx.fillStyle = pg;
      rctx.beginPath(); rctx.arc(px, py, pr, 0, Math.PI * 2); rctx.fill();

      const dg = ctx.createRadialGradient(px, py, 4, px, py, pr);
      dg.addColorStop(0, 'rgba(10,12,16,0.42)');
      dg.addColorStop(1, 'rgba(10,12,16,0)');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }

    // Fine stone aggregate
    for (let i = 0; i < 18000; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const shade = 20 + Math.floor(rand() * 56);
      ctx.fillStyle = `rgb(${shade},${shade},${shade + 3})`;
      ctx.fillRect(x, y, 2, 2);
      const b = 68 + Math.floor(rand() * 120);
      bctx.fillStyle = `rgb(${b},${b},${b})`;
      bctx.fillRect(x, y, 2, 2);
    }

    // Worn amber-gold center double dashed stripes
    ctx.fillStyle = 'rgba(235, 178, 38, 0.88)';
    for (let y = 14; y < h; y += 96) {
      ctx.fillRect(w * 0.5 - 11, y, 7, 56);
      ctx.fillRect(w * 0.5 + 4, y, 7, 56);
    }

    // Crisp weathered edge lines
    ctx.fillStyle = 'rgba(226, 228, 226, 0.72)';
    ctx.fillRect(22, 0, 10, h);
    ctx.fillRect(w - 32, 0, 10, h);

    // Chipping wear over paint
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(32,34,38,0.75)';
      ctx.fillRect(w * 0.5 - 18 + rand() * 36, rand() * h, 2 + rand() * 6, 2 + rand() * 4);
      ctx.fillRect(18 + rand() * 18, rand() * h, 2 + rand() * 5, 2 + rand() * 4);
      ctx.fillRect(w - 36 + rand() * 18, rand() * h, 2 + rand() * 5, 2 + rand() * 4);
    }

    return {
      map: toTexture(diff.c, repeatX || 1, repeatY || 1, true),
      bumpMap: toTexture(bump.c, repeatX || 1, repeatY || 1, false),
      roughnessMap: toTexture(rough.c, repeatX || 1, repeatY || 1, false),
    };
  }

  function createContainerTextures(baseHex, labelText, seed) {
    const w = 512, h = 256;
    const rand = seededNoise(seed || 303);
    const diff = makeCanvas(w, h);
    const bump = makeCanvas(w, h);
    const ctx = diff.ctx;
    const bctx = bump.ctx;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, w, h);

    // Corrugated steel vertical ribs
    for (let x = 0; x < w; x += 16) {
      const g = ctx.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.34)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.12)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 18, 16, h - 36);

      const bg = bctx.createLinearGradient(x, 0, x + 16, 0);
      bg.addColorStop(0, '#2a2a2a');
      bg.addColorStop(0.4, '#e5e5e5');
      bg.addColorStop(1, '#2a2a2a');
      bctx.fillStyle = bg;
      bctx.fillRect(x, 18, 16, h - 36);
    }

    // Steel structural top & bottom rails
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, 0, w, 20);
    ctx.fillRect(0, h - 20, w, 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Rust streaks & weathering drips
    for (let i = 0; i < 42; i++) {
      const x = rand() * w;
      const y = rand() * h * 0.6;
      const len = 25 + rand() * 140;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, `rgba(110,48,18,${0.18 + rand() * 0.35})`);
      g.addColorStop(1, 'rgba(110,48,18,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 3 + rand() * 8, len);
    }

    // Bottom mud/rust splatter
    const bGrad = ctx.createLinearGradient(0, h - 65, 0, h);
    bGrad.addColorStop(0, 'rgba(65,36,18,0)');
    bGrad.addColorStop(1, 'rgba(55,30,14,0.58)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, h - 65, w, 65);

    // Industrial stencil text
    ctx.fillStyle = 'rgba(242,240,232,0.72)';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillText(labelText || 'IRON-884', 36, 78);
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('HEAVY FREIGHT // 40FT', 38, 102);

    // Hazard badge
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(w - 110, 46, 72, 24);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('CAUTION', w - 102, 62);

    return {
      map: toTexture(diff.c, 1, 1, true),
      bumpMap: toTexture(bump.c, 1, 1, false),
    };
  }

  function createWarehouseWallTextures(repeatX, repeatY) {
    const w = 512, h = 512;
    const rand = seededNoise(404);
    const diff = makeCanvas(w, h);
    const bump = makeCanvas(w, h);
    const ctx = diff.ctx;
    const bctx = bump.ctx;

    // Upper corrugated faded metal siding
    ctx.fillStyle = '#474c52';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, w, h);

    for (let x = 0; x < w; x += 24) {
      const g = ctx.createLinearGradient(x, 0, x + 24, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.28)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.09)');
      g.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 24, h * 0.65);

      const bg = bctx.createLinearGradient(x, 0, x + 24, 0);
      bg.addColorStop(0, '#3a3a3a');
      bg.addColorStop(0.5, '#d2d2d2');
      bg.addColorStop(1, '#3a3a3a');
      bctx.fillStyle = bg;
      bctx.fillRect(x, 0, 24, h * 0.65);
    }

    // Lower weathered concrete base plinth
    ctx.fillStyle = '#5f5b55';
    ctx.fillRect(0, h * 0.65, w, h * 0.35);

    // Hazard stripe band dividing plinth & steel
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, h * 0.63, w, 24);
    ctx.clip();
    ctx.fillStyle = '#c88719';
    ctx.fillRect(0, h * 0.63, w, 24);
    ctx.fillStyle = '#181a1d';
    for (let x = -40; x < w + 40; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.63 + 24);
      ctx.lineTo(x + 18, h * 0.63 + 24);
      ctx.lineTo(x + 34, h * 0.63);
      ctx.lineTo(x + 16, h * 0.63);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Industrial grime & rust drips
    for (let i = 0; i < 65; i++) {
      const x = rand() * w;
      const len = 30 + rand() * 160;
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, `rgba(25,22,18,${0.18 + rand() * 0.3})`);
      g.addColorStop(1, 'rgba(25,22,18,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, rand() * h * 0.4, 4 + rand() * 14, len);
    }

    return {
      map: toTexture(diff.c, repeatX || 1, repeatY || 1, true),
      bumpMap: toTexture(bump.c, repeatX || 1, repeatY || 1, false),
    };
  }

  function createWoodCrateTextures() {
    const size = 256;
    const rand = seededNoise(505);
    const diff = makeCanvas(size, size);
    const bump = makeCanvas(size, size);
    const ctx = diff.ctx;
    const bctx = bump.ctx;

    ctx.fillStyle = '#8b653c';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Horizontal wood planks
    for (let y = 0; y < size; y += 32) {
      const tone = Math.floor((rand() - 0.5) * 26);
      ctx.fillStyle = `rgb(${139 + tone},${101 + Math.floor(tone * 0.7)},${60 + Math.floor(tone * 0.5)})`;
      ctx.fillRect(0, y, size, 30);
      ctx.fillStyle = 'rgba(30,18,8,0.65)';
      ctx.fillRect(0, y + 30, size, 2);
      bctx.fillStyle = '#2c2c2c';
      bctx.fillRect(0, y + 30, size, 2);

      // Grain lines
      for (let g = 0; g < 10; g++) {
        ctx.fillStyle = 'rgba(55,34,15,0.16)';
        ctx.fillRect(0, y + rand() * 28, size, 1.2);
      }
    }

    // Outer frame & diagonal brace
    ctx.strokeStyle = '#624322';
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, size - 24, size - 24);
    bctx.strokeStyle = '#c8c8c8';
    bctx.lineWidth = 24;
    bctx.strokeRect(12, 12, size - 24, size - 24);

    ctx.beginPath();
    ctx.moveTo(22, 22); ctx.lineTo(size - 22, size - 22);
    ctx.strokeStyle = '#6b4926';
    ctx.lineWidth = 20;
    ctx.stroke();

    // Steel corner brackets & bolts
    ctx.fillStyle = '#33363b';
    const corners = [[0, 0], [size - 26, 0], [0, size - 26], [size - 26, size - 26]];
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, 26, 26);
    }

    // Stencil
    ctx.fillStyle = 'rgba(20,16,12,0.55)';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('AMMO', 86, 138);

    return {
      map: toTexture(diff.c, 1, 1, true),
      bumpMap: toTexture(bump.c, 1, 1, false),
    };
  }

  function createDiamondPlateTextures(repeatX, repeatY) {
    const size = 256;
    const diff = makeCanvas(size, size);
    const bump = makeCanvas(size, size);
    const ctx = diff.ctx;
    const bctx = bump.ctx;

    ctx.fillStyle = '#3e444b';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#555555';
    bctx.fillRect(0, 0, size, size);

    for (let y = 16; y < size; y += 32) {
      for (let x = 16; x < size; x += 32) {
        const rot = ((x + y) / 32) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
        for (const [tctx, col] of [[ctx, 'rgba(180,190,200,0.22)'], [bctx, '#efefef']]) {
          tctx.save();
          tctx.translate(x, y);
          tctx.rotate(rot);
          tctx.fillStyle = col;
          tctx.beginPath();
          tctx.ellipse(0, 0, 8, 3.2, 0, 0, Math.PI * 2);
          tctx.fill();
          tctx.restore();
        }
      }
    }

    // Hazard side edge strips
    ctx.fillStyle = '#d98a12';
    ctx.fillRect(0, 0, 14, size);
    ctx.fillRect(size - 14, 0, 14, size);
    ctx.fillStyle = '#141618';
    for (let y = 0; y < size; y += 32) {
      ctx.fillRect(0, y, 14, 16);
      ctx.fillRect(size - 14, y + 16, 14, 16);
    }

    return {
      map: toTexture(diff.c, repeatX || 1, repeatY || 1, true),
      bumpMap: toTexture(bump.c, repeatX || 1, repeatY || 1, false),
    };
  }

  function createHazardBarrierTextures() {
    const w = 256, h = 128;
    const diff = makeCanvas(w, h);
    const ctx = diff.ctx;
    ctx.fillStyle = '#737470';
    ctx.fillRect(0, 0, w, h);

    // Top hazard stripes
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, w, 38); ctx.clip();
    ctx.fillStyle = '#e59f1a';
    ctx.fillRect(0, 0, w, 38);
    ctx.fillStyle = '#15171a';
    for (let x = -40; x < w + 40; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, 38); ctx.lineTo(x + 19, 38); ctx.lineTo(x + 36, 0); ctx.lineTo(x + 17, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Concrete chipping & grime
    const rand = seededNoise(606);
    for (let i = 0; i < 1600; i++) {
      const a = 0.04 + rand() * 0.1;
      const v = rand() > 0.5 ? 255 : 10;
      ctx.fillStyle = `rgba(${v},${v},${v},${a})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    return { map: toTexture(diff.c, 1, 1, true) };
  }

  function createTireTreadTexture() {
    const w = 128, h = 256;
    const diff = makeCanvas(w, h);
    const bump = makeCanvas(w, h);
    const ctx = diff.ctx;
    const bctx = bump.ctx;

    ctx.fillStyle = '#16181a';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#333';
    bctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 24) {
      ctx.fillStyle = '#25282c';
      bctx.fillStyle = '#e0e0e0';
      ctx.beginPath();
      ctx.moveTo(8, y + 6); ctx.lineTo(w * 0.5 - 4, y + 14); ctx.lineTo(w * 0.5 - 4, y + 22); ctx.lineTo(8, y + 14);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w - 8, y + 6); ctx.lineTo(w * 0.5 + 4, y + 14); ctx.lineTo(w * 0.5 + 4, y + 22); ctx.lineTo(w - 8, y + 14);
      ctx.closePath(); ctx.fill();

      bctx.fillRect(8, y + 8, w * 0.5 - 14, 11);
      bctx.fillRect(w * 0.5 + 6, y + 8, w * 0.5 - 14, 11);
    }

    return {
      map: toTexture(diff.c, 1, 2, true),
      bumpMap: toTexture(bump.c, 1, 2, false),
    };
  }

  function createCarbonTexture() {
    const size = 64;
    const { c, ctx } = makeCanvas(size, size);
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        const alt = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = alt ? '#282d35' : '#13161a';
        ctx.fillRect(x, y, 6, 4);
        ctx.fillStyle = alt ? '#1d2127' : '#2f353f';
        ctx.fillRect(x, y + 4, 6, 4);
      }
    }
    return toTexture(c, 4, 4, true);
  }

  function createCarPaintRoughnessTexture() {
    const size = 128;
    const rand = seededNoise(707);
    const { c, ctx } = makeCanvas(size, size);
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4000; i++) {
      const v = 36 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * size, rand() * size, 1, 1);
    }
    return toTexture(c, 3, 3, false);
  }

  function createSmokeSprite() {
    const size = 256;
    const { c, ctx } = makeCanvas(size, size);
    const rand = seededNoise(808);
    ctx.clearRect(0, 0, size, size);
    for (let i = 0; i < 28; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = rand() * 54;
      const x = size * 0.5 + Math.cos(ang) * rad;
      const y = size * 0.5 + Math.sin(ang) * rad;
      const r = 40 + rand() * 48;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      const bright = Math.floor(215 + rand() * 40);
      g.addColorStop(0, `rgba(${bright},${bright},${bright},0.38)`);
      g.addColorStop(0.5, `rgba(${bright - 25},${bright - 25},${bright - 20},0.18)`);
      g.addColorStop(1, 'rgba(180,180,180,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createGlowSprite(innerHex, midHex) {
    const size = 192;
    const { c, ctx } = makeCanvas(size, size);
    const g = ctx.createRadialGradient(size * 0.5, size * 0.5, 2, size * 0.5, size * 0.5, size * 0.48);
    g.addColorStop(0, innerHex || 'rgba(255,255,245,1)');
    g.addColorStop(0.22, midHex || 'rgba(255,155,30,0.88)');
    g.addColorStop(0.55, 'rgba(255,95,12,0.22)');
    g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createLensFlareSprite() {
    const size = 256;
    const { c, ctx } = makeCanvas(size, size);
    const cx = size * 0.5, cy = size * 0.5;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.48);
    g.addColorStop(0, 'rgba(255,252,235,1)');
    g.addColorStop(0.14, 'rgba(255,214,132,0.72)');
    g.addColorStop(0.42, 'rgba(255,148,48,0.18)');
    g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    // Subtle anamorphic horizontal streak
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.08);
    const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.48);
    sg.addColorStop(0, 'rgba(255,246,210,0.85)');
    sg.addColorStop(0.4, 'rgba(255,190,100,0.32)');
    sg.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createContactShadowTexture() {
    const size = 128;
    const { c, ctx } = makeCanvas(size, size);
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.78)');
    g.addColorStop(0.48, 'rgba(0,0,0,0.48)');
    g.addColorStop(0.78, 'rgba(0,0,0,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createSkidTexture() {
    const w = 64, h = 64;
    const { c, ctx } = makeCanvas(w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(8,8,8,0)');
    g.addColorStop(0.18, 'rgba(10,10,10,0.72)');
    g.addColorStop(0.35, 'rgba(18,18,18,0.88)');
    g.addColorStop(0.5, 'rgba(10,10,10,0.25)');
    g.addColorStop(0.65, 'rgba(18,18,18,0.88)');
    g.addColorStop(0.82, 'rgba(10,10,10,0.72)');
    g.addColorStop(1, 'rgba(8,8,8,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createSkyTexture() {
    const w = 2048, h = 1024;
    const { c, ctx } = makeCanvas(w, h);
    // Cinematic dusk/golden-hour HDR-style sky dome
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#0a1426');
    g.addColorStop(0.18, '#142945');
    g.addColorStop(0.34, '#2f5073');
    g.addColorStop(0.45, '#8c7260');
    g.addColorStop(0.495, '#e8a258');
    g.addColorStop(0.525, '#f2b86d');
    g.addColorStop(0.555, '#876042');
    g.addColorStop(0.68, '#362d26');
    g.addColorStop(1.0, '#181615');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle cool studio zenith specular strip for dazzling car reflections
    const refStrip = ctx.createLinearGradient(0, h * 0.14, 0, h * 0.30);
    refStrip.addColorStop(0, 'rgba(160,210,255,0)');
    refStrip.addColorStop(0.5, 'rgba(190,224,255,0.16)');
    refStrip.addColorStop(1, 'rgba(160,210,255,0)');
    ctx.fillStyle = refStrip;
    ctx.fillRect(0, h * 0.14, w, h * 0.16);

    // Atmospheric blazing industrial sun disc + golden scattering halo
    const sunX = w * 0.24, sunY = h * 0.455;
    const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 440);
    sg.addColorStop(0, 'rgba(255,253,238,1)');
    sg.addColorStop(0.05, 'rgba(255,232,175,0.96)');
    sg.addColorStop(0.16, 'rgba(255,180,92,0.58)');
    sg.addColorStop(0.45, 'rgba(235,122,42,0.20)');
    sg.addColorStop(1, 'rgba(235,110,36,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);

    // Crisp sun core
    ctx.fillStyle = 'rgba(255,255,245,0.98)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.fill();

    // Opposite horizon soft cool teal-blue bounce
    const oppX = w * 0.76, oppY = h * 0.47;
    const og = ctx.createRadialGradient(oppX, oppY, 10, oppX, oppY, 360);
    og.addColorStop(0, 'rgba(120,175,235,0.26)');
    og.addColorStop(1, 'rgba(60,110,175,0)');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, w, h);

    // Multi-layered volumetric golden-rim cumulus & cirrus clouds
    const rand = seededNoise(909);
    for (let i = 0; i < 64; i++) {
      const cx = rand() * w;
      const cy = h * (0.14 + rand() * 0.31);
      const cw = 130 + rand() * 340;
      const ch = 14 + rand() * 44;
      const nearSun = Math.max(0, 1 - Math.abs(cx - sunX) / (w * 0.3));
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, cw * 0.5);
      const rCol = Math.floor(235 + nearSun * 20);
      const gCol = Math.floor(185 + nearSun * 40);
      const bCol = Math.floor(155 + nearSun * 15);
      cg.addColorStop(0, `rgba(${rCol},${gCol},${bCol},${0.14 + nearSun * 0.14})`);
      cg.addColorStop(0.6, `rgba(120,112,118,${0.08 + rand() * 0.05})`);
      cg.addColorStop(1, 'rgba(255,214,172,0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ch / (cw * 0.5));
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, cw * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Subtle upper dusk stars for depth
    for (let i = 0; i < 140; i++) {
      const sx = rand() * w;
      const sy = rand() * h * 0.24;
      const alpha = (1 - sy / (h * 0.24)) * (0.25 + rand() * 0.45);
      ctx.fillStyle = `rgba(255,250,240,${alpha})`;
      ctx.fillRect(sx, sy, rand() > 0.85 ? 2 : 1, rand() > 0.85 ? 2 : 1);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.needsUpdate = true;
    return tex;
  }

  let cache = null;
  IW.getTextures = function (renderer) {
    if (cache) return cache;
    const skyTex = createSkyTexture();
    let envMap = null;
    if (renderer && THREE.PMREMGenerator) {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        envMap = pmrem.fromEquirectangular(skyTex).texture;
        pmrem.dispose();
      } catch (e) {
        envMap = skyTex;
      }
    }

    cache = {
      sky: skyTex,
      envMap,
      concrete: createConcreteTextures(24),
      asphaltX: createAsphaltTextures(1, 14),
      asphaltZ: createAsphaltTextures(1, 14),
      plaza: createConcreteTextures(4),
      containers: [
        createContainerTextures('#8e3528', 'IRON-04', 311),
        createContainerTextures('#245966', 'MARX-82', 312),
        createContainerTextures('#334e6f', 'APEX-19', 313),
        createContainerTextures('#9c7026', 'HAUL-55', 314),
      ],
      warehouse: createWarehouseWallTextures(3, 1),
      warehouseSmall: createWarehouseWallTextures(1, 1),
      crate: createWoodCrateTextures(),
      ramp: createDiamondPlateTextures(1, 2),
      platform: createDiamondPlateTextures(3, 3),
      barrier: createHazardBarrierTextures(),
      tire: createTireTreadTexture(),
      carbon: createCarbonTexture(),
      paintRough: createCarPaintRoughnessTexture(),
      smoke: createSmokeSprite(),
      fireGlow: createGlowSprite('rgba(255,255,220,1)', 'rgba(255,140,20,0.88)'),
      cyanGlow: createGlowSprite('rgba(220,255,255,1)', 'rgba(40,190,255,0.88)'),
      muzzleGlow: createGlowSprite('rgba(255,252,210,1)', 'rgba(255,180,45,0.85)'),
      flare: createLensFlareSprite(),
      contactShadow: createContactShadowTexture(),
      skid: createSkidTexture(),
    };
    return cache;
  };
})(window.IRONWRECK);
