// Peças desenhadas do tema "cantai" (um cântico novo): a harpa (kinor), o tamborim, a flauta, as notas de luz que saem dos
// instrumentos, o feixe de trigo, a cabana de ramos, a esteira, a fogueira e a guirlanda de flores. Tudo em pastel, em
// coordenadas locais (a base de cada peça em y = 0) e com `tint` opcional para a hora do dia.
(function (G) {
  'use strict';
  const { clamp, lerp, css, rgb, hash1 } = G.U;
  const R91 = G.Seres91, K = G.SeresJ.K;
  const ml = R91.ml, aj = R91.aj, brilhoRadial = R91.brilhoRadial, brilho4 = R91.brilho4;
  const H = (h) => rgb(h), ID = (c) => c, TAU = Math.PI * 2;
  const MADEIRA = H('#d9b08f'), MADEIRA_E = H('#bf9474'), OURO = H('#f6c66a'), PELE = H('#f3e2c6');

  // ---------------------------------------------------------------- harpa (kinor): a base do corpo em 0,0, sobe para -y
  // o: toca (0..1, cordas vibrando e brilhando), t, tint, alfa
  function harpa(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, toca = clamp(o.toca || 0), t = o.t || 0, A = o.alfa === undefined ? 1 : o.alfa;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= A;
    // caixa de ressonância
    const g = ctx.createLinearGradient(-34, -40, 34, 0); g.addColorStop(0, css(tint(MADEIRA))); g.addColorStop(1, css(tint(MADEIRA_E)));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-34, -36); ctx.quadraticCurveTo(-38, 0, 0, 2); ctx.quadraticCurveTo(38, 0, 34, -36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(tint(aj(MADEIRA_E, -0.06)), 0.6); ctx.beginPath(); ctx.ellipse(0, -18, 8, 6, 0, 0, TAU); ctx.fill();
    // os dois braços curvos e a travessa
    ctx.strokeStyle = css(tint(MADEIRA_E)); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28, -34); ctx.bezierCurveTo(-44, -70, -30, -100, -40, -124); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, -34); ctx.bezierCurveTo(40, -66, 26, -96, 38, -116); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-46, -118); ctx.lineTo(44, -110); ctx.stroke();
    ctx.fillStyle = css(tint(OURO)); for (const [px, py] of [[-46, -118], [44, -110]]) { ctx.beginPath(); ctx.arc(px, py, 5, 0, TAU); ctx.fill(); }
    // cordas
    for (let i = 0; i < 7; i++) {
      const u = i / 6, x0 = lerp(-18, 18, u), x1 = lerp(-36, 34, u), y1 = lerp(-117, -111, u);
      const vib = toca * 0.9 * Math.sin(t * 6 + i * 1.7) * (0.5 + 0.5 * Math.sin(t * 1.3 + i));
      ctx.strokeStyle = css(ml(tint(H('#fff4dc')), K.luzOuro, toca * 0.5), 0.9); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x0, -30); ctx.quadraticCurveTo((x0 + x1) / 2 + vib, (-30 + y1) / 2, x1, y1); ctx.stroke();
    }
    if (toca > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; brilhoRadial(ctx, 0, -74, 70, K.luzOuro, 0.28 * toca); ctx.restore(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- tamborim (de frente, centro em 0,0); bate 0..1 = golpe
  function tamborim(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, bate = clamp(o.bate || 0), t = o.t || 0, rot = o.rot || 0, cor = o.cor || H('#f2b9c6');
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    ctx.fillStyle = css(tint(PELE)); ctx.beginPath(); ctx.ellipse(0, 0, 26, 24, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = css(tint(MADEIRA_E)); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = css(tint(cor)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 21, 19, 0, 0, TAU); ctx.stroke();
    for (let i = 0; i < 6; i++) {                                                     // platinelas
      const a = i * TAU / 6 + 0.3, j = 1.5 * Math.sin(t * 30 + i) * (0.3 + bate);
      ctx.fillStyle = css(tint(H('#f6d89a'))); ctx.beginPath(); ctx.ellipse(Math.cos(a) * 26 + j, Math.sin(a) * 24, 5, 3.4, a, 0, TAU); ctx.fill();
    }
    // fitas
    for (let k = 0; k < 2; k++) {
      ctx.strokeStyle = css(tint([H('#f6b8c4'), H('#b9d6f6')][k]), 0.9); ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 24); ctx.quadraticCurveTo(10 * Math.sin(t * 4 + k), 44, -6 + 14 * k + 8 * Math.sin(t * 3.4 + k * 2), 62); ctx.stroke();
    }
    if (bate > 0.02) {                                                               // o som visível: anel de luz
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const u = 1 - bate; ctx.strokeStyle = css(K.luzOuro, 0.5 * bate); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 30 + 40 * u, 28 + 36 * u, 0, 0, TAU); ctx.stroke();
      brilhoRadial(ctx, 0, 0, 50, K.luzOuro, 0.25 * bate);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- flauta (sai da boca para +x, levemente inclinada)
  function flauta(ctx, x, y, s, tint) {
    tint = tint || ID;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(0.35);
    ctx.strokeStyle = css(tint(MADEIRA)); ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52, 0); ctx.stroke();
    ctx.fillStyle = css(tint(MADEIRA_E)); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(20 + i * 8, -0.5, 1.4, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- nota musical de luz (cabeça em 0,0)
  function nota(ctx, x, y, s, cor, a, rot, dupla) {
    if (a < 0.01) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; brilhoRadial(ctx, 4, -10, 26, cor, 0.35 * a); ctx.restore();
    ctx.fillStyle = css(ml(cor, K.luz, 0.35), a); ctx.strokeStyle = css(ml(cor, K.luz, 0.35), a); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 5.2, -0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(6, -26); ctx.stroke();
    if (dupla) {
      ctx.beginPath(); ctx.ellipse(20, -5, 7, 5.2, -0.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(26, -7); ctx.lineTo(26, -31); ctx.stroke();
      ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(6, -26); ctx.lineTo(26, -31); ctx.stroke();
    } else { ctx.beginPath(); ctx.moveTo(6, -26); ctx.quadraticCurveTo(16, -20, 14, -10); ctx.stroke(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- feixe de trigo (base em 0,0)
  function feixeTrigo(ctx, x, y, s, tint, t) {
    tint = tint || ID; t = t || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = css(tint(H('#e8c98a'))); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = -5; i <= 5; i++) { const a = i * 0.07 + 0.02 * Math.sin(t * 1.3 + i); ctx.beginPath(); ctx.moveTo(i * 1.6, 0); ctx.lineTo(Math.sin(a) * 70, -Math.cos(a) * 70); ctx.stroke(); }
    ctx.fillStyle = css(tint(H('#f2d796')));
    for (let i = -5; i <= 5; i++) { const a = i * 0.07 + 0.02 * Math.sin(t * 1.3 + i); ctx.beginPath(); ctx.ellipse(Math.sin(a) * 78, -Math.cos(a) * 78, 4, 11, a, 0, TAU); ctx.fill(); }
    ctx.fillStyle = css(tint(H('#d9a77c'))); ctx.fillRect(-9, -34, 18, 6);
    ctx.restore();
  }

  // ---------------------------------------------------------------- cabana de ramos (sucá): base em 0,0, largura w
  function caba(ctx, x, y, s, o) {
    o = o || {};
    const tint = o.tint || ID, w = o.w || 300, h = o.h || 210, t = o.t || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = css(K.sombra, 0.16); ctx.beginPath(); ctx.ellipse(0, 4, w * 0.6, 12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = css(tint(MADEIRA_E)); ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const px of [-w / 2, w / 2]) { ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, -h); ctx.stroke(); }
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-w / 2 - 14, -h); ctx.lineTo(w / 2 + 14, -h); ctx.stroke();
    // teto de ramos e folhas de palmeira, com frutas penduradas
    for (let i = 0; i < 22; i++) {
      const u = i / 21, px = lerp(-w / 2 - 20, w / 2 + 20, u), a = -0.4 + 0.8 * hash1(i * 3.1) + 0.04 * Math.sin(t + i);
      ctx.fillStyle = css(tint([H('#b9dcbc'), H('#a9d6bd'), H('#c9e6c4')][i % 3]));
      ctx.beginPath(); ctx.ellipse(px, -h - 8 + 6 * hash1(i), 30, 9, a, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 6; i++) {
      const px = lerp(-w / 2 + 30, w / 2 - 30, i / 5), py = -h + 26 + 10 * hash1(i * 7), sw = 3 * Math.sin(t * 1.2 + i);
      ctx.strokeStyle = css(tint(H('#c9b29c')), 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, -h); ctx.lineTo(px + sw, py - 10); ctx.stroke();
      ctx.fillStyle = css(tint([H('#d7b4e6'), H('#f6c58e'), H('#f2a7bb')][i % 3])); ctx.beginPath(); ctx.arc(px + sw, py, 9, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- esteira (tapete de dormir no terraço), centro em 0,0
  function esteira(ctx, x, y, s, cor, tint) {
    tint = tint || ID;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = css(tint(cor || H('#efd8be'))); ctx.beginPath(); ctx.roundRect(-90, -8, 180, 16, 6); ctx.fill();
    ctx.strokeStyle = css(tint(H('#f6b8c4')), 0.7); ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 34, -7); ctx.lineTo(i * 34, 7); ctx.stroke(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- fogueira (base em 0,0)
  function fogueira(ctx, x, y, s, t, a) {
    a = a === undefined ? 1 : a;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = css(H('#c9a48c')); for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(-0.5 + i * 0.5); ctx.fillRect(-36, -5, 72, 10); ctx.restore(); }
    ctx.save();
    for (let i = 0; i < 6; i++) {                                                     // chamas (cor sólida, depois o brilho)
      const f = Math.sin(t * 7 + i * 2.1), hh = (78 + 26 * f) * (1 - i * 0.12), w = 24 - i * 3;
      ctx.fillStyle = css([H('#f6a072'), H('#ffbf7a'), H('#ffd68c'), H('#ffe9b8')][Math.min(3, Math.floor(i * 0.7))], 0.95 * a);
      ctx.beginPath(); ctx.moveTo(-w + (i - 2.5) * 5, -4); ctx.quadraticCurveTo((i - 2.5) * 5 + 8 * f, -hh * 0.7, (i - 2.5) * 3 + 5 * f, -hh); ctx.quadraticCurveTo((i - 2.5) * 5 + w, -hh * 0.4, w + (i - 2.5) * 5, -4); ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    brilhoRadial(ctx, 0, -40, 260, K.fogo1 || H('#ffb06a'), 0.32 * a);
    for (let i = 0; i < 3; i++) {
      const f = Math.sin(t * 7 + i * 2.1), hh = (40 + 16 * f), w = 12 - i * 2;
      ctx.fillStyle = css(H('#fff4cf'), 0.35 * a);
      ctx.beginPath(); ctx.moveTo(-w + (i - 2.5) * 6, -4); ctx.quadraticCurveTo((i - 2.5) * 6 + 8 * f, -hh * 0.7, (i - 2.5) * 4 + 5 * f, -hh); ctx.quadraticCurveTo((i - 2.5) * 6 + w, -hh * 0.4, w + (i - 2.5) * 6, -4); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 8; i++) {                                                     // fagulhas
      const u = (t * 0.6 + hash1(i)) % 1; ctx.fillStyle = css(H('#ffe6a8'), 0.8 * (1 - u) * a);
      ctx.beginPath(); ctx.arc(14 * Math.sin(i * 2 + t * 2) + (hash1(i * 3) - 0.5) * 30, -40 - u * 160, 2.6, 0, TAU); ctx.fill();
    }
    ctx.restore(); ctx.restore();
  }

  // ---------------------------------------------------------------- guirlanda de flores (centro em 0,0, raio r)
  function guirlanda(ctx, x, y, r, a, t) {
    if (a < 0.01) return;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = css(H('#a9d6bd'), a); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.32, 0, 0, TAU); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const an = i * TAU / 9 + 0.2; if (Math.sin(an) < -0.6) continue;
      ctx.fillStyle = css([H('#f6b8c4'), H('#fbe3a8'), H('#d9c3f5')][i % 3], a);
      ctx.beginPath(); ctx.arc(Math.cos(an) * r, Math.sin(an) * r * 0.32, 4.5, 0, TAU); ctx.fill();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = css(K.luz, 0.7 * a * (0.6 + 0.4 * Math.sin(t * 3))); brilho4(ctx, r * 0.7, -6, 7); ctx.restore();
    ctx.restore();
  }

  G.SeresCN = { harpa, tamborim, flauta, nota, feixeTrigo, caba, esteira, fogueira, guirlanda };
})(window);
