// Peças do tema "Adon Olam" (canvas 2D, estilo pastel): barco de pesca e remo, o grande rochedo no mar, gazela, peixe saltando,
// flores, a árvore das estações, casinhas da aldeia (que crescem e viram ruína), cama, gato enrodilhado, pipa e o varal.
// Todas recebem `tint` (cor -> cor) para a noite e a tempestade tingirem a peça junto com o cenário.
(function (G) {
  'use strict';
  const { clamp, lerp, smooth, mod, css, rgb, hash1 } = G.U;
  const R91 = G.Seres91, ml = R91.ml, aj = R91.aj, brilhoRadial = R91.brilhoRadial, brilho4 = R91.brilho4;
  const H = (hex) => rgb(hex), TAU = Math.PI * 2;
  const ID = (c) => c;
  const K = {
    madeira: H('#dcb594'), madeiraEsc: H('#bf9677'), madeiraClara: H('#efd3b8'), faixaAzul: H('#a9c6ec'), faixaRosa: H('#f2b9c6'),
    vela: H('#fff4e2'), velaSom: H('#ecdcc8'), pedra: H('#ece0d4'), pedraMeio: H('#d8cad3'), pedraEsc: H('#bfb2c8'), musgo: H('#c4dcc0'),
    pelo: H('#f1cfa8'), peloEsc: H('#dcae86'), barriga: H('#fff3e4'), chifre: H('#d9c3ad'), olho: H('#54496a'), sombra: H('#8f86b8'),
    luz: H('#fffaf0'), luzOuro: H('#ffe6a8'), creme: H('#fff1d6'), rosa: H('#f7c6d2'), branco: H('#ffffff'),
    gato: H('#f3c9a0'), gatoEsc: H('#dea67d'),
  };
  const elipse = (ctx, x, y, rx, ry, rot, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fill(); };

  // ---------------------------------------------------------------- barco de pesca (de lado, proa para +x). parte: 'tras' (mastro e vela) ou 'frente' (casco)
  function barco(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, dir = o.dir || 1, A = o.alfa === undefined ? 1 : o.alfa;
    if (A < 0.01) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s * dir, s); ctx.globalAlpha *= A;
    if (o.parte !== 'frente') {
      // mastro e vela recolhida (ou aberta)
      ctx.fillStyle = css(tint(K.madeiraEsc)); ctx.fillRect(28, -190, 7, 165);
      const v = clamp(o.vela || 0);
      if (v > 0.02) {
        const g = ctx.createLinearGradient(-60, 0, 30, 0);
        g.addColorStop(0, css(tint(K.velaSom))); g.addColorStop(1, css(tint(K.vela)));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(30, -186); ctx.quadraticCurveTo(30 - 95 * v - 10 * Math.sin((o.t || 0) * 1.3), -110, 30, -36); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = css(tint(K.velaSom)); ctx.beginPath(); ctx.roundRect(22, -170, 18, 70, 8); ctx.fill();
        ctx.strokeStyle = css(tint(K.madeiraEsc), 0.7); ctx.lineWidth = 2; for (const yy of [-150, -125]) { ctx.beginPath(); ctx.moveTo(20, yy); ctx.lineTo(42, yy + 4); ctx.stroke(); }
      }
      ctx.strokeStyle = css(tint(K.madeiraEsc), 0.6); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(31, -190); ctx.lineTo(128, -28); ctx.moveTo(31, -190); ctx.lineTo(-118, -30); ctx.stroke();
    }
    if (o.parte !== 'tras') {
      // casco: curva de banana, tábuas, faixa pintada e borda clara
      const casco = () => { ctx.beginPath(); ctx.moveTo(-142, -46); ctx.quadraticCurveTo(-120, 18, -20, 20); ctx.lineTo(70, 20); ctx.quadraticCurveTo(140, 14, 156, -52); ctx.quadraticCurveTo(10, -30, -142, -46); ctx.closePath(); };
      const g = ctx.createLinearGradient(0, -50, 0, 22);
      g.addColorStop(0, css(tint(K.madeiraClara))); g.addColorStop(0.45, css(tint(K.madeira))); g.addColorStop(1, css(tint(K.madeiraEsc)));
      ctx.fillStyle = g; casco(); ctx.fill();
      ctx.save(); casco(); ctx.clip();
      ctx.strokeStyle = css(tint(K.madeiraEsc), 0.45); ctx.lineWidth = 1.6;
      for (let k = 0; k < 4; k++) { const yy = -28 + k * 12; ctx.beginPath(); ctx.moveTo(-150, yy - 8 + k * 2); ctx.quadraticCurveTo(0, yy + 10, 160, yy - 14 + k * 3); ctx.stroke(); }
      ctx.fillStyle = css(tint(o.faixa || K.faixaAzul)); ctx.beginPath(); ctx.moveTo(-150, -38); ctx.quadraticCurveTo(0, -18, 160, -44); ctx.lineTo(160, -34); ctx.quadraticCurveTo(0, -8, -150, -28); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = css(tint(K.madeiraClara)); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-142, -46); ctx.quadraticCurveTo(10, -30, 156, -52); ctx.stroke();
      // olho pintado na proa (tradição dos barcos do Mediterrâneo)
      elipse(ctx, 128, -36, 6, 4, -0.2, css(tint(K.creme))); elipse(ctx, 129, -36, 2.4, 2.4, 0, css(tint(K.olho), 0.8));
    }
    ctx.restore();
  }
  function remo(ctx, x0, y0, x1, y1, tint) {
    tint = tint || ID;
    ctx.save(); ctx.strokeStyle = css(tint(K.madeiraEsc)); ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0);
    ctx.translate(x1, y1); ctx.rotate(a); ctx.fillStyle = css(tint(K.madeira)); ctx.beginPath(); ctx.ellipse(0, 0, 30, 9, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------- o rochedo: torre de pedra no mar, com saliências, fendas e musgo no alto
  function rochedo(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, lum = o.luz || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // perfil anguloso: penhasco alto, platô estreito no alto e a saliência à esquerda que forma o abrigo
    const perfil = [[-360, 50], [-352, -20], [-300, -40], [-262, -150], [-292, -170], [-250, -268], [-262, -330], [-206, -420], [-214, -470], [-160, -520], [-118, -540],
      [-60, -596], [10, -600], [64, -580], [96, -548], [150, -520], [168, -452], [214, -400], [204, -322], [262, -262], [258, -186], [316, -122], [330, -40], [400, 50]];
    const forma = () => { ctx.beginPath(); ctx.moveTo(perfil[0][0], perfil[0][1]); for (let i = 1; i < perfil.length; i++) ctx.lineTo(perfil[i][0], perfil[i][1]); ctx.lineTo(400, 70); ctx.lineTo(-360, 70); ctx.closePath(); };
    const P = tint(H('#dccbc6')), Pm = tint(H('#bfaec2')), Pe = tint(H('#9f90b2'));
    const g = ctx.createLinearGradient(-360, 0, 400, 0);
    g.addColorStop(0, css(ml(P, K.luz, 0.25))); g.addColorStop(0.35, css(P)); g.addColorStop(0.62, css(Pm)); g.addColorStop(1, css(Pe));
    ctx.fillStyle = g; forma(); ctx.fill();
    ctx.save(); forma(); ctx.clip();
    // faces: planos de luz e de sombra em facetas
    const facetas = [[[-262, -150], [-180, -230], [-120, -60], [-250, 40]], [[-206, -420], [-90, -470], [-60, -300], [-190, -250]], [[64, -580], [150, -520], [120, -330], [20, -400]],
      [[214, -400], [262, -262], [200, -120], [120, -250]], [[-60, -300], [60, -330], [40, -120], [-80, -100]], [[200, -120], [330, -40], [300, 60], [150, 60]]];
    facetas.forEach((f, i) => {
      ctx.fillStyle = css(i % 2 ? Pe : ml(P, K.luz, 0.4), i % 2 ? 0.3 : 0.35);
      ctx.beginPath(); ctx.moveTo(f[0][0], f[0][1]); for (let k = 1; k < f.length; k++) ctx.lineTo(f[k][0], f[k][1]); ctx.closePath(); ctx.fill();
    });
    // estratos
    for (let k = 0; k < 10; k++) {
      const yy = -560 + k * 60 + 12 * Math.sin(k * 2.1);
      ctx.strokeStyle = css(Pe, 0.35); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-370, yy + 16); ctx.lineTo(-150, yy - 6); ctx.lineTo(40, yy + 14); ctx.lineTo(420, yy - 8); ctx.stroke();
    }
    // lado da sombra (direita)
    ctx.fillStyle = css(Pe, 0.38);
    ctx.beginPath(); ctx.moveTo(96, -548); ctx.lineTo(40, -330); ctx.lineTo(130, -150); ctx.lineTo(90, 70); ctx.lineTo(420, 70); ctx.lineTo(420, -560); ctx.closePath(); ctx.fill();
    // a fenda do abrigo, que se ilumina
    const gf = ctx.createRadialGradient(-290, -40, 10, -290, -40, 170);
    gf.addColorStop(0, css(ml(Pe, K.luzOuro, 0.55 * lum), 0.95)); gf.addColorStop(0.6, css(ml(Pe, K.luzOuro, 0.3 * lum), 0.5)); gf.addColorStop(1, css(Pe, 0));
    ctx.fillStyle = gf; ctx.beginPath(); ctx.ellipse(-290, -30, 120, 140, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // fendas
    ctx.strokeStyle = css(Pe, 0.7); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const L of [[[-120, -500], [-100, -430], [-128, -360]], [[-40, -260], [-62, -190], [-40, -120]], [[110, -470], [90, -400], [116, -330]], [[-210, -120], [-190, -60], [-206, 0]], [[230, -250], [214, -190]]]) {
      ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (let k = 1; k < L.length; k++) ctx.lineTo(L[k][0], L[k][1]); ctx.stroke();
    }
    // musgo e capim no platô
    ctx.fillStyle = css(tint(K.musgo));
    ctx.beginPath(); ctx.moveTo(-170, -520); ctx.lineTo(-118, -548); ctx.lineTo(-60, -604); ctx.lineTo(10, -608); ctx.lineTo(64, -588); ctx.lineTo(100, -552); ctx.lineTo(60, -566); ctx.lineTo(0, -580); ctx.lineTo(-70, -570); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = css(tint(aj(K.musgo, -0.08))); ctx.lineWidth = 2.4;
    for (let i = 0; i < 16; i++) { const xx = -140 + i * 15, yy = -560 - 40 * Math.sin(Math.PI * i / 15); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 4 + Math.sin((o.t || 0) * 2 + i) * 3, yy - 14 - 6 * hash1(i)); ctx.stroke(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- gazela (de lado, para +x)
  function gazela(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, dir = o.dir || 1, f = o.fase || 0, and = clamp(o.andar || 0), cab = clamp(o.cabeca || 0), t = o.t || 0, A = o.alfa === undefined ? 1 : o.alfa;
    if (A < 0.01) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.globalAlpha *= A;
    elipse(ctx, 0, 2, 62, 6, 0, css(K.sombra, 0.15));
    const bob = and * Math.abs(Math.sin(f)) * 3;
    const perna = (px, ph, esc) => {
      const sw = Math.sin(f + ph) * 0.42 * and;
      ctx.strokeStyle = css(tint(esc ? K.peloEsc : K.pelo)); ctx.lineWidth = 7; ctx.lineCap = 'round';
      const jx = px + Math.sin(sw) * 26, jy = -76 + 30 - bob;
      ctx.beginPath(); ctx.moveTo(px, -78 - bob); ctx.lineTo(jx, jy); ctx.lineTo(jx + Math.sin(sw * 1.4) * 14 - 2, 0); ctx.stroke();
      ctx.fillStyle = css(tint(K.olho), 0.6); ctx.beginPath(); ctx.arc(jx + Math.sin(sw * 1.4) * 14 - 2, -1, 3.5, 0, TAU); ctx.fill();
    };
    perna(-34, Math.PI, true); perna(34, 0, true);
    // corpo
    const g = ctx.createLinearGradient(0, -120, 0, -66);
    g.addColorStop(0, css(tint(K.pelo))); g.addColorStop(0.7, css(tint(K.pelo))); g.addColorStop(1, css(tint(K.barriga)));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -96 - bob, 56, 26, -0.04, 0, TAU); ctx.fill();
    ctx.strokeStyle = css(tint(K.peloEsc), 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-46, -92 - bob); ctx.quadraticCurveTo(0, -84 - bob, 46, -94 - bob); ctx.stroke();
    elipse(ctx, -56, -108 - bob, 7, 11, 0.5, css(tint(K.barriga)));                                     // rabinho
    perna(-28, 0, false); perna(40, Math.PI, false);
    // pescoço e cabeça (cab = 1: abaixada para beber/pastar)
    const ang = lerp(-0.55, 1.25, cab) + Math.sin(t * 1.3 + x * 0.01) * 0.04;
    ctx.save(); ctx.translate(42, -108 - bob); ctx.rotate(ang);
    ctx.fillStyle = css(tint(K.pelo)); ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(6, -64); ctx.lineTo(22, -58); ctx.lineTo(16, 14); ctx.closePath(); ctx.fill();
    ctx.translate(14, -66); ctx.rotate(-ang * 0.55 + 0.25);
    ctx.strokeStyle = css(tint(K.chifre)); ctx.lineWidth = 3.4;
    for (const dx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(dx, -8); ctx.quadraticCurveTo(dx - 12, -40, dx - 2, -56); ctx.stroke(); }
    elipse(ctx, -8, -6, 6, 11, -0.6, css(tint(K.peloEsc)));                                                // orelha
    ctx.fillStyle = css(tint(K.pelo)); ctx.beginPath(); ctx.ellipse(6, 0, 15, 11, 0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(20, 8, 9, 7, 0.4, 0, TAU); ctx.fill();
    elipse(ctx, 22, 9, 6, 4.5, 0.4, css(tint(K.barriga)));
    elipse(ctx, 8, -2, 2.8, 2.8, 0, css(K.olho));
    ctx.restore();
    ctx.restore();
  }

  // ---------------------------------------------------------------- peixe (salta em arco)
  function peixe(ctx, x, y, s, rot, cor, tint) {
    tint = tint || ID;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    const c = tint(cor || H('#bcdff0'));
    const g = ctx.createLinearGradient(0, -14, 0, 14);
    g.addColorStop(0, css(aj(c, -0.06))); g.addColorStop(0.6, css(c)); g.addColorStop(1, css(ml(c, K.branco, 0.6)));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(30, 0); ctx.quadraticCurveTo(10, -16, -18, -6); ctx.lineTo(-34, -16); ctx.lineTo(-28, 0); ctx.lineTo(-34, 16); ctx.lineTo(-18, 6); ctx.quadraticCurveTo(10, 16, 30, 0); ctx.fill();
    ctx.fillStyle = css(aj(c, -0.08)); ctx.beginPath(); ctx.moveTo(4, -10); ctx.quadraticCurveTo(-4, -22, -12, -8); ctx.fill();
    elipse(ctx, 18, -3, 2.6, 2.6, 0, css(K.olho));
    ctx.strokeStyle = css(K.luz, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -4); ctx.quadraticCurveTo(6, -10, 22, -5); ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------- flor (haste + 5 pétalas); abre de 0 a 1
  function flor(ctx, x, y, s, abre, cor, t, tint) {
    if (abre < 0.02) return;
    tint = tint || ID;
    const h = 34 * s * Math.min(1, abre * 1.6), sw = Math.sin((t || 0) * 1.4 + x * 0.03) * 3 * s;
    ctx.strokeStyle = css(tint(H('#a9cfa9'))); ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sw * 0.3, y - h * 0.6, x + sw, y - h); ctx.stroke();
    const cx = x + sw, cy = y - h, a = clamp(abre * 1.4 - 0.4), r = 7 * s * (0.4 + 0.6 * a);
    if (a > 0) {
      const c = tint(cor);
      for (let k = 0; k < 5; k++) { const an = k * TAU / 5 + (t || 0) * 0.2; elipse(ctx, cx + Math.cos(an) * r * 0.75, cy + Math.sin(an) * r * 0.75, r * 0.75, r * 0.5, an, css(c)); }
      elipse(ctx, cx, cy, r * 0.45, r * 0.45, 0, css(tint(H('#ffe3a0'))));
    } else elipse(ctx, cx, cy, 3 * s, 5 * s, 0, css(tint(H('#bfe0bf'))));
  }

  // ---------------------------------------------------------------- árvore das estações (amendoeira): est = 0 primavera, 1 verão, 2 outono, 3 inverno, 4 primavera
  function arvoreEstacoes(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, est = o.est || 0, t = o.t || 0, cresce = o.cresce === undefined ? 1 : o.cresce;
    if (cresce < 0.02) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s * cresce, s * cresce);
    elipse(ctx, 0, 4, 170, 16, 0, css(K.sombra, 0.16));
    // tronco e galhos
    const tr = tint(H('#cdb09f')), trS = tint(H('#b39a95'));
    const gt = ctx.createLinearGradient(-30, 0, 30, 0); gt.addColorStop(0, css(tr)); gt.addColorStop(1, css(trS));
    ctx.fillStyle = gt; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-14, -120, -30, -230); ctx.lineTo(4, -236); ctx.quadraticCurveTo(10, -120, 36, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = css(tr); ctx.lineCap = 'round';
    const galhos = [[-18, -200, -150, -330, 18], [-12, -220, -40, -390, 16], [0, -226, 120, -350, 16], [-8, -170, 170, -240, 12], [-20, -160, -190, -230, 12]];
    for (const [a, b, c, d, w] of galhos) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2, (b + d) / 2 - 30, c, d); ctx.stroke(); }
    // copa: nuvens de folhas, com a cor da estação
    const C = [H('#f6d3dc'), H('#b9dcbc'), H('#f2c9a0'), H('#e6e2ee'), H('#f6d3dc')];
    const i0 = Math.floor(clamp(est, 0, 3.999)), f = smooth(0.25, 0.85, est - i0);
    const corCopa = tint(ml(C[i0], C[i0 + 1], f));
    const densa = est < 2.6 ? 1 : est < 3.4 ? lerp(1, 0.25, smooth(2.6, 3.2, est)) : lerp(0.25, 1, smooth(3.5, 4, est));
    const blobs = [[-150, -330, 80], [-40, -390, 92], [110, -350, 88], [170, -250, 70], [-185, -240, 66], [30, -290, 100], [-90, -280, 86], [60, -420, 64]];
    for (let i = 0; i < blobs.length; i++) {
      const [bx, by, br] = blobs[i], r = br * (0.45 + 0.55 * densa), sw = Math.sin(t * 0.9 + i) * 3;
      const g = ctx.createRadialGradient(bx - r * 0.3 + sw, by - r * 0.35, r * 0.15, bx + sw, by, r);
      g.addColorStop(0, css(ml(corCopa, K.luz, 0.35), densa)); g.addColorStop(0.75, css(corCopa, densa)); g.addColorStop(1, css(aj(corCopa, -0.06), densa * 0.9));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx + sw, by, r, 0, TAU); ctx.fill();
    }
    // flores (primavera) e neve (inverno) sobre a copa
    const flores = Math.max(1 - smooth(0.6, 1.2, est), smooth(3.6, 4, est));
    const neve = smooth(2.8, 3.1, est) * (1 - smooth(3.4, 3.7, est));
    for (let i = 0; i < 70; i++) {
      const b = blobs[i % blobs.length], an = hash1(i * 3.1) * TAU, rr = Math.sqrt(hash1(i * 5.7)) * b[2] * 0.9;
      const px = b[0] + Math.cos(an) * rr, py = b[1] + Math.sin(an) * rr;
      if (flores > 0.02) { ctx.fillStyle = css(tint(i % 3 ? H('#fbe3ea') : H('#fff6f0')), flores); ctx.beginPath(); ctx.arc(px, py, 5, 0, TAU); ctx.fill(); }
      if (neve > 0.02 && py < b[1]) { ctx.fillStyle = css(tint(K.luz), neve * 0.9); ctx.beginPath(); ctx.ellipse(px, py, 9, 4, 0, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- casinha de aldeia/cidade (terraço plano, cúpula opcional); cresce de 0 a 1; ruina de 0 a 1
  function casinha(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, cr = clamp(o.cresce === undefined ? 1 : o.cresce), ru = clamp(o.ruina || 0), w = o.w || 120, h0 = o.h || 100, luz = clamp(o.luz || 0);
    if (cr < 0.02) return;
    const h = h0 * cr * (1 - 0.5 * ru);
    const cor = tint(ml(o.cor || H('#f6e8d8'), H('#d9d2dc'), 0.55 * ru)), som = aj(cor, -0.07);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= (o.alfa === undefined ? 1 : o.alfa) * clamp(cr * 3);
    elipse(ctx, 4, 2, w * 0.6, 7, 0, css(K.sombra, 0.14));
    // parede da frente e lateral de sombra
    ctx.fillStyle = css(som); ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2 + w * 0.22, -10); ctx.lineTo(w / 2 + w * 0.22, -h - 10); ctx.lineTo(w / 2, -h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(cor);
    if (ru > 0.02) {                                                                          // topo quebrado
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h);
      for (let k = 1; k <= 6; k++) ctx.lineTo(-w / 2 + w * k / 6, -h + (hash1(k + w) - 0.3) * 26 * ru);
      ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill();
    } else { ctx.fillRect(-w / 2, -h, w, h); ctx.fillStyle = css(aj(cor, 0.03)); ctx.fillRect(-w / 2 - 4, -h - 6, w + 8, 8); }
    // cúpula
    if (o.cupula && ru < 0.5 && cr > 0.9) {
      const cc = tint(o.corCupula || H('#bfd5f0')), r = w * 0.3, sf = (1 - ru * 2) * smooth(0.9, 1, cr);
      const g = ctx.createLinearGradient(-r, -h - r, r, -h);
      g.addColorStop(0, css(ml(cc, K.luz, 0.5), sf)); g.addColorStop(1, css(aj(cc, -0.05), sf));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -h - 6, r, Math.PI, 0); ctx.fill();
    }
    // porta em arco e janelas (acesas à noite)
    if (h > 40) {
      const pw = Math.min(28, w * 0.24);
      ctx.fillStyle = css(tint(H('#c9a88f')), 1 - ru * 0.6); ctx.beginPath(); ctx.moveTo(-pw / 2, 0); ctx.lineTo(-pw / 2, -pw * 1.3); ctx.arc(0, -pw * 1.3, pw / 2, Math.PI, 0); ctx.lineTo(pw / 2, 0); ctx.fill();
      const jan = (jx, jy) => {
        const jl = luz * (1 - ru);
        ctx.fillStyle = css(ml(tint(H('#bdb2c6')), K.luzOuro, jl)); ctx.beginPath(); ctx.moveTo(jx - 8, jy + 12); ctx.lineTo(jx - 8, jy - 4); ctx.arc(jx, jy - 4, 8, Math.PI, 0); ctx.lineTo(jx + 8, jy + 12); ctx.fill();
        if (jl > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; brilhoRadial(ctx, jx, jy, 34, K.luzOuro, 0.4 * jl); ctx.restore(); }
      };
      if (h > 70 && w > 70) { jan(-w * 0.3, -h * 0.62); jan(w * 0.3, -h * 0.62); }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- cama baixa de madeira com colcha de retalhos
  function cama(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    elipse(ctx, 0, 6, 330, 18, 0, css(K.sombra, 0.18));
    const mad = tint(K.madeira), madE = tint(K.madeiraEsc);
    ctx.fillStyle = css(madE); for (const px of [-290, 280]) { ctx.beginPath(); ctx.roundRect(px - 12, -50, 24, 52, 5); ctx.fill(); }
    ctx.fillStyle = css(madE); ctx.beginPath(); ctx.roundRect(-316, -190, 30, 192, 10); ctx.fill();                       // cabeceira
    ctx.fillStyle = css(mad); ctx.beginPath(); ctx.roundRect(-310, -184, 18, 140, 8); ctx.fill();
    ctx.fillStyle = css(mad); ctx.beginPath(); ctx.roundRect(-300, -70, 610, 30, 8); ctx.fill();                            // estrado
    ctx.strokeStyle = css(madE, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-296, -55); ctx.lineTo(306, -55); ctx.stroke();
    // colchão e colcha
    ctx.fillStyle = css(tint(H('#fbf2e6'))); ctx.beginPath(); ctx.roundRect(-296, -112, 600, 48, 20); ctx.fill();
    const cc = [H('#f6c9d4'), H('#cfe0f6'), H('#fbe3b0'), H('#d6ecd6'), H('#e3d6f4')];
    ctx.save(); ctx.beginPath(); ctx.roundRect(-170, -124, 482, 66, 22); ctx.clip();
    for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = css(tint(cc[(i + j * 2) % 5])); ctx.fillRect(-170 + i * 41, -124 + j * 33, 41, 33); }
    ctx.strokeStyle = css(K.luz, 0.75); ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(-170 + i * 41, -124); ctx.lineTo(-170 + i * 41, -58); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-170, -91); ctx.lineTo(312, -91); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.restore();
  }
  // travesseiro (desenhado à parte, para ficar atrás da cabeça)
  function travesseiro(ctx, x, y, s, tint) {
    tint = tint || ID;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const g = ctx.createLinearGradient(0, -30, 0, 10); g.addColorStop(0, css(tint(K.luz))); g.addColorStop(1, css(tint(H('#efe3d4'))));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 70, 26, -0.05, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------- gato enrodilhado dormindo
  function gato(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, t = o.t || 0, resp = Math.sin(t * 1.6) * 1.6, acorda = clamp(o.acorda || 0);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    elipse(ctx, 0, 4, 70, 9, 0, css(K.sombra, 0.18));
    const c = tint(K.gato), cE = tint(K.gatoEsc);
    ctx.fillStyle = css(c); ctx.beginPath(); ctx.ellipse(0, -24 - resp * 0.5, 56, 28 + resp, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = css(cE, 0.7); ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const dx of [-20, 0, 20]) { ctx.beginPath(); ctx.moveTo(dx - 6, -50); ctx.quadraticCurveTo(dx, -36, dx - 4, -22); ctx.stroke(); }
    ctx.strokeStyle = css(c); ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(50, -10); ctx.quadraticCurveTo(40, 6, -10, 2); ctx.quadraticCurveTo(-40, 0, -50, -8); ctx.stroke();
    // cabeça
    const hy = -26 - acorda * 14;
    ctx.fillStyle = css(c); ctx.beginPath(); ctx.ellipse(-44, hy, 22, 19, 0, 0, TAU); ctx.fill();
    for (const dx of [-58, -34]) { ctx.beginPath(); ctx.moveTo(dx - 7, hy - 10); ctx.lineTo(dx, hy - 30); ctx.lineTo(dx + 8, hy - 12); ctx.fill(); }
    ctx.strokeStyle = css(K.olho); ctx.lineWidth = 2;
    if (acorda < 0.5) for (const dx of [-52, -38]) { ctx.beginPath(); ctx.arc(dx, hy, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    else for (const dx of [-52, -38]) { ctx.fillStyle = css(K.olho); ctx.beginPath(); ctx.arc(dx, hy, 2.8, 0, TAU); ctx.fill(); }
    elipse(ctx, -45, hy + 7, 3, 2, 0, css(H('#f2a9b6')));
    ctx.restore();
  }

  // ---------------------------------------------------------------- pipa com rabiola; a linha vai até (mx, my)
  function pipa(ctx, x, y, s, cor, t, mx, my, tint) {
    tint = tint || ID;
    if (mx !== undefined) { ctx.strokeStyle = css(tint(H('#9f97b5')), 0.55); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + 20 * s); ctx.quadraticCurveTo((x + mx) / 2 + 30, (y + my) / 2 + 60, mx, my); ctx.stroke(); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.7 + x * 0.01) * 0.18); ctx.scale(s, s);
    const c = tint(cor);
    ctx.strokeStyle = css(tint(H('#b5abc9')), 0.7); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 34);
    for (let k = 1; k <= 8; k++) ctx.lineTo(Math.sin(t * 3 + k * 0.9) * 10, 34 + k * 14);
    ctx.stroke();
    for (let k = 2; k <= 8; k += 2) elipse(ctx, Math.sin(t * 3 + k * 0.9) * 10, 34 + k * 14, 6, 3, 0.5, css(tint(k % 4 ? K.rosa : H('#fbe3a8'))));
    ctx.fillStyle = css(c); ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(24, 0); ctx.lineTo(0, 34); ctx.lineTo(-24, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(ml(c, K.luz, 0.45)); ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(24, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-24, 0); ctx.lineTo(0, 34); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------- varal com panos ao vento, entre (x0,y0) e (x1,y1)
  function varal(ctx, x0, y0, x1, y1, t, tint) {
    tint = tint || ID;
    ctx.strokeStyle = css(tint(H('#b8aec6')), 0.8); ctx.lineWidth = 1.6;
    const my = (y0 + y1) / 2 + 26;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, my + 26, x1, y1); ctx.stroke();
    const cores = [H('#f7d1dc'), H('#cfe1f8'), H('#fbeab9'), H('#d7eed9'), H('#e6daf6')];
    const n = Math.max(2, Math.floor((x1 - x0) / 70));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, px = lerp(x0, x1, u), py = lerp(y0, y1, u) + 4 * (my + 26 - (y0 + y1) / 2) * u * (1 - u) * 0.5 + 2;
      const w = 40, hh = 52, sw = Math.sin(t * 2.2 + i * 1.3) * 8;
      ctx.fillStyle = css(tint(cores[i % 5])); ctx.beginPath(); ctx.moveTo(px - w / 2, py); ctx.lineTo(px + w / 2, py); ctx.quadraticCurveTo(px + w / 2 + sw, py + hh * 0.6, px + w / 2 + sw * 1.4, py + hh); ctx.lineTo(px - w / 2 + sw * 1.4, py + hh); ctx.quadraticCurveTo(px - w / 2 + sw, py + hh * 0.6, px - w / 2, py); ctx.fill();
    }
  }

  G.SeresAO = { K, barco, remo, rochedo, gazela, peixe, flor, arvoreEstacoes, casinha, cama, travesseiro, gato, pipa, varal };
})(window);
