// Tema "cantai" (um cântico novo), criado do zero a partir da letra inteira (a imagem da música é só um fundo preto), para o
// vídeo final em 16:9. A canção que atravessa a terra: ao amanhecer, uma menina toca a harpa no terraço; uma pomba leva a fita de
// luz do cântico e a câmera a segue, sempre no mesmo passo, por uma rua de aldeia, uma fonte com dança de tamborins, um trigal,
// um lago de pescadores, uma festa no olival, uma cabana de ramos ao pôr do sol, uma fogueira na noite, os terraços onde o povo
// canta deitado nas esteiras e um amendoal que floresce na madrugada; por fim, o povo de todos os lugares sobe a Jerusalém, entra
// pela porta e se reúne na praça, onde a fita sobe e se torna a coroa de luz sobre a cidade (Deus só como luz e coroa).
// Os instantes saem do texto da legenda; os trechos que os disparam ficam em `animacao.json`, na pasta da música
// (`gatilhos`), e não neste repositório público.
(function (G) {
  'use strict';
  const { clamp, lerp, smooth, mod, css, rgb, hash1, mulberry32, ease } = G.U;
  const R91 = G.Seres91, PN = G.SeresPN, S2 = G.SeresS2, J = G.SeresJ, K = J.K, S23 = G.Seres23, AO = G.SeresAO, BS = G.SeresBS, CN = G.SeresCN;
  const ml = R91.ml, aj = R91.aj, brilhoRadial = R91.brilhoRadial, brilho4 = R91.brilho4;
  const ALT = 1080, TAU = Math.PI * 2;
  const semNikud = (s) => s.normalize('NFD').replace(/[\u0591-\u05C7]/g, '').replace(/[\u0300-\u036f]/g, '');
  const H = (hex) => rgb(hex);
  const BRANCO = H('#ffffff'), SOMBRA = H('#8f86b8');

  const PADRAO = {
    halelu: [3.89, 88.28, 200.15, 227.88, 265.65, 275.05, 317.75, 331.81], shiru: [8.11, 35.78, 84.22, 224.56, 269.4, 279.9, 321.5], assembleia: [13.04],
    alegria: [40.09], israel: [44.96, 74.16, 93.55, 233.58], levante: [49.51], dancemos: [55.25], celebremos: [59.8], fonte: [64.03], forca: [69.14],
    filhos: [78.47, 97.78, 236.88], novo: [103.2, 241.87], coracao: [107.91, 246.58], alegra: [112.3, 251.69], celebra: [117.09, 256.71],
    tamborins: [128.6], danca: [133.68], agrada: [138.63, 176.69], reveste: [142.78], fieis: [147.73], amanhecer: [153.55], labios: [157.46], presenca: [162.88],
    nome: [167.43], tamborim: [171.34], adorna: [180.52], exultem: [186.26], leitos: [190.89], garganta: [195.52], nunca: [204.93], florescer: [209.24],
    humildes: [214.27], conhecer: [218.98],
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
    const tHalelu = TT('halelu'), tShiru = TT('shiru'), tAssembleia = T('assembleia'), tAlegria = T('alegria'), tIsrael = TT('israel'), tLevante = T('levante');
    const tDancemos = T('dancemos'), tCelebremos = T('celebremos'), tFonte = T('fonte'), tForca = T('forca'), tFilhos = TT('filhos'), tNovo = TT('novo');
    const tCoracao = TT('coracao'), tAlegra = TT('alegra'), tCelebra = TT('celebra'), tTamb = T('tamborins'), tDanca = T('danca'), tAgrada = TT('agrada');
    const tReveste = T('reveste'), tFieis = T('fieis'), tAmanhecer = T('amanhecer'), tLabios = T('labios'), tPresenca = T('presenca'), tNome = T('nome');
    const tTambor = T('tamborim'), tAdorna = T('adorna'), tExultem = T('exultem'), tLeitos = T('leitos'), tGarganta = T('garganta'), tNunca = T('nunca');
    const tFlorescer = T('florescer'), tHumildes = T('humildes'), tConhecer = T('conhecer');
    const tAnda0 = tShiru[1] - 12, tPara = tHalelu[4] + 6;
    const win = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
    const pulso = (t0, sobe, desce, t) => win(t0 - 0.1, t0 + sobe, t0 + sobe + 0.5, t0 + sobe + desce, t);
    const pulsos = (arr, sobe, desce, t) => arr.reduce((m, t0) => Math.max(m, pulso(t0, sobe, desce, t)), 0);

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

    // ================================================================ a viagem: a câmera anda sempre no mesmo passo
    const V = 72;
    const velCam = (t) => V * smooth(tAnda0, tAnda0 + 9, t) * (1 - smooth(tPara - 14, tPara, t));
    const cam = integral(velCam, dur, 1 / 30);
    const XS = (tc) => cam(tc) + 960;                                                  // o lugar que está no centro da tela em tc
    const X_A = 960, X_B = XS(tAlegria + 5), X_C = XS(tFonte + 1), X_D = XS(tFilhos[0] + 9), X_E = XS(tNovo[0] + 7), X_F = XS(tDanca + 4);
    const X_G = XS(tLabios), X_H = XS(tAgrada[1]), X_I = XS(tLeitos + 4), X_J = XS(tHumildes), X_K = XS(tIsrael[3] + 8), X_L = cam(dur) + 960;
    const X_PORTA = X_L - 1080;
    const hora = curva([[0, 5.7], [tAnda0, 6.6], [tFonte, 8.4], [tNovo[0], 11.2], [tTamb, 14.6], [tFieis, 17.3], [tLabios, 18.4], [tNome, 20.2], [tLeitos, 22.6],
      [tNunca, 28.4], [tFlorescer, 29.7], [tConhecer, 30.8], [tShiru[3], 31.6], [tHalelu[4], 33], [dur, 34.2]]);
    const yG = (X) => 905 + 12 * Math.sin(X * 0.0021) + 6 * Math.sin(X * 0.0057);
    const batida = (t, ph, k) => Math.pow(Math.max(0, Math.sin(t * TAU * 1.05 + (ph || 0))), k || 8);   // o compasso dos tamborins

    // ---------------------------------------------------------------- pessoas que dançam, tocam e cantam
    const TUN = ['#f4c8b0', '#f9e1a0', '#c8d6f6', '#c9e6d4', '#f2c6e0', '#d9ccf2', '#f7d9b0', '#bfe3ea'].map(H);
    function dancante(ctx, S, x, y, s, o) {
      const t = S.t, ph = o.ph || 0, en = o.en === undefined ? 1 : o.en;
      const giro = (o.giro || 0) * en, dir0 = o.dir || 1;
      let dir = dir0 * Math.cos(giro); if (Math.abs(dir) < 0.12) dir = 0.12 * (dir < 0 ? -1 : 1);
      const pulo = en * (o.pula === undefined ? 1 : o.pula) * Math.abs(Math.sin(t * Math.PI * 1.05 + ph)) * 10 * s;
      const crianca = o.tipo === 'menina' || o.tipo === 'menino';
      const tamb = o.tamb ? en : 0, mao = tamb > 0.02 ? [crianca ? 26 : 40, (crianca ? -140 : -215) + 10 * Math.sin(t * 2 + ph)] : undefined;
      PN.pessoa(ctx, x, y - pulo, s, { tipo: o.tipo || 'x', cor: o.cor, veu: o.veu, dir, bracos: o.bracos === undefined ? en * (0.45 + 0.45 * Math.sin(t * 2.1 + ph)) : o.bracos, olhar: o.olhar || 0.3 * en, maoAlvo: mao, inclina: 0.06 * en * Math.sin(t * 2.1 + ph), t, alfa: o.alfa });
      if (tamb > 0.02) CN.tamborim(ctx, x + dir * mao[0] * s, y - pulo + mao[1] * s, s * 0.9, { t, bate: batida(t, ph) * tamb, rot: 0.2 * Math.sin(t * 2 + ph), cor: o.cor ? aj(o.cor, -0.1) : undefined, tint: o.tint });
    }
    // músico sentado: 'harpa' | 'flauta' | 'tambor'; as notas de luz sobem do instrumento (nunca do corpo)
    function musico(ctx, S, x, y, s, o) {
      const t = S.t, toca = o.toca || 0, dir = o.dir || 1, crianca = o.tipo === 'menina' || o.tipo === 'menino';
      const k = crianca ? 0.62 : 1;
      let mao, maoT, ix, iy;
      if (o.inst === 'harpa') { mao = [52 * k, -96 * k + 4 * Math.sin(t * 6) * toca]; maoT = [30 * k, -110 * k]; ix = 40 * k; iy = -56 * k; }
      else if (o.inst === 'flauta') { mao = [58 * k, -128 * k]; maoT = [42 * k, -134 * k]; ix = 30 * k; iy = -150 * k; }
      else { mao = [44 * k, -112 * k + 8 * batida(t, o.ph) * toca]; maoT = [26 * k, -96 * k]; ix = 44 * k; iy = -96 * k; }
      PN.pessoa(ctx, x, y, s, { tipo: o.tipo || 'x', cor: o.cor, veu: o.veu, dir, sentado: o.sentado === undefined ? 1 : o.sentado, maoAlvo: mao, maoAlvoTras: maoT, inclina: 0.05 * toca * Math.sin(t * 1.6 + (o.ph || 0)), olhar: o.olhar || 0, t, alfa: o.alfa });
      const px = x + dir * ix * s, py = y + iy * s;
      if (o.inst === 'harpa') CN.harpa(ctx, px, py + 54 * s * k, s * 0.8 * k, { t, toca, tint: o.tint });
      else if (o.inst === 'flauta') CN.flauta(ctx, px - dir * 6 * s, py + 22 * s * k, s * k * (dir > 0 ? 1 : -1), o.tint);
      else CN.tamborim(ctx, px, py, s * 0.9 * k, { t, bate: batida(t, o.ph) * toca, rot: dir * 1.2, tint: o.tint });
      if (toca > 0.05 && o.notas !== false) notasSobem(ctx, S, px, py - 40 * s, toca, (o.ph || 0) * 7 + x * 0.01, o.nNotas || 3);
    }
    const COR_NOTA = ['#f6b8c4', '#fbd9a6', '#c4ebcb', '#b9d6f6', '#d3c4f2'].map(H);
    function notasSobem(ctx, S, x, y, a, sem, n) {
      for (let i = 0; i < n; i++) {
        const u = mod(S.t * 0.32 + i / n + hash1(sem + i) * 0.3, 1), aa = a * Math.sin(Math.PI * u);
        CN.nota(ctx, x + 40 * Math.sin(u * 5 + i * 2 + sem) + i * 6, y - u * 230, 0.9, COR_NOTA[mod(i + Math.floor(sem), 5)], aa * 0.85, 0.3 * Math.sin(u * 4 + i), mod(i + Math.floor(sem), 3) === 0);
      }
    }
    // luz que desce do alto sobre alguém (os humildes revestidos) e a túnica que clareia
    function revestir(ctx, S, x, y, a, alto) {
      if (a < 0.01) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      feixe(ctx, x + 40, -80, x, y - (alto || 120), 30, 110, 0.2 * a);
      brilhoRadial(ctx, x, y - (alto || 120) * 0.55, 170, K.luzOuro, 0.32 * a);
      for (let i = 0; i < 7; i++) { const u = mod(S.t * 0.4 + i / 7, 1); ctx.fillStyle = css(K.luz, 0.7 * a * Math.sin(Math.PI * u)); brilho4(ctx, x + 70 * Math.sin(i * 2.3 + S.t * 0.5), y - (alto || 120) * 1.4 + u * (alto || 120), 5 + 3 * (i % 2)); }
      ctx.restore();
    }

    // ---------------------------------------------------------------- a pomba e a fita do cântico
    const tVoo = tShiru[0], tSobeCoroa = tHalelu[4];
    function pombaTela(t) {                                                             // posição da pomba na tela
      const pousada = { x: 1104, y: 700 };
      const lider = { x: 1290 + 70 * Math.sin(t * 0.37), y: 690 + 28 * Math.sin(t * 0.71) };
      const an = (t - tVoo) * 0.9, roda = { x: 960 + 300 * Math.cos(an), y: 640 + 70 * Math.sin(an) };
      const ac = (t - tSobeCoroa) * 1.1, coroa = { x: 960 + 170 * Math.cos(ac), y: CORY - 10 + 46 * Math.sin(ac) };
      let p = pousada;
      const k1 = smooth(tVoo, tVoo + 2.2, t), k2 = smooth(tAnda0 - 2, tAnda0 + 7, t), k3 = smooth(tSobeCoroa - 1, tSobeCoroa + 5, t);
      p = { x: lerp(p.x, roda.x, k1), y: lerp(p.y, roda.y, k1) - 60 * Math.sin(Math.PI * k1) };
      p = { x: lerp(p.x, lider.x, k2), y: lerp(p.y, lider.y, k2) };
      p = { x: lerp(p.x, coroa.x, k3), y: lerp(p.y, coroa.y, k3) };
      return p;
    }
    const RIBC = ['#f6b8c4', '#fbd9a6', '#fdf0b0', '#c4ebcb', '#b9d6f6', '#d3c4f2'].map(H);
    function fita(ctx, S, tl) {
      const ida = smooth(tVoo - 0.2, tVoo + 1.5, tl); if (ida < 0.01) return;
      const n = 46, pts = [];
      for (let k = 0; k < n; k++) {
        const tau = tl - k * 0.11; if (tau < tVoo - 0.3) break;
        const p = pombaTela(tau), dx = cam(tau) - cam(tl);
        pts.push([p.x + dx - 18, p.y + 6 + 16 * Math.sin(tau * 3.1 + k * 0.25) * (k / n)]);
      }
      if (pts.length < 3) return;
      const noite = S.noite;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let k = 0; k < pts.length - 1; k++) {
        const u = k / (n - 1), w = (13 * (1 - u) + 3) * ida, a = (1 - u) * 0.75 * ida;
        ctx.strokeStyle = css(RIBC[Math.floor(k / 3) % 6], a); ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 1][0], pts[k + 1][1]); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < pts.length - 1; k += 2) {
        const u = k / (n - 1); ctx.fillStyle = css(K.luz, (0.35 + 0.4 * noite) * (1 - u) * ida * (0.5 + 0.5 * Math.sin(S.t * 6 + k)));
        brilho4(ctx, pts[k][0] + 10 * Math.sin(k + S.t), pts[k][1] + 14 * Math.cos(k * 1.3 + S.t), 3 + 3 * hash1(k));
      }
      brilhoRadial(ctx, pts[0][0], pts[0][1], 70, K.luzOuro, (0.18 + 0.3 * noite) * ida);
      ctx.restore();
    }
    function pombaGuia(ctx, S, tl) {
      const p = pombaTela(tl), p2 = pombaTela(tl + 0.05), voa = smooth(tVoo - 0.1, tVoo + 0.4, tl);
      const dir = p2.x >= p.x - 0.5 ? 1 : -1;
      if (voa < 0.5) { pomba(ctx, S, p.x, p.y, 0.62, 0, 0, -1); return; }
      pomba(ctx, S, p.x, p.y, 0.62, 3, 0.1 * Math.sin(S.t), dir);
    }

    // ---------------------------------------------------------------- paisagem contínua (paralaxe)
    function montesLonge(ctx, S, c, tint) {
      const g = ctx.createLinearGradient(0, 470, 0, 760);
      g.addColorStop(0, css(tint(ml(H('#cdcbf0'), S.ceu.mid, 0.45)))); g.addColorStop(1, css(tint(ml(H('#cdcbf0'), S.ceu.mid, 0.67))));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, 780);
      for (let x = -40; x <= S.W + 40; x += 12) { const X = x + c * 0.05; ctx.lineTo(x, 640 - 70 * Math.abs(Math.sin(X * 0.0022 + 1)) - 26 * Math.sin(X * 0.0071)); }
      ctx.lineTo(S.W + 40, 780); ctx.closePath(); ctx.fill();
      const g2 = ctx.createLinearGradient(0, 560, 0, 820);
      g2.addColorStop(0, css(tint(ml(H('#e0cfe8'), S.ceu.mid, 0.3)))); g2.addColorStop(1, css(tint(ml(H('#e8dcc8'), S.ceu.mid, 0.3))));
      ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(-40, 840);
      for (let x = -40; x <= S.W + 40; x += 12) { const X = x + c * 0.22; ctx.lineTo(x, 738 - 46 * Math.sin(X * 0.0016 + 2) - 20 * Math.sin(X * 0.0049)); }
      ctx.lineTo(S.W + 40, 840); ctx.closePath(); ctx.fill();
      // aldeias e oliveiras pequenas sobre as colinas do meio
      for (let k = Math.floor((c * 0.22 - 200) / 260); k < (c * 0.22 + S.W + 200) / 260; k++) {
        const X = k * 260 + 90 * hash1(k), x = X - c * 0.22, y = 742 - 46 * Math.sin(X * 0.0016 + 2) - 20 * Math.sin(X * 0.0049);
        if (hash1(k * 3.7) < 0.3) { AO.casinha(ctx, x, y + 8, 0.2, { w: 120, h: 90, tint, cor: H('#f6e8d8'), luz: S.noite * 0.8 }); AO.casinha(ctx, x + 26, y + 10, 0.17, { w: 110, h: 80, tint, cor: H('#f3e4dc'), luz: S.noite * 0.6 }); }
        else if (hash1(k * 1.3) < 0.55) PN.cipreste(ctx, x, y + 6, 0.34);
      }
    }
    function chao(ctx, S, c, tint) {
      const g = ctx.createLinearGradient(0, 860, 0, ALT);
      g.addColorStop(0, css(tint(H('#e9e3c2')))); g.addColorStop(0.4, css(tint(H('#dfe2c0')))); g.addColorStop(1, css(tint(H('#d2dcbc'))));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, ALT + 10);
      for (let x = -40; x <= S.W + 40; x += 16) ctx.lineTo(x, yG(x + c) - 18);
      ctx.lineTo(S.W + 40, ALT + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = css(tint(H('#c9dcb6')), 0.8); ctx.lineWidth = 2;               // tufos de capim
      for (let k = Math.floor((c - 40) / 46); k < (c + S.W + 40) / 46; k++) {
        const X = k * 46 + 20 * hash1(k), x = X - c, y = yG(X) - 14 + 50 * hash1(k * 2.1);
        for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(x + j * 3, y); ctx.lineTo(x + j * 6 + 2 * Math.sin(S.t + k), y - 12 - 4 * hash1(k + j)); ctx.stroke(); }
      }
    }
    const visivel = (x, m) => x > -(m || 600) && x < W + (m || 600);

    // ---------------------------------------------------------------- A. o terraço ao amanhecer: a menina com a harpa
    function lugarA(ctx, S, c, tint, tl) {
      const x0 = X_A - c; if (!visivel(x0, 1300)) return;
      PN.palmeira(ctx, x0 - 560, yG(X_A - 560), 1.2, { t: S.t });
      PN.oliveira(ctx, x0 + 520, yG(X_A + 520), 1.25, { t: S.t });
      AO.casinha(ctx, x0 - 330, yG(X_A - 330), 0.92, { w: 230, h: 170, tint, cor: H('#f3e4dc'), luz: S.noite });
      AO.casinha(ctx, x0 + 330, yG(X_A + 330), 0.92, { w: 240, h: 160, cupula: true, tint, cor: H('#f6e2d0'), luz: S.noite });
      AO.casinha(ctx, x0, yG(X_A), 1.0, { w: 300, h: 200, tint, cor: H('#f8ecdc'), luz: S.noite * 0.8 });
      const yr = yG(X_A) - 200;                                                        // o terraço da casa do meio
      ctx.fillStyle = css(tint(H('#efe2d2'))); ctx.fillRect(x0 - 150, yr - 16, 300, 16);
      // vizinhos que sobem aos terraços e acenam
      const viz = [[x0 - 390, yG(X_A - 330) - 170 * 0.92, 'mae', 0], [x0 - 280, yG(X_A - 330) - 170 * 0.92, 'menino', 0.6], [x0 + 300, yG(X_A + 330) - 160 * 0.92, 'pai', 1.2], [x0 + 400, yG(X_A + 330) - 160 * 0.92, 'menina', 1.9]];
      viz.forEach(([x, y, tipo, d], i) => {
        const a = smooth(tAssembleia + d, tAssembleia + d + 1.4, tl); if (a < 0.01) return;
        ctx.save(); ctx.beginPath(); ctx.rect(x - 120, y - 400, 240, 400); ctx.clip();
        PN.pessoa(ctx, x, y + (1 - a) * 90, 0.86, { tipo, dir: i < 2 ? 1 : -1, bracos: a * (0.5 + 0.4 * Math.sin(S.t * 2 + i)), olhar: 0.4, veu: tipo === 'mae', t: S.t });
        ctx.restore();
      });
      const toca = smooth(tHalelu[0] - 2, tHalelu[0], tl);
      musico(ctx, S, x0 - 40, yr, 0.95, { tipo: 'menina', inst: 'harpa', toca, ph: 0.3, olhar: 0.3 * smooth(tVoo, tVoo + 2, tl), nNotas: 4 });
    }

    // ---------------------------------------------------------------- B. a rua da aldeia: saem de casa, o velho se levanta
    function lugarB(ctx, S, c, tint, tl) {
      const x0 = X_B - c; if (!visivel(x0, 1200)) return;
      const casas = [[-620, 210, 160, false, '#f6e8d8'], [-330, 250, 190, true, '#f8ecdc'], [40, 230, 170, false, '#f3e4dc'], [380, 270, 200, false, '#f6e2d0'], [690, 220, 150, true, '#efe6dc']];
      for (const [dx, w, h, cup, cor] of casas) AO.casinha(ctx, x0 + dx, yG(X_B + dx) - 6, 0.9, { w, h, cupula: cup, tint, cor: H(cor), luz: S.noite });
      AO.varal(ctx, x0 - 300, yG(X_B - 330) - 150, x0 + 20, yG(X_B + 40) - 140, S.t, tint);
      PN.forno(ctx, x0 + 560, yG(X_B + 560), 0.8, { t: S.t, fogo: 0.8 });
      PN.cesto(ctx, x0 + 470, yG(X_B + 470) - 4, 1.2, 1);
      // o banco e o velho que se levanta
      const xb = x0 - 120, yb = yG(X_B - 120);
      ctx.fillStyle = css(tint(H('#d9b08f'))); ctx.fillRect(xb - 60, yb - 40, 120, 10); ctx.fillRect(xb - 52, yb - 30, 8, 30); ctx.fillRect(xb + 44, yb - 30, 8, 30);
      const lev = smooth(tLevante, tLevante + 1.6, tl);
      PN.pessoa(ctx, xb, yb, 1.02, { tipo: 'pai', cor: H('#d9ccf2'), dir: 1, sentado: 1 - lev, bracos: smooth(tLevante + 1.2, tLevante + 2.4, tl) * (0.75 + 0.2 * Math.sin(S.t * 1.6)), olhar: lev, t: S.t });
      // a mãe que acena da porta e as crianças que saem correndo e brincam
      dancante(ctx, S, x0 + 300, yG(X_B + 300), 1.0, { tipo: 'mae', veu: true, dir: -1, en: smooth(tAlegria, tAlegria + 2, tl), pula: 0.3, ph: 1, tamb: true, cor: TUN[4] });
      const sai = smooth(tAlegria - 0.5, tAlegria + 0.5, tl);
      for (let i = 0; i < 3; i++) {
        if (sai < 0.01) continue;
        const per = 7 + i, u = mod((tl - tAlegria) / per + i * 0.33, 1), ida = u < 0.5, X = X_B - 500 + 900 * (ida ? u * 2 : 2 - u * 2), x = X - c, d = ida ? 1 : -1;
        PN.pessoa(ctx, x, yG(X) + 18 + i * 8, 0.78, { tipo: i % 2 ? 'menina' : 'menino', dir: d, andar: 1, fase: d * X / 9, bracos: 0.4 * (i === 1), t: S.t, alfa: sai });
      }
    }

    // ---------------------------------------------------------------- C. a fonte: as mulheres dançam com tamborins
    function lugarC(ctx, S, c, tint, tl) {
      const x0 = X_C - c; if (!visivel(x0, 1200)) return;
      const yb = yG(X_C);
      // rochedo com a nascente e o tanque de pedra
      // rochedo em blocos, com faces de luz e sombra, musgo e samambaias
      const RO = [[-330, -10], [-300, -120], [-250, -190], [-170, -232], [-120, -214], [-60, -250], [-10, -200], [40, -150], [70, -60], [80, -10]];
      ctx.fillStyle = css(tint(H('#e4d8d6'))); ctx.beginPath(); ctx.moveTo(x0 + RO[0][0], yb + RO[0][1]); for (const [dx, dy] of RO) ctx.lineTo(x0 + dx, yb + dy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = css(tint(H('#cdbfcb'))); ctx.beginPath(); ctx.moveTo(x0 - 60, yb - 250); ctx.lineTo(x0 - 10, yb - 200); ctx.lineTo(x0 + 40, yb - 150); ctx.lineTo(x0 + 70, yb - 60); ctx.lineTo(x0 + 80, yb - 10); ctx.lineTo(x0 - 40, yb - 10); ctx.lineTo(x0 - 70, yb - 140); ctx.closePath(); ctx.fill();
      ctx.fillStyle = css(tint(H('#f2e9e4')), 0.8); ctx.beginPath(); ctx.moveTo(x0 - 300, yb - 120); ctx.lineTo(x0 - 250, yb - 190); ctx.lineTo(x0 - 170, yb - 232); ctx.lineTo(x0 - 200, yb - 140); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = css(tint(H('#c3b4c2')), 0.6); ctx.lineWidth = 2;
      for (const [a0, b0, a1, b1] of [[-290, -70, -150, -90], [-230, -150, -110, -170], [-140, -60, -40, -80], [-200, -200, -120, -205]]) { ctx.beginPath(); ctx.moveTo(x0 + a0, yb + b0); ctx.lineTo(x0 + a1, yb + b1); ctx.stroke(); }
      for (let i = 0; i < 9; i++) { ctx.fillStyle = css(tint([H('#b9dcbc'), H('#a9d6bd'), H('#c9e6c4')][i % 3])); ctx.beginPath(); ctx.ellipse(x0 - 280 + i * 42, yb - 12 - 18 * hash1(i * 3) - (i > 2 && i < 6 ? 0 : 0), 26, 10, 0.3 * Math.sin(i), 0, TAU); ctx.fill(); }
      for (const [dx, dy] of [[-170, -236], [-120, -218], [-60, -254]]) { ctx.fillStyle = css(tint(H('#b9dcbc'))); ctx.beginPath(); ctx.ellipse(x0 + dx, yb + dy, 22, 8, 0, 0, TAU); ctx.fill(); }
      PN.oliveira(ctx, x0 - 380, yb, 1.1, { t: S.t });
      const jorra = 1 + 0.6 * pulso(tFonte, 0.6, 5, tl);
      ctx.strokeStyle = css(tint(H('#bfe3ea')), 0.9); ctx.lineWidth = 10 * jorra; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0 - 40, yb - 150); ctx.quadraticCurveTo(x0 + 20 * jorra, yb - 150, x0 + 36 * jorra, yb - 40); ctx.stroke();
      ctx.fillStyle = css(tint(H('#efe6dc'))); ctx.beginPath(); ctx.ellipse(x0 + 60, yb - 22, 190, 34, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = css(tint(H('#a8d8e8'))); ctx.beginPath(); ctx.ellipse(x0 + 60, yb - 28, 168, 22, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { const u = mod(S.t * 0.5 + i / 12, 1); ctx.fillStyle = css(K.luz, (0.4 + 0.5 * pulso(tFonte, 0.6, 5, tl)) * Math.sin(Math.PI * u)); brilho4(ctx, x0 + 60 + 150 * Math.sin(i * 2.4), yb - 28 + 14 * Math.cos(i * 1.9) - u * 30 * jorra, 4 + 3 * (i % 2)); }
      brilhoRadial(ctx, x0 + 40, yb - 60, 260, K.luzOuro, 0.4 * pulso(tFonte, 0.6, 5, tl));
      ctx.restore();
      // flores que se abrem em volta da fonte
      for (let i = 0; i < 14; i++) { const X = X_C - 300 + i * 50 + 18 * hash1(i), ab = smooth(tFonte + i * 0.12, tFonte + 1.6 + i * 0.12, tl); AO.flor(ctx, X - c, yG(X) + 30 + 16 * hash1(i * 2), 0.9, ab, [K.rosa, H('#fbe3a8'), K.lilas][i % 3], S.t, tint); }
      // as dançarinas: chegam pela direita e dançam diante da fonte, girando
      const en = smooth(tDancemos - 1, tDancemos + 1.5, tl);
      for (let i = 0; i < 4; i++) {
        const base = X_C + 300 + i * 120, X = base + 60 * Math.sin(S.t * 0.6 + i * 1.6) * en + (1 - en) * 500;
        const giro = en * (smooth(0, 1, mod(S.t * 0.25 + i * 0.25, 1)) * TAU);
        dancante(ctx, S, X - c, yG(X) + 12 + (i % 2) * 14, 0.98, { tipo: 'x', cor: TUN[(i * 3) % 8], veu: true, dir: -1, en, giro: i % 2 ? giro : 0, ph: i * 0.8, tamb: i !== 2, tint });
      }
      // o pai com a filha nos ombros? não: a menina dança perto do tanque
      dancante(ctx, S, x0 + 200, yb + 30, 0.86, { tipo: 'menina', dir: 1, en: smooth(tCelebremos - 1, tCelebremos + 1, tl), giro: S.t * 1.4, ph: 2 });
      const forca = pulso(tForca, 0.8, 5, tl);
      if (forca > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; raiosLocais(ctx, S, x0 + 60, yb - 140, forca); ctx.restore(); }
    }
    function raiosLocais(ctx, S, x, y, a) {
      for (let i = 0; i < 14; i++) {
        const an = -Math.PI / 2 + (i - 6.5) * 0.2 + 0.05 * Math.sin(S.t * 0.4), L = 260 + 80 * (i % 2);
        const g = ctx.createLinearGradient(x, y, x + Math.cos(an) * L, y + Math.sin(an) * L);
        g.addColorStop(0, css(K.luz, 0.28 * a)); g.addColorStop(1, css(K.luzOuro, 0));
        ctx.strokeStyle = g; ctx.lineWidth = 8 + 6 * (i % 2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); ctx.stroke();
      }
    }

    // ---------------------------------------------------------------- D. o trigal: ceifeiros erguem os feixes, ovelhas no monte
    function lugarD(ctx, S, c, tint, tl) {
      const x0 = X_D - c; if (!visivel(x0, 1500)) return;
      // o trigal (atrás) e o caminho
      for (let k = 0; k < 120; k++) {
        const X = X_D - 900 + k * 15 + 8 * hash1(k), x = X - c; if (!visivel(x, 40)) continue;
        const y = yG(X) - 6 - 22 * hash1(k * 1.9), hgt = 70 + 30 * hash1(k * 2.7), sw = 4 * Math.sin(S.t * 1.2 + X * 0.01);
        ctx.strokeStyle = css(tint(H('#e8cf94'))); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sw * 0.5, y - hgt * 0.5, x + sw, y - hgt); ctx.stroke();
        ctx.fillStyle = css(tint(H('#f2d796'))); ctx.beginPath(); ctx.ellipse(x + sw, y - hgt - 8, 4, 11, sw * 0.04, 0, TAU); ctx.fill();
      }
      for (let i = 0; i < 4; i++) { const X = X_D - 560 + i * 110; CN.feixeTrigo(ctx, X - c, yG(X) + 4, 1.0, tint, S.t); }
      // os ceifeiros
      const ergue = (k) => Math.max(pulso(tFilhos[0] + k * 0.3, 1, 5, tl), pulso(tFilhos[1] + k * 0.3, 1, 5, tl), 0.35 * pulso(tHalelu[1] + k * 0.3, 1, 4, tl));
      [[-260, 'pai', TUN[1]], [-90, 'x', TUN[6]], [80, 'mae', TUN[3]]].forEach(([dx, tipo, cor], i) => {
        const X = X_D + dx, e = ergue(i), x = X - c, y = yG(X) + 22;
        PN.pessoa(ctx, x, y, 1.02, { tipo, cor, veu: tipo === 'mae', dir: 1, maoAlvo: [lerp(46, 20, e), lerp(-90, -250, e)], maoAlvoTras: [lerp(20, 4, e), lerp(-80, -250, e)], olhar: e, inclina: 0.1 * (1 - e) * Math.sin(S.t * 1.4 + i), t: S.t });
        CN.feixeTrigo(ctx, x + lerp(46, 14, e), y + lerp(-60, -250, e) + 30, 0.7, tint, S.t);
      });
      // o pastorzinho com a flauta e as ovelhas que saltam
      const xp = x0 + 420, yp = yG(X_D + 420);
      ctx.fillStyle = css(tint(H('#e3d6d8'))); ctx.beginPath(); ctx.ellipse(xp, yp - 6, 60, 26, 0, Math.PI, 0); ctx.fill();
      musico(ctx, S, xp, yp - 26, 0.92, { tipo: 'menino', inst: 'flauta', toca: smooth(tIsrael[1] - 3, tIsrael[1], tl), ph: 1.3, dir: -1 });
      for (let i = 0; i < 5; i++) {
        const X = X_D + 560 + i * 95, salta = Math.max(pulso(tHalelu[1] + i * 0.25, 0.4, 1.2, tl), pulso(tHalelu[1] + 1.6 + i * 0.25, 0.4, 1.2, tl));
        S23.ovelha(ctx, X - c, yG(X) + 26 + (i % 2) * 14 - 50 * salta, 0.72, { dir: i % 2 ? -1 : 1, t: S.t + i, olha: salta });
      }
    }

    // ---------------------------------------------------------------- E. o lago: os pescadores e a rede cheia
    function lugarE(ctx, S, c, tint, tl) {
      const x0 = X_E - c; if (!visivel(x0, 1600)) return;
      const L0 = x0 - 1000, L1 = x0 + 1000, yA = 790;
      const agua = tint(ml(H('#a8d8e8'), S.ceu.hor, 0.25)), fundo = tint(ml(H('#86bcd6'), S.ceu.mid, 0.2));
      const g = ctx.createLinearGradient(0, yA, 0, 900); g.addColorStop(0, css(agua)); g.addColorStop(1, css(fundo));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(L0, 900); ctx.quadraticCurveTo(L0 + 120, yA, L0 + 320, yA); ctx.lineTo(L1 - 320, yA); ctx.quadraticCurveTo(L1 - 120, yA, L1, 900); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = css(K.luz, 0.5); ctx.lineWidth = 2;
      for (let k = 0; k < 26; k++) { const y = yA + 8 + k * 4.2, xx = L0 + 260 + mod(k * 137 + S.t * 14 * (k % 2 ? 1 : -1), 1400); ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx + 30 + 20 * (k % 3), y); ctx.stroke(); }
      // o barco com os dois pescadores que puxam a rede
      const bx = x0 - 120, by = yA + 44 + 3 * Math.sin(S.t * 1.3), puxa = smooth(tNovo[0] - 0.5, tNovo[0] + 3.5, tl);
      AO.barco(ctx, bx, by, 0.78, { parte: 'tras', vela: 1, tint, t: S.t });
      PN.pessoa(ctx, bx - 60, by - 22, 0.7, { tipo: 'pai', dir: 1, maoAlvo: [60, lerp(-60, -110, puxa)], maoAlvoTras: [40, lerp(-50, -100, puxa)], olhar: 0.3 * puxa, inclina: -0.1 * puxa, t: S.t });
      PN.pessoa(ctx, bx + 40, by - 22, 0.7, { tipo: 'x', cor: TUN[7], dir: 1, maoAlvo: [60, lerp(-60, -120, puxa)], inclina: -0.12 * puxa, t: S.t });
      // a rede que sobe cheia de peixes que brilham
      const rx = bx + 150, ry = by - 6 - 70 * puxa;
      ctx.strokeStyle = css(tint(H('#efe3cf')), 0.85); ctx.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(bx + 70, by - 40); ctx.quadraticCurveTo(rx + (i - 3) * 14, ry + 40, rx + (i - 3) * 22, ry + 70); ctx.stroke(); }
      for (let i = 0; i < 9; i++) AO.peixe(ctx, rx + (i - 4) * 16 + 4 * Math.sin(S.t * 6 + i), ry + 56 + (i % 3) * 8, 0.55 * puxa, Math.sin(S.t * 5 + i) * 0.5, [H('#f6b8c4'), H('#fbd9a6'), H('#b9d6f6')][i % 3], tint);
      AO.barco(ctx, bx, by, 0.78, { parte: 'frente', tint });
      // peixes que saltam e corações de luz
      for (let i = 0; i < 6; i++) {
        const t0 = tCoracao[0] + i * 0.7, u = clamp((tl - t0) / 1.4); if (u <= 0 || u >= 1) continue;
        const X = x0 + 200 + i * 110, y = yA + 30 - 120 * Math.sin(Math.PI * u);
        AO.peixe(ctx, X + 80 * u, y, 0.9, -Math.PI * 0.4 + Math.PI * 0.8 * u, [H('#f6b8c4'), H('#fbd9a6'), H('#c4ebcb')][i % 3], tint);
      }
      const co = pulso(tCoracao[0], 1, 5, tl); if (co > 0.01) PN.coracao(ctx, bx + 10, by - 190 - 30 * co, 26, co, S.t);
      // a praia: areia, juncos e as crianças com a mãe
      ctx.fillStyle = css(tint(H('#f2e2c4'))); ctx.beginPath(); ctx.moveTo(L0 - 200, ALT); ctx.lineTo(L0 - 60, 905); ctx.quadraticCurveTo(x0, 870, L1 + 60, 905); ctx.lineTo(L1 + 200, ALT); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 10; i++) { const xr = L0 + 200 + i * 40 + (i > 4 ? 1200 : 0); ctx.strokeStyle = css(tint(H('#b9d6b0'))); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xr, 905); ctx.quadraticCurveTo(xr + 4 * Math.sin(S.t + i), 860, xr + 8 * Math.sin(S.t * 0.8 + i), 820 - 20 * hash1(i)); ctx.stroke(); }
      const en = smooth(tCoracao[0] - 1, tCoracao[0] + 1, tl);
      dancante(ctx, S, x0 + 360, 960, 0.86, { tipo: 'menino', dir: -1, en, giro: S.t * 1.2, ph: 0.4 });
      dancante(ctx, S, x0 + 470, 970, 0.86, { tipo: 'menina', dir: -1, en, ph: 1.7, bracos: en });
      dancante(ctx, S, x0 + 600, 965, 1.0, { tipo: 'mae', veu: true, dir: -1, en: smooth(tAlegra[0] - 1, tAlegra[0] + 1, tl), ph: 0.9, tamb: true, cor: TUN[5] });
    }

    // ---------------------------------------------------------------- F. a festa no olival: a banda, os pares e o pastorzinho
    function lugarF(ctx, S, c, tint, tl) {
      const x0 = X_F - c; if (!visivel(x0, 1300)) return;
      for (const [dx, s] of [[-640, 1.3], [-420, 1.0], [520, 1.15], [760, 1.35]]) PN.oliveira(ctx, x0 + dx, yG(X_F + dx), s, { t: S.t });
      const toca = smooth(tTamb - 3, tTamb, tl), en = smooth(tTamb - 1, tTamb + 1.5, tl);
      // a banda sentada numa pedra (à esquerda)
      ctx.fillStyle = css(tint(H('#e6dad6'))); ctx.beginPath(); ctx.ellipse(x0 - 300, yG(X_F - 300) - 4, 230, 28, 0, Math.PI, 0); ctx.fill();
      musico(ctx, S, x0 - 420, yG(X_F - 420) - 22, 1.0, { tipo: 'pai', inst: 'harpa', toca, ph: 0.2, cor: TUN[2] });
      musico(ctx, S, x0 - 300, yG(X_F - 300) - 24, 1.0, { tipo: 'x', cor: TUN[1], inst: 'flauta', toca, ph: 1.1 });
      musico(ctx, S, x0 - 180, yG(X_F - 180) - 22, 1.0, { tipo: 'mae', veu: true, inst: 'tambor', toca, ph: 2.2 });
      // os pares que dançam girando; na dança que sobe ao céu, as fagulhas de luz sobem
      for (let i = 0; i < 4; i++) {
        const X = X_F + 30 + i * 130, giro = (S.t * 1.3 + i * 0.7) * smooth(tDanca - 1, tDanca + 1, tl);
        dancante(ctx, S, X - c, yG(X) + 16 + (i % 2) * 12, 1.0, { tipo: i % 2 ? 'mae' : 'x', veu: i % 2 === 1, cor: TUN[(i * 2 + 1) % 8], dir: i % 2 ? -1 : 1, en, giro, ph: i * 1.1, tamb: i === 1 });
      }
      const sobe = smooth(tDanca, tDanca + 2, tl) * (1 - smooth(tReveste + 4, tReveste + 8, tl));
      if (sobe > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const u = mod(S.t * 0.22 + hash1(i), 1); ctx.fillStyle = css([K.luz, K.luzOuro, K.rosa][i % 3], 0.8 * sobe * Math.sin(Math.PI * u)); brilho4(ctx, x0 + 40 + 520 * hash1(i * 3) + 30 * Math.sin(u * 6 + i), 900 - u * 620, 4 + 4 * (i % 3)); } ctx.restore(); }
      // o agrado: uma luz quente que passa sobre o povo
      const ag = pulso(tAgrada[0], 1.2, 5, tl); if (ag > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; brilhoRadial(ctx, x0, 820, 700, K.luzOuro, 0.22 * ag); ctx.restore(); }
      // o pastorzinho humilde, de túnica simples, que recebe a veste de luz e a guirlanda
      const xh = x0 + 640, yh = yG(X_F + 640) + 20, rv = smooth(tReveste, tReveste + 2.5, tl);
      revestir(ctx, S, xh, yh, win(tReveste - 0.5, tReveste + 1, tReveste + 6, tReveste + 10, tl), 140);
      PN.pessoa(ctx, xh, yh, 0.95, { tipo: 'x', cor: ml(H('#e2dacb'), H('#fffaf0'), rv), dir: -1, bracos: rv * 0.7, olhar: rv, t: S.t });
      CN.guirlanda(ctx, xh, yh - 130 * 0.95, 20, rv, S.t);
      S23.ovelha(ctx, xh + 90, yh + 10, 0.62, { dir: -1, t: S.t, olha: rv });
    }

    // ---------------------------------------------------------------- G. a cabana de ramos no vinhedo ao pôr do sol
    function lugarG(ctx, S, c, tint, tl) {
      const x0 = X_G - c; if (!visivel(x0, 1300)) return;
      for (let k = 0; k < 16; k++) {                                                    // fileiras de videiras
        const X = X_G - 900 + k * 120, x = X - c, y = yG(X) - 8;
        ctx.strokeStyle = css(tint(H('#bf9474'))); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 90); ctx.stroke();
        for (let j = 0; j < 5; j++) { ctx.fillStyle = css(tint([H('#b9dcbc'), H('#a9d6bd')][j % 2])); ctx.beginPath(); ctx.ellipse(x - 40 + j * 20, y - 92 + 6 * Math.sin(j * 2), 22, 14, 0, 0, TAU); ctx.fill(); }
        ctx.fillStyle = css(tint(H('#c9a6e0'))); for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x - 24 + j * 22, y - 70 + 4 * (j % 2), 6, 0, TAU); ctx.fill(); }
      }
      if (Math.abs(x0) > 2200) return;
      CN.caba(ctx, x0, yG(X_G) + 4, 1.0, { tint, w: 420, h: 230, t: S.t });
      const acende = smooth(tAmanhecer - 0.5, tAmanhecer + 2, tl);
      for (let i = 0; i < 3; i++) { const lx = x0 - 150 + i * 150; ctx.strokeStyle = css(tint(H('#c9b29c'))); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, yG(X_G) - 226); ctx.lineTo(lx, yG(X_G) - 170); ctx.stroke(); if (acende > 0.02) PN.lamparina(ctx, lx, yG(X_G) - 160, 1.2 * acende, S.t); }
      const yb = yG(X_G) + 20, toca = smooth(tFieis - 2, tFieis + 1, tl);
      CN.esteira(ctx, x0, yb - 6, 1.6, H('#f2d9c4'), tint);
      musico(ctx, S, x0 - 140, yb, 1.0, { tipo: 'pai', cor: TUN[5], inst: 'harpa', toca, ph: 0.6, olhar: pulso(tPresenca, 1, 5, tl) });
      PN.pessoa(ctx, x0 - 20, yb, 1.0, { tipo: 'mae', dir: 1, sentado: 1, veu: true, maos: pulso(tPresenca, 1, 5, tl), inclina: 0.05 * Math.sin(S.t * 1.6), olhar: 0.5 * pulso(tPresenca, 1, 5, tl), t: S.t });
      PN.pessoa(ctx, x0 + 80, yb + 6, 0.9, { tipo: 'menina', dir: -1, sentado: 1, bracos: 0.5 + 0.4 * Math.sin(S.t * 2), t: S.t });
      musico(ctx, S, x0 + 170, yb + 4, 0.9, { tipo: 'menino', inst: 'tambor', toca, ph: 2.4, dir: -1 });
      const pr = pulso(tPresenca, 1.2, 5, tl); if (pr > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; feixe(ctx, x0 + 80, -80, x0, yb - 120, 40, 260, 0.16 * pr); ctx.restore(); }
    }

    // ---------------------------------------------------------------- H. a fogueira na noite: músicos, pares e a avó revestida
    function lugarH(ctx, S, c, tint, tl) {
      const x0 = X_H - c; if (!visivel(x0, 1300)) return;
      // o muro do pátio e o cordão de lamparinas
      { const yw = yG(X_H) - 30, hw = 130;
        ctx.fillStyle = css(tint(H('#efe2d2'))); ctx.fillRect(x0 - 760, yw - hw, 1520, hw);
        ctx.fillStyle = css(tint(H('#e6d6c8'))); ctx.fillRect(x0 - 770, yw - hw - 12, 1540, 14);
        ctx.strokeStyle = css(tint(H('#dccbbd')), 0.8); ctx.lineWidth = 1.5;
        for (let r = 0; r < 4; r++) { const y = yw - hw + 8 + r * 32; ctx.beginPath(); ctx.moveTo(x0 - 760, y); ctx.lineTo(x0 + 760, y); ctx.stroke(); for (let k = 0; k < 24; k++) { const x = x0 - 760 + k * 66 + (r % 2) * 33; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke(); } }
        PN.cipreste(ctx, x0 - 700, yw - hw, 0.8); PN.cipreste(ctx, x0 + 690, yw - hw, 0.9); PN.palmeira(ctx, x0 + 560, yw - hw + 10, 0.9, { t: S.t }); }
      ctx.strokeStyle = css(tint(H('#c9b29c')), 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0 - 700, yG(X_H) - 230); ctx.quadraticCurveTo(x0, yG(X_H) - 150, x0 + 700, yG(X_H) - 230); ctx.stroke();
      for (let k = 0; k < 9; k++) { const u = k / 8, lx = lerp(x0 - 700, x0 + 700, u), ly = lerp(yG(X_H) - 230, yG(X_H) - 230, u) + 80 * 4 * u * (1 - u) * 0.98 - 4; PN.lamparina(ctx, lx, ly + 18, 0.9, S.t + k); }
      CN.fogueira(ctx, x0 + 60, yG(X_H) + 30, 1.0, S.t, 1);
      const toca = smooth(tNome - 3, tNome, tl), forte = 0.6 + 0.4 * smooth(tTambor - 1, tTambor + 1, tl);
      musico(ctx, S, x0 - 470, yG(X_H - 470) + 10, 1.0, { tipo: 'pai', inst: 'harpa', toca, ph: 0.2, cor: TUN[3] });
      musico(ctx, S, x0 - 350, yG(X_H - 350) + 10, 1.0, { tipo: 'x', inst: 'flauta', toca, ph: 0.7, cor: TUN[0] });
      for (let i = 0; i < 4; i++) {
        const X = X_H + 370 + i * 115, giro = S.t * (1.1 + 0.2 * i) * smooth(tNome - 1, tNome + 1, tl);
        dancante(ctx, S, X - c, yG(X) + 18 + (i % 2) * 10, 1.0, { tipo: i % 2 ? 'mae' : 'x', veu: i % 2 === 1, cor: TUN[(i * 3 + 2) % 8], dir: -1, en: toca, giro, ph: i, tamb: i % 2 === 1, tint });
      }
      for (let i = 0; i < 2; i++) dancante(ctx, S, x0 + 170 + i * 95, yG(X_H) + 52, 0.82, { tipo: i ? 'menina' : 'menino', dir: 1, en: toca * forte, giro: S.t * 1.5 + i, ph: 2 + i });
      // a avó humilde, sentada junto ao muro, recebe o manto de luz
      const xv = x0 - 190, yv = yG(X_H - 190) + 4, ad = smooth(tAdorna, tAdorna + 2.5, tl);
      revestir(ctx, S, xv, yv, win(tAdorna - 0.5, tAdorna + 1, tAdorna + 6, tAdorna + 10, tl), 110);
      PN.pessoa(ctx, xv, yv, 1.0, { tipo: 'x', cor: ml(H('#d8d0c8'), H('#fff5e0'), ad), veu: true, manto: ml(H('#e2dacb'), H('#fffaf0'), ad), dir: 1, sentado: 1, maos: 1 - ad, bracos: ad * 0.6, olhar: ad, t: S.t });
      CN.guirlanda(ctx, xv, yv - 96, 18, ad, S.t);
    }

    // ---------------------------------------------------------------- I. os terraços à noite: cantam deitados nas esteiras
    function lugarI(ctx, S, c, tint, tl) {
      const x0 = X_I - c; if (!visivel(x0, 1400)) return;
      const tet = [[-520, 270, 150, -1], [-120, 340, 120, 1], [340, 300, 160, 1], [720, 240, 130, -1]];
      for (const [dx, w, h] of tet) AO.casinha(ctx, x0 + dx, yG(X_I + dx), 1.0, { w, h, tint, cor: H('#f3e6da'), luz: 0.9 });
      const ent = smooth(tExultem - 2, tExultem + 1, tl), deita = smooth(tLeitos - 0.5, tLeitos + 1.8, tl), voz = smooth(tGarganta - 1, tGarganta + 1, tl);
      tet.forEach(([dx, w, h, d], i) => {
        const xr = x0 + dx, yr = yG(X_I + dx) - h;
        ctx.fillStyle = css(tint(H('#efe2d2'))); ctx.fillRect(xr - w / 2, yr - 14, w, 14);
        CN.esteira(ctx, xr, yr - 4, w / 220, [H('#f2d9c4'), H('#e3d6f2'), H('#d6ecdf'), H('#f6dcc8')][i], tint);
        PN.lamparina(ctx, xr + d * (w / 2 - 24), yr - 14, 1.0, S.t + i);
        if (i === 0) { BS.dormindo(ctx, xr - 30, yr - 10, 1.0, { dir: 1, t: S.t, cor: H('#f6c8d6'), menor: true, alfa: deita }); PN.pessoa(ctx, xr + 50, yr - 8, 0.95, { tipo: 'mae', veu: true, dir: -1, sentado: 1, maos: 0.6, inclina: 0.06 * Math.sin(S.t * 1.2), olhar: 0.6 * voz, t: S.t, alfa: ent }); }
        if (i === 1) musico(ctx, S, xr - 40, yr - 8, 0.95, { tipo: 'pai', inst: 'harpa', toca: ent * (0.5 + 0.5 * voz), ph: 0.4, cor: TUN[5], olhar: 0.5 * voz, nNotas: 3 + Math.round(2 * voz) });
        if (i === 1) { BS.dormindo(ctx, xr + 70, yr - 10, 0.9, { dir: -1, t: S.t + 2, cor: H('#c8d6f6'), menor: true, alfa: deita }); }
        if (i === 2) { PN.pessoa(ctx, xr - 60, yr - 8, 0.95, { tipo: 'x', cor: TUN[2], dir: 1, sentado: 1, bracos: voz * (0.6 + 0.3 * Math.sin(S.t * 1.4)), olhar: 0.7, t: S.t, alfa: ent }); PN.pessoa(ctx, xr + 40, yr - 8, 0.95, { tipo: 'x', cor: TUN[4], veu: true, dir: -1, sentado: 1, maos: 1 - voz, bracos: voz * 0.7, olhar: 0.7, t: S.t, alfa: ent }); }
        if (i === 3) { BS.dormindo(ctx, xr, yr - 10, 1.0, { dir: -1, t: S.t + 1, cor: H('#f9e1a0'), alfa: deita }); }
      });
      // estrela cadente e vaga-lumes
      const ec = clamp((tl - tExultem - 0.3) / 1.6);
      if (ec > 0 && ec < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sx = 1500 - 900 * ec, sy = 140 + 260 * ec; const g = ctx.createLinearGradient(sx, sy, sx + 220, sy - 70); g.addColorStop(0, css(K.luz, 0.9 * Math.sin(Math.PI * ec))); g.addColorStop(1, css(K.luz, 0)); ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 220, sy - 70); ctx.stroke(); ctx.restore(); }
      vagalumes(ctx, S, smooth(tHalelu[2] - 2, tHalelu[2] + 1, tl) * (1 - smooth(tNunca + 4, tFlorescer + 2, tl)), 0, W, 640, 980);
    }

    // ---------------------------------------------------------------- J. o amendoal que floresce na madrugada
    function lugarJ(ctx, S, c, tint, tl) {
      const x0 = X_J - c; if (!visivel(x0, 1400)) return;
      const flo = smooth(tFlorescer, tFlorescer + 4, tl);
      for (const [dx, s] of [[-600, 0.6], [-280, 0.7], [300, 0.66], [700, 0.58]]) AO.arvoreEstacoes(ctx, x0 + dx, yG(X_J + dx) + 4, s, { est: 3 + flo, t: S.t, tint, cresce: 1 });
      for (let i = 0; i < 18; i++) { const X = X_J - 700 + i * 80, ab = smooth(tFlorescer + 0.6 + i * 0.1, tFlorescer + 2.5 + i * 0.1, tl); AO.flor(ctx, X - c, yG(X) + 26 + 18 * hash1(i), 0.9, ab, [K.rosa, H('#fff1d6'), K.lilas][i % 3], S.t, tint); }
      // o velho humilde sob a amendoeira, com o cajado: as pétalas caem sobre ele e ele se alegra
      const xv = x0 - 120, yv = yG(X_J - 120) + 18, al = smooth(tHumildes, tHumildes + 2, tl);
      ctx.strokeStyle = css(tint(H('#bf9474'))); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(xv + 46, yv); ctx.lineTo(xv + 56 + 40 * al, yv - 170 - 30 * al); ctx.stroke();
      PN.pessoa(ctx, xv, yv, 1.0, { tipo: 'pai', cor: ml(H('#d6d0c4'), H('#fff5e0'), al), dir: 1, sentado: 1 - al, bracos: al * (0.6 + 0.2 * Math.sin(S.t * 1.5)), olhar: al, t: S.t });
      CN.guirlanda(ctx, xv, yv - 182, 20, al, S.t);
      revestir(ctx, S, xv, yv, win(tHumildes - 0.5, tHumildes + 1, tHumildes + 5, tHumildes + 9, tl), 150);
      // a família que passa colhendo flores
      dancante(ctx, S, x0 + 470, yG(X_J + 470) + 22, 1.0, { tipo: 'mae', veu: true, dir: -1, en: flo, pula: 0.2, ph: 0.5, cor: TUN[4] });
      dancante(ctx, S, x0 + 360, yG(X_J + 360) + 30, 0.84, { tipo: 'menina', dir: -1, en: flo, giro: S.t * 1.2, ph: 1.4 });
    }

    // ---------------------------------------------------------------- K/L. a estrada para Jerusalém, a porta e a praça
    const NPOVO = 22, rP = mulberry32(149);
    const POVO = Array.from({ length: NPOVO }, (_, i) => {
      const fila = i % 3, Xf = X_L - 760 + (i / (NPOVO - 1)) * 1500 + 40 * (rP() - 0.5);
      const tChega = tHalelu[4] - 6 + 16 * rP(), vel = 52 + 14 * rP(), tParte = tChega - 1500 / 60 - 10 * rP();
      const tipos = ['x', 'mae', 'pai', 'menino', 'menina', 'x', 'mae'];
      return { Xf, fila, tChega, tParte, X0: Xf - vel * (tChega - tParte), tipo: tipos[i % 7], cor: TUN[i % 8], tamb: i % 5 === 1, ramo: i % 4 === 2, ph: rP() * TAU };
    });
    function cidade(ctx, S, c, tint, tl) {
      const xL = X_L - c; if (xL > W + 2600) return;
      // o monte da cidade, as casas e o templo (atrás)
      const yM = 800, cx = xL;
      ctx.fillStyle = css(tint(H('#e9dcc8'))); ctx.beginPath(); ctx.moveTo(cx - 1500, 900); ctx.quadraticCurveTo(cx - 900, yM - 120, cx, yM - 150); ctx.quadraticCurveTo(cx + 900, yM - 120, cx + 1500, 900); ctx.closePath(); ctx.fill();
      const rc = mulberry32(7);
      for (let k = 0; k < 34; k++) {
        const u = rc(), X = cx - 1150 + 2300 * u, hh = (1 - Math.pow((X - cx) / 1300, 2)) * 150;
        if (Math.abs(X - cx) < 230) continue;
        AO.casinha(ctx, X, 860 - hh + 30 * rc(), 0.42, { w: 120 + 80 * rc(), h: 90 + 60 * rc(), cupula: rc() < 0.25, tint, cor: H(['#f6e8d8', '#f8ecdc', '#f3e4dc', '#efe6dc'][k % 4]), luz: S.noite });
      }
      ctx.fillStyle = css(tint(H('#e9dccb'))); ctx.beginPath(); ctx.roundRect(cx - 230, yM - 170, 460, 40, 6); ctx.fill();
      PN.templo(ctx, cx, yM - 160, 0.6, { t: S.t, brilho: 0.35 + 0.5 * smooth(tSobeCoroa, tSobeCoroa + 6, tl), noite: S.noite });
      // a muralha ao pé do monte
      ctx.fillStyle = css(tint(H('#eadccc'))); ctx.fillRect(cx - 1700, 830, 3400, 60);
      for (let k = 0; k < 60; k++) ctx.fillRect(cx - 1700 + k * 58, 814, 30, 18);
      ctx.strokeStyle = css(tint(H('#d6c6bc')), 0.6); ctx.lineWidth = 1.5; for (let k = 0; k < 60; k++) { ctx.beginPath(); ctx.moveTo(cx - 1680 + k * 58, 846); ctx.lineTo(cx - 1680 + k * 58, 880); ctx.stroke(); }
      // a praça de pedra
      if (Math.abs(xL - 960) < 2400) {
        ctx.fillStyle = css(tint(H('#efe4d6'))); ctx.beginPath(); ctx.moveTo(X_PORTA - c + 60, 900); ctx.lineTo(xL + 1400, 900); ctx.lineTo(xL + 1500, ALT); ctx.lineTo(X_PORTA - c, ALT); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = css(tint(H('#ddd0c2')), 0.7); ctx.lineWidth = 1.5;
        for (let k = 0; k < 5; k++) { const y = 912 + k * 36; ctx.beginPath(); ctx.moveTo(X_PORTA - c + 40, y); ctx.lineTo(xL + 1450, y); ctx.stroke(); }
      }
    }
    function porta(ctx, S, c, tint) {
      const x = X_PORTA - c; if (!visivel(x, 400)) return;
      ctx.fillStyle = css(tint(H('#eadccc')));
      ctx.fillRect(x - 150, 600, 110, 400); ctx.fillRect(x + 40, 600, 110, 400);
      for (let k = 0; k < 4; k++) { ctx.fillRect(x - 150 + k * 30, 578, 18, 24); ctx.fillRect(x + 40 + k * 30, 578, 18, 24); }
      ctx.beginPath(); ctx.moveTo(x - 40, 760); ctx.lineTo(x - 40, 690); ctx.quadraticCurveTo(x, 640, x + 40, 690); ctx.lineTo(x + 40, 760); ctx.lineTo(x + 40, 600); ctx.lineTo(x - 40, 600); ctx.closePath(); ctx.fill();
      ctx.fillStyle = css(tint(H('#d9c9bd'))); ctx.fillRect(x + 100, 600, 50, 400); ctx.fillRect(x - 90, 600, 50, 400);
      for (let k = 0; k < 9; k++) { ctx.strokeStyle = css(tint(H('#d6c6bc')), 0.6); ctx.beginPath(); ctx.moveTo(x - 150, 630 + k * 40); ctx.lineTo(x - 40, 630 + k * 40); ctx.moveTo(x + 40, 630 + k * 40); ctx.lineTo(x + 150, 630 + k * 40); ctx.stroke(); }
      // ramos de palmeira na porta
      for (const sx of [-1, 1]) { ctx.strokeStyle = css(tint(H('#a9d6bd'))); ctx.lineWidth = 4; for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.moveTo(x + sx * 46, 690); ctx.quadraticCurveTo(x + sx * (70 + j * 8), 690 + j * 10, x + sx * (60 + j * 12), 740 + j * 6); ctx.stroke(); } }
    }
    function povo(ctx, S, c, tint, tl, filaDe) {
      for (const p of POVO) {
        if (p.fila !== filaDe) continue;
        const k = rampa(p.tParte, p.tChega, tl, 1.2), X = lerp(p.X0, p.Xf, k), x = X - c; if (!visivel(x, 150)) continue;
        const andando = k > 0.001 && k < 0.999, festa = smooth(tFinalDanca, tFinalDanca + 3, tl) * (1 - smooth(tUltimo - 1, tUltimo + 2, tl));
        const y = 930 + p.fila * 34, s = 0.9 + p.fila * 0.07;
        if (andando) {
          PN.pessoa(ctx, x, y, s, { tipo: p.tipo, cor: p.cor, veu: p.tipo === 'mae', dir: 1, andar: 1, fase: X / (p.tipo === 'menino' || p.tipo === 'menina' ? 9 : 15), t: S.t, maoAlvo: p.ramo ? [44, -200] : undefined });
          if (p.ramo) ramo(ctx, x + 44 * s, y - 200 * s, s, tint, S.t + p.ph);
        } else {
          const levanta = smooth(tShiru[4], tShiru[4] + 2, tl) * (1 - festa) + smooth(tHalelu[6], tHalelu[6] + 2, tl);
          dancante(ctx, S, x, y, s, { tipo: p.tipo, cor: p.cor, veu: p.tipo === 'mae', dir: X < X_L ? 1 : -1, en: Math.max(festa, 0.35), giro: festa * (S.t * 1.2 + p.ph) * (p.Xf % 3 < 1 ? 1 : 0), ph: p.ph, tamb: p.tamb, bracos: Math.max(clamp(levanta), festa * 0.6), olhar: Math.max(0.5, levanta), pula: festa, tint });
        }
      }
    }
    function ramo(ctx, x, y, s, tint, t) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.2 + 0.1 * Math.sin(t * 2));
      ctx.strokeStyle = css(tint(H('#a9d6bd'))); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -70); ctx.stroke();
      for (let j = 0; j < 7; j++) for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -10 - j * 9); ctx.quadraticCurveTo(sx * 16, -16 - j * 9, sx * 24, -4 - j * 9); ctx.stroke(); }
      ctx.restore();
    }
    // o povo que vem pelos caminhos dos montes, ao longe, na estrada para a cidade
    function caminhantesLonge(ctx, S, c, tint, tl) {
      const a = win(tShiru[3] - 6, tShiru[3], tHalelu[4], tHalelu[4] + 6, tl); if (a < 0.01) return;
      for (let i = 0; i < 14; i++) {
        const X = X_K - 1500 + i * 210 + 30 * (tl - tShiru[3]), x = X - c * 0.22 - (X_K - X_K * 0.22) + 0 ;
        const xs = mod(x + i * 40, W + 400) - 200, y = 742 - 46 * Math.sin((xs + c * 0.22) * 0.0016 + 2) - 20 * Math.sin((xs + c * 0.22) * 0.0049) + 6;
        PN.pessoa(ctx, xs, y, 0.22, { tipo: 'x', cor: TUN[i % 8], dir: 1, andar: 1, fase: (xs + c * 0.22) / 4, t: S.t, alfa: a });
      }
    }

    // ---------------------------------------------------------------- a coroa de luz sobre a cidade (Deus só como luz e coroa)
    const CORY = 690;
    function coroaFinal(ctx, S, c, tl) {
      const a = smooth(tSobeCoroa + 1, tShiru[4] + 1, tl); if (a < 0.01) return;
      const x = X_L - c, br = pulsos([tShiru[4], tHalelu[5], tShiru[5], tHalelu[6], tShiru[6], tHalelu[7]], 1, 5, tl);
      coroaLuz(ctx, S, x, CORY, 0.95, a * (0.85 + 0.15 * br), { raios: 0.5 + 0.5 * br });
      // as fitas que giram em volta da coroa
      ctx.save(); ctx.lineCap = 'round';
      for (let r = 0; r < 3; r++) for (let k = 0; k < 40; k++) {
        const an = S.t * 0.8 + r * TAU / 3 + k * 0.06, rr = 180 + 20 * r;
        ctx.strokeStyle = css(RIBC[(r * 2 + Math.floor(k / 6)) % 6], 0.55 * a * (1 - k / 40)); ctx.lineWidth = 8 * (1 - k / 40) + 1;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * rr, CORY + Math.sin(an) * rr * 0.32); ctx.lineTo(x + Math.cos(an + 0.06) * rr, CORY + Math.sin(an + 0.06) * rr * 0.32); ctx.stroke();
      }
      ctx.restore();
    }

    // ================================================================ o quadro
    const tFinalDanca = tShiru[5] + 6, tUltimo = tHalelu[6];
    function desenhar(ctx, S) {
      const tl = S.tl, c = cam(tl);
      S.vazio = 0; S.storm = 0; S.hora = hora(tl); S.ceu = ceuDe(S, S.hora); S.noite = noiteF(S.hora);
      const tint = tintDe(S, 1);
      const z = 1 + 0.05 * smooth(tFinalDanca - 4, tHalelu[6], tl) - 0.05 * smooth(tHalelu[7] - 2, dur, tl);
      ctx.save(); ctx.translate(960, 820); ctx.scale(z, z); ctx.translate(-960, -820);
      ceuFundo(ctx, S, 760);
      estrelas(ctx, S, 760);
      corpoCeleste(ctx, S, 760);
      nuvens(ctx, S, tl * 1.2 + c * 0.02, 460);
      raiosSol(ctx, S, 0.6 * (1 - S.noite) * smooth(6, 7.5, mod(S.hora, 24)) * (1 - smooth(9.5, 11, mod(S.hora, 24))));
      montesLonge(ctx, S, c, tint);
      caminhantesLonge(ctx, S, c, tint, tl);
      cidade(ctx, S, c, tint, tl);
      coroaFinal(ctx, S, c, tl);
      chao(ctx, S, c, tint);
      lugarA(ctx, S, c, tint, tl); lugarB(ctx, S, c, tint, tl); lugarC(ctx, S, c, tint, tl); lugarD(ctx, S, c, tint, tl); lugarE(ctx, S, c, tint, tl);
      lugarF(ctx, S, c, tint, tl); lugarG(ctx, S, c, tint, tl); lugarH(ctx, S, c, tint, tl); lugarI(ctx, S, c, tint, tl); lugarJ(ctx, S, c, tint, tl);
      if (Math.abs(X_L - c - 960) < 3600) {
        if (Math.abs(X_PORTA - c - 960) < W + 600) { const xp = X_PORTA - c; ctx.fillStyle = css(tint(H('#efe4d6'))); ctx.fillRect(xp - 160, 980, 320, ALT); }
        povo(ctx, S, c, tint, tl, 0); povo(ctx, S, c, tint, tl, 1); porta(ctx, S, c, tint); povo(ctx, S, c, tint, tl, 2);
      }
      fita(ctx, S, tl);
      pombaGuia(ctx, S, tl);
      // no fim, as pombas que se juntam em volta da coroa e as pétalas
      const bandoA = smooth(tFinalDanca - 4, tFinalDanca + 2, tl);
      if (bandoA > 0.01) for (let j = 0; j < 7; j++) { const an = S.t * 0.5 + j * TAU / 7, x = X_L - c + Math.cos(an) * (300 + 40 * (j % 2)), y = CORY - 40 + Math.sin(an) * 70; ctx.save(); ctx.globalAlpha *= bandoA; pomba(ctx, S, x, y, 0.42, j * 2, 0, Math.sin(an) > 0 ? -1 : 1); ctx.restore(); }
      petalas(ctx, S, tFinalDanca, dur - tFinalDanca, 70);
      ctx.restore();
      graduar(ctx, S, H('#a6a2d8'), 0.42 * S.noite);
      graduar(ctx, S, H('#ffd9c2'), 0.22 * smooth(16, 18.2, mod(S.hora, 24)) * (1 - smooth(19, 20.5, mod(S.hora, 24))));
      clarao(ctx, S, 0.1 * pulsos([tConhecer, tHalelu[7]], 1, 4, tl));
      vinheta(ctx, S, 0.2);
      S.tomTexto = tomDe(S);
    }

    return { espelho: false, estado: () => ({ fx: 0.5, calor: 0, peso: 0, nevoa: 0, vento: 0.2, solY: 400, solForca: 1, raios: 0, motes: 0, flash: 0 }), desenhar };
  }

  G.TemaCantai = { criar };
})(window);
