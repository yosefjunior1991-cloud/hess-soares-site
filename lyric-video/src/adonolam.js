// Tema "Adon Olam" (Senhor do mundo), criado do zero a partir da letra inteira (a imagem da música é só um fundo preto), para o
// vídeo final em 16:9. Uma ilustração em quatro ambientes, ligados por transições suaves:
//   1. A terra: antes de tudo só há as águas no escuro e a luz que paira sobre elas (Deus só como luz e coroa); a luz nasce, a terra
//      sobe do mar, fica verde, crescem as árvores, vêm as aves, os peixes e as gazelas. O tempo passa em estações sobre uma
//      amendoeira e uma aldeia cresce e vira ruína; só a coroa de luz permanece. Na noite, ela reina sozinha; na nova manhã, a
//      criação inteira (o leão com o cordeiro, as gazelas, os peixes do rio, as flores) se volta para a luz.
//   2. O mar: um pescador no barco em meio à tempestade; o grande rochedo aparece no relâmpago, um caminho de luz o leva ao
//      abrigo, a mão de luz acalma o mar e o coração descansa. Ao entardecer ele chega ao porto, onde a mulher e a filha o esperam.
//   3. A casa: à noite o pai abençoa a filha, que adormece; a luz vela pela janela; o céu gira, amanhece, ela acorda e abre as
//      janelas para o sol.
//   4. A cidade: a família passeia no terraço enquanto a câmera percorre a cidade no monte (pipas, varais, pombas, barcos), até o
//      pôr do sol no mar, quando as luzes se acendem e a coroa de luz brilha sobre as águas.
// Os instantes saem do texto da legenda; os trechos que os disparam ficam em `animacao.json`, na pasta da música
// (`gatilhos`), e não neste repositório público.
(function (G) {
  'use strict';
  const { clamp, lerp, smooth, mod, css, rgb, hash1, mulberry32, ease } = G.U;
  const R91 = G.Seres91, PN = G.SeresPN, S2 = G.SeresS2, I = G.SeresI, J = G.SeresJ, K = J.K, S23 = G.Seres23, AO = G.SeresAO, BS = G.SeresBS;
  const ml = R91.ml, aj = R91.aj, brilhoRadial = R91.brilhoRadial, brilho4 = R91.brilho4;
  const ALT = 1080, TAU = Math.PI * 2;
  const semNikud = (s) => s.normalize('NFD').replace(/[֑-ׇ]/g, '').replace(/[̀-ͯ]/g, '');
  const H = (hex) => rgb(hex);
  const BRANCO = H('#ffffff'), SOMBRA = H('#8f86b8');

  const PADRAO = {
    reinou: [10.97], criada: [17.43, 262.86, 288.71], tempo: [28.7], criacao: [35.62], reinavas: [42.17], nada: [47.35], encerrar: [55.09], perm: [61.4],
    rei: [66.18], gloria: [73.36], depois: [78.95], soele: [85.73, 275.38, 301.24], coro: [91.87, 104.64, 168.55, 182.0, 255.52, 268.44, 281.71, 294.37],
    reinasempre: [98.98, 175.73], universo: [112.22, 188.98], redentor: [130.17], rocha: [136.48], meudeus: [142.94], rochaaf: [149.8], maos: [156.02], descansa: [162.33],
    entrego: [202.54, 229.75], dormir: [208.68], corpo: [215.15], adonai: [220.17], adormecer: [236.37], pertencem: [242.67], contigo: [249.77], solo: [314.16, 321.02], naotemerei: [335.75],
  };

  // ---------------------------------------------------------------- céu por hora do dia
  const CEU = [
    [0, '#737cc4', '#8f96d6', '#b3a9dc'], [4.4, '#7f88cb', '#a9a3dc', '#d9bfdc'], [5.6, '#99a8e6', '#e6c3dc', '#ffd4b8'], [6.6, '#a8c6f0', '#f6d6dc', '#ffe2b8'],
    [8, '#aed9f5', '#d6efff', '#fff0d2'], [12, '#9fd3f3', '#cdeefe', '#eefaf6'], [15.5, '#acd2f2', '#e3eaf8', '#ffe8c9'],
    [17.4, '#b6c3ee', '#f7d2c4', '#ffd49e'], [18.3, '#aaa6e0', '#f2b8c4', '#ffc79b'], [19.4, '#8f91d1', '#c3a5d9', '#f4b9bb'],
    [20.6, '#7f88cb', '#9aa0dc', '#c0b4e3'], [24, '#737cc4', '#8f96d6', '#b3a9dc'],
  ].map(([h, a, b, c]) => [h, H(a), H(b), H(c)]);
  function ceuEm(h) {
    h = mod(h, 24);
    let i = 0; while (i < CEU.length - 2 && CEU[i + 1][0] <= h) i++;
    const A = CEU[i], Bk = CEU[i + 1], f = clamp((h - A[0]) / (Bk[0] - A[0])), k = f * f * (3 - 2 * f);
    return { top: ml(A[1], Bk[1], k), mid: ml(A[2], Bk[2], k), hor: ml(A[3], Bk[3], k) };
  }
  const noiteF = (h) => { h = mod(h, 24); return h < 12 ? 1 - smooth(4.6, 6.4, h) : smooth(18.6, 20.4, h); };
  const VAZIO = { top: H('#5b5893'), mid: H('#7770aa'), hor: H('#968abb') };
  const TEMPESTADE = { top: H('#858299'), mid: H('#a29fb8'), hor: H('#c9bfcc') };

  // curva suave que passa pelos pontos (Hermite monótona): câmera, hora e velocidades sem trancos nos pontos intermediários
  function curva(KN) {
    KN = KN.filter((k, i, a) => i === 0 || k[0] > a[i - 1][0] + 1e-6);
    const n = KN.length, xs = KN.map((k) => k[0]), ys = KN.map((k) => k[1]);
    if (n === 1) return () => ys[0];
    const d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
      if (h > 9) { const q = 3 / Math.sqrt(h); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
    }
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
    };
  }
  // integral de uma velocidade (tabela): deslocamentos que nunca voltam para trás
  function integral(vel, dur, passo) {
    const n = Math.ceil(dur / passo) + 3, tab = new Float64Array(n);
    for (let i = 1; i < n; i++) tab[i] = tab[i - 1] + vel((i - 1) * passo) * passo;
    return (t) => { const x = clamp(t / passo, 0, n - 1.001), i = Math.floor(x); return lerp(tab[i], tab[i + 1], x - i); };
  }

  // trajeto com velocidade constante e rampas curtas de partida/parada (0..1)
  function rampa(t0, t1, t, r = 0.7) {
    const T = t1 - t0, tau = t - t0; r = Math.min(r, T / 2); const v = 1 / (T - r);
    if (tau <= 0) return 0; if (tau >= T) return 1;
    if (tau < r) return v * tau * tau / (2 * r);
    if (tau < T - r) return v * (tau - r / 2);
    return 1 - v * (T - tau) * (T - tau) / (2 * r);
  }

  function criar(musica, parte, W) {
    const dur = parte.duracao;
    const gat = parte.gatilhos || {};
    const linhas = musica.linhas.filter((l) => l.parte === parte.indice)
      .map((l) => ({ a: l.ini - parte.inicio, txt: semNikud(l.texto + ' ' + (l.traducao || '')) }));
    const T = (nome, n) => {
      n = n || 0;
      if (gat[nome]) {
        const re = new RegExp(semNikud(gat[nome]), 'i');
        const r = linhas.filter((l) => re.test(l.txt)).map((l) => l.a);
        if (r[n] !== undefined) return r[n];
      }
      const p = PADRAO[nome];
      return p[Math.min(n, p.length - 1)];
    };
    const TT = (nome) => PADRAO[nome].map((_, i) => T(nome, i));
    const tReinou = T('reinou'), tCriada = TT('criada'), tTempo = T('tempo'), tCria = T('criacao'), tReinavas = T('reinavas'), tNada = T('nada'), tEnc = T('encerrar'), tPerm = T('perm');
    const tRei = T('rei'), tGloria = T('gloria'), tDepois = T('depois'), tSoEle = TT('soele'), tCoro = TT('coro'), tRS = TT('reinasempre'), tUniv = TT('universo');
    const tRedentor = T('redentor'), tRocha = T('rocha'), tMeuDeus = T('meudeus'), tRochaAf = T('rochaaf'), tMaos = T('maos'), tDescansa = T('descansa');
    const tEntrego = TT('entrego'), tDormir = T('dormir'), tCorpo = T('corpo'), tAdonai = T('adonai'), tAdorm = T('adormecer'), tPert = T('pertencem'), tContigo = T('contigo');
    const tSolo = TT('solo'), tLoIra = T('naotemerei');
    const win = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
    const pulso = (t0, sobe, desce, t) => win(t0 - 0.1, t0 + sobe, t0 + sobe + 0.5, t0 + sobe + desce, t);
    const pulsos = (arr, sobe, desce, t) => arr.reduce((m, t0) => Math.max(m, pulso(t0, sobe, desce, t)), 0);

    // os quatro ambientes e as transições entre eles
    const A2 = (t) => smooth(tUniv[0] + 9, tRedentor - 0.5, t);          // terra -> mar
    const A3 = (t) => smooth(tUniv[1] + 12, tEntrego[0] + 0.6, t);       // mar -> casa
    const A4 = (t) => smooth(tContigo + 2.2, tCoro[4], t);               // casa -> cidade

    function luzObj(S, cor, k) {
      const c = typeof cor === 'string' ? H(cor) : cor;
      k = k === undefined ? 1 : k;
      return ml(ml(c, S.ceu.mid, S.noite * 0.5 * k + S.storm * 0.35 * k), S.ceu.hor, 0.1 * k * (1 - S.noite));
    }
    const tintDe = (S, k) => (c) => luzObj(S, c, k);
    const tomDe = (S) => 1 - smooth(0.32, 0.62, Math.max(S.noite * 0.9, S.storm * 0.85));
    function ceuDe(S, hora, mist, a) {
      let c = ceuEm(hora);
      if (mist && a > 0) c = { top: ml(c.top, mist.top, a), mid: ml(c.mid, mist.mid, a), hor: ml(c.hor, mist.hor, a) };
      if (S.storm > 0) c = { top: ml(c.top, TEMPESTADE.top, 0.55 * S.storm), mid: ml(c.mid, TEMPESTADE.mid, 0.5 * S.storm), hor: ml(c.hor, TEMPESTADE.hor, 0.4 * S.storm) };
      return c;
    }

    // ---------------------------------------------------------------- céu (comum aos ambientes)
    function ceuFundo(ctx, S, hz) {
      const c = S.ceu, g = ctx.createLinearGradient(0, -100, 0, hz + 30);
      g.addColorStop(0, css(c.top)); g.addColorStop(0.55, css(c.mid)); g.addColorStop(1, css(c.hor));
      ctx.fillStyle = g; ctx.fillRect(-60, -300, S.W + 120, ALT + 600);
    }
    const rE = mulberry32(61);
    const ESTRELAS = Array.from({ length: Math.round(170 + W * 0.12) }, () => ({ u: rE(), v: Math.pow(rE(), 1.15), r: 0.7 + Math.pow(rE(), 3) * 2.3, w: 0.7 + rE() * 2.4, f: rE() * TAU }));
    function estrelas(ctx, S, hz, o) {
      o = o || {};
      const vis = S.noite * (1 - 0.85 * S.storm) * (o.a === undefined ? 1 : o.a);
      if (vis < 0.03) return;
      const rot = o.rot || 0, cx = o.cx || S.W * 0.5, cy = o.cy || hz;
      for (const e of ESTRELAS) {
        let x = e.u * S.W, y = e.v * hz * 0.98;
        if (rot) { const dx = x - cx, dy = y - cy, c = Math.cos(rot), s = Math.sin(rot); x = cx + dx * c - dy * s; y = cy + dx * s + dy * c; }
        if (y > hz - 4) continue;
        const tw = 0.55 + 0.45 * Math.sin(S.t * e.w + e.f);
        const a = Math.min(1, vis * tw * clamp((hz - y) / 200));
        if (a < 0.03) continue;
        ctx.fillStyle = css(K.luz, a);
        if (e.r > 2.1) brilho4(ctx, x, y, e.r * 3); else { ctx.beginPath(); ctx.arc(x, y, e.r, 0, TAU); ctx.fill(); }
      }
    }
    // sol e lua pela hora (espelho: o sol se põe à esquerda, sobre o mar da cidade)
    function corpoCeleste(ctx, S, hz, esp) {
      const h = mod(S.hora, 24), Wd = S.W, fx = (x) => (esp ? Wd - x : x);
      const aS = Math.PI * (h - 6) / 12, altS = Math.sin(aS);
      S.sol = { x: fx(Wd * (0.5 - Math.cos(aS) * 0.44)), y: hz - altS * 0.62 * hz, alt: altS };
      const vis = 1 - 0.85 * S.storm;
      if (altS > -0.2 && vis > 0.02) {
        const baixo = 1 - clamp(altS * 2.4), r = 46 * (1 + 0.25 * baixo), quente = ml(K.creme, H('#ffb98f'), baixo * 0.9);
        const f = clamp((altS + 0.2) / 0.3) * vis, rasa = lerp(0.55, 1, smooth(0.0, 0.35, altS));
        ctx.save(); ctx.translate(S.sol.x, S.sol.y); ctx.scale(1, rasa); ctx.translate(-S.sol.x, -S.sol.y);
        brilhoRadial(ctx, S.sol.x, S.sol.y, 600, quente, 0.36 * f);
        brilhoRadial(ctx, S.sol.x, S.sol.y, 240, K.creme, 0.42 * f);
        ctx.restore();
        const g = ctx.createRadialGradient(S.sol.x - r * 0.25, S.sol.y - r * 0.25, r * 0.1, S.sol.x, S.sol.y, r);
        g.addColorStop(0, css(K.luz, f)); g.addColorStop(0.7, css(K.creme, f)); g.addColorStop(1, css(quente, 0.9 * f));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S.sol.x, S.sol.y, r, 0, TAU); ctx.fill();
      }
      const aL = Math.PI * mod(h - 18.5, 24) / 12, altL = Math.sin(aL);
      S.lua = { x: fx(Wd * (0.5 - Math.cos(aL) * 0.42)), y: hz - altL * 0.58 * hz, alt: altL };
      if (altL > -0.1 && mod(h - 18.5, 24) < 12.4) {
        const v = S.noite * clamp((altL + 0.1) / 0.3) * vis * (1 - (S.vazio || 0)), r = 36;
        if (v > 0.02) {
          brilhoRadial(ctx, S.lua.x, S.lua.y, 200, H('#c9d0ff'), 0.42 * v);
          const g = ctx.createRadialGradient(S.lua.x - r * 0.3, S.lua.y - r * 0.3, r * 0.1, S.lua.x, S.lua.y, r);
          g.addColorStop(0, css(H('#fbfcff'), v)); g.addColorStop(0.7, css(H('#e8ebfa'), v)); g.addColorStop(1, css(H('#c9cee8'), v));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S.lua.x, S.lua.y, r, 0, TAU); ctx.fill();
          ctx.fillStyle = css(H('#a9b0d6'), 0.3 * v);
          for (const [dx, dy, rr] of [[-10, -6, 7], [9, 8, 5], [6, -12, 4]]) { ctx.beginPath(); ctx.arc(S.lua.x + dx, S.lua.y + dy, rr, 0, TAU); ctx.fill(); }
        }
      }
    }
    const rN = mulberry32(97);
    const NUVENS = Array.from({ length: Math.round(7 + W / 200) }, () => ({ x0: rN() * (W + 900), y: (0.04 + rN() * 0.5) * ALT, w: 150 + rN() * 260, h: 0.15 + rN() * 0.13, v: 3 + rN() * 6, a: 0.26 + rN() * 0.3, tom: rN() }));
    function nuvens(ctx, S, tn, yMax) {
      const per = S.W + 900;
      for (const n of NUVENS) {
        if (n.y > yMax) continue;
        const x = mod(n.x0 - tn * n.v, per) - 450;
        let col = ml(K.luz, S.ceu.mid, 0.25 + 0.4 * S.noite);
        col = ml(col, K.rosa, n.tom * 0.3 * (1 - S.noite));
        col = ml(col, H('#8f8aa8'), 0.6 * S.storm);
        const a = n.a * (1 - 0.4 * S.noite) * (1 + 1.2 * S.storm);
        ctx.save(); ctx.translate(x, n.y); ctx.scale(1, n.h * (1 + 0.5 * S.storm));
        const r = n.w * (1 + 0.6 * S.storm), g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, css(col, Math.min(0.9, a))); g.addColorStop(0.5, css(col, Math.min(0.9, a) * 0.55)); g.addColorStop(1, css(col, 0));
        ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }
    }
    // brilho de núcleo rápido (noite) para não virar bola chapada
    function brilhoNoite(ctx, x, y, r, cor, a) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, css(H('#fffdf2'), a)); g.addColorStop(0.1, css(cor, a * 0.5)); g.addColorStop(0.32, css(cor, a * 0.14)); g.addColorStop(1, css(cor, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    // feixe do céu em fatias (sem borda dura)
    function feixe(ctx, x0, y0, x1, y1, w0, w1, a) {
      if (a < 0.01) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const n = 36;
      for (let i = 0; i < n; i++) {
        const u = i / n, v = (i + 1) / n, f = 1 - smooth(0.75, 1, u);
        const xa = lerp(x0, x1, u), ya = lerp(y0, y1, u), xb = lerp(x0, x1, v), yb = lerp(y0, y1, v), wa = lerp(w0, w1, u), wb = lerp(w0, w1, v);
        const g = ctx.createLinearGradient(xa - wa, 0, xa + wa, 0);
        g.addColorStop(0, css(K.luzOuro, 0)); g.addColorStop(0.5, css(K.luz, a * f * smooth(0, 0.08, u))); g.addColorStop(1, css(K.luzOuro, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(xa - wa, ya); ctx.lineTo(xa + wa, ya); ctx.lineTo(xb + wb, yb + 1); ctx.lineTo(xb - wb, yb + 1); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // a coroa de luz: Deus só como luz e coroa
    function coroaLuz(ctx, S, x, y, s, a, o) {
      if (a < 0.01) return;
      o = o || {};
      const rs = o.raios === undefined ? 1 : o.raios, b = 1 + 0.05 * Math.sin(S.t * 1.4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (S.noite > 0.5) brilhoNoite(ctx, x, y - 26 * s, 420 * s, K.luzOuro, 0.5 * a); else brilhoRadial(ctx, x, y - 26 * s, 420 * s, K.luzOuro, 0.34 * a);
      brilhoRadial(ctx, x, y - 26 * s, 150 * s * b, K.luz, 0.36 * a);
      if (rs > 0.01) {
        for (let i = 0; i < 16; i++) {
          const an = S.t * 0.07 + i * TAU / 16, L = (170 + 90 * (i % 2)) * s * rs * (1 + 0.06 * Math.sin(S.t * 0.9 + i)), r0 = 60 * s;
          const gx = ctx.createLinearGradient(x + Math.cos(an) * r0, y - 26 * s + Math.sin(an) * r0, x + Math.cos(an) * L, y - 26 * s + Math.sin(an) * L);
          gx.addColorStop(0, css(K.luz, 0.26 * a * rs)); gx.addColorStop(1, css(K.luzOuro, 0));
          ctx.strokeStyle = gx; ctx.lineWidth = (i % 2 ? 6 : 12) * s; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y - 26 * s + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an) * L, y - 26 * s + Math.sin(an) * L); ctx.stroke();
        }
      }
      ctx.restore();
      S2.coroa(ctx, x, y + 3 * Math.sin(S.t * 1.1), 1.3 * s, { alfa: a * (o.coroa === undefined ? 1 : o.coroa), brilho: 0.25 });
    }
    function raiosSol(ctx, S, a) {
      if (a < 0.01 || !S.sol || S.sol.alt < -0.05) return;
      a *= (1 - S.storm) * (1 - S.noite);
      if (a < 0.01) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const an = S.t * 0.05 + i * TAU / 14 + 0.2, L = 900 + 300 * (i % 2), w = i % 2 ? 22 : 46;
        const x1 = S.sol.x + Math.cos(an) * L, y1 = S.sol.y + Math.sin(an) * L;
        const g = ctx.createLinearGradient(S.sol.x, S.sol.y, x1, y1); g.addColorStop(0, css(K.luz, 0.12 * a)); g.addColorStop(1, css(K.luzOuro, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(S.sol.x, S.sol.y);
        ctx.lineTo(x1 - Math.sin(an) * w, y1 + Math.cos(an) * w); ctx.lineTo(x1 + Math.sin(an) * w, y1 - Math.cos(an) * w); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    function clarao(ctx, S, a, cor) {
      if (a < 0.005) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = css(cor || K.luzOuro, a); ctx.fillRect(-60, -60, S.W + 120, ALT + 120); ctx.restore();
    }
    function graduar(ctx, S, cor, a) {                                                    // gradação de cor por multiplicação (noite/entardecer)
      if (a < 0.005) return;
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = css(ml(BRANCO, cor, a)); ctx.fillRect(-60, -60, S.W + 120, ALT + 120); ctx.restore();
    }
    function vinheta(ctx, S, a) {
      const g = ctx.createRadialGradient(S.W / 2, ALT * 0.55, ALT * 0.45, S.W / 2, ALT * 0.55, ALT * 1.15);
      g.addColorStop(0, css(SOMBRA, 0)); g.addColorStop(1, css(SOMBRA, a));
      ctx.fillStyle = g; ctx.fillRect(0, 0, S.W, ALT);
    }
    function pomba(ctx, S, x, y, s, fase, rot, dir) {
      G.Personagens.pomba(ctx, S, x, y, s, { fase: S.t * 9 + fase, bate: Math.sin(S.t * 9 + fase), rot: rot || 0, dir: dir || 1 });
    }
    function bando(ctx, S, t0, d, n, y0, sobe, dir, s) {
      for (let j = 0; j < n; j++) {
        const u = (S.tl - t0 - j * 0.4) / d;
        if (u < 0 || u > 1) continue;
        const x = dir > 0 ? -150 + (S.W + 300) * u : S.W + 150 - (S.W + 300) * u;
        pomba(ctx, S, x, y0 + 90 * hash1(j * 3.3 + t0) + 24 * Math.sin(S.t * 1.6 + j * 2) - sobe * u, (s || 0.5) + 0.1 * hash1(j + 5), j * 2, -0.08 * dir, dir);
      }
    }
    function petalas(ctx, S, tp, d, n) {
      const v = (S.tl - tp) / d;
      if (v < 0 || v > 1) return;
      const cores = [K.rosa, K.luzOuro, K.lilas, K.luz];
      for (let j = 0; j < n; j++) {
        const w = clamp(v * 1.25 - hash1(j * 2.3) * 0.25), x = hash1(j * 7.7 + tp) * S.W + Math.sin(w * 5 + j) * 30, y = -40 + w * (ALT + 60);
        ctx.fillStyle = css(cores[j % 4], Math.sin(Math.PI * w) * 0.9); ctx.beginPath(); ctx.ellipse(x, y, 6, 3.4, S.t * 2 + j, 0, TAU); ctx.fill();
      }
    }
    function chuva(ctx, S, a, inc) {
      if (a < 0.02) return;
      ctx.save(); ctx.strokeStyle = css(H('#e8e6f6'), 0.42 * a); ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 240; i++) {
        const x = mod(hash1(i * 1.7) * (S.W + 300) + S.t * 260 * inc, S.W + 300) - 150, y = mod(hash1(i * 3.1) * ALT + S.t * 1300, ALT + 60) - 30;
        ctx.moveTo(x, y); ctx.lineTo(x - 16 * inc, y + 42);
      }
      ctx.stroke(); ctx.restore();
    }
    function vagalumes(ctx, S, a, x0, x1, y0, y1) {
      if (a < 0.02) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const x = lerp(x0, x1, hash1(i * 4.1)) + 30 * Math.sin(S.t * 0.5 + i), y = lerp(y0, y1, hash1(i * 6.3)) + 16 * Math.sin(S.t * 0.7 + i * 2);
        const b = a * (0.4 + 0.6 * Math.max(0, Math.sin(S.t * 1.9 + i * 1.7)));
        brilhoRadial(ctx, x, y, 12, K.luzOuro, 0.7 * b); ctx.fillStyle = css(K.luz, b); ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- o mar (bandas de ondas da linha do horizonte até embaixo)
    // u: 0 no horizonte, 1 embaixo. amp: 0 calmo .. 1 tempestade. cam: deslocamento do mar (rolagem)
    function ondaBase(hz, u) { return hz + (ALT + 40 - hz) * Math.pow(u, 1.5); }
    function ondaY(S, hz, u, x, amp, cam) {
      const yb = ondaBase(hz, u), A = (1.5 + 14 * u) * (1 + 6.5 * amp), par = 0.15 + 0.85 * u, X = x + cam * par;
      const L = 140 + 560 * u, f = S.fOnda === undefined ? S.t * (1.1 + 0.5 * amp) : S.fOnda;   // fase integrada: nunca tempo × velocidade variável
      return yb - A * (0.62 * Math.sin(X * TAU / L - f + u * 9) + 0.28 * Math.sin(X * TAU / (L * 0.47) + f * 1.3 + u * 4) + 0.1 * Math.sin(X * TAU / (L * 0.23) - f * 2 + u));
    }
    function mar(ctx, S, hz, o) {
      const amp = o.amp || 0, cam = o.cam || 0, Wd = S.W;
      const agua = luzObj(S, ml(H('#a8d8e8'), S.ceu.hor, 0.28)), fundo = luzObj(S, ml(H('#78afcf'), S.ceu.mid, 0.25));
      if (o.fundo !== false) {
        const g = ctx.createLinearGradient(0, hz, 0, ALT);
        g.addColorStop(0, css(ml(agua, S.ceu.hor, 0.45))); g.addColorStop(0.3, css(agua)); g.addColorStop(1, css(fundo));
        ctx.fillStyle = g; ctx.fillRect(-40, hz, Wd + 80, ALT - hz + 40);
      }
      const nb = o.bandas || 16, desenhaAte = o.ate === undefined ? 2 : o.ate, de = o.de === undefined ? -1 : o.de;
      for (let j = 0; j <= nb; j++) {
        const u = j / nb;
        if (u <= de || u > desenhaAte) continue;
        const yb = ondaBase(hz, u);
        const corB = ml(ml(agua, fundo, u), BRANCO, 0.06 + 0.1 * amp), corS = aj(ml(agua, fundo, Math.min(1, u + 0.2)), -0.03 - 0.04 * amp);
        ctx.beginPath(); ctx.moveTo(-40, ALT + 40);
        const pts = [];
        for (let x = -40; x <= Wd + 40; x += 12) { const y = ondaY(S, hz, u, x, amp, cam); pts.push([x, y]); ctx.lineTo(x, y); }
        ctx.lineTo(Wd + 40, ALT + 40); ctx.closePath();
        const gb = ctx.createLinearGradient(0, yb - 30 * (1 + amp * 3), 0, yb + 60 + 80 * u);
        gb.addColorStop(0, css(corB)); gb.addColorStop(1, css(corS));
        ctx.fillStyle = gb; ctx.fill();
        // linha de luz ao longo da crista e espuma nos picos (na tempestade)
        ctx.strokeStyle = css(ml(BRANCO, S.ceu.hor, 0.2), (0.16 + 0.2 * amp) * (0.3 + 0.7 * u)); ctx.lineWidth = 1 + 2.2 * u;
        ctx.beginPath();
        for (let i = 1; i < pts.length - 1; i++) {
          const [x, y] = pts[i], d = pts[i + 1][1] - pts[i - 1][1];
          if (d > 0.2 && hash1(i * 1.3 + j * 7.1) > 0.25) { ctx.moveTo(x - 10, y + 1); ctx.quadraticCurveTo(x, y - 1, x + 10, y + 1 + d * 0.3); }
        }
        ctx.stroke();
        if (amp > 0.3 && j % 2 === 0) {                                                  // espuma só nos picos altos: meia-lua clara
          const A = (1.5 + 14 * u) * (1 + 6.5 * amp);
          ctx.fillStyle = css(ml(BRANCO, S.ceu.hor, 0.15), Math.min(0.7, (amp - 0.3) * 1.2) * (0.3 + 0.7 * u));
          for (let i = 2; i < pts.length - 2; i++) {
            const [x, y] = pts[i];
            if (!(y < pts[i - 1][1] && y <= pts[i + 1][1]) || y > yb - 0.55 * A) continue;
            const r = 8 + 26 * u * amp;
            ctx.beginPath(); ctx.moveTo(x - r * 1.8, y + r * 0.35); ctx.quadraticCurveTo(x - r * 0.4, y - r * 0.5, x + r * 0.9, y + r * 0.1); ctx.quadraticCurveTo(x - r * 0.2, y + r * 0.05, x - r * 1.8, y + r * 0.35); ctx.fill();
          }
        }
      }
    }
    // reflexo de uma luz na água: coluna de traços que tremem
    function reflexo(ctx, S, hz, x, a, cor, larg, cam) {
      if (a < 0.02) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const n = 46;
      for (let i = 0; i < n; i++) {
        const u = i / n, y = hz + 4 + (ALT - hz) * Math.pow(u, 1.25), w = (larg || 30) * (0.5 + 3.5 * u) * (0.6 + 0.4 * Math.sin(S.t * 1.8 + i * 2.1));
        const dx = Math.sin(S.t * 1.3 + i * 1.7 + (cam || 0) * 0.01) * w * 0.35;
        const al = a * (1 - 0.55 * u) * (0.45 + 0.55 * Math.abs(Math.sin(S.t * 2.2 + i * 1.9)));
        ctx.fillStyle = css(cor, al); ctx.beginPath(); ctx.ellipse(x + dx, y, w, 1.6 + 3 * u, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // ================================================================ 1. A TERRA
    const HZ1 = 700, X_COSTA = 2000, X_ARV = 3050, X_RIO = 3450, X_LEAO = 4900, X_GAZ = 5480;
    const cam1 = curva([[0, 0], [tCria, 0], [tEnc, 1500], [tGloria, 2250], [tDepois + 3, 2450], [tCoro[0], 2620], [tUniv[0], 4280], [tRedentor + 1, 4780]]);
    const hora1 = curva([[0, 4.0], [tCria, 4.4], [tCria + 3, 6.0], [tReinavas, 6.6], [tNada, 7.4], [tEnc, 8.4], [tGloria, 17.4], [tDepois, 18.4], [tSoEle[0], 20.4], [tCoro[0] + 1, 21.2], [tCoro[0] + 4.5, 29.4], [tRS[0], 31], [tUniv[0], 33.5], [tRedentor + 1, 36]]);
    const tn1 = integral((t) => 1 + 7 * win(tEnc, tEnc + 2, tGloria - 2, tGloria, t) + 3 * smooth(tUniv[0] + 4, tRedentor, t), dur, 1 / 30);
    const vazioEm = (t) => 1 - smooth(tCria, tCria + 3, t);
    const sobeLonge = (t) => ease.outCubic(smooth(tCria + 0.5, tCria + 6.5, t)), sobeMeio = (t) => ease.outCubic(smooth(tCria + 2, tReinavas + 1, t)), sobeChao = (t) => ease.outCubic(smooth(tCria + 3.5, tReinavas + 3, t));
    const verdeX = (t) => lerp(X_COSTA - 600, 7200, smooth(tReinavas - 1, tNada + 5, t));     // a frente do verde avança pela terra
    const estacao = (t) => (t < tEnc ? 1 : 1 + 3 * smooth(tEnc, tGloria, t));                    // 1 verão, 2 outono, 3 inverno, 4 primavera
    const tilt1 = () => 0;
    const storm1 = (t) => 0.85 * smooth(tUniv[0] + 6, tRedentor, t);
    const novaCria = (t) => smooth(tCoro[0] + 0.5, tCoro[0] + 6, t);                             // a nova manhã (flores sobre as ruínas, rio)
    const posCoroa1 = (t) => {
      const kDia = smooth(tCria + 1, tCria + 8, t), kNoite = smooth(tDepois + 3, tSoEle[0] + 2, t) * (1 - smooth(tCoro[0] + 2, tCoro[0] + 9, t));
      return {
        x: lerp(lerp(960, 1700, kDia), 960, kNoite), y: lerp(lerp(650, 652, kDia), 770, kNoite), s: lerp(lerp(1.05, 0.85, kDia), 1.3, kNoite),
        raios: Math.max(0.35 + 0.65 * kNoite, pulsos([tPerm, tRei, tGloria, tSoEle[0], tCoro[0], tRS[0], tCoro[1]], 1, 5, t)),
      };
    };

    function yLonge(X) { const w0 = Math.sin(X * TAU / 900 + 0.9), w1 = Math.sin(X * TAU / 420 + 2.4); return 676 - (95 * (1.12 - 1.5 * Math.abs(w0)) + 34 * w1) - 40; }
    function yMeio(X) {
      let y = 668 - 30 * Math.sin(X * 0.0021 + 1) - 14 * Math.sin(X * 0.0057 + 2) - 18 * smooth(1450, 1650, X) * (1 - smooth(2200, 2400, X));
      return y + (1 - smooth(800, 1250, X)) * 90;
    }
    function yChao(X) {
      let y = 872 + 10 * Math.sin(X * 0.004) + 6 * Math.sin(X * 0.013 + 1);
      if (X < X_COSTA) { const k = (X_COSTA - X) / 300; y += k * k * 260; }
      return y;
    }
    const CASAS = [[1540, 92, 86, 0], [1640, 120, 104, 1], [1760, 100, 90, 0], [1880, 130, 112, 0], [2000, 96, 84, 1], [2110, 118, 98, 0], [1700, 80, 70, 0], [1945, 84, 74, 0]]
      .map(([x, w, h, cup], i) => ({ x, w, h, cup, tb: tEnc + 0.8 + i * 1.5, tr: tGloria + 3 + i * 0.6, fundo: i >= 6 }));
    const FLORES1 = Array.from({ length: 70 }, (_, i) => ({ X: X_COSTA + 60 + hash1(i * 3.7) * 5200, dy: 8 + hash1(i * 5.1) * 60, s: 0.9 + hash1(i * 7.3) * 0.7, c: [K.rosa, H('#fbe3a8'), K.lilas, H('#f9d3c0'), H('#d9ecff')][i % 5], t0: tNada - 1 + hash1(i * 9.1) * 6 }));
    const ARV1 = [[X_COSTA + 260, 'o', 1.0], [X_COSTA + 620, 'p', 0.9], [X_COSTA + 1500, 'c', 1.0], [X_COSTA + 1720, 'o', 0.8], [X_RIO + 300, 'p', 1.05], [X_RIO + 1150, 'o', 1.0], [X_RIO + 1900, 'c', 0.95], [X_RIO + 2450, 'p', 1.0], [X_RIO + 2900, 'o', 0.9]]
      .map(([X, tipo, s], i) => ({ X, tipo, s, t0: tReinavas + 0.5 + hash1(i * 2.9) * 5 }));
    const ARVM = Array.from({ length: 16 }, (_, i) => ({ X: 1150 + i * 260 + hash1(i * 4.4) * 120, tipo: i % 3 === 0 ? 'c' : 'o', s: 0.36 + hash1(i) * 0.1, t0: tReinavas + hash1(i * 6.1) * 5 }));

    const faseTerra = integral((t) => 1.1 + 0.5 * (0.08 + 0.5 * storm1(t)), dur, 1 / 30);
    function mundoTerra(ctx, S) {
      const tl = S.tl, vz = vazioEm(tl), cam = cam1(tl), Wd = S.W, tilt = tilt1(tl);
      S.hora = hora1(tl); S.storm = storm1(tl); S.fOnda = faseTerra(tl);
      S.ceu = ceuDe(S, S.hora, VAZIO, vz); S.noite = Math.max(noiteF(S.hora), vz);
      const tint = tintDe(S, 1), tintL = tintDe(S, 0.6);
      const sx = (X, par) => X - cam * par;
      ctx.save(); ctx.translate(0, tilt);
      ceuFundo(ctx, S, HZ1);
      S.vazio = vz; estrelas(ctx, S, HZ1, { a: 1 - vz });
      corpoCeleste(ctx, S, HZ1);
      nuvens(ctx, S, tn1(tl), 520);
      // os anéis do tempo e a criação da luz
      const pc = posCoroa1(tl);
      const aneis = win(tTempo - 0.5, tTempo + 1.5, tCria + 1, tCria + 4, tl);
      if (aneis > 0.01) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 4; k++) { const u = mod((tl - tTempo) / 6 + k / 4, 1); ctx.strokeStyle = css(K.luzOuro, 0.3 * aneis * (1 - u)); ctx.lineWidth = 3 + 5 * (1 - u); ctx.beginPath(); ctx.arc(pc.x, pc.y - 30, 60 + u * 640, 0, TAU); ctx.stroke(); }
        ctx.restore();
      }
      // a presença: luz pairando sobre as águas (antes da criação) e depois a coroa de luz no céu
      raiosSol(ctx, S, 0.8 * win(tCria + 3, tReinavas + 1, tNada + 6, tEnc + 4, tl) + 0.7 * win(tCoro[0] + 6, tRS[0], tUniv[0] + 4, tUniv[0] + 9, tl));
      // o universo inteiro em volta da coroa
      const uni = win(tUniv[0] - 0.8, tUniv[0] + 2.5, tRedentor - 8, tRedentor - 3, tl);
      if (uni > 0.01) universo(ctx, S, pc.x - 640 * smooth(tUniv[0] - 1, tUniv[0] + 3, tl), pc.y - 130 - 0.5 * tilt, uni);
      // mar
      mar(ctx, S, HZ1, { amp: 0.08 + 0.5 * S.storm, cam: cam * 0.6, bandas: 14 });
      const xLuz = pc.x, aRef = 0.5 * vz + 0.12 * (1 - vz) * (1 - S.storm) * (0.4 + 0.6 * S.noite);
      reflexo(ctx, S, HZ1, xLuz, aRef, K.luzOuro, 26, 0);
      if (S.sol && S.sol.alt > -0.1) reflexo(ctx, S, HZ1, S.sol.x, 0.2 * (1 - S.noite) * (1 - S.storm), ml(K.creme, H('#ffc9a0'), 0.4), 30, 0);
      // névoa sobre as águas (o vazio)
      if (vz > 0.02) {
        for (let i = 0; i < 7; i++) {
          const x = mod(hash1(i * 2.2) * Wd + tl * (6 + 5 * hash1(i)), Wd + 800) - 400, y = HZ1 - 30 + i * 18;
          ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.12);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 520); g.addColorStop(0, css(H('#c9c0e6'), 0.28 * vz)); g.addColorStop(1, css(H('#c9c0e6'), 0));
          ctx.fillStyle = g; ctx.fillRect(-520, -520, 1040, 1040); ctx.restore();
        }
      }
      // ondulações que nascem debaixo da luz
      const onda = vz * smooth(tCriada[0] - 1, tCriada[0] + 1, tl);
      if (onda > 0.02) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 5; k++) { const u = mod((tl - tCriada[0]) / 7 + k / 5, 1); const r = 40 + u * 900; ctx.strokeStyle = css(K.luzOuro, 0.42 * onda * (1 - u)); ctx.lineWidth = 2 + 3 * (1 - u); ctx.beginPath(); ctx.ellipse(xLuz, HZ1 + 34 + u * 60, r, r * 0.07, 0, 0, TAU); ctx.stroke(); }
        ctx.restore();
      }
      // montanhas que sobem do mar (recortadas na linha do horizonte)
      const sL = sobeLonge(tl);
      if (sL > 0.005) {
        ctx.save(); ctx.beginPath(); ctx.rect(-50, -400, Wd + 100, HZ1 + 400 + 2); ctx.clip();
        const cor = tint(ml(ml(H('#d6cdee'), S.ceu.mid, 0.42), H('#cfe0d8'), 0.3 * smooth(tReinavas, tNada + 3, tl))), corB = tint(ml(H('#d6cdee'), S.ceu.mid, 0.62));
        const g = ctx.createLinearGradient(0, 520, 0, HZ1); g.addColorStop(0, css(cor)); g.addColorStop(1, css(corB));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-50, HZ1 + 4);
        for (let x = -50; x <= Wd + 50; x += 8) { const X = x + cam * 0.12; const taper = smooth(650, 1100, X); ctx.lineTo(x, lerp(HZ1 + 4, yLonge(X), taper) + (1 - sL) * 240); }
        ctx.lineTo(Wd + 50, HZ1 + 4); ctx.closePath(); ctx.fill();
        ctx.clip();
        for (let k = 0; k < 7; k++) {                                               // encostas: luz à esquerda, sombra à direita de cada pico
          const xp = (Math.floor(cam * 0.12 / 450) + k - 1) * 450 - 128.9 - cam * 0.12;
          const gs = ctx.createLinearGradient(xp - 220, 0, xp + 220, 0);
          gs.addColorStop(0, css(K.luz, 0.16)); gs.addColorStop(0.5, css(K.luz, 0)); gs.addColorStop(0.52, css(SOMBRA, 0.1)); gs.addColorStop(1, css(SOMBRA, 0));
          ctx.fillStyle = gs; ctx.fillRect(xp - 220, 400, 440, HZ1);
        }
        ctx.restore();
      }
      // colinas do meio (a aldeia) — a ilha de terra no horizonte
      const sM = sobeMeio(tl);
      if (sM > 0.005) {
        const verde = (X) => 1 - smooth(verdeX(tl) * 0.62 - 200, verdeX(tl) * 0.62 + 200, X);
        const est = estacao(tl), inverno = smooth(2.7, 3.05, est) * (1 - smooth(3.4, 3.8, est)), outono = smooth(1.5, 2.0, est) * (1 - smooth(2.7, 3.1, est));
        const corTerra = (X) => tint(ml(ml(ml(H('#e8d6bc'), H('#bfdcb0'), verde(X)), H('#ecd2a8'), 0.6 * outono), H('#eeeef6'), 0.75 * inverno));
        ctx.save(); ctx.beginPath(); ctx.rect(-50, -400, Wd + 100, HZ1 + 400 + 30); ctx.clip();
        const yOff = (1 - sM) * 240;
        ctx.beginPath(); ctx.moveTo(-50, HZ1 + 30);
        for (let x = -50; x <= Wd + 50; x += 8) { const X = x + cam * 0.4; ctx.lineTo(x, Math.min(HZ1 + 30, yMeio(X) + yOff)); }
        ctx.lineTo(Wd + 50, HZ1 + 30); ctx.closePath();
        const Xc = Wd / 2 + cam * 0.4, g = ctx.createLinearGradient(0, 600, 0, HZ1 + 30);
        g.addColorStop(0, css(corTerra(Xc))); g.addColorStop(1, css(ml(aj(corTerra(Xc), -0.06), S.ceu.mid, 0.2)));
        ctx.fillStyle = g; ctx.fill();
        // luz pela esquerda, sombra pela direita
        const gl = ctx.createLinearGradient(0, 0, Wd, 0); gl.addColorStop(0, css(K.luz, 0.14 * (1 - S.noite))); gl.addColorStop(1, css(SOMBRA, 0.12));
        ctx.fillStyle = gl; ctx.fill();
        ctx.restore();
        // espuma na praia da ilha
        ctx.strokeStyle = css(ml(BRANCO, S.ceu.hor, 0.3), 0.5 * sM); ctx.lineWidth = 2; ctx.beginPath();
        for (let x = -50; x <= Wd + 50; x += 10) { const X = x + cam * 0.4, y = yMeio(X) + yOff; if (y < HZ1 + 30 && y > HZ1 + 2) { ctx.moveTo(x, y + 2); ctx.lineTo(x + 10, y + 2 + Math.sin(tl * 2 + X) * 1.5); } }
        ctx.stroke();
        // árvores pequenas, ovelhas, a aldeia e os aldeões
        for (const a of ARVM) {
          const x = sx(a.X, 0.4); if (x < -80 || x > Wd + 80) continue;
          const cr = ease.outCubic(smooth(a.t0, a.t0 + 3, tl)) * sM, y = yMeio(a.X) + yOff + 6;
          if (cr < 0.02 || y > HZ1 + 28) continue;
          ctx.save(); ctx.translate(x, y); ctx.scale(cr, cr); ctx.translate(-x, -y);
          if (a.tipo === 'c') PN.cipreste(ctx, x, y, a.s * 1.3); else PN.oliveira(ctx, x, y, a.s * 1.3, { t: S.t, cor: tint(K.oliva), claro: tint(K.olivaClara || H('#dbe8d4')) });
          ctx.restore();
        }
        const ovA = win(tNada + 2, tNada + 4, tGloria - 2, tGloria + 1, tl);
        for (let i = 0; i < 5; i++) {
          const X = 1290 + i * 46 + 8 * Math.sin(tl * 0.2 + i), x = sx(X, 0.4);
          if (ovA > 0.01 && x > -40 && x < Wd + 40) S23.ovelha(ctx, x, yMeio(X) + yOff + 8, 0.42, { dir: i % 2 ? 1 : -1, bebe: 0.5 + 0.5 * Math.sin(tl * 0.6 + i), t: S.t, alfa: ovA });
        }
        const noitinha = smooth(17.6, 19, mod(S.hora, 24)) * (1 - smooth(4.5, 6, mod(S.hora, 24) < 12 ? mod(S.hora, 24) : 24));
        const cs = CASAS.slice().sort((a, b) => (a.fundo === b.fundo ? 0 : a.fundo ? -1 : 1));
        for (const c of cs) {
          const x = sx(c.x, 0.4); if (x < -120 || x > Wd + 120) continue;
          const cr = ease.outCubic(smooth(c.tb, c.tb + 2.2, tl)), ru = smooth(c.tr, c.tr + 6, tl);
          if (cr < 0.02) continue;
          const y = yMeio(c.x) + yOff + 10 - (c.fundo ? 18 : 0);
          AO.casinha(ctx, x, y, c.fundo ? 0.46 : 0.55, { w: c.w, h: c.h, cupula: c.cup, cresce: cr, ruina: ru, luz: Math.max(noitinha, 0.0) * (1 - ru), tint, cor: H(c.fundo ? '#efe2d6' : '#f6e8d8') });
          // flores que cobrem as ruínas na nova manhã
          const nf = novaCria(tl) * ru;
          if (nf > 0.02) for (let k = 0; k < 7; k++) AO.flor(ctx, x - c.w * 0.18 + k * c.w * 0.06, y - 2 - 8 * hash1(k + c.x), 0.6, nf * smooth(0, 0.6, nf - k * 0.05), [K.rosa, H('#fbe3a8'), K.lilas][k % 3], S.t, tint);
        }
        // aldeões que vão e vêm na aldeia (enquanto ela vive)
        const aldA = win(tEnc + 4, tEnc + 6, tGloria + 1, tGloria + 4, tl);
        if (aldA > 0.01) for (let i = 0; i < 4; i++) {
          const dirP = i % 2 ? 1 : -1, X = 1600 + 420 * hash1(i * 3.3) + dirP * 26 * (tl - tEnc), x = sx(X, 0.4);
          if (X < 1540 || X > 2120) continue;
          PN.pessoa(ctx, x, yMeio(X) + yOff + 12, 0.36, { tipo: 'x', cor: tint([H('#f4c8b0'), H('#c8d6f6'), H('#c9e6d4'), H('#f2c6e0')][i]), dir: dirP, andar: 1, fase: dirP * X / 5, t: S.t, alfa: aldA * win(1540, 1580, 2080, 2120, X) });
        }
      }
      const aPres = 0.55 + 0.45 * smooth(tReinou - 1, tReinou + 3, tl);
      coroaLuz(ctx, S, pc.x, pc.y, pc.s, aPres * (1 - 0.6 * S.storm), { raios: pc.raios, coroa: Math.max(smooth(tReinou - 0.5, tReinou + 4, tl), 1 - vz) });
      // o chão perto (sobe do mar)
      const sC = sobeChao(tl);
      if (sC > 0.005) chaoPerto(ctx, S, cam, sC, tint);
      if (sC > 0.5) primeiroPlano1(ctx, S, cam, tint, smooth(0.5, 1, sC));
      // fogos de luz: peixes no mar, aves, folhas, neve
      peixesMar(ctx, S, cam, tint);
      if (tl > tNada - 1 && tl < tNada + 12) bando(ctx, S, tNada, 11, 9, 470, 120, 1, 0.55);
      if (tl > tCoro[0] + 3 && tl < tCoro[0] + 16) bando(ctx, S, tCoro[0] + 3, 12, 11, 480, 80, -1, 0.55);
      if (tl > tUniv[0] && tl < tUniv[0] + 12) bando(ctx, S, tUniv[0], 10, 8, 520, 160, 1, 0.5);
      folhasNeve(ctx, S, cam, tint);
      petalas(ctx, S, tUniv[0] + 1, 10, 34);
      vagalumes(ctx, S, win(tSoEle[0] - 2, tSoEle[0] + 2, tCoro[0], tCoro[0] + 4, tl), 0, Wd, 720, 960);
      ctx.restore();
      // clarões: a criação da luz, a nova manhã; e a onda de luz sobre a terra
      clarao(ctx, S, 0.5 * pulso(tCria, 0.5, 3.2, tl));
      clarao(ctx, S, 0.32 * pulso(tCoro[0] + 0.8, 0.8, 3.5, tl));
      for (const t0 of [tCria + 0.4, tCoro[0] + 1, tUniv[0]]) {
        const u = (tl - t0) / 4.5;
        if (u > 0 && u < 1) {
          const r = lerp(140, 2400, ease.outCubic(u)); ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (const [lw, al] of [[34, 0.06], [16, 0.1], [5, 0.16]]) { ctx.strokeStyle = css(K.luzOuro, al * (1 - u)); ctx.lineWidth = lw * (1 - 0.5 * u); ctx.beginPath(); ctx.ellipse(pc.x, HZ1 + 80 + tilt, r, r * 0.1, 0, 0, TAU); ctx.stroke(); }
          ctx.restore();
        }
      }
      chuva(ctx, S, smooth(tRedentor - 5, tRedentor, tl), 1);
      return tomDe(S);
    }

    // o chão perto: praia, campo verde, a amendoeira das estações, as gazelas, o rio da nova manhã e os animais em paz
    function chaoPerto(ctx, S, cam, sC, tint) {
      const tl = S.tl, Wd = S.W, yOff = (1 - sC) * 320, sx = (X) => X - cam;
      const vx = verdeX(tl), est = estacao(tl);
      const inverno = smooth(2.7, 3.05, est) * (1 - smooth(3.4, 3.8, est)), outono = smooth(1.5, 2.0, est) * (1 - smooth(2.7, 3.1, est));
      const verdeEm = (X) => 1 - smooth(vx - 260, vx + 260, X);
      const corTopo = (X) => tint(ml(ml(ml(H('#efdcbf'), H('#c6e2b2'), verdeEm(X)), H('#ecd3a6'), 0.55 * outono), H('#f2f1f8'), 0.8 * inverno));
      const corPe = (X) => tint(ml(ml(H('#dfcbb0'), H('#a9cfa4'), verdeEm(X)), H('#dcdbe9'), 0.6 * inverno));
      const x0 = Math.max(-40, sx(X_COSTA - 320)), x1 = Wd + 40;
      if (x0 >= x1) return;
      // espuma onde a terra encontra o mar
      ctx.beginPath(); ctx.moveTo(x0, ALT + 40);
      for (let x = x0; x <= x1; x += 8) ctx.lineTo(x, yChao(x + cam) + yOff);
      ctx.lineTo(x1, ALT + 40); ctx.closePath();
      const Xm = clamp(Wd / 2 + cam, X_COSTA, 99999);
      const g = ctx.createLinearGradient(0, 880, 0, ALT);
      g.addColorStop(0, css(corTopo(Xm))); g.addColorStop(0.5, css(ml(corTopo(Xm), corPe(Xm), 0.5))); g.addColorStop(1, css(aj(corPe(Xm), -0.03)));
      ctx.fillStyle = g; ctx.fill();
      // mancha de verde que avança (para a frente do verde aparecer sobre a areia)
      if (vx > X_COSTA - 600 && vx < 7200) {
        const xf = sx(vx);
        if (xf > x0 - 300 && xf < x1 + 300) {
          ctx.save(); ctx.clip();
          const gv = ctx.createLinearGradient(xf - 300, 0, xf + 300, 0);
          gv.addColorStop(0, css(corTopo(vx - 400), 0.9)); gv.addColorStop(1, css(corTopo(vx - 400), 0));
          ctx.fillStyle = gv; ctx.fillRect(Math.max(x0, xf - 1200), 860, Math.min(1500, xf + 300 - Math.max(x0, xf - 1200)), ALT);
          ctx.restore();
        }
      }
      ctx.strokeStyle = css(ml(BRANCO, S.ceu.hor, 0.2), 0.7 * sC); ctx.lineWidth = 3; ctx.beginPath();
      for (let X = X_COSTA - 320; X < X_COSTA + 40; X += 10) { const x = sx(X); if (x < -20 || x > Wd + 20) continue; const y = yChao(X) + yOff; if (y < ALT) { ctx.moveTo(x - 8, y + 3 + Math.sin(tl * 2.4 + X * 0.05) * 2); ctx.lineTo(x + 8, y + 3); } }
      ctx.stroke();
      // tufos de capim e pedrinhas
      ctx.strokeStyle = css(tint(ml(H('#b8d4b0'), H('#d8c9a6'), outono)), 0.8); ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 90; i++) {
        const X = X_COSTA + 30 + i * 70 + hash1(i * 1.9) * 40, x = sx(X);
        if (x < -20 || x > Wd + 20 || verdeEm(X) < 0.3) continue;
        const y = yChao(X) + yOff + 10 + hash1(i * 2.7) * 60;
        if (X > X_RIO && y > 950) continue;
        for (let k = -1; k <= 1; k++) { ctx.moveTo(x + k * 4, y); ctx.lineTo(x + k * 7 + Math.sin(S.t * 1.5 + i) * 2, y - 12 - 5 * hash1(i + k)); }
      }
      ctx.stroke();
      // árvores do campo (crescem)
      for (const a of ARV1) {
        const x = sx(a.X); if (x < -200 || x > Wd + 200) continue;
        const cr = ease.outCubic(smooth(a.t0, a.t0 + 3.5, tl)) * sC; if (cr < 0.02) continue;
        const y = yChao(a.X) + yOff + 6;
        ctx.save(); ctx.translate(x, y); ctx.scale(cr, cr); ctx.translate(-x, -y);
        if (a.tipo === 'c') PN.cipreste(ctx, x, y, a.s); else if (a.tipo === 'p') PN.palmeira(ctx, x, y, a.s, { t: S.t }); else PN.oliveira(ctx, x, y, a.s, { t: S.t, cor: tint(K.oliva), claro: tint(H('#dbe8d4')) });
        ctx.restore();
      }
      // a amendoeira das estações
      { const x = sx(X_ARV); if (x > -400 && x < Wd + 400) AO.arvoreEstacoes(ctx, x, yChao(X_ARV) + yOff + 8, 0.95, { est, t: S.t, tint, cresce: ease.outCubic(smooth(tReinavas + 1, tNada + 2, tl)) * sC }); }
      // flores
      for (const f of FLORES1) {
        const x = sx(f.X); if (x < -20 || x > Wd + 20) continue;
        const y = yChao(f.X) + yOff + f.dy;
        if (f.X > X_RIO && y > 950) continue;
        const ab = smooth(f.t0, f.t0 + 2, tl) * verdeEm(f.X) * (1 - 0.85 * inverno) * (1 - 0.5 * outono);
        AO.flor(ctx, x, y, f.s, ab, f.c, S.t, tint);
      }
      // gazelas que chegam no sexto dia
      const gzA = win(tNada + 1, tNada + 3, tGloria - 3, tGloria, tl);
      if (gzA > 0.01) for (let i = 0; i < 3; i++) {
        const X = 2700 + i * 170 - 34 * Math.max(0, tl - tNada - 1), x = sx(X);
        if (x < -120 || x > Wd + 120) continue;
        const parada = smooth(tEnc + 2, tEnc + 4, tl);
        AO.gazela(ctx, x, yChao(X) + yOff + 26 + i * 10, 0.8 - i * 0.05, { dir: -1, andar: 1 - parada, cabeca: parada * (0.5 + 0.5 * Math.sin(tl * 0.5 + i)), fase: -X / 24, t: S.t, alfa: gzA, tint });
      }
      // o rio (aparece na nova manhã)
      const rio = novaCria(tl);
      if (rio > 0.01) rioPaz(ctx, S, cam, rio, tint);
    }

    function rioPaz(ctx, S, cam, rio, tint) {
      const tl = S.tl, Wd = S.W, sx = (X) => X - cam, xa = Math.max(-40, sx(X_RIO)), xb = Wd + 40;
      if (xa >= xb) return;
      ctx.save(); ctx.globalAlpha *= rio;
      const y0 = 966, y1 = 1014;
      const ag = luzObj(S, ml(S.ceu.hor, H('#b4e0ea'), 0.5)), agE = luzObj(S, ml(S.ceu.mid, H('#93c8dc'), 0.5));
      const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, css(ag)); g.addColorStop(1, css(agE));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(xa, y0 + 10);
      for (let x = xa; x <= xb; x += 12) ctx.lineTo(x, y0 + 4 * Math.sin((x + cam) * 0.01));
      for (let x = xb; x >= xa; x -= 12) ctx.lineTo(x, y1 + 5 * Math.sin((x + cam) * 0.008 + 1));
      ctx.closePath(); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = css(K.luz, 0.45); ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) { const x = mod(hash1(i * 2.1) * (Wd + 200) - S.t * 22 - cam * 0.2, Wd + 200) - 100; if (x < xa) continue; const y = lerp(y0 + 8, y1 - 6, hash1(i * 5.3)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18 + 14 * hash1(i), y); ctx.stroke(); }
      ctx.restore();
      // margem de cá: capim e flores grandes (primeiro plano)
      ctx.fillStyle = css(tint(H('#c7e2bd'))); ctx.beginPath(); ctx.moveTo(xa, ALT + 10);
      for (let x = xa; x <= xb; x += 12) ctx.lineTo(x, y1 + 2 + 5 * Math.sin((x + cam) * 0.008 + 1));
      ctx.lineTo(xb, ALT + 10); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 40; i++) {
        const X = X_RIO + 40 + i * 120 + hash1(i * 8.1) * 60, x = sx(X * 1) * 1; if (x < xa || x > xb) continue;
        AO.flor(ctx, x, 1060 - 20 * hash1(i * 3.9), 1.5, smooth(tCoro[0] + 1 + hash1(i) * 4, tCoro[0] + 3 + hash1(i) * 4, tl), [K.rosa, H('#fbe3a8'), K.lilas, H('#d9ecff')][i % 4], S.t, tint);
      }
      // o leão deitado com o cordeiro, gazelas bebendo
      const xL = sx(X_LEAO);
      if (xL > -200 && xL < Wd + 200) {
        const ol = pulsos([tRS[0], tUniv[0] + 1], 1, 6, tl);
        R91.leao(ctx, xL, 958, 0.66, { dir: 1, abaixa: 1, t: S.t });
        S23.ovelha(ctx, xL + 120, 962, 0.62, { dir: -1, deita: 1, olha: ol, t: S.t, brilho: 0.25 * ol });
      }
      for (let i = 0; i < 2; i++) {
        const X = X_GAZ + i * 150, x = sx(X); if (x < -150 || x > Wd + 150) continue;
        const ol = pulsos([tCoro[1] + 0.5, tUniv[0] + 0.5], 1, 6, tl);
        AO.gazela(ctx, x, 962 - i * 6, 0.72, { dir: i ? -1 : 1, cabeca: (1 - ol) * (0.75 + 0.25 * Math.sin(tl * 0.7 + i)), t: S.t, tint });
      }
      // peixes saltando no rio
      for (let i = 0; i < 6; i++) {
        const per = 3.4 + i * 0.37, u = mod(tl / per + hash1(i * 7.7), 1) * 1.8; if (u > 1) continue;
        const X = X_RIO + 500 + i * 420, x = sx(X) + u * 70; if (x < xa || x > xb) continue;
        const y = 990 - Math.sin(Math.PI * u) * 70;
        AO.peixe(ctx, x, y, 0.7, Math.atan2(-Math.cos(Math.PI * u) * 70 * Math.PI, 70) * 0.9, [H('#bcdff0'), H('#f6c9b0'), H('#d6c9f2')][i % 3], tint);
        if (u < 0.12 || u > 0.88) { ctx.strokeStyle = css(K.luz, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, 992, 14 + 30 * (u < 0.5 ? u : 1 - u), 4, 0, 0, TAU); ctx.stroke(); }
      }
      ctx.restore();
    }

    function primeiroPlano1(ctx, S, cam, tint, a) {
      const tl = S.tl, inv = smooth(2.7, 3.05, estacao(tl)) * (1 - smooth(3.4, 3.8, estacao(tl)));
      ctx.save(); ctx.globalAlpha *= a;
      for (let i = 0; i < 26; i++) {
        const X = X_COSTA + 120 + i * 260 + hash1(i * 3.1) * 90, x = X - cam * 1.35; if (x < -120 || x > S.W + 120) continue;
        const base = ALT + 20, h = 90 + 80 * hash1(i * 5.3), cor = tint(ml(ml(H('#9fcb9c'), H('#b8dcb0'), hash1(i)), H('#e6e6f2'), 0.6 * inv));
        ctx.strokeStyle = css(cor); ctx.lineCap = 'round';
        for (let k = 0; k < 7; k++) {
          const dx = (k - 3) * 9, sw = Math.sin(S.t * 1.2 + i + k * 0.5) * 8; ctx.lineWidth = 5 - Math.abs(k - 3) * 0.6;
          ctx.beginPath(); ctx.moveTo(x + dx, base); ctx.quadraticCurveTo(x + dx * 1.6, base - h * 0.6, x + dx * 2.4 + sw, base - h * (0.7 + 0.3 * hash1(i + k)));
          ctx.stroke();
        }
        if (i % 3 === 0) AO.flor(ctx, x + 20, base - h * 0.5, 2.2, smooth(tNada, tNada + 3, tl) * (1 - inv), [K.rosa, H('#fbe3a8'), K.lilas][i % 3], S.t, tint);
      }
      ctx.restore();
    }
    function peixesMar(ctx, S, cam, tint) {
      const tl = S.tl, a = win(tNada - 0.5, tNada + 1, tEnc + 3, tEnc + 6, tl);
      if (a < 0.02) return;
      const xMax = X_COSTA - 340 - cam;
      for (let i = 0; i < 7; i++) {
        const per = 2.6 + i * 0.41, u = mod(tl / per + hash1(i * 4.4), 1) * 1.7; if (u > 1) continue;
        const x = 120 + hash1(i * 9.3 + Math.floor(tl / per)) * 1500 + u * 60; if (x > xMax) continue;
        const yb = HZ1 + 70 + 230 * hash1(i * 2.2), s = 0.45 + 0.6 * (yb - HZ1) / 300, h = 90 * s;
        ctx.save(); ctx.globalAlpha *= a;
        AO.peixe(ctx, x, yb - Math.sin(Math.PI * u) * h, s, Math.atan2(-Math.cos(Math.PI * u) * h * Math.PI, 60) * 0.9, [H('#bcdff0'), H('#f6c9b0'), H('#d6c9f2'), H('#c9ecd9')][i % 4], tint);
        if (u < 0.1 || u > 0.9) { ctx.strokeStyle = css(K.luz, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, yb + 2, 10 + 30 * s, 3 + 2 * s, 0, 0, TAU); ctx.stroke(); }
        ctx.restore();
      }
    }
    function folhasNeve(ctx, S, cam, tint) {
      const tl = S.tl, est = estacao(tl);
      const fo = smooth(1.55, 1.8, est) * (1 - smooth(2.6, 2.9, est)), nv = smooth(2.65, 2.9, est) * (1 - smooth(3.35, 3.6, est));
      if (fo > 0.01) {
        const x0 = X_ARV - cam;
        for (let i = 0; i < 28; i++) {
          const u = mod(tl * 0.18 + hash1(i * 3.3), 1), x = x0 - 180 + hash1(i * 7.1) * 380 + Math.sin(u * 9 + i) * 40 + u * 120, y = 560 + u * 380;
          ctx.fillStyle = css(tint([H('#f2c9a0'), H('#f4b8a8'), H('#f6dca0')][i % 3]), fo * Math.sin(Math.PI * u)); ctx.beginPath(); ctx.ellipse(x, y, 7, 3.5, u * 12 + i, 0, TAU); ctx.fill();
        }
      }
      if (nv > 0.01) {
        ctx.fillStyle = css(K.luz, 0.85 * nv);
        for (let i = 0; i < 150; i++) {
          const x = mod(hash1(i * 1.3) * S.W + Math.sin(tl * 0.8 + i) * 20 - tl * 10, S.W), y = mod(hash1(i * 2.9) * ALT + tl * (40 + 30 * hash1(i)), ALT);
          ctx.beginPath(); ctx.arc(x, y, 1.5 + 2 * hash1(i * 5.5), 0, TAU); ctx.fill();
        }
      }
    }
    // o universo em volta da coroa: sol, lua, planetas e estrelas em roda, girando devagar
    function universo(ctx, S, cx, cy, a) {
      const PL = [['#ffe1a0', 26], ['#e8ebfa', 22], ['#f2b9c6', 13], ['#b9d6f6', 15], ['#c9ecd0', 11], ['#e3d0f6', 17], ['#ffd2b0', 12]];
      ctx.save();
      for (let i = 0; i < PL.length; i++) {
        const an = S.t * 0.12 + i * TAU / PL.length, rx = 330, ry = 120, x = cx + Math.cos(an) * rx, y = cy + Math.sin(an) * ry;
        const c = H(PL[i][0]), r = PL[i][1];
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; brilhoRadial(ctx, x, y, r * 4, c, 0.35 * a); ctx.restore();
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        g.addColorStop(0, css(K.luz, a)); g.addColorStop(1, css(c, a));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        if (i === 5) { ctx.strokeStyle = css(K.luz, 0.6 * a); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, r * 1.8, r * 0.5, -0.3, 0, TAU); ctx.stroke(); }
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 24; i++) { const an = -S.t * 0.08 + i * TAU / 24, x = cx + Math.cos(an) * 470, y = cy + Math.sin(an) * 180; ctx.fillStyle = css(K.luz, a * (0.5 + 0.5 * Math.sin(S.t * 2 + i))); brilho4(ctx, x, y, 7 + 4 * (i % 3)); }
      ctx.restore();
      ctx.restore();
    }

    // ================================================================ 2. O MAR
    const HZ2 = 690, UB = 0.6;                                                          // UB: a faixa do mar onde o barco flutua
    // o barco anda sempre no mesmo ritmo; só desacelera de leve junto à rocha e para devagar ao chegar ao porto
    const vel2 = (t) => 0.3 - 0.12 * win(tRochaAf - 4, tRochaAf + 1, tDescansa + 1, tCoro[2] + 4, t) - 0.3 * smooth(tRS[1] - 3, tRS[1] + 4.5, t);
    const rol2 = integral((t) => (t < tUniv[0] + 8 ? 0.3 : vel2(t)), dur, 1 / 30), V2 = 140;
    const R2 = (t) => rol2(t) * V2;
    const X_ROCHA = R2(tRochaAf) + 1290, X_PIER = R2(dur) + 1010;                         // a ponta do píer fica em x≈1010 quando o barco atraca
    const storm2 = (t) => 0.9 * win(tUniv[0] + 9, tRedentor - 1, tMaos - 1.6, tMaos + 0.4, t);
    const hora2 = curva([[tUniv[0] + 8, 14.6], [tRedentor, 15.4], [tMaos, 16.6], [tDescansa, 17.7], [tCoro[2], 18.3], [tRS[1], 18.9], [tUniv[1], 19.7], [tEntrego[0] + 2, 20.6]]);
    const zoom2 = curva([[tCoro[2], 1], [tRS[1] + 4, 1.06], [tUniv[1] - 1, 1.06], [tUniv[1] + 6, 1.0], [tUniv[1] + 9.5, 1.0], [tEntrego[0] + 0.6, 4.2]]);
    const RAIOS = [tRedentor + 1.6, tRocha, tRocha + 4.4, tMeuDeus - 2.2, tRochaAf - 3];
    const PAI_X0 = 800;
    const ampMar = (t) => 0.12 + 0.88 * storm2(t) * (1 - 0.6 * smooth(tRochaAf - 1, tRochaAf + 2, t) * (1 - smooth(tMaos, tMaos + 1, t)));
    const faseMar = integral((t) => 1.1 + 0.5 * ampMar(t), dur, 1 / 30);           // ondas e nuvens: posição = integral da velocidade
    const nuvMar = integral((t) => 1 + 2 * storm2(t), dur, 1 / 30);

    function mundoMar(ctx, S) {
      const tl = S.tl, Wd = S.W, rol = R2(tl);
      S.vazio = 0; S.hora = hora2(tl); S.storm = storm2(tl); S.ceu = ceuDe(S, S.hora); S.noite = noiteF(S.hora);
      const tint = tintDe(S, 1), amp = ampMar(tl); S.fOnda = faseMar(tl);
      const z = zoom2(tl), zx = 1598, zy = 660;
      ctx.save(); ctx.translate(zx, zy); ctx.scale(z, z); ctx.translate(-zx, -zy);
      ceuFundo(ctx, S, HZ2);
      estrelas(ctx, S, HZ2);
      // a Via Láctea quando o universo adora
      const vl = smooth(tUniv[1] - 1, tUniv[1] + 4, tl) * S.noite;
      if (vl > 0.01) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(Wd * 0.5, 300); ctx.rotate(-0.32); ctx.scale(1, 0.16);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1100); g.addColorStop(0, css(H('#e9e1ff'), 0.32 * vl)); g.addColorStop(0.5, css(H('#d9cdf6'), 0.14 * vl)); g.addColorStop(1, css(H('#d9cdf6'), 0));
        ctx.fillStyle = g; ctx.fillRect(-1100, -1100, 2200, 2200); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 160; i++) { const u = hash1(i * 1.7), v = (hash1(i * 3.9) - 0.5) * 2; const x = -100 + u * (Wd + 200), y = 300 - (x - Wd / 2) * 0.33 + v * 70 * (0.4 + Math.abs(v)); ctx.fillStyle = css(K.luz, vl * (0.3 + 0.7 * hash1(i * 7.3)) * (0.6 + 0.4 * Math.sin(S.t * 2 + i))); ctx.beginPath(); ctx.arc(x, y, 0.8 + 1.2 * hash1(i * 4.1), 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      corpoCeleste(ctx, S, HZ2);
      nuvens(ctx, S, nuvMar(tl), 560);
      // nuvens de tempestade (camadas escuras e baixas) que se abrem
      const nt = S.storm;
      if (nt > 0.02) {
        for (let i = 0; i < 9; i++) {
          const x = mod(hash1(i * 5.1) * (Wd + 600) - tl * (14 + 8 * hash1(i)), Wd + 600) - 300, y = 60 + 120 * hash1(i * 2.3);
          S2.nuvemTempestade(ctx, x, y, 1.3 + hash1(i) * 0.8, nt * 0.85, i);
        }
      }
      // o feixe que abre o caminho até a rocha
      const fx = win(tMeuDeus - 0.3, tMeuDeus + 1.5, tMaos + 2, tDescansa + 1, tl);
      const xr = X_ROCHA - rol;
      // o rochedo
      const rA = smooth(tRocha - 5, tRocha - 1, tl);
      if (xr > -500 && xr < Wd + 500 && rA > 0.01) {
        ctx.save(); ctx.globalAlpha *= rA;
        const rel = pulsos(RAIOS, 0.1, 0.8, tl);
        AO.rochedo(ctx, xr, ondaBase(HZ2, 0.32) + 12, 0.74, { tint: (c) => ml(luzObj(S, c, 0.45), BRANCO, 0.35 * rel), luz: smooth(tRochaAf - 2, tRochaAf + 2, tl), t: S.t });
        ctx.restore();
      }
      // mar com o barco no meio das bandas
      mar(ctx, S, HZ2, { amp, cam: rol, bandas: 16, ate: UB });
      if (xr > -500 && xr < Wd + 500 && rA > 0.01) {                                                  // espuma batendo no rochedo
        ctx.save(); ctx.globalAlpha *= rA * (0.3 + 0.7 * amp);
        for (let i = 0; i < 22; i++) {
          const u = mod(tl * 0.5 + hash1(i * 3.3), 1), x = xr - 230 + hash1(i * 7.7) * 500, y = ondaBase(HZ2, 0.32) + 6 - Math.sin(Math.PI * u) * (30 + 70 * amp) * hash1(i * 1.1);
          ctx.fillStyle = css(K.luz, 0.7 * (1 - u)); ctx.beginPath(); ctx.arc(x, y, 3 + 6 * hash1(i * 2.2), 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
      reflexo(ctx, S, HZ2, S.sol ? S.sol.x : 0, 0.35 * (1 - S.noite) * (1 - S.storm) * clamp((S.sol ? S.sol.alt : 0) * 3 + 0.3), ml(K.creme, H('#ffb98f'), 0.5), 30, rol);
      if (S.lua) reflexo(ctx, S, HZ2, S.lua.x, 0.3 * S.noite * (1 - S.storm) * clamp(S.lua.alt * 3), H('#dfe4ff'), 20, rol);
      portoAo(ctx, S, rol, tint, 'fundo');
      portoAo(ctx, S, rol, tint, 'frente');
      // caminho de luz sobre a água
      if (fx > 0.01) {
        feixe(ctx, 1080, -60, 1040, ondaBase(HZ2, 0.5), 60, 210, 0.3 * fx);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 60; i++) { const u = i / 60, x = lerp(PAI_X0 + 60, xr - 200, u) + 10 * Math.sin(S.t * 1.5 + i), y = ondaY(S, HZ2, lerp(UB, 0.34, u), x, amp, rol) + 6; ctx.fillStyle = css(K.luzOuro, 0.32 * fx * (0.5 + 0.5 * Math.sin(S.t * 3 + i * 1.7))); ctx.beginPath(); ctx.ellipse(x, y, 46 - 30 * u, 2.4, 0, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      paiNoBarco(ctx, S, amp, rol, tint);
      mar(ctx, S, HZ2, { amp, cam: rol, bandas: 16, de: UB, fundo: false });
      // brilho do mar (plâncton) quando o universo adora
      const pl = smooth(tUniv[1], tUniv[1] + 4, tl);
      if (pl > 0.01) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 70; i++) { const u = 0.15 + 0.85 * hash1(i * 2.7), x = mod(hash1(i * 5.9) * Wd - rol * (0.15 + 0.85 * u) * 0.0, Wd), y = ondaY(S, HZ2, u, x, amp, rol) + 4; const b = pl * Math.max(0, Math.sin(S.t * 1.5 + i * 2.1)); brilhoRadial(ctx, x, y, 10 + 10 * u, H('#bfeaf0'), 0.6 * b); }
        ctx.restore();
      }
      // a mão de luz sobre o barco e o coração que descansa
      const mA = win(tMaos - 0.3, tMaos + 1.6, tCoro[2] - 1, tCoro[2] + 2, tl);
      if (mA > 0.01) {                                                                       // cúpula de luz que cobre o barco (sem figura)
        const b = barcoEm(S, amp, rol), cx = b.x + 10, cy = b.y + 10, R = 250 + 8 * Math.sin(S.t * 0.9);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gd = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
        gd.addColorStop(0, css(K.luzOuro, 0.05 * mA)); gd.addColorStop(0.8, css(K.luzOuro, 0.14 * mA)); gd.addColorStop(1, css(K.luzOuro, 0));
        ctx.fillStyle = gd; ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.92, 0, Math.PI, TAU); ctx.lineTo(cx + R, cy); ctx.closePath(); ctx.fill();
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = css(K.luz, (0.24 - k * 0.06) * mA); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, R - k * 26, (R - k * 26) * 0.92, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke(); }
        feixe(ctx, cx, -80, cx, cy - R * 0.85, 40, 120, 0.22 * mA);
        ctx.restore();
      }
      chuva(ctx, S, S.storm * (1 - smooth(tMaos - 1, tMaos + 2, tl)), 1.3);
      ctx.restore();
      // relâmpagos
      for (const t0 of RAIOS) {
        const u = tl - t0; if (u < 0 || u > 0.9) continue;
        const a = (u < 0.08 ? u / 0.08 : 1) * (1 - smooth(0.1, 0.9, u)) * (0.7 + 0.3 * Math.sin(u * 60));
        clarao(ctx, S, 0.38 * a, H('#e9e6ff'));
        const xb = mod(hash1(t0) * 900 + 700, Wd - 200) + 100;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = css(H('#f4f2ff'), 0.9 * a); ctx.lineWidth = 3.4; ctx.lineJoin = 'round';
        ctx.beginPath(); let x = xb, y = 40; ctx.moveTo(x, y);
        for (let k = 1; k <= 9; k++) { x += (hash1(t0 * 3 + k) - 0.5) * 70; y = 40 + k * (HZ2 - 60) / 9; ctx.lineTo(x, y); }
        ctx.stroke(); ctx.restore();
      }
      if (S.storm > 0.01) { ctx.fillStyle = css(H('#6f6c8c'), 0.2 * S.storm); ctx.fillRect(-60, -60, Wd + 120, ALT + 120); }
      graduar(ctx, S, H('#c7c0e8'), 0.22 * S.noite);
      vinheta(ctx, S, 0.16 + 0.14 * S.storm);
      return tomDe(S);
    }
    // o pescador: rema na tempestade, descansa no abrigo, atraca, levanta e abraça a filha
    function barcoEm(S, amp, rol) {
      const tl = S.tl, x = PAI_X0 + 18 * Math.sin(tl * 0.4) * (1 - smooth(tRS[1], tRS[1] + 4, tl));
      const y = ondaY(S, HZ2, UB, x, amp, rol), yA = ondaY(S, HZ2, UB, x - 60, amp, rol), yB = ondaY(S, HZ2, UB, x + 60, amp, rol);
      return { x, y: y + 6, rot: Math.atan2(yB - yA, 120) * 0.9 };
    }
    function paiNoBarco(ctx, S, amp, rol, tint) {
      const tl = S.tl, b = barcoEm(S, amp, rol);
      if (tl < tUniv[0] + 7) return;
      const rema = smooth(tRedentor - 4, tRedentor - 1, tl) * (1 - smooth(tRochaAf - 1, tRochaAf + 1, tl)) + smooth(tCoro[2] + 1, tCoro[2] + 3, tl) * (1 - smooth(tRS[1] + 2, tRS[1] + 4, tl));
      const descansa = win(tDescansa - 1, tDescansa + 1.5, tCoro[2], tCoro[2] + 1.5, tl);
      const levanta = smooth(tCoro[3] - 0.5, tCoro[3] + 1.2, tl), anda = smooth(tCoro[3] + 1, tCoro[3] + 3, tl);
      const abraca = win(tCoro[3] + 2.6, tCoro[3] + 4, tUniv[1] - 0.5, tUniv[1] + 1, tl), olha = smooth(tUniv[1], tUniv[1] + 2, tl);
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      AO.barco(ctx, 0, 0, 0.92, { parte: 'tras', tint, t: S.t, vela: 0 });
      const ciclo = S.t * 2.2, px = -20 + 92 * anda;
      if (rema > 0.02 && levanta < 0.5) AO.remo(ctx, px + 30, -70, px - 90 + 40 * Math.cos(ciclo) * rema, 28 + 12 * Math.sin(ciclo) * rema, tint);
      PN.pessoa(ctx, px, -28, 0.84, {
        tipo: 'pai', dir: 1, sentado: 1 - levanta, andar: anda * (1 - anda) * 3, fase: anda * 9,
        inclina: -0.18 * descansa + 0.05 * rema * Math.sin(ciclo), dorme: 0.8 * descansa, olhar: Math.max(0.6 * pulsos([tRocha, tMeuDeus], 0.6, 4, tl), olha), abraco: abraca,
        estende: rema * 0.8, t: S.t, coracao: 0,
      });
      AO.barco(ctx, 0, 0, 0.92, { parte: 'frente', tint });
      ctx.restore();
      const ca = win(tDescansa - 0.2, tDescansa + 1.4, tCoro[2] + 2, tCoro[2] + 5, tl);
      if (ca > 0.01) PN.coracao(ctx, b.x + 4, b.y - 112, 12, ca, S.t);
    }
    // o porto: praia, casas, palmeiras, lampiões, píer; a mulher e a filha esperando; os vizinhos na praia
    const CASAS2 = [[260, 150, 130, 0, 0], [420, 130, 110, 1, 1], [560, 170, 140, 0, 0], [720, 120, 100, 0, 1], [850, 150, 126, 1, 0], [330, 110, 90, 0, 2], [640, 120, 96, 1, 2], [500, 96, 80, 0, 3]];
    function portoAo(ctx, S, rol, tint, parte) {
      const tl = S.tl, Wd = S.W, xp = X_PIER - rol;                                    // xp: ponta do píer na tela
      if (xp > Wd + 900 || xp < -1600) return;
      const yPraia = ondaBase(HZ2, 0.25) + 4, crep = smooth(17.8, 19.2, S.hora);
      if (parte === 'fundo') {
        // a praia e o morro da aldeia
        const xs = xp + 140;
        ctx.fillStyle = css(tint(H('#e9d8c1'))); ctx.beginPath(); ctx.moveTo(xs - 60, yPraia + 20);
        ctx.quadraticCurveTo(xs + 80, yPraia - 18, xs + 260, yPraia - 40); ctx.lineTo(xs + 1400, yPraia - 70); ctx.lineTo(xs + 1400, ALT); ctx.lineTo(xs + 40, ALT); ctx.closePath(); ctx.fill();
        const gm = ctx.createLinearGradient(0, 500, 0, yPraia); gm.addColorStop(0, css(tint(H('#d9e4c6')))); gm.addColorStop(1, css(tint(H('#cbd9bf'))));
        ctx.fillStyle = gm; ctx.beginPath(); ctx.moveTo(xs + 120, yPraia - 40); ctx.quadraticCurveTo(xs + 300, 600, xs + 560, 560); ctx.quadraticCurveTo(xs + 900, 530, xs + 1400, 540); ctx.lineTo(xs + 1400, yPraia - 60); ctx.closePath(); ctx.fill();
        for (const [dx, w, h, cup, fila] of CASAS2.slice().sort((a, b) => b[4] - a[4])) {
          const x = xs + 160 + dx, y = yPraia - 40 - fila * 46;
          AO.casinha(ctx, x, y, 0.62 - fila * 0.06, { w, h, cupula: !!cup, luz: crep, tint, cor: H(['#f6e8d8', '#f8ecdc', '#f3e4dc', '#efe6dc'][fila]) });
        }
        PN.palmeira(ctx, xs + 140, yPraia - 30, 0.8, { t: S.t }); PN.palmeira(ctx, xs + 1060, yPraia - 60, 0.9, { t: S.t + 1 });
        // vizinhos na praia (levantam as mãos quando o universo adora)
        const ad = smooth(tUniv[1] - 0.5, tUniv[1] + 2, tl);
        for (let i = 0; i < 6; i++) {
          const x = xs + 330 + i * 95, y = yPraia - 26 + (i % 2) * 8;
          PN.pessoa(ctx, x, y, 0.5, { tipo: 'x', cor: tint([H('#f4c8b0'), H('#c8d6f6'), H('#c9e6d4'), H('#f2c6e0'), H('#d9ccf2'), H('#f9e1a0')][i]), dir: -1, bracos: ad * (0.6 + 0.4 * Math.sin(S.t * 1.2 + i)), olhar: ad, t: S.t, segura: i % 3 === 0 ? 'lanterna' : undefined, acesa: crep });
        }
        // lampiões ao longo da praia
        for (let i = 0; i < 4; i++) {
          const x = xs + 260 + i * 260, y = yPraia - 34;
          ctx.fillStyle = css(tint(H('#bfa79a'))); ctx.fillRect(x - 3, y - 110, 6, 110);
          ctx.fillStyle = css(ml(tint(H('#efe2cf')), K.luzOuro, crep)); ctx.beginPath(); ctx.roundRect(x - 10, y - 134, 20, 26, 5); ctx.fill();
          if (crep > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; brilhoRadial(ctx, x, y - 121, 80, K.luzOuro, 0.55 * crep); ctx.restore(); }
        }
        // barcos atracados
        AO.barco(ctx, xs + 60, yPraia + 30, 0.55, { parte: 'tras', tint, vela: 0 }); AO.barco(ctx, xs + 60, yPraia + 30, 0.55, { parte: 'frente', tint, faixa: H('#f2b9c6') });
      } else {
        // o píer de madeira (pilares na água, tábuas por cima)
        const yD = ondaBase(HZ2, 0.52) - 8, xa = xp, xb = xp + 520;
        ctx.fillStyle = css(tint(H('#bf9677')));
        for (let x = xa + 10; x < xb; x += 74) { ctx.beginPath(); ctx.roundRect(x - 6, yD - 6, 12, 120, 4); ctx.fill(); }
        const g = ctx.createLinearGradient(0, yD - 18, 0, yD + 6); g.addColorStop(0, css(tint(H('#efd3b8')))); g.addColorStop(1, css(tint(H('#d6ad8c'))));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(xa, yD - 14); ctx.lineTo(xb + 120, yPraia - 30); ctx.lineTo(xb + 120, yPraia - 20); ctx.lineTo(xa, yD + 4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = css(tint(H('#bf9677')), 0.5); ctx.lineWidth = 1.5;
        for (let k = 1; k < 22; k++) { const x = xa + k * 30, u = k * 30 / (xb + 120 - xa), y = lerp(yD - 14, yPraia - 30, u); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + lerp(18, 10, u)); ctx.stroke(); }
        // a mãe com a lanterna e a filha (que corre até a ponta e abraça o pai)
        const corre = smooth(tRS[1] + 2.5, tCoro[3] + 1.5, tl), abr = win(tCoro[3] + 2.6, tCoro[3] + 4, tUniv[1] - 0.5, tUniv[1] + 1, tl), olha = smooth(tUniv[1], tUniv[1] + 2, tl);
        const xm = xa + 210 - 70 * corre, xf = lerp(xa + 300, xa + 40, corre), u = (x) => clamp((x - xa) / (xb + 120 - xa));
        const yF = (x) => lerp(yD - 10, yPraia - 26, u(x));
        PN.pessoa(ctx, xm, yF(xm), 0.84, { tipo: 'mae', dir: -1, segura: 'lanterna', acesa: crep, olhar: olha, t: S.t, andar: clamp(corre * (1 - corre) * 3), fase: -xm / 12, veu: true });
        const acena = (1 - corre) * (0.5 + 0.5 * Math.sin(S.t * 3)) * smooth(tCoro[2] + 4, tCoro[2] + 6, tl);
        PN.pessoa(ctx, xf, yF(xf), 0.84, { tipo: 'menina', dir: -1, andar: (corre > 0.02 && corre < 0.98) ? 1 : 0, fase: -xf / 7.5, bracos: Math.max(acena, olha), abraco: abr, olhar: olha, t: S.t });
      }
    }

    // ================================================================ 3. A CASA (interior, à noite, até o amanhecer)
    const hora3 = curva([[tUniv[1] + 10, 20.4], [tEntrego[0], 21.4], [tAdonai, 23.6], [tEntrego[1], 25.6], [tAdorm, 28.4], [tPert, 30.0], [tContigo, 30.8], [tCoro[4], 31.2]]);
    const JAN = { x0: 1230, x1: 1590, y0: 250, y1: 700 }, JX = (JAN.x0 + JAN.x1) / 2;
    const zoom3 = curva([[tUniv[1] + 10, 1.06], [tAdonai, 1.02], [tAdorm, 1.0], [tContigo, 1.03], [tCoro[4] + 0.5, 1.16]]);
    const CAMA = { x: 900, y: 905 };
    function mundoCasa(ctx, S) {
      const tl = S.tl, Wd = S.W;
      S.vazio = 0; S.hora = hora3(tl); S.storm = 0; S.ceu = ceuDe(S, S.hora); S.noite = noiteF(S.hora);
      const dia = smooth(tAdorm - 1, tPert + 4, tl), noite = 1 - dia;
      const lamp = 0.35 + 0.65 * (1 - smooth(tAdonai + 3, tEntrego[1], tl)) - 0.35 * dia;
      const z = zoom3(tl), zx = JX + 20, zy = (JAN.y0 + JAN.y1) / 2 + 40;
      ctx.save(); ctx.translate(zx, zy); ctx.scale(z, z); ctx.translate(-zx, -zy);
      const tint = (c) => ml(c, H('#c4c0e8'), 0.0);
      // parede (reboco com textura), faixa de pedra, chão de lajotas, vigas
      const pare = ml(H('#f7ebdc'), H('#f3dcc6'), 0.3);
      const gw = ctx.createLinearGradient(0, 0, 0, 880); gw.addColorStop(0, css(aj(pare, -0.04))); gw.addColorStop(1, css(pare));
      ctx.fillStyle = gw; ctx.fillRect(-60, -60, Wd + 120, 940);
      for (let i = 0; i < 260; i++) { const x = hash1(i * 1.9) * Wd, y = hash1(i * 3.7) * 860; ctx.fillStyle = css(i % 2 ? aj(pare, -0.05) : ml(pare, BRANCO, 0.4), 0.35); ctx.beginPath(); ctx.ellipse(x, y, 3 + 9 * hash1(i * 5.1), 2 + 3 * hash1(i * 6.2), hash1(i) * 3, 0, TAU); ctx.fill(); }
      const pedra = H('#e6dbd8');
      ctx.fillStyle = css(pedra); ctx.fillRect(-60, 760, Wd + 120, 120);
      ctx.strokeStyle = css(aj(pedra, -0.07), 0.8); ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) { const y = 760 + r * 40; ctx.beginPath(); ctx.moveTo(-60, y); ctx.lineTo(Wd + 60, y); ctx.stroke(); for (let k = 0; k < 18; k++) { const x = k * 120 + (r % 2) * 60 - 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 40); ctx.stroke(); } }
      const chao = H('#ead8c6');
      const gc = ctx.createLinearGradient(0, 880, 0, ALT); gc.addColorStop(0, css(aj(chao, -0.03))); gc.addColorStop(1, css(chao));
      ctx.fillStyle = gc; ctx.fillRect(-60, 880, Wd + 120, 260);
      ctx.strokeStyle = css(aj(chao, -0.08), 0.7); ctx.lineWidth = 1.6;
      for (let k = -12; k <= 12; k++) { ctx.beginPath(); ctx.moveTo(960 + k * 90, 880); ctx.lineTo(960 + k * 260, ALT + 20); ctx.stroke(); }
      for (const y of [905, 940, 990, 1055]) { ctx.beginPath(); ctx.moveTo(-60, y); ctx.lineTo(Wd + 60, y); ctx.stroke(); }
      ctx.fillStyle = css(H('#cfae95')); ctx.fillRect(-60, -60, Wd + 120, 92);
      for (let k = 0; k < 7; k++) { const x = 60 + k * 300; ctx.fillStyle = css(H('#c09c84')); ctx.fillRect(x, -60, 70, 120); ctx.fillStyle = css(H('#d7b8a0')); ctx.fillRect(x + 8, -60, 20, 118); }
      // a porta em arco (à esquerda) com a mezuzá no batente
      ctx.fillStyle = css(H('#d9c8c2')); ctx.beginPath(); ctx.moveTo(110, 880); ctx.lineTo(110, 470); ctx.arc(255, 470, 145, Math.PI, 0); ctx.lineTo(400, 880); ctx.closePath(); ctx.fill();
      const gp = ctx.createLinearGradient(0, 330, 0, 880); gp.addColorStop(0, css(H('#c3b3c4'))); gp.addColorStop(1, css(H('#cdbdc4')));
      ctx.fillStyle = gp; ctx.beginPath(); ctx.moveTo(130, 880); ctx.lineTo(130, 480); ctx.arc(255, 480, 125, Math.PI, 0); ctx.lineTo(380, 880); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(424, 560); ctx.rotate(0.35); ctx.fillStyle = css(H('#d9b48c')); ctx.beginPath(); ctx.roundRect(-7, -32, 14, 64, 4); ctx.fill(); ctx.fillStyle = css(H('#f2d9a8')); ctx.beginPath(); ctx.arc(0, -16, 3.2, 0, TAU); ctx.fill(); ctx.restore();
      // prateleira com potes, ervas penduradas
      ctx.fillStyle = css(H('#cfa688')); ctx.fillRect(520, 420, 380, 18);
      for (const [dx, w, h, c] of [[30, 46, 70, '#e8b99b'], [96, 60, 52, '#c9d8ee'], [170, 40, 86, '#f0c9b0'], [228, 70, 46, '#e2d4f0'], [312, 50, 64, '#e8b99b']]) {
        const cc = H(c); ctx.fillStyle = css(cc); ctx.beginPath(); ctx.ellipse(520 + dx + w / 2, 420 - h / 2, w / 2, h / 2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = css(aj(cc, -0.06)); ctx.fillRect(520 + dx + w * 0.3, 420 - h - 6, w * 0.4, 10);
      }
      ctx.strokeStyle = css(H('#bfa08a')); ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) { const x = 980 + k * 38; ctx.beginPath(); ctx.moveTo(x, 32); ctx.lineTo(x, 110 + 10 * k); ctx.stroke(); ctx.fillStyle = css(H(k % 2 ? '#bcd6b4' : '#cfe1c4')); ctx.beginPath(); ctx.ellipse(x, 140 + 10 * k, 14, 34, Math.sin(S.t * 0.6 + k) * 0.05, 0, TAU); ctx.fill(); }
      // a janela em arco: céu, mar e o morro com as luzes da aldeia lá fora
      janela(ctx, S, dia);
      // luz da manhã entrando (parede e chão)
      const sol = smooth(tAdorm, tPert + 4, tl), abre = smooth(tPert + 3, tPert + 5, tl);
      // tapete, cama, mesinha com a lamparina, banquinho
      ctx.save(); ctx.translate(CAMA.x + 40, 1010); ctx.scale(1, 0.32);
      ctx.fillStyle = css(H('#efc9cf')); ctx.beginPath(); ctx.ellipse(0, 0, 420, 150, 0, 0, TAU); ctx.fill();
      for (let k = 0; k < 4; k++) { ctx.strokeStyle = css(H(['#f8e3b8', '#c9dbf4', '#fff4e6', '#d8ecd6'][k]), 0.9); ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(0, 0, 380 - k * 70, 130 - k * 26, 0, 0, TAU); ctx.stroke(); }
      ctx.restore();
      AO.cama(ctx, CAMA.x, CAMA.y, 1.0, {});
      const mesaX = 1330;
      ctx.fillStyle = css(H('#c79f80')); ctx.beginPath(); ctx.roundRect(mesaX - 60, 790, 120, 16, 4); ctx.fill(); ctx.fillRect(mesaX - 50, 806, 10, 100); ctx.fillRect(mesaX + 40, 806, 10, 100);
      // personagens
      pessoasCasa(ctx, S, dia);
      // a lamparina na mesinha
      ctx.save(); ctx.globalAlpha *= 1; PN.lamparina(ctx, mesaX - 6, 790, 2.2, S.t); ctx.restore();
      AO.gato(ctx, 1520, 1000, 0.9, { t: S.t, acorda: smooth(tPert, tPert + 1.5, tl) });
      // noite: tudo fica azulado; depois as luzes somam por cima
      graduar(ctx, S, H('#a6a2d8'), 0.55 * noite);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      // luz da lamparina
      const fl = 1 + 0.04 * Math.sin(S.t * 9) + 0.03 * Math.sin(S.t * 13.7);
      const gl = ctx.createRadialGradient(mesaX + 16, 770, 10, mesaX + 16, 770, 900 * fl);
      gl.addColorStop(0, css(H('#ffd9a0'), 0.42 * lamp)); gl.addColorStop(0.3, css(H('#ffcf9a'), 0.16 * lamp)); gl.addColorStop(1, css(H('#ffcf9a'), 0));
      ctx.fillStyle = gl; ctx.fillRect(-60, -60, Wd + 120, ALT + 120);
      brilhoNoite(ctx, mesaX + 16, 770, 70, K.luzOuro, 0.8 * lamp);
      // a luz que vela pela janela (estrela) e o feixe de luar sobre a cama
      const vela = win(tAdonai - 0.5, tAdonai + 2, tAdorm, tAdorm + 2, tl), luar = noite * (0.5 + 0.5 * smooth(tCorpo - 0.5, tCorpo + 2, tl));
      if (luar > 0.01) luzJanela(ctx, H('#dfe5ff'), 0.55 * luar);
      if (vela > 0.01) {
        brilhoNoite(ctx, JX + 40, JAN.y0 + 150, 260, K.luzOuro, 0.5 * vela);
        ctx.fillStyle = css(K.luz, vela); brilho4(ctx, JX + 40, JAN.y0 + 150 + 4 * Math.sin(S.t), 30);
        brilhoRadial(ctx, CAMA.x - 180, 800, 260, K.luzOuro, 0.22 * vela);
      }
      // o sol da manhã: retângulo de luz na parede e no chão
      if (sol > 0.01) {
        const a = sol * (0.35 + 0.45 * abre);
        luzJanela(ctx, H('#ffe3b8'), a);
        brilhoRadial(ctx, JX, (JAN.y0 + JAN.y1) / 2, 520, H('#ffe3b8'), 0.22 * a);
      }
      ctx.restore();
      vinheta(ctx, S, 0.22);
      ctx.restore();
      clarao(ctx, S, 0.42 * smooth(tContigo + 1, tContigo + 4.5, tl), H('#ffe9c8'));       // o sol inunda o quarto e leva à cidade
      return smooth(tPert - 0.6, tPert + 0.4, tl);
    }
    // a luz que entra pela janela: feixe suave (volume) + a janela desenhada no chão, tudo desfocado
    function luzJanela(ctx, cor, a) {
      const { x0, x1, y0, y1 } = JAN;
      const P = [[x1 - 470, 905], [x0 - 470, 905], [x0 - 900, 1065], [x1 - 900, 1065]];   // a janela projetada no chão
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      ctx.filter = 'blur(26px)';
      const g = ctx.createLinearGradient(x1, y0, P[2][0], P[2][1]);
      g.addColorStop(0, css(cor, 0.34 * a)); g.addColorStop(0.55, css(cor, 0.16 * a)); g.addColorStop(1, css(cor, 0.05 * a));
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(x0 + 30, y0 + 60); ctx.lineTo(x1 - 20, y0 + 40); ctx.lineTo(x1 - 20, y1 - 10); ctx.lineTo(P[0][0], P[0][1]); ctx.lineTo(P[3][0], P[3][1]); ctx.lineTo(P[2][0], P[2][1]); ctx.closePath(); ctx.fill();
      ctx.filter = 'blur(10px)';
      ctx.fillStyle = css(cor, 0.33 * a); ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    function janela(ctx, S, dia) {
      const tl = S.tl, { x0, x1, y0, y1 } = JAN, w = x1 - x0, r = w / 2;
      const forma = () => { ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0 + r); ctx.arc(JX, y0 + r, r, Math.PI, 0); ctx.lineTo(x1, y1); ctx.closePath(); };
      // moldura funda
      ctx.fillStyle = css(H('#e3cfc0')); ctx.beginPath(); ctx.moveTo(x0 - 30, y1 + 26); ctx.lineTo(x0 - 30, y0 + r); ctx.arc(JX, y0 + r, r + 30, Math.PI, 0); ctx.lineTo(x1 + 30, y1 + 26); ctx.closePath(); ctx.fill();
      ctx.save(); forma(); ctx.clip();
      const hz = 560;
      const c = S.ceu, g = ctx.createLinearGradient(0, y0, 0, hz);
      g.addColorStop(0, css(c.top)); g.addColorStop(0.6, css(c.mid)); g.addColorStop(1, css(c.hor));
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, hz - y0);
      // estrelas que giram e a lua (na noite que passa depressa)
      const giro = smooth(tEntrego[1], tAdorm, tl) * 0.9;
      if (S.noite > 0.03) for (let i = 0; i < 60; i++) {
        const an = hash1(i * 2.3) * TAU + giro, rr = 40 + hash1(i * 4.1) * 330, x = x1 + 60 + Math.cos(an) * rr, y = y0 + 40 + Math.sin(an) * rr * 0.9;
        if (y > hz - 6) continue;
        ctx.fillStyle = css(K.luz, S.noite * (0.5 + 0.5 * Math.sin(S.t * 2 + i))); if (i % 9 === 0) brilho4(ctx, x, y, 7); else { ctx.beginPath(); ctx.arc(x, y, 1.4, 0, TAU); ctx.fill(); }
      }
      const lu = smooth(tEntrego[0] - 3, tAdorm, tl), lx = lerp(x0 + 60, x1 + 60, lu), ly = hz - 40 - Math.sin(Math.PI * lerp(0.25, 1, lu)) * 220;
      if (S.noite > 0.05) { brilhoRadial(ctx, lx, ly, 150, H('#c9d0ff'), 0.4 * S.noite); ctx.fillStyle = css(H('#f4f6ff'), S.noite); ctx.beginPath(); ctx.arc(lx, ly, 26, 0, TAU); ctx.fill(); }
      // amanhecer: o sol nasce sobre o mar
      const sl = smooth(tAdorm + 1, tContigo + 2, tl);
      if (sl > 0.01) { const sx = x0 + w * 0.3, sy = hz + 30 - 160 * sl; brilhoRadial(ctx, sx, sy, 320, H('#ffd6a8'), 0.5 * sl); ctx.fillStyle = css(K.luz, sl); ctx.beginPath(); ctx.arc(sx, sy, 30, 0, TAU); ctx.fill(); }
      // mar, o morro da cidade e as luzes
      const m = ml(c.hor, H('#a9d2e2'), 0.5);
      ctx.fillStyle = css(ml(m, c.mid, 0.3 * S.noite)); ctx.fillRect(x0, hz, w, y1 - hz);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { ctx.fillStyle = css(K.luz, 0.25 * (0.5 + 0.5 * Math.sin(S.t * 2 + i))); ctx.fillRect(x0 + 20 + hash1(i * 3.3) * w * 0.6, hz + 10 + i * 10, 30 + 20 * hash1(i), 2); } ctx.restore();
      const morro = ml(ml(H('#e4d8cc'), c.mid, 0.45 * S.noite), c.hor, 0.15);
      ctx.fillStyle = css(morro); ctx.beginPath(); ctx.moveTo(x0 + w * 0.42, y1); ctx.quadraticCurveTo(x0 + w * 0.6, hz - 40, x1, hz - 90); ctx.lineTo(x1, y1); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 9; i++) {
        const x = x0 + w * 0.52 + i * 18, y = hz - 6 - i * 9 + 14 * hash1(i);
        ctx.fillStyle = css(ml(morro, BRANCO, 0.3)); ctx.fillRect(x, y - 16, 14, 16);
        if (S.noite > 0.1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; brilhoRadial(ctx, x + 7, y - 8, 12, K.luzOuro, 0.7 * S.noite); ctx.restore(); }
      }
      ctx.restore();
      // grade e postigos (meio fechados à noite, abrem na manhã)
      const abre = 0.45 + 0.55 * smooth(tPert + 3, tPert + 5, tl);
      const mad = H('#d9b394'), madE = H('#bf9677');
      for (const lado of [-1, 1]) {
        const larg = r * (1 - abre);                                                     // parte da folha que ainda cobre a janela
        const xb = lado < 0 ? x0 : x1;
        // folha aberta, encostada na parede (por fora da moldura)
        const fora = r * abre * 0.9;
        ctx.fillStyle = css(madE); ctx.beginPath();
        if (lado < 0) ctx.rect(x0 - 30 - fora, y0 + r * 0.5, fora, y1 - y0 - r * 0.5); else ctx.rect(x1 + 30, y0 + r * 0.5, fora, y1 - y0 - r * 0.5);
        ctx.fill();
        ctx.strokeStyle = css(mad, 0.9); ctx.lineWidth = 3;
        for (let k = 0; k < 14; k++) { const y = y0 + r * 0.5 + 12 + k * 22; if (lado < 0) { ctx.beginPath(); ctx.moveTo(x0 - 26 - fora, y); ctx.lineTo(x0 - 34, y); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(x1 + 34, y); ctx.lineTo(x1 + 26 + fora, y); ctx.stroke(); } }
        if (larg > 2) {
          ctx.save(); forma(); ctx.clip();
          ctx.fillStyle = css(mad); if (lado < 0) ctx.fillRect(x0, y0, larg, y1 - y0); else ctx.fillRect(x1 - larg, y0, larg, y1 - y0);
          ctx.strokeStyle = css(madE, 0.8); ctx.lineWidth = 3;
          for (let k = 0; k < 20; k++) { const y = y0 + 10 + k * 22; ctx.beginPath(); if (lado < 0) { ctx.moveTo(x0, y); ctx.lineTo(x0 + larg, y + 4); } else { ctx.moveTo(x1 - larg, y + 4); ctx.lineTo(x1, y); } ctx.stroke(); }
          ctx.restore();
        }
      }
      // peitoril com vaso de gerânios
      ctx.fillStyle = css(H('#e9d9cb')); ctx.fillRect(x0 - 46, y1, w + 92, 22);
      ctx.fillStyle = css(H('#e8b99b')); ctx.beginPath(); ctx.moveTo(x1 - 120, y1); ctx.lineTo(x1 - 112, y1 - 46); ctx.lineTo(x1 - 48, y1 - 46); ctx.lineTo(x1 - 40, y1); ctx.closePath(); ctx.fill();
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.35; ctx.fillStyle = css(H('#b9dcbc')); ctx.beginPath(); ctx.ellipse(x1 - 80 + Math.cos(a) * 30, y1 - 52 + Math.sin(a) * 24, 14, 9, a, 0, TAU); ctx.fill(); }
      for (let k = 0; k < 5; k++) { ctx.fillStyle = css(H('#f5a9bc')); ctx.beginPath(); ctx.arc(x1 - 104 + k * 12, y1 - 74 - 10 * Math.sin(k * 1.3), 8, 0, TAU); ctx.fill(); }
    }
    function pessoasCasa(ctx, S, dia) {
      const tl = S.tl;
      // a menina: sentada na cama -> deita -> dorme -> acorda -> desliza até o pé da cama -> levanta -> vai à janela
      const deita = smooth(tDormir - 0.2, tDormir + 1.6, tl), acorda = smooth(tAdorm + 1.2, tAdorm + 2.8, tl);
      const deitada = deita * (1 - acorda);
      const pula = clamp((tl - tPert - 0.2) / 0.9), levanta = ease.inOutCubic(pula), vai = rampa(tPert + 1.3, tPert + 5.6, tl);   // pula da beira da cama e anda até a janela
      AO.travesseiro(ctx, CAMA.x - 230, CAMA.y - 118, 1.0);
      if (deitada > 0.01) BS.dormindo(ctx, CAMA.x - 70, CAMA.y - 92, 1.7, { dir: 1, t: S.t, alfa: deitada, cor: H('#f6c8d6'), menor: true });
      const sentA = 1 - deitada;
      if (sentA > 0.01) {
        const xc = lerp(lerp(CAMA.x - 190, CAMA.x - 120, levanta), JX - 70, vai), yc = lerp(CAMA.y - 100, 975, pula * pula) - 18 * Math.sin(Math.PI * pula);
        const esp = win(tAdorm + 2.4, tAdorm + 3.4, tAdorm + 5.5, tAdorm + 7, tl);
        PN.pessoa(ctx, xc, yc, 1.62, { tipo: 'menina', dir: 1, sentado: 1 - smooth(0.4, 0.95, pula), andar: vai > 0.02 && vai < 0.98 ? 1 : 0, fase: xc / 14.5, bracos: Math.max(esp, 0.9 * smooth(tPert + 5.8, tPert + 6.8, tl)), olhar: Math.max(0.5 * win(tEntrego[0], tEntrego[0] + 1, tDormir - 1, tDormir, tl), smooth(tPert + 5.2, tPert + 6.2, tl)), t: S.t, alfa: sentA });
      }
      if (deitada > 0.01) {
        // cobertor sobre o corpo (a colcha vem por cima)
      }
      // o pai: sentado no banquinho, abençoa com a mão na cabeça; levanta e sai; volta de manhã até a janela
      const benca = win(tEntrego[0] + 0.3, tEntrego[0] + 1.6, tDormir - 0.6, tDormir + 0.4, tl);
      const sai = smooth(tAdonai - 0.5, tAdonai + 0.8, tl), anda1 = rampa(tAdonai + 0.8, tAdonai + 5.6, tl), volta = rampa(tPert + 1, tPert + 8, tl);
      let xp = lerp(CAMA.x - 290, 230, anda1), ap = 1 - smooth(tAdonai + 4.6, tAdonai + 6, tl);
      if (tl > tPert) { xp = lerp(230, JX - 230, volta); ap = smooth(tPert + 1, tPert + 2.2, tl); }
      if (ap > 0.01) {
        const sentado = tl > tPert ? 0 : smooth(tDormir + 0.8, tDormir + 2.4, tl) * (1 - sai), andando = (tl > tPert ? volta > 0.02 && volta < 0.98 : anda1 > 0.02 && anda1 < 0.98) ? 1 : 0;
        const mao = benca > 0.05 ? [lerp(40, 66, benca), lerp(-110, -200, benca)] : undefined;
        const ombro = tl > tPert + 8 ? smooth(tPert + 8, tPert + 9, tl) : 0;
        PN.pessoa(ctx, xp, tl > tPert ? 980 : 975, 1.62, { tipo: 'pai', dir: tl > tPert ? 1 : (anda1 > 0.02 ? -1 : 1), sentado, andar: andando, fase: (tl > tPert ? 1 : (anda1 > 0.02 ? -1 : 1)) * xp / 23, maoAlvo: mao || (ombro > 0.05 ? [lerp(40, 120, ombro), -150] : undefined), olhar: smooth(tPert + 6, tPert + 7, tl), t: S.t, alfa: ap });
      }
      // a mãe: de pé junto à lamparina, de mãos juntas; sai; volta de manhã
      const saiM = rampa(tAdonai + 1.5, tAdonai + 11.5, tl), voltaM = rampa(tPert + 2.2, tPert + 9.6, tl);
      let xm = lerp(1450, 240, saiM), am = 1 - smooth(tAdonai + 10.2, tAdonai + 11.5, tl);
      if (tl > tPert) { xm = lerp(240, JX - 420, voltaM); am = smooth(tPert + 2.2, tPert + 3.4, tl); }
      if (am > 0.01) {
        const andando = (tl > tPert ? voltaM > 0.02 && voltaM < 0.98 : saiM > 0.02 && saiM < 0.98) ? 1 : 0;
        PN.pessoa(ctx, xm, 1000, 1.62, { tipo: 'mae', dir: tl > tPert ? 1 : (saiM > 0.02 ? -1 : -1), andar: andando, fase: (tl > tPert ? 1 : -1) * xm / 23, maos: tl < tAdonai ? smooth(tEntrego[0] + 0.5, tEntrego[0] + 2, tl) : 0, olhar: smooth(tPert + 6, tPert + 7, tl), veu: true, t: S.t, alfa: am });
      }
    }

    // ================================================================ 4. A CIDADE NO MONTE, DO TERRAÇO (manhã -> pôr do sol no mar)
    const HZ4 = 650;
    // a família anda em velocidade constante (VF px/s no mundo); a câmera fica parada até ela chegar a XF_TELA e então a acompanha
    const VF = 50, tF0 = tCoro[4] + 3, tF1 = tSolo[0] - 1, XF_TELA = 1150, CAM0 = 1500;
    const velF = (t) => VF * smooth(tF0, tF0 + 1.2, t) * (1 - smooth(tF1 - 1.6, tF1, t));
    const distF = integral(velF, dur, 1 / 30), XF0 = CAM0 + W + 260;
    const mundoF = (t) => XF0 - distF(t);
    const suaveMax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2, suaveMin = (a, b, k) => -suaveMax(-a, -b, k);
    const cam4 = (t) => suaveMax(suaveMin(mundoF(t) - XF_TELA, CAM0, 220), 0, 220) - 40 * smooth(tSolo[0], dur, t);
    const hora4 = curva([[tContigo, 7.0], [tCoro[6], 10], [tSoEle[2], 14], [tSolo[0], 17.3], [tSolo[1], 18.2], [tLoIra, 19.0], [dur, 20.0]]);
    const zoom4 = curva([[tContigo, 1.0], [tCoro[4] + 2, 1.0], [tSolo[1], 1.04], [tLoIra, 1.09], [dur, 1.0]]);
    const yCid = (X) => 868 - 220 * smooth(800, 2500, X) - 14 * Math.sin(X * 0.004);
    const yTopo = (X) => lerp(HZ4 + 22, yCid(X) - 150, smooth(700, 1300, X));       // o alto do monte: as fileiras de trás ficam sempre sobre a terra
    const rC = mulberry32(5);
    const CASAS4 = [];
    for (let fila = 0; fila < 4; fila++) for (let X = 820 + fila * 40; X < 3200; X += 100 + rC() * 70) {
      if (X > 2330 && X < 2720) continue;                                            // o pátio do templo fica livre
      if (yCid(X) - fila * 52 + 20 < yTopo(X) + 12) continue;                         // nunca casa no ar ou sobre a água
      CASAS4.push({ X, fila, w: 90 + rC() * 80, h: 70 + rC() * 70, cup: rC() < 0.22, cor: ['#f6e8d8', '#f8ecdc', '#f3e4dc', '#f6e2d0', '#efe6dc'][Math.floor(rC() * 5)], luz: rC() });
    }
    CASAS4.sort((a, b) => b.fila - a.fila);
    for (let i = 0; i < 9; i++) CASAS4[(i * 7 + 3) % CASAS4.length].gente = i + 1;   // quem acena do terraço (desenhado junto com a sua casa)
    const PIPAS = [[1200, 0, '#f2b9c6'], [1650, 1, '#a9c6ec'], [2050, 0, '#fbe3a8'], [2900, 1, '#c9ecd0'], [1000, 2, '#e3d0f6']];
    function mundoCidade(ctx, S) {
      const tl = S.tl, Wd = S.W, cam = cam4(tl);
      S.vazio = 0; S.hora = hora4(tl); S.storm = 0; S.ceu = ceuDe(S, S.hora); S.noite = noiteF(S.hora);
      const tint = tintDe(S, 1), z = zoom4(tl), sxC = (X) => X - cam * 0.55, sxT = (X) => X - cam;
      const crep = smooth(17.6, 19.0, S.hora);
      ctx.save(); ctx.translate(Wd * 0.45, 760); ctx.scale(z, z); ctx.translate(-Wd * 0.45, -760);
      ceuFundo(ctx, S, HZ4);
      estrelas(ctx, S, HZ4);
      corpoCeleste(ctx, S, HZ4, true);
      nuvens(ctx, S, tl * 1.4, 520);
      // a coroa de luz sobre o mar, no fim
      const cA = smooth(tSolo[0] - 1, tSolo[1] + 2, tl), xCo = sxC(300) + 40, yCo = 610;
      coroaLuz(ctx, S, xCo, yCo, 0.9, cA * (0.8 + 0.2 * pulsos([tSolo[1], tLoIra], 1, 5, tl)), { raios: 0.6 + 0.4 * pulsos([tSolo[0], tSolo[1], tLoIra], 1, 6, tl) });
      // mar (à esquerda) com barcos de vela
      mar(ctx, S, HZ4, { amp: 0.05, cam: cam * 0.3, bandas: 12 });
      reflexo(ctx, S, HZ4, S.sol ? S.sol.x : 0, 0.4 * (1 - S.noite) * clamp((S.sol ? S.sol.alt : 0) * 3 + 0.4), ml(K.creme, H('#ffb98f'), 0.6 * crep), 34, 0);
      reflexo(ctx, S, HZ4, xCo, 0.35 * cA, K.luzOuro, 24, 0);
      AO.rochedo(ctx, sxC(-260) * 1 + cam * 0.4, HZ4 + 12, 0.22, { tint });
      for (let i = 0; i < 4; i++) {
        const X = 200 + i * 260 + 14 * tl * (i % 2 ? 1 : -0.6), x = mod(X - cam * 0.45, 1500) - 300, y = HZ4 + 40 + i * 26, s = 0.32 + i * 0.07;
        if (x > sxC(700) - 300) continue;
        AO.barco(ctx, x, y + 2 * Math.sin(S.t + i), s, { parte: 'tras', vela: 1, tint, t: S.t, dir: i % 2 ? 1 : -1 }); AO.barco(ctx, x, y + 2 * Math.sin(S.t + i), s, { parte: 'frente', tint, dir: i % 2 ? 1 : -1, faixa: H(['#f2b9c6', '#a9c6ec', '#fbe3a8', '#c9ecd0'][i]) });
      }
      // montes ao longe (à direita)
      const gl = ctx.createLinearGradient(0, 480, 0, HZ4 + 40); gl.addColorStop(0, css(tint(ml(H('#d6cdee'), S.ceu.mid, 0.4)))); gl.addColorStop(1, css(tint(ml(H('#d6cdee'), S.ceu.mid, 0.6))));
      ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(sxC(1000) + cam * 0.25, HZ4 + 40);
      { const x0m = sxC(1000) + cam * 0.25;
        for (let x = x0m; x <= Wd + 60; x += 10) { const X = x + cam * 0.3; ctx.lineTo(x, lerp(HZ4 + 30, 560 - 50 * Math.sin(X * 0.0031) - 20 * Math.sin(X * 0.011), smooth(x0m, x0m + 420, x))); } }
      ctx.lineTo(Wd + 60, HZ4 + 40); ctx.closePath(); ctx.fill();
      // o monte da cidade
      const costa = (c) => { c.moveTo(sxC(700) - 330, ALT); c.quadraticCurveTo(sxC(700) - 130, HZ4 + 70, sxC(640), HZ4 + 24); };
      ctx.beginPath(); costa(ctx);
      for (let X = 700; X <= 3600; X += 20) ctx.lineTo(sxC(X), yTopo(X));
      ctx.lineTo(sxC(3600), ALT); ctx.closePath();
      const gm = ctx.createLinearGradient(0, 640, 0, 960); gm.addColorStop(0, css(tint(H('#e6dcc6')))); gm.addColorStop(1, css(tint(H('#d8d9c4'))));
      ctx.fillStyle = gm; ctx.fill();
      // a praia e a espuma ao longo da costa
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = css(tint(H('#f2e2c4'))); ctx.lineWidth = 16; ctx.beginPath(); costa(ctx); ctx.stroke();
      ctx.strokeStyle = css(K.luz, 0.55); ctx.lineWidth = 3; ctx.translate(-12, 2); ctx.beginPath(); costa(ctx); ctx.stroke();
      ctx.restore();
      // muralha ao pé do monte
      const yMur = (X) => yCid(X) + 40;
      ctx.fillStyle = css(tint(H('#eadccc'))); ctx.beginPath(); ctx.moveTo(sxC(900), yMur(900) + 60);
      for (let X = 900; X <= 3400; X += 20) ctx.lineTo(sxC(X), yMur(X) - 30);
      ctx.lineTo(sxC(3400), yMur(3400) + 60); ctx.closePath(); ctx.fill();
      ctx.fillStyle = css(tint(H('#eadccc')));
      for (let X = 900; X <= 3400; X += 34) ctx.fillRect(sxC(X), yMur(X) - 44, 18, 16);
      ctx.strokeStyle = css(tint(H('#d6c6bc')), 0.7); ctx.lineWidth = 1.5;
      for (let X = 920; X <= 3400; X += 60) { ctx.beginPath(); ctx.moveTo(sxC(X), yMur(X) - 20); ctx.lineTo(sxC(X), yMur(X) + 10); ctx.stroke(); }
      // o templo no alto, atrás das casas, sobre um pátio de pedra
      { const x = sxC(2525), yb = yTopo(2525) + 6;
        if (x > -400 && x < Wd + 400) {
          ctx.fillStyle = css(tint(H('#e9dccb'))); ctx.beginPath(); ctx.roundRect(x - 190, yb - 10, 380, 40, 6); ctx.fill();
          ctx.fillStyle = css(tint(H('#d9c8b6')), 0.7); ctx.fillRect(x - 190, yb + 18, 380, 6);
          PN.templo(ctx, x, yb - 8, 0.62, { t: S.t, brilho: 0.3 + 0.4 * crep, noite: S.noite });
        } }
      // casas em fileiras, cúpulas, torre, o edifício do alto, ciprestes e palmeiras
      for (const c of CASAS4) {
        const x = sxC(c.X); if (x < -160 || x > Wd + 160) continue;
        const y = yCid(c.X) - c.fila * 52 + 20, s = 0.62 - c.fila * 0.07;
        AO.casinha(ctx, x, y, s, { w: c.w, h: c.h, cupula: c.cup, luz: crep * smooth(c.luz * 0.6, c.luz * 0.6 + 0.4, smooth(tSolo[0] - 2, tSolo[1] + 6, tl)), tint, cor: H(c.cor) });
        if (c.gente && !c.cup) {
          const i = c.gente - 1;
          PN.pessoa(ctx, x - 10, y - c.h * s - 4, 0.2 * (1 - c.fila * 0.1), { tipo: 'x', cor: tint([H('#f4c8b0'), H('#c8d6f6'), H('#c9e6d4'), H('#f2c6e0'), H('#d9ccf2')][i % 5]), dir: i % 2 ? 1 : -1, bracos: 0.5 + 0.5 * Math.sin(S.t * 2 + i), t: S.t });
        }
        if (c.fila === 0 && hash1(c.X) < 0.35) PN.cipreste(ctx, x + c.w * s * 0.55, y + 2, 0.5);
      }
      // pipas
      for (const [X, k, cor] of PIPAS) {
        const x = sxC(X), y0 = yCid(X) - 120;
        if (x < -100 || x > Wd + 100) continue;
        AO.pipa(ctx, x + 120 + 20 * Math.sin(S.t * 0.6 + k), 560 - k * 24 + 14 * Math.sin(S.t * 0.9 + k), 0.7, H(cor), S.t, x, y0, tint);
      }
      // pombas em volta da cidade
      for (let j = 0; j < 7; j++) { const an = S.t * 0.35 + j * TAU / 7, x = sxC(2000) + Math.cos(an) * 360, y = 560 + Math.sin(an) * 50; pomba(ctx, S, x, y, 0.36, j * 2, 0, Math.sin(an) > 0 ? -1 : 1); }
      // o terraço da família (primeiro plano): parapeito, vasos, varal, parreira
      terraco(ctx, S, cam, tint, crep);
      vagalumes(ctx, S, smooth(tLoIra - 4, tLoIra + 2, tl), 0, Wd, 720, 900);
      clarao(ctx, S, 0.07 * pulsos([tCriada[1] + 0.5, tCriada[2] + 0.5], 0.6, 3, tl));
      ctx.restore();
      graduar(ctx, S, H('#ffd9c2'), 0.25 * smooth(16, 18.5, S.hora));
      graduar(ctx, S, H('#b4b0e0'), 0.25 * S.noite);
      vinheta(ctx, S, 0.14);
      return tomDe(S);
    }
    function terraco(ctx, S, cam, tint, crep) {
      const tl = S.tl, Wd = S.W, sxT = (X) => X - cam, yP = 930;
      // varal e parreira atrás do parapeito
      { const x = sxT(1900); if (x > -500 && x < Wd + 500) { ctx.fillStyle = css(tint(H('#c79f80'))); ctx.fillRect(x - 4, yP - 220, 8, 220); ctx.fillRect(x + 496, yP - 210, 8, 210); AO.varal(ctx, x, yP - 214, x + 500, yP - 204, S.t, tint); } }
      { const x = sxT(2700); if (x > -500 && x < Wd + 500) {
        ctx.fillStyle = css(tint(H('#c79f80'))); for (const dx of [0, 260]) ctx.fillRect(x + dx - 6, yP - 300, 12, 300);
        ctx.fillRect(x - 40, yP - 306, 360, 12);
        for (let i = 0; i < 26; i++) { const lx = x - 30 + hash1(i * 2.7) * 340, ly = yP - 300 + hash1(i * 4.3) * 70; ctx.fillStyle = css(tint(H(i % 3 ? '#b9dcbc' : '#cde8cf'))); ctx.beginPath(); ctx.ellipse(lx, ly + Math.sin(S.t + i) * 2, 20, 13, hash1(i) * 3, 0, TAU); ctx.fill(); }
        for (let i = 0; i < 5; i++) { const gx = x + 30 + i * 60, gy = yP - 228 + 12 * hash1(i * 9); for (let k = 0; k < 6; k++) { ctx.fillStyle = css(tint(H('#d6c3ef'))); ctx.beginPath(); ctx.arc(gx + (k % 3 - 1) * 7, gy + Math.floor(k / 3) * 9 + (k % 3 === 1 ? 4 : 0), 5, 0, TAU); ctx.fill(); } }
      } }
      // a família passeia pelo terraço acompanhando a câmera e para no canto do pôr do sol
      familiaTerraco(ctx, S, cam, tint);
      // parapeito com vasos
      const gp = ctx.createLinearGradient(0, yP, 0, ALT); gp.addColorStop(0, css(tint(H('#f3e7da')))); gp.addColorStop(1, css(tint(H('#e2d3c8'))));
      ctx.fillStyle = gp; ctx.fillRect(-60, yP, Wd + 120, ALT - yP + 60);
      ctx.fillStyle = css(tint(H('#fbf3ea'))); ctx.fillRect(-60, yP - 10, Wd + 120, 16);
      ctx.strokeStyle = css(tint(H('#d9c8bd')), 0.8); ctx.lineWidth = 2;
      for (let X = Math.floor((cam - 100) / 120) * 120; X < cam + Wd + 120; X += 120) { const x = sxT(X); ctx.beginPath(); ctx.moveTo(x, yP + 8); ctx.lineTo(x, ALT); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-60, yP + 70); ctx.lineTo(Wd + 60, yP + 70); ctx.stroke();
      for (let X = Math.floor((cam - 300) / 380) * 380 + 150; X < cam + Wd + 300; X += 380) {
        const x = sxT(X), k = Math.floor(X / 380);
        ctx.fillStyle = css(tint(H('#e8b99b'))); ctx.beginPath(); ctx.moveTo(x - 30, yP - 6); ctx.lineTo(x - 24, yP - 58); ctx.lineTo(x + 24, yP - 58); ctx.lineTo(x + 30, yP - 6); ctx.closePath(); ctx.fill();
        for (let j = 0; j < 6; j++) { const a = -Math.PI / 2 + (j - 2.5) * 0.4; ctx.fillStyle = css(tint(H('#b9dcbc'))); ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 24, yP - 64 + Math.sin(a) * 20, 12, 8, a, 0, TAU); ctx.fill(); }
        const cf = [H('#f5a9bc'), H('#fbd38f'), H('#d9c3f5')][mod(k, 3)];
        for (let j = 0; j < 4; j++) { ctx.fillStyle = css(tint(cf)); ctx.beginPath(); ctx.arc(x - 18 + j * 12, yP - 84 - 8 * Math.sin(j * 1.7), 7, 0, TAU); ctx.fill(); }
        // lamparinas no parapeito que se acendem no fim
        if (crep > 0.05 && k % 2 === 0) { PN.lamparina(ctx, x + 110, yP - 8, 1.4, S.t); }
      }
    }
    function familiaTerraco(ctx, S, cam, tint) {
      const tl = S.tl, xBase = mundoF(tl) - cam;                                // entram pela direita, sempre no mesmo passo
      const anda = clamp(velF(tl) / VF * 1.4), fase = -mundoF(tl) / 17.5;
      const lo = smooth(tLoIra - 0.3, tLoIra + 1.2, tl), olha = Math.max(smooth(tSolo[1], tSolo[1] + 2, tl), 0.3 * pulsos([tCoro[5], tCoro[6], tCoro[7]], 1, 4, tl));
      const abr = smooth(tLoIra + 3, tLoIra + 5, tl);
      const y = 920;
      PN.pessoa(ctx, xBase + 150, y, 1.25, { tipo: 'pai', dir: -1, andar: anda, fase, olhar: olha, abraco: abr, t: S.t });
      PN.pessoa(ctx, xBase - 10, y + 4, 1.25, { tipo: 'menina', dir: -1, andar: anda, fase: fase + 1.3, bracos: lo, olhar: Math.max(olha, lo), t: S.t });
      PN.pessoa(ctx, xBase - 160, y, 1.25, { tipo: 'mae', dir: -1, andar: anda, fase: fase + 2.1, olhar: olha, veu: true, abraco: abr, t: S.t });
    }

    // ---------------------------------------------------------------- quadro: ambientes e transições
    let off = null, octx = null;
    function camada(ctx, S, fn, a) {
      if (a >= 0.999) return fn(ctx, S);
      const cv = ctx.canvas;
      if (!off || off.width !== cv.width || off.height !== cv.height) { off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height; octx = off.getContext('2d'); }
      octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, off.width, off.height); octx.setTransform(ctx.getTransform());
      const tom = fn(octx, S);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(off, 0, 0); ctx.restore();
      return tom;
    }
    const MUNDOS = [mundoTerra, mundoMar, mundoCasa, mundoCidade].map((m) => (ctx, S) => { S.fOnda = undefined; const r = m(ctx, S); S.fOnda = undefined; return r; });
    function desenhar(ctx, S) {
      const tl = S.tl, a2 = A2(tl), a3 = A3(tl), a4 = A4(tl);
      const pesos = [1 - a2, a2 * (1 - a3), a3 * (1 - a4), a4];
      let i = pesos.findIndex((p) => p > 0.001);
      let tom = MUNDOS[i](ctx, S);
      if (i + 1 < 4 && pesos[i + 1] > 0.001) {
        const b = pesos[i + 1] / (pesos[i] + pesos[i + 1]);
        const t2 = camada(ctx, S, MUNDOS[i + 1], b);
        tom = lerp(tom, t2, b);
      }
      S.tomTexto = tom;
    }

    return { espelho: false, estado: () => ({ fx: 0.5, calor: 0, peso: 0, nevoa: 0, vento: 0.2, solY: 400, solForca: 1, raios: 0, motes: 0, flash: 0 }), desenhar };
  }

  G.TemaAdonOlam = { criar };
})(window);
