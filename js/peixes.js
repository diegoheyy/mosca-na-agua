/* Peixes: molde de cada espécie, pintura da pele em canvas, corpo 3D e comportamento. */
const CORPO = .82; // fração do comprimento que é corpo; o resto é cauda
const peleCache = {}, geoCache = {}, moldes = {};
/* A pele é uma folha só por peixe (1024x512): em cima o flanco, da boca (esquerda) à cauda; embaixo as nadadeiras, o olho e três
   amostras de cor. No flanco o alfa não é transparência: diz onde há escama (1) e onde a pele é lisa (.5), como na cabeça. */
const FLW = 1024, FOH = 512, FLH = 352, CELAS = { C: [0, 252], D: [256, 220], E: [480, 156], A: [640, 156], P: [800, 124] }, OLHO_C = [928, 356, 92], COR_C = { boca: [944, 484], dente: [976, 484], barba: [1008, 484] };
const naPele = h => mix(h, Math.asin(lim(2 * h - 1, -1, 1)) / Math.PI + .5, .4); // altura no perfil (0 barriga, 1 dorso) -> altura na folha
function curvaP(P) { // passa por todos os pontos sem criar calombo entre eles
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return u => { let i = 0; while (i < n - 2 && u > P[i + 1][0]) i++; const l = P[i + 1][0] - P[i][0], t = lim((u - P[i][0]) / l, 0, 1), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + t) * l * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * l * m[i + 1]; };
}
const amostraF = (F, t) => { const x = lim(t, 0, 1) * (F.length - 1), i = Math.min(F.length - 2, Math.floor(x)), q = x - i, a = F[Math.max(0, i - 1)], b = F[i], c = F[i + 1], d = F[Math.min(F.length - 1, i + 2)]; return .5 * (2 * b + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q * q + (3 * b - a - 3 * c + d) * q * q * q); };

/* medidas que a pintura e o corpo dividem: contorno, largura, linha da boca e borda da guelra */
function molde(id) {
  if (moldes[id]) return moldes[id];
  const f = PEIXES[id], T0 = curvaP(f.alto), B0 = curvaP(f.baixo), bico = u => u < .02 ? .1 + .9 * Math.sqrt(1 - (1 - u / .02) ** 2) : 1, T = u => T0(u) * bico(u), B = u => B0(u) * bico(u), [L, by, cai, q] = f.boca, lad = f.lados && curvaP(f.lados), E = f.eixo ? curvaP(f.eixo) : () => 0;
  const W = u => (lad ? lad(u) : f.larg * (T(u) + B(u)) * .5 * (1 + .12 * suave(.42, .1, u)) * mix(1, .5, suave(.5, .96, u))) * Math.sqrt(Math.min(1, u / .05)) * mix(1, .22, suave(.93, 1, u));
  const op = h => f.cab - (h > .45 ? .2 : .36) * (h - .45) ** 2 * f.cab / .28, bh = u => u <= L ? by - cai * (Math.max(0, u) / L) ** 1.25 : mix(by - cai, .46, suave(L, L + .22, u));
  const lado = (u, h) => { const t = T(u), b = B(u), y = h * (t + b) - b, sn = (Math.abs(y) / (y > 0 ? t : b)) ** (1 / .92); return [W(u) * Math.sqrt(Math.max(0, 1 - sn * sn)) ** (f.quina || .85), y + E(u)]; }; // ponto do flanco: [x, y]
  return moldes[id] = { f, T, B, W, E, op, bh, lado, L, by, cai, q, z: u => .5 - u * CORPO };
}

/* ruído suave, igual sempre: deixa as marcas irregulares como as de um peixe de verdade */
const RUIDO_P = (() => { const r = sorteio(4211), a = new Float32Array(4096); for (let i = 0; i < 4096; i++) a[i] = r(); return a; })();
const ruidoP = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const p = (j & 63) * 64, q = (j + 1 & 63) * 64, k = i & 63, l = i + 1 & 63; return (RUIDO_P[p + k] * (1 - a) + RUIDO_P[p + l] * a) * (1 - b) + (RUIDO_P[q + k] * (1 - a) + RUIDO_P[q + l] * a) * b; };
const RW = 336, RH = 116; let campos; const camposP = () => campos || (campos = [[9, 3.2], [34, 13], [90, 34]].map(([a, b]) => { const o = new Float32Array(RW * RH); for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) o[j * RW + i] = ruidoP(i / RW * a, j / RH * b) - .5; return o; }));
const rgbDe = c => { const n = parseInt(COR(c).getHexString(), 16); return [n >> 16, n >> 8 & 255, n & 255]; };

/* escama: um azulejo só para todos os peixes. RG inclinação, B borda escura, A miolo. Cada espécie escolhe tamanho e força */
let escamaT; function azulejoEscama() {
  if (escamaT) return escamaT; const N = 256, C = 8, px = N / C, d = new Uint8Array(N * N * 4), r = sorteio(77), jit = Array.from({ length: 64 }, () => [r() - .5, r() - .5, r()]), R = .74, E = .62;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / px, v = (y + .5) / px; let bx = 9, c = null, perto = 9; const j0 = Math.floor(v);
    for (let j = j0 - 1; j <= j0 + 2; j++) for (let i = Math.floor(u) - 2; i <= Math.floor(u) + 1; i++) { const cx = i + (j & 1) * .5, dx = u - cx, dy = (v - j) * E, l = Math.hypot(dx, dy * 1.08); if (l < R && cx < bx) { bx = cx; c = [dx, dy, l, (j & 7) * 8 + (i & 7)]; } }
    if (!c) c = [0, 0, 0, 0]; for (let j = j0 - 1; j <= j0 + 2; j++) for (let i = Math.floor(u) - 2; i <= Math.floor(u) + 1; i++) { const cx = i + (j & 1) * .5; if (cx < bx) { const l = Math.hypot(u - cx, (v - j) * E * 1.08) - R; if (l > 0) perto = Math.min(perto, l); } }
    const [dx, dy, l, k] = c, e = R - l, J = jit[k], bis = suave(.13, 0, e), som = suave(.16, 0, perto), nx = dx / R * .34 + bis * .75 * dx / R - som * .35 + J[0] * .3, ny = dy / R * .5 + bis * .6 * dy / R + J[1] * .3, o = (y * N + x) * 4;
    d[o] = 127.5 + 127 * lim(nx, -1, 1); d[o + 1] = 127.5 + 127 * lim(ny, -1, 1); d[o + 2] = 255 * lim(Math.max(bis * .8, som), 0, 1); d[o + 3] = 255 * suave(.15, .02, Math.abs(dy + .01)) * suave(.0, .2, dx) * suave(.72, .5, dx) * (.65 + .35 * J[2]);
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return escamaT = t;
}

function pele(id) {
  if (peleCache[id]) return peleCache[id];
  const M = molde(id), { f } = M, c = document.createElement('canvas'); c.width = FLW; c.height = FOH; const x = c.getContext('2d'), r = sorteio(id.length * 77 + id.charCodeAt(1) * 5), [dor, lado, bar] = f.cor, rs = id.charCodeAt(0) + id.length * 3;
  const kY = u => lim(FLH / (M.T(u) + M.B(u)) / (FLW / CORPO), .6, 2.4), X = u => u * FLW, Y = h => (FLH - 2) * (1 - naPele(h)) + 1;
  let flanco; // 1. base em baixa resolução: tons do dorso à barriga, com faixas, barras e nuvens de borda irregular
  { const w = RW, h = RH, [c1, c2, c3] = camposP(), ox = rs * 37 % w, oy = rs * 11 % h, k = document.createElement('canvas'); k.width = w; k.height = h; const kx = k.getContext('2d'), im = kx.createImageData(w, h), D = im.data;
    const tons = (f.tons || [[1, dor], [.86, dor], [.6, lado], [.36, lado], [.14, bar], [0, bar]]).map(([a, q]) => [a, rgbDe(q)]).sort((a, b) => a[0] - b[0]), alt = []; { let i = 0; const N = 400; for (let j = 0; j < h; j++) { const v = 1 - (j + .5) / h; let a = 0, b = 1; for (let q = 0; q < 14; q++) { const m = (a + b) / 2; naPele(m) < v ? a = m : b = m; } alt[j] = (a + b) / 2; } }
    const mole = f.mole ?? .1, gr = f.grao ?? (f.metal > .4 ? .05 : .1), N1 = new Float32Array(w * h), N2 = new Float32Array(w * h), F = new Float32Array(w * h * 3), lut = new Float32Array(258 * 3);
    for (let i = 0, q = 1; i < 258; i++) { const v = i / 256; while (q < tons.length - 1 && v > tons[q][0]) q++; const [a, A] = tons[q - 1], [b, C] = tons[q], k = suave(a, b, v); for (let e = 0; e < 3; e++) lut[i * 3 + e] = mix(A[e], C[e], k); }
    for (let j = 0; j < h; j++) { const H = alt[j], lj = (j + oy < h ? j + oy : 2 * h - 1 - j - oy) * w; for (let i = 0; i < w; i++) { const o = j * w + i, jr = lj + (i + ox < w ? i + ox : 2 * w - 1 - i - ox), n1 = N1[o] = c1[jr], n2 = N2[o] = c2[jr], z = 1 + (n1 * .5 + n2 * .8 + c3[jr] * .7) * gr, k = Math.round(Math.max(0, Math.min(1, H + (n1 + n2 * .5) * mole)) * 256) * 3; F[o * 3] = lut[k] * z; F[o * 3 + 1] = lut[k + 1] * z; F[o * 3 + 2] = lut[k + 2] * z; } }
    const passa = (cor, h0, h1, u0, u1, fn) => { const [R, G, B] = rgbDe(cor), i0 = Math.max(0, Math.floor(u0 * w)), i1 = Math.min(w, Math.ceil(u1 * w)); for (let j = 0; j < h; j++) { const H = alt[j]; if (H < h0 || H > h1) continue; for (let i = i0; i < i1; i++) { const o = j * w + i, al = fn((i + .5) / w, H, N1[o], N2[o]); if (al > .004) { const q = o * 3; F[q] += (R - F[q]) * al; F[q + 1] += (G - F[q + 1]) * al; F[q + 2] += (B - F[q + 2]) * al; } } } };
    for (const p of f.pinta) { const k0 = p[0], cor = p[1];
      if (k0 === 'faixa') { const y = p[2], l = p[3], a = p[4], u0 = p[5] ?? .1, u1 = p[6] ?? 1.1; passa(cor, y - l - .06, y + l + .06, u0 - .04, u1 + .03, (u, H, n1, n2) => a * suave(l, l * .15, Math.abs(H - y + n1 * .06 + n2 * .03)) * suave(u0 - .04, u0 + .05, u) * suave(u1 + .03, u1 - .05, u) * (.86 + n2 * .5)); }
      if (k0 === 'barras') { const l = p[3], h0 = p[4], h1 = p[5], a = p[6] ?? .85, inc = p[7] || 0, tort = p[8] ?? 1, m = l * 1.7 + .04 * tort + Math.abs(inc) * .55; for (const u0 of p[2]) passa(cor, h0 - .1, h1 + .1, u0 - m, u0 + m, (u, H, n1, n2) => { const o = Math.abs(u - u0 + (n1 * .05 + n2 * .018) * tort - inc * (H - .5)); if (o > l * 1.32) return 0; const g = l * (.75 + .7 * (ruidoP(u0 * 91 + rs, H * 4) - .2)) * mix(.45, 1, suave(h0, mix(h0, h1, .6), H)); return o > g ? 0 : a * suave(g, g * .45, o) * suave(h0 - .05, h0 + .07, H + n2 * .1) * suave(h1 + .06, h1 - .04, H); }); }
      if (k0 === 'nuvem') { const eu = p[2], eh = p[3], lm = p[4], a = p[5], h0 = p[6] ?? 0, h1 = p[7] ?? 1, u0 = p[8] ?? 0, u1 = p[9] ?? 1, mac = p[10] || .14; passa(cor, h0 - .1, h1 + .1, u0 - .04, u1 + .04, (u, H, n1) => { const na = ruidoP(u * eu + rs * 2, H * eh + 7) * .68; if (na + .32 < lm) return 0; const n = na + ruidoP(u * eu * 2.3, H * eh * 2.3 + rs) * .32; return n < lm ? 0 : a * suave(lm, lm + mac, n) * suave(h0 - .05, h0 + .07, H + n1 * .1) * suave(h1 + .05, h1 - .07, H + n1 * .1) * suave(u0 - .03, u0 + .05, u) * suave(u1 + .03, u1 - .05, u); }); }
      if (k0 === 'area') { const [, , u0, u1, h0, h1, a, m = .05] = p; passa(cor, h0 - m - .06, h1 + m + .06, u0 - m - .04, u1 + m + .04, (u, H, n1) => a * suave(u0 - m, u0 + m, u + n1 * .06) * suave(u1 + m, u1 - m, u + n1 * .06) * suave(h0 - m, h0 + m, H + n1 * .1) * suave(h1 + m, h1 - m, H + n1 * .1)); } }
    for (let o = 0, q = 0, e = 0; o < w * h; o++) { D[q++] = F[e++]; D[q++] = F[e++]; D[q++] = F[e++]; D[q++] = 255; }
    kx.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(k, 0, 0, FLW, FLH); flanco = k; }
  // 2. marcas nítidas. borrao: contorno torto, com a beirada um pouco mais clara, nunca um carimbo redondo
  const borrao = (px, py, a, b, cor, al = 1, tort = .3) => { const n = 9, fs = Array.from({ length: n }, () => 1 + (r() - .5) * 2 * tort); x.fillStyle = cor; for (const [e, q] of [[1.22, .3], [1, .85]]) { x.globalAlpha = al * q; x.beginPath(); for (let i = 0; i <= n; i++) { const k = i % n, g = i / n * TAU, g2 = (i + .5) / n * TAU, m = (fs[k] + fs[(k + 1) % n]) / 2, cx = px + Math.cos(g) * a * fs[k] * e * 1.08, cy = py + Math.sin(g) * b * fs[k] * e * 1.08, ex = px + Math.cos(g2) * a * m * e, ey = py + Math.sin(g2) * b * m * e; i ? x.quadraticCurveTo(cx, cy, ex, ey) : x.moveTo(px + Math.cos(-.5 / n * TAU) * a * (fs[0] + fs[n - 1]) / 2 * e, py + Math.sin(-.5 / n * TAU) * b * (fs[0] + fs[n - 1]) / 2 * e); } x.fill(); } x.globalAlpha = 1; };
  const semeia = (n, u0, u1, h0, h1, dist) => { const o = []; for (let i = 0; i < n * 6 && o.length < n; i++) { const px = X(mix(u0, u1, r())), py = Y(mix(h0, h1, r())); if (o.every(q => (q[0] - px) ** 2 + (q[1] - py) ** 2 > dist * dist * (.5 + r()))) o.push([px, py]); } return o; };
  for (const p of f.pinta) { const k = p[0];
    if (k === 'pintas') { const [, cor, n, r0, r1, u0, u1, h0, h1, halo, tort = .28] = p; for (const [px, py] of semeia(n, u0, u1, h0, h1, (r0 + r1) * (halo ? 2 : 1.25))) { const q = mix(r0, r1, r() ** 1.6), e = kY(px / FLW); if (halo) borrao(px, py, q * 1.9, q * 1.8 * e, halo, .8, .16); borrao(px, py, q * (1 + r() * .25), q * e, cor, .94, tort); } }
    if (k === 'fileiras') { const [, cor, nf, nu, r0, r1, u0, u1, h0, h1] = p; for (let j = 0; j < nf; j++) for (let i = 0; i < nu; i++) { if (r() < .1) continue; const q = mix(r0, r1, r()) * mix(.8, 1.1, j / nf); borrao(X(mix(u0, u1, (i + (j % 2) * .5 + (r() - .5) * .42) / nu)), Y(mix(h0, h1, (j + (r() - .5) * .3) / (nf - 1))), q * (1 + r() * .3), q * kY(mix(u0, u1, i / nu)), cor, .96, .2); } }
    if (k === 'xis') { const [, cor, n, q, u0, u1, h0, h1] = p; x.strokeStyle = cor; x.lineCap = 'round'; for (const [px, py] of semeia(n, u0, u1, h0, h1, q * 3)) { const a = r() * 1.5; x.lineWidth = 2 + r() * 1.6; x.beginPath(); for (const g of [a, a + 1.2 + r() * .5]) { x.moveTo(px - Math.cos(g) * q, py - Math.sin(g) * q); x.lineTo(px + Math.cos(g) * q * r(), py + Math.sin(g) * q); } x.stroke(); } }
    if (k === 'linhas') { const [, cor, n, al, g = 3] = p; x.strokeStyle = cor; x.lineWidth = g; for (let i = 0; i < n; i++) { const h = mix(.2, .9, i / (n - 1)); x.globalAlpha = al * (.7 + .3 * r()); x.setLineDash([9, 3.2]); x.beginPath(); for (let u = f.cab; u <= .96; u += .02) x.lineTo(X(u), Y(h + Math.sin(u * 4) * .012)); x.stroke(); } x.setLineDash([]); x.globalAlpha = 1; } // fios escuros do dourado
    if (k === 'vermic') { const [, cor, n, h0, h1] = p; x.strokeStyle = cor; x.lineCap = 'round'; x.lineJoin = 'round'; for (const [ax, ay] of semeia(n, .02, 1, h0, h1, 11)) { let px = ax, py = ay, g = (r() - .5) * 1.6; x.globalAlpha = .55 + r() * .4; x.lineWidth = 2.6 + r() * 2; x.beginPath(); x.moveTo(px, py); for (let j = 0, m = 2 + r() * 4; j < m; j++) { const qx = px + Math.cos(g) * 9, qy = py + Math.sin(g) * 6; x.quadraticCurveTo(px + Math.cos(g + .8) * 5, py + Math.sin(g + .8) * 4, qx, qy); px = qx; py = qy; g += (r() - .5) * 2.2; } x.stroke(); } x.globalAlpha = 1; }
    if (k === 'ocelo') { const [, u, h, q, cor, anel, al0 = 1] = p, alto = al0 * kY(u); if (anel) borrao(X(u), Y(h), q * 1.62, q * 1.62 * alto, anel, .95, .1); borrao(X(u), Y(h), q, q * alto, cor, 1, .12); }
  }
  // linha lateral: fileira de poros, com o traço que a espécie tiver
  if (f.linha !== 0) { const l = f.linha || {}, cs = l.p || [[[f.cab, .66], [.5, .54], [1, .5]]]; for (const P of cs) { const g = curvaP(P), u0 = P[0][0], u1 = P[P.length - 1][0]; if (l.cor) { x.strokeStyle = l.cor; x.globalAlpha = l.al ?? 1; x.lineWidth = l.g || 4; x.beginPath(); for (let u = u0; u <= u1 + .001; u += .01) x.lineTo(X(u), Y(g(u))); x.stroke(); } x.globalAlpha = l.cor ? .5 : .42; const n = Math.round((f.esc?.[0] || 60) * (u1 - u0)); for (let i = 0; i < n; i++) { const u = mix(u0, u1, i / n), y = Y(g(u)); x.fillStyle = 'rgba(20,18,14,.75)'; x.fillRect(X(u), y - 1, Math.max(2.5, 560 / (f.esc?.[0] || 60) * .55), 2.2); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(X(u), y + 1.4, 3, 1.2); } x.globalAlpha = 1; } }
  // 3. cabeça lisa: tampa da guelra, bochecha, narina, lábio e canto da boca
  const opP = (d = 0, h0 = 0, h1 = 1) => { x.beginPath(); for (let h = h1; h >= h0 - .001; h -= .05) x.lineTo(X(M.op(h) + d), Y(h)); };
  { x.save(); opP(); x.lineTo(0, FLH); x.lineTo(0, 0); x.closePath(); x.clip(); const cb = f.cabeca; if (cb) { const g = x.createLinearGradient(0, Y(1), 0, Y(0)); cb.forEach((q, i) => g.addColorStop(i / (cb.length - 1), q)); x.globalAlpha = f.cabecaA ?? .75; x.fillStyle = g; x.fillRect(0, 0, X(f.cab) + 4, FLH); x.globalAlpha = 1; }
    const br = (u, h, a, b, cor, al) => { const px = X(u), py = Y(h), g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, cor); g.addColorStop(1, cor + '00'); x.save(); x.globalAlpha = al; x.translate(px, py); x.scale(X(a), b * FLH); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore(); }, clar = COR(lado).getHSL({}).l;
    br(f.cab * .76, .46, f.cab * .26, .2, '#ffffff', .1 + clar * .3); br(f.cab * .42, .36, f.cab * .22, .14, '#ffffff', .06 + clar * .2); br(f.cab * .5, 1, f.cab * .7, .2, '#10120e', .22);
    for (const p of f.pinta) if (p[0] === 'pintas' && p[5] <= .06) for (const [px, py] of semeia(Math.round(p[2] * .1), .05, f.cab * .95, .5, .95, 12)) borrao(px, py, p[4] * .8, p[4] * .75, p[1], .85);
    // pré-opérculo e raios da tampa
    const pre = f.cab * .73; x.lineCap = 'round'; for (const [d, cor, l] of [[.004, 'rgba(255,255,255,.2)', 3], [0, 'rgba(20,16,10,.3)', 2.4]]) { x.strokeStyle = cor; x.lineWidth = l; x.beginPath(); x.moveTo(X(pre + d), Y(.7)); x.quadraticCurveTo(X(pre + .022 + d), Y(.4), X(pre - .01 + d), Y(.24)); x.quadraticCurveTo(X(pre - .05), Y(.13), X(f.cab * .42), Y(.15)); x.stroke(); }
    if (f.listraOlho) for (const [h1, cor, l] of f.listraOlho) { x.strokeStyle = cor; x.lineWidth = l; x.globalAlpha = .75; x.beginPath(); x.moveTo(X(f.olho[0] + .015), Y(f.olho[1] - .03)); x.quadraticCurveTo(X(f.cab * .7), Y(mix(f.olho[1], h1, .6)), X(f.cab * .98), Y(h1)); x.stroke(); x.globalAlpha = 1; }
    x.restore(); }
  { for (let i = 0; i < 6; i++) { x.strokeStyle = `rgba(${50 - i * 7},${13},9,${.3 - i * .045})`; x.lineWidth = 3.4; opP(.002 + i * .0032, .04, .92); x.stroke(); } x.strokeStyle = f.membrana || 'rgba(110,30,22,.45)'; x.lineWidth = 2.4; opP(.002, .02, .8); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.34)'; x.lineWidth = 2.2; opP(-.005, .1, .86); x.stroke(); if (f.opMancha) { const [h, q, cor, d = -.012] = f.opMancha; borrao(X(M.op(h) + d), Y(h), q * .8, q * kY(f.cab), cor, .9, .15); } }
  const [eu, eh, eR] = f.olho; { // sombra em volta do olho, narina
    const px = X(eu), py = Y(eh), q = eR / CORPO * FLW * 1.75, g = x.createRadialGradient(px, py, q * .45, px, py, q); g.addColorStop(0, 'rgba(12,10,8,.5)'); g.addColorStop(1, 'rgba(12,10,8,0)'); x.fillStyle = g; x.save(); x.translate(0, py); x.scale(1, kY(eu)); x.translate(0, -py); x.beginPath(); x.arc(px, py, q, 0, TAU); x.fill(); x.restore(); const nu = eu * .52, nh = Math.min(.9, eh + .05); borrao(X(nu), Y(nh), 3.6, 3 * kY(nu), '#120d0a', .75); borrao(X(nu) + 8, Y(nh) - 1, 2.6, 3.2 * kY(nu), '#120d0a', .6); }
  { // lábios: faixa clara acompanhando a linha da boca, e a maxila atrás do canto nos peixes de boca grande
    const lin = (d, cor, l, k = 1) => { x.strokeStyle = cor; x.lineWidth = l; x.beginPath(); for (let i = 0; i <= 10; i++) { const u = M.L * k * i / 10; x.lineTo(X(u), Y(M.bh(u)) + d); } x.stroke(); }, lb = f.labio || COR(bar).lerp(COR(lado), .45).multiplyScalar(.95).getStyle(), g = f.labioG || 7; x.lineCap = 'butt'; x.globalAlpha = f.labio ? .9 : .6; lin(g * .6, lb, g); lin(-g * .6, f.labioC || lb, g * .85); x.globalAlpha = 1; lin(g * 1.25, 'rgba(20,12,8,.22)', 1.6, .92); lin(-g * 1.15, 'rgba(20,12,8,.2)', 1.6, .9); lin(0, 'rgba(26,10,8,.85)', 3);
    if (f.maxila) { const u = M.L, y = Y(M.bh(u)), l = X(f.maxila); x.fillStyle = f.maxilaCor || lb; x.globalAlpha = .55; x.beginPath(); x.ellipse(X(u) - l * .25, y - 3, l * .75, 9, .32, 0, TAU); x.fill(); x.globalAlpha = 1; x.strokeStyle = 'rgba(20,12,8,.42)'; x.lineWidth = 1.8; x.beginPath(); x.ellipse(X(u) - l * .25, y - 3, l * .75, 9, .32, -1.2, 1.9); x.stroke(); } }
  // onde não há escama o alfa cai para .5 (cabeça; bochecha escamada fica no meio do caminho)
  x.globalCompositeOperation = 'destination-out'; if (!f.esc) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, 0, FLW, FLH); } else { x.fillStyle = `rgba(0,0,0,${.5 * (1 - (f.cabEsc || 0))})`; opP(.003); x.lineTo(0, FLH); x.lineTo(0, 0); x.closePath(); x.fill(); } x.globalCompositeOperation = 'source-over';
  // 4. nadadeiras, cada uma na sua célula. A ponta fica em cima e a base embaixo; os raios seguem as varetas do 3D
  const nY = FLH + 4, nH = FOH - FLH - 8, cores = { C: f.nadC, D: f.nadD, E: f.nadE || f.nadD, A: f.nadA, P: f.nadP }, raios = { C: 26, D: f.dorsal[0].r || 14, E: f.dorsal[1]?.r || 12, A: f.anal[0].r || 12, P: 11 }, base = { C: null, D: dor, E: dor, A: bar, P: null };
  for (const k in CELAS) { const [x0, w] = CELAS[k], cor = COR(cores[k] || f.nad), ex = COR(f.nadF?.[k] || '#' + cor.clone().multiplyScalar(.82).getHexString()), n = raios[k], es = k === 'D' ? f.dorsal[0].e || 0 : k === 'A' ? f.anal[0].e || 0 : 0, te = k === 'D' ? f.dorsal[0].te || (es ? es / n : 0) : es / n; x.save(); x.beginPath(); x.rect(x0, nY - 2, w, nH + 4); x.clip();
    let g = x.createLinearGradient(0, nY, 0, nY + nH); g.addColorStop(0, ex.getStyle()); g.addColorStop(.35, cor.getStyle()); g.addColorStop(1, cor.clone().multiplyScalar(.8).getStyle()); x.fillStyle = g; x.fillRect(x0, nY - 2, w, nH + 4);
    if (k === 'C') { const b = document.createElement('canvas'); b.width = w; b.height = nH + 2; const bx = b.getContext('2d'); for (let i = 0; i < 36; i++) { const a = (1 - naPele(1 - i / 36)) * RH, d = (1 - naPele(1 - (i + 1) / 36)) * RH; bx.drawImage(flanco, RW - 8, Math.min(RH - 1, a), 6, Math.max(1, d - a), w * i / 36, 0, w / 36 + 1, nH + 2); } bx.globalCompositeOperation = 'destination-in'; g = bx.createLinearGradient(0, nH * .42, 0, nH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,.8)'); g.addColorStop(.78, '#000'); bx.fillStyle = g; bx.fillRect(0, 0, w, nH + 2); x.drawImage(b, x0, nY); }
    else if (base[k]) { const t = COR(base[k]).getStyle().replace('rgb', 'rgba').replace(')', ',V)'); g = x.createLinearGradient(0, nY + nH * .74, 0, nY + nH); g.addColorStop(0, t.replace('V', 0)); g.addColorStop(1, t.replace('V', .9)); x.fillStyle = g; x.fillRect(x0, nY, w, nH + 2); }
    for (const p of f.nadM || []) if (p[0].includes(k)) { const [, tp, cr, ...a] = p; x.fillStyle = cr; // marcas da nadadeira, por tipo
      if (tp === 'pintas') { const [m, q, y0 = .1, y1 = .9, t0 = 0, t1 = 1] = a; for (let i = 0; i < m; i++) borrao(x0 + w * mix(t0, t1, (i + r()) / m), nY + nH * (1 - mix(y0, y1, r())), q * (.7 + r() * .6), q * (.8 + r() * .7), cr, .9); }
      if (tp === 'listras') { const [m, al, y0 = .12, y1 = .95, g2 = .4] = a; for (let j = 0; j < m; j++) for (let i = 0; i < n * 2; i++) { const y = nY + nH * (1 - mix(y0, y1, (j + .5) / m) + (ruidoP(i * .3 + j * 5, j * 3.3 + rs) - .5) * .05); x.globalAlpha = al * (.55 + .45 * r()); x.fillRect(x0 + w * i / n / 2, y, w / n / 2 + .8, nH / m * g2 * (.7 + .5 * r())); } x.globalAlpha = 1; }
      if (tp === 'borda') { const [e, al = 1] = a; g = x.createLinearGradient(0, nY, 0, nY + nH * e); const t = COR(cr).getStyle().replace('rgb', 'rgba').replace(')', ',V)'); g.addColorStop(0, t.replace('V', al)); g.addColorStop(.6, t.replace('V', al * .85)); g.addColorStop(1, t.replace('V', 0)); x.fillStyle = g; x.fillRect(x0, nY - 2, w, nH * e + 2); }
      if (tp === 'frente') { const [e, cr2, e2 = .06] = a; x.fillRect(x0, nY - 2, w * e, nH + 4); if (cr2) { x.fillStyle = cr2; x.fillRect(x0 + w * e, nY - 2, w * e2, nH + 4); } }
      if (tp === 'meio') { const [e, y1 = 1, t = .5] = a; x.globalAlpha = .92; x.beginPath(); x.moveTo(x0 + w * (t - e), nY + nH + 2); x.lineTo(x0 + w * (t + e), nY + nH + 2); x.quadraticCurveTo(x0 + w * (t + e * .7), nY + nH * (1 - y1 * .5), x0 + w * (t + e * .45), nY + nH * (1 - y1)); x.lineTo(x0 + w * (t - e * .45), nY + nH * (1 - y1)); x.quadraticCurveTo(x0 + w * (t - e * .7), nY + nH * (1 - y1 * .5), x0 + w * (t - e), nY + nH + 2); x.fill(); x.globalAlpha = 1; }
      if (tp === 'ocelo') { const [t, y, q, anel] = a; borrao(x0 + w * t, nY + nH * (1 - y), q * 1.6, q * 1.6, anel, .95, .1); borrao(x0 + w * t, nY + nH * (1 - y), q, q, cr, 1, .12); }
      if (tp === 'parte') { const [t0, t1, al, m = .12] = a; g = x.createLinearGradient(x0 + w * (t0 - m), 0, x0 + w * (t1 + m), 0); const t = COR(cr).getStyle().replace('rgb', 'rgba').replace(')', ',V)'), L = t1 - t0 + 2 * m; g.addColorStop(0, t.replace('V', t0 <= 0 ? al : 0)); g.addColorStop(2 * m / L, t.replace('V', al)); g.addColorStop(1 - 2 * m / L, t.replace('V', al)); g.addColorStop(1, t.replace('V', t1 >= 1 ? al : 0)); x.fillStyle = g; x.fillRect(x0, nY - 2, w, nH + 4); } }
    for (let i = 0; i <= n; i++) { const px = x0 + 1 + (w - 2) * (i < es ? te * i / es : te + (1 - te) * (i - es) / Math.max(1, n - es)), duro = i < es, e = w / n; // raio: tronco na base, dividido na ponta; espinho é inteiro
      x.strokeStyle = cor.clone().multiplyScalar(.45).getStyle(); x.globalAlpha = duro ? .75 : .5; x.lineWidth = duro ? 2.6 : Math.min(2.4, e * .3); x.beginPath(); x.moveTo(px, nY + nH + 2); x.lineTo(px, nY + (duro ? 0 : nH * .5)); x.stroke(); if (!duro) { x.lineWidth = Math.min(1.5, e * .2); x.beginPath(); for (const s of [-1, 1]) { x.moveTo(px, nY + nH * .5); x.lineTo(px + s * e * .2, nY); } x.stroke(); }
      x.strokeStyle = '#fff'; x.globalAlpha = .2; x.lineWidth = Math.min(1.6, e * .25); x.beginPath(); x.moveTo(px + e * .16, nY + nH); x.lineTo(px + e * .16, nY + nH * .3); x.stroke(); } x.globalAlpha = 1;
    x.globalCompositeOperation = 'destination-out'; const tr = f.nadT ?? .13; g = x.createLinearGradient(0, nY, 0, nY + nH); g.addColorStop(0, `rgba(0,0,0,${tr})`); g.addColorStop(.6, `rgba(0,0,0,${tr * .7})`); g.addColorStop(.78, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(x0, nY - 2, w, nH + 4); if (!es || k !== 'D' || te < 1) for (let i = es; i < n; i++) { const e = w * (1 - te) / Math.max(1, n - es), px = x0 + w * te + e * (i - es + .5); x.fillStyle = 'rgba(0,0,0,.75)'; x.beginPath(); x.ellipse(px, nY - 3, e * .24, 6, 0, 0, TAU); x.fill(); } x.globalCompositeOperation = 'source-over'; x.restore(); }
  // 5. olho: íris metálica mais escura em cima, pupila funda, contorno da pele; e as três amostras
  { const [ox, oy, q] = OLHO_C, m = q / 2, k = COR(f.olhoCor || '#c9a24a'), px = ox + m, py = oy + m; x.fillStyle = COR(dor).lerp(COR(lado), .35).multiplyScalar(.7).getStyle(); x.fillRect(ox - 2, oy - 2, q + 4, q + 4); let g = x.createLinearGradient(0, oy, 0, oy + q); g.addColorStop(.05, k.clone().multiplyScalar(.34).getStyle()); g.addColorStop(.42, k.getStyle()); g.addColorStop(.75, k.clone().lerp(COR('#fff'), .35).getStyle()); g.addColorStop(1, k.clone().multiplyScalar(.6).getStyle()); x.fillStyle = g; x.beginPath(); x.arc(px, py, m * .88, 0, TAU); x.fill(); for (let i = 0; i < 46; i++) { const a = r() * TAU; x.strokeStyle = r() < .5 ? 'rgba(20,12,4,.22)' : 'rgba(255,250,225,.2)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px + Math.cos(a) * m * .5, py + Math.sin(a) * m * .5); x.lineTo(px + Math.cos(a) * m * .84, py + Math.sin(a) * m * .84); x.stroke(); }
    if (f.olhoFaixa) { x.fillStyle = f.olhoFaixa; x.globalAlpha = .7; x.fillRect(px - m * .16, oy + m * .1, m * .32, q * .9); x.globalAlpha = 1; } const pp = m * (f.pupila || .5); x.fillStyle = '#04060a'; x.beginPath(); x.ellipse(px + 1, py, pp * 1.04, pp, 0, 0, TAU); x.fill(); x.strokeStyle = k.clone().lerp(COR('#fff'), .5).getStyle(); x.globalAlpha = .75; x.lineWidth = 1.8; x.stroke(); x.globalAlpha = 1; x.strokeStyle = 'rgba(10,8,6,.85)'; x.lineWidth = 4; x.beginPath(); x.arc(px, py, m * .9, 0, TAU); x.stroke(); x.fillStyle = '#fff'; x.globalAlpha = .92; x.beginPath(); x.ellipse(px - m * .2, py - m * .3, m * .13, m * .1, -.4, 0, TAU); x.fill(); x.globalAlpha = 1;
    [[COR_C.boca, f.dentro || '#6d2a26'], [COR_C.dente, '#f6f1e0'], [COR_C.barba, f.barbaCor || lado]].forEach(([[a, b], q]) => { x.fillStyle = q; x.fillRect(a - 16, b - 24, 32, 52); }); g = x.createLinearGradient(0, 466, 0, 502); g.addColorStop(0, 'rgba(24,6,6,0)'); g.addColorStop(1, 'rgba(24,6,6,.86)'); x.fillStyle = g; x.fillRect(COR_C.boca[0] - 16, 460, 32, 52); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return peleCache[id] = t;
}

/* corpo numa malha só: flanco, boca que abre, dentes, nadadeiras, olhos e barbilhões. `leve` é a versão simples para o vulto na água.
   aE = escama (x, y) e tipo (0 flanco, 1 nadadeira, 2 olho, 3 liso); aM = quanto cada ponto segue o queixo, a guelra e o remo da peitoral */
function geoPeixe(id, leve) {
  const nome = leve ? id + '~' : id; if (geoCache[nome]) return geoCache[nome];
  const M = molde(id), { f, T, B, W, E, L, z } = M, pos = [], uv = [], aE = [], aM = [], idx = [];
  const v = (x, y, zz, tu, tv, e = 0, d = 0, tp = 0, q = 0, g = 0, p = 0) => { pos.push(x, y, zz); uv.push(tu, tv); aE.push(e, d, tp); aM.push(q, g, p); return pos.length / 3 - 1; }, quad = (a, b, c, d) => idx.push(a, b, c, b, d, c), liso = k => [COR_C[k][0] / FLW, 1 - COR_C[k][1] / FOH];
  // anéis: adensam na boca e na guelra, e perto da guelra se curvam para seguir a borda dela
  const us = [], nb = leve ? 3 : 7, nc = leve ? 3 : 9, nr = leve ? 8 : 20; for (let i = 0; i < nb; i++) us.push(L * (i / nb) ** 1.9); for (let i = 0; i < nc; i++) us.push(L + (f.cab - L) * (i / nc) ** 1.12); us.push(f.cab, f.cab + .005); for (let i = 1; i <= nr; i++) us.push(f.cab + .005 + (.995 - f.cab) * (i / nr) ** .94);
  const Ku = leve ? 3 : 7, Kl = leve ? 2 : 5, per = u => { const t = T(u), b = B(u), w = W(u); return Math.PI * .5 * Math.sqrt(((t + b) ** 2 / 4 + w * w) / 2) * 2; }; let pm = 0; for (let u = .1; u < 1; u += .05) pm = Math.max(pm, per(u));
  const nEsc = f.esc?.[0] || 60, filas = Math.max(4, Math.round(pm / (CORPO / nEsc * .66) / 2) * 2), su = []; { let s = 0, u0 = 0; for (let i = 0; i <= 100; i++) { const u = i / 100; s += (u - u0) * (pm / Math.max(.02, per(Math.max(u, .12)))) ** .55; su.push(s); u0 = u; } const k = nEsc / s / 8; for (let i = 0; i <= 100; i++) su[i] *= k; }
  const eu = u => { const i = Math.min(99, Math.floor(u * 100)); return mix(su[i], su[i + 1], u * 100 - i); }, ang = (u, h) => { const t = T(u), b = B(u), y = h * (t + b) - b; return Math.sign(y) * Math.asin(Math.min(1, (Math.abs(y) / (y > 0 ? t : b)) ** (1 / .92))); };
  const aneis = [], hq = L + .05; us.forEach((u, i) => {
    const am = Math.min(1.3, ang(u, M.bh(u))), ab = u > L ? .16 * suave(L, L + .1, u) : 0, an = []; for (let k = 0; k <= Ku; k++) an.push(mix(Math.PI / 2, am + ab, k / Ku)); for (let k = 0; k <= Kl; k++) an.push(mix(am - ab, -Math.PI / 2, k / Kl));
    const ponto = (a, k, s) => { let t = T(u), b = B(u), sn = Math.sin(a), y = sn > 0 ? t * sn ** .92 : -b * (-sn) ** .92, h = (y + b) / (t + b); const g = u < f.cab ? suave(L * .8, f.cab, u) : suave(f.cab + .24, f.cab + .005, u), U = lim(u + (M.op(h) - f.cab) * g, 0, 1); t = T(U); b = B(U); y = sn > 0 ? t * sn ** .92 : -b * (-sn) ** .92; h = (y + b) / (t + b);
      const guel = suave(.02, .16, h) * suave(.95, .8, h), rel = 1 + .06 * suave(f.cab - .1, f.cab, u) * guel * (u <= f.cab ? 1 : 0) - .02 * (u > f.cab ? suave(f.cab + .05, f.cab, u) : 0) * guel + (u < L && (k === Ku || k === Ku + 1) ? .07 : 0), baixo = k > Ku, fr = baixo ? Math.max(0, M.q) : Math.max(0, -M.q);
      return v(s * Math.max(0, Math.cos(a)) ** (f.quina || .85) * W(U) * rel, y + E(U), z(U) + fr * suave(.1, .012, u) * (baixo ? [.4, .8][k - Ku - 1] || 1 : [.4, .85][Ku - k] || 1), U, 1 - ((FLH - 2) * (1 - naPele(h)) + 1) / FOH, eu(U), (.5 - a / Math.PI) * filas / 8, 0, baixo ? suave(hq, L * .7, u) : 0, u <= f.cab ? suave(f.cab - .11, f.cab, u) * guel : 0); };
    const n = Ku + Kl + 2, d = [], e = []; for (let k = 0; k < n; k++) d.push(ponto(an[k], k, 1)); for (let k = 0; k < n; k++) e.push(k === 0 || k === n - 1 ? d[k] : ponto(an[k], k, -1)); aneis.push([d, e]);
    if (i) { const [p, o] = aneis[i - 1]; for (let k = 0; k < n - 1; k++) { if (k === Ku && u <= L + 1e-6) continue; quad(d[k + 1], d[k], p[k + 1], p[k]); quad(e[k], e[k + 1], o[k], o[k + 1]); } } });
  const P3 = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  if (!leve) { const [bu] = liso('boca'), bv = 1 - 464 / FOH, bf = 1 - 504 / FOH; for (const s of [0, 1]) { let ant; for (let i = 0; i <= nb; i++) { const A = P3(aneis[i][s][Ku]), C = P3(aneis[i][s][Ku + 1]), fd = suave(L, L * .5, us[i]), l = [v(A[0] * .985, A[1], A[2] - .001, bu, bv, 0, 0, 3), v(A[0] * mix(1, .25, fd), (A[1] + C[1]) / 2, (A[2] + C[2]) / 2 - .012 * fd, bu, mix(bv, bf, fd), 0, 0, 3, .5), v(C[0] * .985, C[1], C[2] - .001, bu, bv, 0, 0, 3, 1)]; if (ant) for (const k of [0, 1]) quad(l[k], l[k + 1], ant[k], ant[k + 1]); ant = l; } }
    const [du, dv] = liso('dente'), noLabio = (u, s) => { let i = 0; while (i < nb - 1 && us[i + 1] < u) i++; const q = (u - us[i]) / (us[i + 1] - us[i]), a = P3(aneis[i][s][Ku]), b = P3(aneis[i + 1][s][Ku]); return a.map((k, j) => mix(k, b[j], q)); }, dente = (u, s, h, l, q) => { const [a, b, c] = noLabio(u, s), g = s ? -1 : 1, zq = .4 * (q ? Math.max(0, M.q) * suave(.1, .012, u) : Math.max(0, -M.q) * suave(.1, .012, u)), o = g * .0022; idx.push(v(a + o, b, c + zq + l, du, dv, 0, 0, 3, q), v(a + o, b, c + zq - l, du, dv, 0, 0, 3, q), v(a + o * 1.4, b + h, c + zq - l * .5, du, dv, 0, 0, 3, q)); };
    if (f.dentes) { const [h, n] = f.dentes; for (const s of [0, 1]) for (let i = 0; i < n; i++) { const u = L * mix(.06, .9, (i + .5) / n), k = h * (.6 + .4 * Math.abs(Math.sin(i * 2.4 + 1))); dente(u, s, -k, h * .3, 0); dente(u + L * .4 / n, s, k, h * .3, 1); } } if (f.presas) for (const s of [0, 1]) dente(f.presas[0], s, f.presas[1], .0075, 1); }
  // nadadeiras: lençol com a base no corpo e a ponta no contorno da espécie
  const lencol = (cel, n, R, P, extra = [0, 0, 0]) => { const [x0, w] = CELAS[cel], p0 = pos.length / 3; for (let i = 0; i <= n; i++) for (let k = 0; k <= R; k++) { const t = i / n, q = k / R, [a, b, c, tt = t] = P(t, q, i); v(a, b, c, (x0 + 1.5 + (w - 3) * tt) / FLW, 1 - (FLH + 5 + (FOH - FLH - 10) * (1 - q)) / FOH, 0, 0, 1, extra[0], 0, extra[2] * q); } for (let i = 0; i < n; i++) for (let k = 0; k < R; k++) { const q = p0 + i * (R + 1) + k; quad(q, q + 1, q + R + 1, q + R + 2); } };
  const impar = (d, cel, cima) => { const es = d.e || 0, te = es ? d.te || es / d.r : 0, n = leve ? 6 : es ? es * 2 + Math.ceil((1 - te) * 14) : 14, S = cima ? T : B, g = cima ? 1 : -1, inc = d.inc ?? .55; lencol(cel, n, leve ? 1 : 3, (t, q, i) => { let ent = 1, tt = t; if (es && !leve) { if (i <= es * 2) { tt = te * i / es / 2; ent = i % 2 ? .84 : 1; } else tt = te + (1 - te) * (i - es * 2) / (n - es * 2); } const u = mix(d.u[0], d.u[1], tt), H = d.h * Math.max(.02, amostraF(d.f, tt)) * (i % 2 && es && i < es * 2 ? ent : 1), y0 = S(u) * .965; return [Math.sin(q * 2.2 + tt * 5) * .0026 * q, g * (y0 + H * q) + E(u), z(u) - H * inc * q ** 1.3 - (d.cauda || 0) * q * tt ** 3, tt]; }); if (d.fio && !leve) { const u = d.u[1]; lencol(cel, 6, 1, (t, q) => [0, S(u) + E(u) + .012 - t * .02 + q * .006 * (1 - t * .7), z(u) - .01 - t * d.fio, .96]); } };
  f.dorsal.forEach((d, i) => impar(d, i ? 'E' : 'D', true)); f.anal.forEach(d => impar(d, 'A', false)); if (f.pinulas && !leve) for (const [u, s] of f.pinulas) lencol('E', 2, 1, (t, q) => [0, s * ((s > 0 ? T : B)(u) * .97 + q * .014 * (1 - t)), z(u) - t * .012 - q * .012]);
  if (f.adip) { const [u, l, h] = f.adip; lencol('D', leve ? 3 : 8, leve ? 1 : 2, (t, q) => { const a = u + t * l, H = h * amostraF([.1, .55, .85, 1, 1, .8, .3], t); return [0, T(a) * .96 + E(a) + H * q, z(a) - H * q ** 1.4 * .55, .3 + t * .4]; }); }
  { const [tp, C, A, fk = .5, arr = .06] = f.cauda, h0 = T(1), h1 = B(1), zb = z(1) + .008; const rr = q => { const a = Math.abs(q); return tp === 'redonda' ? 1 - fk + fk * Math.sqrt(Math.max(0, 1 - a ** 2.2 * .97)) : 1 - fk + fk * a ** 1.35 - arr * suave(.8, 1, a); }; lencol('C', leve ? 10 : 28, leve ? 2 : 4, (t, w) => { const q = t * 2 - 1, y0 = q < 0 ? -q * h0 * .97 : -q * h1 * .97, y1 = -q * A * (tp === 'redonda' ? 1 : 1.04); return [Math.sin(w * 2 + t * 4) * .002 * w, mix(y0, y1, w ** (tp === 'redonda' ? .7 : .84)) + E(1), zb - w * (C + .012) * rr(q)]; }); }
  // pares: peitoral atrás da guelra e pélvica embaixo, abertas em leque
  for (const s of [-1, 1]) { const leque = (u, h, C, a0, a1, F, fora, bs, n, ext) => { const [x0, y0] = M.lado(u, h); lencol('P', leve ? 3 : n, leve ? 1 : 3, (t, w) => { const a = mix(a0, a1, t), l = C * amostraF(F, t) * w; return [s * (x0 * .97 + l * fora * Math.sin(w * 1.57) + .001), y0 + (.5 - t) * bs - Math.sin(a) * l, z(u) - t * .006 - Math.cos(a) * l]; }, ext); };
    const p = f.peit; leque(M.op(p.h) + .012, p.h, p.l, p.a ?? .12, (p.a ?? .12) + (p.ab ?? .75), p.f || [.92, 1, .94, .82, .68, .52, .36], p.fora ?? .34, p.bs ?? .034, 10, [0, 0, s]); const e = f.pelv; leque(e.u, e.h ?? .09, e.l, .5, 1.35, e.f || [.95, 1, .85, .62, .42], .22, .012, 6, [0, 0, 0]);
    if (!leve) { const [eu_, eh, R] = f.olho, c = M.lado(eu_, eh), a = M.lado(eu_ + .01, eh), b = M.lado(eu_, eh + .03), O = V3(s * c[0], c[1], z(eu_)), n = V3(s * a[0], a[1], z(eu_ + .01)).sub(O).cross(V3(s * b[0], b[1], z(eu_)).sub(O)).normalize(); if (n.x * s < 0) n.negate(); const fr = V3(0, 0, 1).addScaledVector(n, -n.z).normalize(), ci = n.clone().cross(fr).multiplyScalar(s > 0 ? 1 : -1); if (ci.y < 0) ci.negate(); const N = 14, K = 3, p0 = pos.length / 3, sal = f.olhoS ?? .42; O.addScaledVector(n, -R * .1); // o olho assenta na pele, inclinado como ela
      for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const g = i / N * TAU, q = j / K, d = R * Math.cos(q * 1.5) * sal, e = R * Math.sin(q * 1.5), A = Math.cos(g) * e, C = Math.sin(g) * e; v(O.x + n.x * d + fr.x * A + ci.x * C, O.y + n.y * d + fr.y * A + ci.y * C, O.z + n.z * d + fr.z * A + ci.z * C, (OLHO_C[0] + OLHO_C[2] * (.5 - Math.cos(g) * q * .49)) / FLW, 1 - (OLHO_C[1] + OLHO_C[2] * (.5 - Math.sin(g) * q * .49)) / FOH, 0, 0, 2); if (j < K && i < N) { const k = p0 + j * (N + 1) + i; s > 0 ? quad(k, k + 1, k + N + 1, k + N + 2) : quad(k, k + N + 1, k + 1, k + N + 2); } }
      const [cu, cv] = liso('barba'); for (const [u, h, l, dx, dy, dz, g = .0032, q = 0] of f.barbas || []) { const [x0, y0] = M.lado(u, h), N2 = 7; let ant; for (let i = 0; i <= N2; i++) { const t = i / N2, e = g * (1 - t * .85), cx = s * (x0 * .96 + dx * l * Math.sin(t * 1.57)), cy = y0 + dy * l * t ** 1.5, cz = z(u) + dz * l * t + Math.sin(t * 5) * l * .02, a = [0, 1, 2].map(k => v(cx + Math.cos(k * 2.094) * e, cy + Math.sin(k * 2.094) * e, cz, cu, cv, 0, 0, 3, q)); if (ant) for (let k = 0; k < 3; k++) quad(a[k], a[(k + 1) % 3], ant[k], ant[(k + 1) % 3]); ant = a; } } } }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (!leve) { g.setAttribute('aE', new THREE.Float32BufferAttribute(aE, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(aM, 3)); g.computeVertexNormals(); const N = g.attributes.normal, j = nb; for (const s of [0, 1]) { const a = aneis[j][s][Ku], b = aneis[j][s][Ku + 1], n = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
  return geoCache[nome] = g;
}

/* corpo em onda, cada espécie do seu jeito (uQ). A espinha curva sem esticar e as costelas giram junto, então o peixe não afina no meio */
const DOBRA = `float oP(float b){return sin(uN-b*uQ.x)*uA*uQ.y*pow(b,uQ.z)+uC*uQ.w*(b-.45)*(b-.45);}
  vec2 dobraP(float z){float b=max(1e-3,.5-z),s=(oP(b+.02)-oP(b))*50.,c=inversesqrt(1.+s*s);return vec2(c,s*c);}
  vec3 dobra(vec3 p){float b=max(1e-3,.5-p.z),f0=oP(1e-3),f=oP(b)-f0,k=inversesqrt(1.+f*f/(b*b));vec2 g=dobraP(p.z);return vec3(f0+f*k+p.x*g.x,p.y,max(p.z,.5)-b*k+p.x*g.y);}\n`;
function modeloPeixe(id) {
  const f = PEIXES[id], M = molde(id), E = f.esc || [60, 0, 0, 0], [nq, na, ne, nc] = f.nado || [5, 1.6, 2, 1], un = { uN: { value: 0 }, uA: { value: .05 }, uC: { value: 0 }, uQ: { value: new THREE.Vector4(nq, na, ne, nc) }, uBo: { value: 0 }, uGu: { value: 0 }, uJ: { value: new THREE.Vector2(M.lado(M.L, M.bh(M.L))[1], M.z(M.L + .025)) }, uB: { value: .25 + .75 * COR(f.cor[1]).getHSL({}).l }, uI: { value: f.furta || 0 }, uMe: { value: f.metal || 0 }, uE: { value: new THREE.Vector3(E[1], E[2], E[3]) }, uEc: { value: COR(E[4] || f.cor[0]) }, uEd: { value: COR(E[5] || E[4] || f.cor[0]) }, uEt: { value: azulejoEscama() }, uS: { value: 0 }, uP: { value: new THREE.Vector4(0, 0, 0, 1) }, uW: { value: COR('#ffffff') }, uK: { value: V3(0, 1, 0) } }, G = new THREE.Group();
  /* uS: peixe na linha ou na mão (0 a 1). Ele é desenhado depois da água, inteiro e sólido: a parte mergulhada fica onde está na
     tela, só que com a profundidade da superfície, e a cor da água entra conforme ela afunda. Assim nada aparece através dele. */
  const m = new THREE.MeshStandardMaterial({ map: pele(id), roughness: .33, metalness: .18, side: THREE.DoubleSide, transparent: true }); m.forceSinglePass = true; // sem isto o three desenha cada peixe duas vezes
  m.onBeforeCompile = s => { Object.assign(s.uniforms, un);
    s.vertexShader = 'uniform float uN,uA,uC,uS,uBo,uGu;uniform vec2 uJ;uniform vec4 uP,uQ;uniform vec3 uK;attribute vec3 aE,aM;varying vec3 vE;varying float vAg;\n' + DOBRA + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{vec2 g=dobraP(position.z);objectNormal.xz=vec2(objectNormal.x*g.x-objectNormal.z*g.y,objectNormal.x*g.y+objectNormal.z*g.x);}').replace('#include <begin_vertex>', `vec3 transformed=position;vE=aE;{vec3 p=position;float q=aM.x*uBo,c=cos(q),n=sin(q);vec2 d=p.yz-uJ;p.yz=uJ+vec2(d.x*c-d.y*n,d.x*n+d.y*c);p.x+=sign(p.x)*aM.y*uGu+aM.z*(.012+.02*sin(uN*.45));transformed=dobra(p);}`).replace('#include <project_vertex>', `#include <project_vertex>
      vAg=1.;if(uS>0.&&cameraPosition.y>0.){vec3 w=(modelMatrix*vec4(transformed,1.)).xyz,c=cameraPosition-w;vAg=w.y;float H=.012+uK.x*1.7,q=(distance(cameraPosition,uP.xyz)-length(c))/(uP.w*.6);
      if(w.y<H){H+=.02+.02*clamp(q,-1.,1.);vec4 t=projectionMatrix*viewMatrix*vec4(w+c*clamp((H-w.y)/max(.05,c.y),0.,.97),1.);gl_Position.z=t.z/t.w*gl_Position.w;}}`);
    s.fragmentShader = 'uniform float uB,uI,uS,uMe;uniform vec3 uW,uK,uE,uEc,uEd;uniform sampler2D uEt;varying vec3 vE;varying float vAg;\n' + s.fragmentShader.replace('#include <map_fragment>', `if(!gl_FrontFacing&&(vE.z<.5||abs(vE.z-2.)<.4))discard; // o flanco de trás nunca aparece na frente do corpo
      vec4 tx=texture2D(map,vMapUv),es=texture2D(uEt,vE.xy);float eFin=step(.5,vE.z)*step(vE.z,1.5),eOlho=step(1.5,vE.z)*step(vE.z,2.5),ms=step(vE.z,.5)*clamp(tx.a*2.-1.,0.,1.);
      diffuseColor.rgb*=mix(tx.rgb,mix(uEc,uEd,smoothstep(.45,.95,vMapUv.x)),ms*clamp(es.b*uE.y+es.a*uE.z,0.,1.))*(1.+ms*(es.r-.5)*uE.x*.35);diffuseColor.a*=mix(1.,tx.a,eFin);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.5,eFin),.07,eOlho);')
      .replace('#include <normal_fragment_maps>', `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 t0=dFdx(vE.xy),t1=dFdy(vE.xy);vec3 a=cross(q1,normal),b=cross(normal,q0),T=a*t0.x+b*t1.x,B=a*t0.y+b*t1.y;float d=max(dot(T,T),dot(B,B));if(d>0.&&ms>0.){d=inversesqrt(d);normal=normalize(normal+(T*(es.r-.5)+B*(es.g-.5))*d*2.*uE.x*ms);}}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.1,.2,eFin);')
      .replace('#include <opaque_fragment>', `float nv=abs(dot(normalize(vViewPosition),normal));vec3 iris=mix(vec3(.5),.5+.5*cos(6.283*(nv*1.15+vec3(.02,.36,.7))),uI);float bri=1.-max(eOlho,eFin*.7);outgoingLight+=(diffuseColor.rgb*.8+.04)*iris*uB*.42*smoothstep(1.,.35,nv)*bri;
      float ceu=dot(reflect(-normalize(vViewPosition),normal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz);outgoingLight+=(diffuseColor.rgb*.7+.1)*uMe*bri*(smoothstep(-.1,.7,ceu)*.62-smoothstep(.1,-.7,ceu)*.12);
      if(uS>0.)outgoingLight=mix(outgoingLight,uW,min(.86,1.-exp(min(vAg,0.)*uK.y)));` + contraluz('eFin*2.', '.5')); }; // brilho molhado nas bordas; espelho e furta-cor só em quem tem
  m.customProgramCacheKey = () => 'peixe';
  const corpo = new THREE.Mesh(geoPeixe(id), m); corpo.castShadow = true; G.add(corpo);
  G.userData = { un, corpo, mats: [m], libera() { m.dispose(); this.vu?.material.dispose(); this.so?.material.dispose(); } };
  return G;
}
/* Vulto: o mesmo peixe redesenhado, escuro, no plano da água. Cada ponto anda na direção da câmera até a superfície,
   então ele aparece no lugar certo da tela em qualquer água, ondula com ela e nunca passa na frente do pescador. */
const sombraGeo = new THREE.PlaneGeometry(1, 1); sombraGeo.rotateX(-Math.PI / 2);
function vultoPeixe(G, id, mundo) {
  const ud = G.userData, un = ud.un, L = mundo.L; un.uW.value.copy(COR(L.agua.funda)).lerp(COR(L.agua.rasa), .35).multiplyScalar(.8); un.uK.value.set(L.agua.onda, .9 + L.agua.turva * .6, 0); un.uF = { value: 1 }; un.uV = { value: 1 };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...un, map: { value: pele(id) }, uT: mundo.U.uT, uO: { value: L.agua.onda }, esc: { value: COR(L.agua.funda).multiplyScalar(.42) }, uNo: mundo.uA.uN, pol: mundo.uA.pol },
    vertexShader: `uniform float uN,uA,uC,uT,uO;uniform vec4 uQ;varying vec2 vU,vX;varying float vP,vD,vG;
      ${DOBRA}void main(){vec3 w=(modelMatrix*vec4(dobra(position),1.)).xyz;vU=uv;vP=w.y;vX=w.xz;
      w.x+=sin(w.z*5.+uT*2.3)*.014*(1.+uO*8.);w.z+=sin(w.x*4.3-uT*1.9)*.014*(1.+uO*8.);vec3 c=cameraPosition-w;float H=.03+uO*1.7,k=clamp((H-w.y)/max(.05,c.y),0.,.97);w+=c*k;vD=distance(cameraPosition,w);vG=normalize(c).y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform sampler2D map,uNo;uniform float uF,uV,pol,uT;uniform vec3 esc;varying vec2 vU,vX;varying float vP,vD,vG;${GLSL_CAUSTICA}
      void main(){if(vP>.02||(vU.y>.315&&!gl_FrontFacing))discard;vec3 c=mix(esc,texture2D(map,vU).rgb*vec3(.5,.62,.6),.34*exp(vP*.7));c*=1.+2.2*caustica(uNo,vX,uT)*exp(vP*1.1);
      float a=.74*exp(vP*${(.4 + L.agua.turva * .7).toFixed(2)})*mix(.42,1.,smoothstep(.04,.24,vG+pol*.1))*(1.-smoothstep(26.,44.,vD));gl_FragColor=vec4(c,a*uF*uV);}`,
  });
  const v = ud.vu = new THREE.Mesh(geoPeixe(id, true), m); v.renderOrder = 3; v.layers.set(SEM_REFLEXO); G.add(v);
  const so = ud.so = new THREE.Mesh(sombraGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float a;void main(){float r=length(vec2(u.x*(1.25+.5*u.y),u.y));gl_FragColor=vec4(.02,.07,.08,a*smoothstep(1.,.25,r));}' }));
  so.larg = 3 * molde(id).W(.36) + .1; so.renderOrder = 1; so.layers.set(SEM_REFLEXO); return so;
}
const comprimento = (id, kg) => Math.cbrt(kg * 1e5 / PEIXES[id].k); // cm

/* ---------- comportamento ---------- */
const JUNTOS = { lambari: 4, arcoiris: 3, bass: 1, traira: 1, marrom: 2, fontinalis: 2, salmao: 2, borboleta: 3, acu: 2, aruana: 2, cachorra: 1, piraputanga: 4, dourado: 3, pacu: 3, piranha: 4, tilapia: 5, carpa: 3, douradao: 2, ubarana: 3, permit: 2, tarpon: 2, flecha: 2, anchova: 5, peva: 2, xareu: 3, olhete: 2, perca: 3, pirarucu: 1, pintado: 2, barracuda: 2, galo: 4, tambacu: 3, carpacapim: 2, bagre: 3 };
/* onde cada peixe vive e come. [altura na água: 0 superfície, 1 fundo | quantos metros sobe para pegar a isca | parte do tempo em que o cardume come em cima] */
const NIVEL = {
  arcoiris: [.45, 1.6, .35], bass: [.6, 1.4, .2], lambari: [.14, 1.4, .9], traira: [.95, 1, .2], marrom: [.85, .9, .15], fontinalis: [.55, 1.4, .3], salmao: [.65, .8, .1], perca: [.96, .4, 0],
  acu: [.55, 1.5, .2], borboleta: [.45, 1.6, .3], aruana: [.05, 1, 1], cachorra: [.6, .6, 0], pirarucu: [.5, 1.3, .3], piraputanga: [.22, 1.7, .6], dourado: [.42, 1.2, .25], douradao: [.5, 1.2, .2],
  pacu: [.72, 1.3, .2], piranha: [.6, .7, 0], pintado: [1, .4, 0], carpa: [.94, .5, .08], tilapia: [.6, .9, .2], tambacu: [.6, 1, .15], carpacapim: [.35, 1, .3], bagre: [1, .4, 0],
  ubarana: [1, .3, 0], permit: [.92, .4, 0], tarpon: [.35, 1.6, .3], barracuda: [.2, 1.4, .6], flecha: [.6, 1.3, .15], peva: [.85, .8, .05], anchova: [.35, 1.7, .4], xareu: [.55, 1.5, .2], olhete: [.55, 1.4, .15], galo: [.6, .5, 0],
}, FUNDURA = 2.6, BEIRA = /traira/, FOCINHA = /ubarana|permit/;
const LONGE = 7.5; // distância que os peixes guardam do pescador
const volta = a => ((a + Math.PI * 3) % TAU + TAU) % TAU - Math.PI;

/* Cardume: um guia invisível percorre a margem; os peixes nadam em formação atrás dele. */
class Cardume {
  constructor(mundo, jogo, id, op = {}) { this.m = mundo; this.j = jogo; this.id = id; this.tq = op.tq; this.brejo = !!op.brejo; // tq: a água de onde este cardume não sai (rancho); brejo: só na beirada com mato
    this.f = PEIXES[id]; this.px = []; this.c = V3(); this.alvo = V3(); this.rumo = 0; this.vel = .4; this.t = 0; this.fase = Math.random() * 9; this.perto = false; this.passadas = 0; this.pressa = 0; }
  get barco() { const b = this.j.barco; return b?.dentro ? b : null; } // com o pescador embarcado, os cardumes acompanham o caiaque
  lugarNaFila(p, n) { const e = Math.max(...this.px.map(x => x.esc), p.esc), l = n % 2 ? 1 : -1, k = Math.ceil(n / 2); p.lx = n ? l * k * (.42 + e * .5) + (Math.random() - .5) * .3 : 0; p.lz = n ? -k * (.5 + e * .75) - Math.random() * .4 : 0; }
  entra(p, rapido) { p.car = this; this.lugarNaFila(p, this.px.length); this.px.push(p); if (!rapido) { this.vaga(p, p.p); p.rumo = this.rumo; p.surge = 0; } }
  sai(p) { this.px = this.px.filter(x => x !== p); }
  get raso() { return .5 + Math.max(.3, ...this.px.map(p => p.esc)) * .16; } // água mínima para o grupo
  fundoOk(x, z) { const h = this.m.alt(x, z); return h < -this.raso && (h > -2 || this.tq !== undefined || this.barco || !BEIRA.test(this.id)) && this.m.S(x, z) > (this.barco ? -999 : -46) && this.m.borda.fim(x, z) > 2.5 && (this.tq === undefined || this.m.foz.tanque(x, z) === this.tq && (!this.brejo || this.m.foz.brejo(x, z))); }
  mesmaTurma(c) { if (this.tq === undefined) return true; const P = this.j.pescador.p; return c.tq === this.tq && c.brejo === this.brejo && Math.hypot(c.c.x - P.x, c.c.z - P.z) < 26; } // no rancho cada água conta os seus, e só os que estão perto de fato
  get longeDele() { return this.tq !== undefined && this.m.foz.tanqueDe(this.j.pescador.p) !== this.tq; } // o pescador está noutra água
  vaga(p, o) { const s = Math.sin(this.rumo), c = Math.cos(this.rumo), T = this.j.T, lx = p.lx + Math.sin(T * .31 + p.k) * .22, lz = p.lz + Math.sin(T * .23 + p.k * 2) * .3; return o.set(this.c.x + s * lz + c * lx, 0, this.c.z + c * lz - s * lx); }
  livre(a, b, q, r) { // o caminho passa por água funda o bastante e longe do pescador?
    for (let i = 1; i <= 8; i++) { const t = i / 8, x = mix(a.x, b.x, t), z = mix(a.z, b.z, t); if (!this.fundoOk(x, z)) return false; if ((x - q.x) ** 2 + (z - q.z) ** 2 < Math.min(r * r, (a.x - q.x) ** 2 + (a.z - q.z) ** 2 - .5)) return false; } return true;
  }
  rota() {
    const cv = this.j.ceva; if (cv?.ativa && (this.f.come.racao || 0) > .3) for (let i = 0; i < 30; i++) { const g = Math.random() * TAU, r = 1 + Math.random() * 1.7, x = cv.c.x + Math.sin(g) * r, z = cv.c.z + Math.cos(g) * r; if (!this.fundoOk(x, z) || Math.hypot(x - this.c.x, z - this.c.z) < 1.7) continue; this.alvo.set(x, 0, z); this.t = 7; this.perto = true; this.passadas = 0; this.pressa = this.c.distanceTo(cv.c) > 5 ? 1 : 0; return true; }
    const j = this.j, q = j.pescador.p, pertoDe = this.barco ? 9.5 : LONGE + 1, outros = j.cardumes.filter(c => c !== this && c.perto && this.mesmaTurma(c)).length; this.passadas = this.perto ? this.passadas + 1 : 0; this.perto = outros < 2 || this.perto && outros < 3 && this.passadas < 4; let [a, b] = this.perto ? [9, 19] : [24, 40]; const o = V3(); this.t = 26; this.pressa = 0;
    if (this.barco) { this.perto = outros < 3 || this.perto && outros < 4 && this.passadas < 5; [a, b] = this.perto ? [10.5, 20] : [26, 38]; }
    for (let i = 0; i < 70; i++) { const g = Math.random() * TAU, r = a + Math.random() * (b - a) + (i > 45 ? (i - 45) * .6 : 0); o.set(q.x + Math.sin(g) * r, 0, q.z + Math.cos(g) * r); if (o.distanceTo(this.c) < 5 || !this.livre(this.c, o, q, pertoDe)) continue; this.alvo.copy(o); return true; }
    for (let i = 0; i < 40; i++) { const g = Math.random() * TAU, r = 3 + Math.random() * 7; o.set(this.c.x + Math.sin(g) * r, 0, this.c.z + Math.cos(g) * r); if (this.fundoOk(o.x, o.z) && o.distanceTo(q) > Math.min(LONGE, this.c.distanceTo(q))) { this.alvo.copy(o); return true; } } return false;
  }
  poe(perto, de) { // coloca o grupo num ponto novo; os peixes surgem do fundo, sem aparecer de repente
    const q = de || (this.j.pescador ? this.j.pescador.p : V3(this.m.inicio.x, 0, this.m.inicio.z)), [a, b] = perto ? [10, 17] : [24, 40], P = this.j.pescador?.p; let ok = false;
    for (let i = 0; i < 260 && !ok; i++) { const g = Math.random() * TAU, r = a + Math.random() * (b - a) + i * .06, x = q.x + Math.sin(g) * r, z = q.z + Math.cos(g) * r; if (this.fundoOk(x, z) && (!P || Math.hypot(P.x - x, P.z - z) > 9)) { this.c.set(x, 0, z); ok = true; } }
    if (!ok && this.tq !== undefined) { const k = this.m.foz.casa(this.tq, this.raso, this.brejo); if (k) { this.c.set(k[0], 0, k[1]); ok = true; } }
    if (!ok) this.c.set(q.x, 0, q.z - 20); this.rumo = Math.random() * TAU; this.perto = perto; this.t = 0; for (const p of this.px) { if (p.est === 'fisgado' || p.est === 'foto') continue; this.vaga(p, p.p); p.p.y = Math.max(-1.6, this.m.alt(p.p.x, p.p.z) + .1); p.rumo = this.rumo; p.surge = 0; p.est = 'nada'; }
  }
  /* com o caiaque longe, o cardume afunda, some e reaparece à frente de quem rema, sempre à distância de arremesso */
  acompanha(b, q, dq, dt) {
    if (this.some) { if (this.px.every(p => p.surge <= 0 || !/nada|foge/.test(p.est))) { this.some = false; this.reaparece(b, q); } return; }
    if (this.pressa || this.px.some(p => !/nada|foge/.test(p.est))) return; const ceva = this.j.ceva; if (ceva?.ativa && this.c.distanceTo(ceva.c) < 9) return;
    const perto = this.j.cardumes.filter(x => x !== this && !x.some && Math.hypot(x.c.x - q.x, x.c.z - q.z) < 23).length; this.longeT = dq > 27 && perto < 3 || dq > 46 ? (this.longeT || 0) + dt : 0; if (this.longeT > .8) { this.longeT = 0; this.some = true; }
  }
  reaparece(b, q) {
    const rema = Math.abs(b.v) > .8, u = b.a + (b.v < 0 ? Math.PI : 0), outros = this.j.cardumes.filter(x => x !== this && !x.some); let ok = false;
    for (let i = 0; i < 160 && !ok; i++) { const g = rema && i < 90 ? u + (Math.random() - .5) * 2 : Math.random() * TAU, r = rema ? 17 + Math.random() * 8 : 11 + Math.random() * 9, x = q.x + Math.sin(g) * r, z = q.z + Math.cos(g) * r; if (this.fundoOk(x, z) && (i > 110 || !outros.some(c => Math.hypot(c.c.x - x, c.c.z - z) < 6))) { this.c.set(x, 0, z); ok = true; } }
    if (!ok) { this.poe(true); return; }
    this.rumo = Math.random() * TAU; this.perto = true; this.passadas = 0; this.t = 0; const fundo = this.m.S(this.c.x, this.c.z) < -26 && !this.m.praia; // no meio do lago ficam os maiores
    this.px.forEach((p, i) => { if (!/nada|foge/.test(p.est)) return; if (fundo && !p.meio) p.novoPorte(.8); p.meio = fundo; this.lugarNaFila(p, i); this.vaga(p, p.p); p.p.y = Math.max(-1.6, this.m.alt(p.p.x, p.p.z) + .1); p.rumo = this.rumo; p.surge = 0; p.est = 'nada'; p.recusa = 0; });
  }
  chama(p) { this.pressa = 1; this.alvo.set(p.x, 0, p.z); this.t = 16; this.perto = true; } // passa perto da mosca
  foge(o) { const d = Math.atan2(this.c.x - o.x, this.c.z - o.z); this.rumo = d; this.pressa = 0; this.perto = false; this.susto = 5; for (let k = 16; k > 2; k -= 2) for (const g of [0, .5, -.5, 1, -1, 1.5, -1.5]) { const x = this.c.x + Math.sin(d + g) * k, z = this.c.z + Math.cos(d + g) * k; if (this.fundoOk(x, z)) { this.alvo.set(x, 0, z); this.t = 9; return; } } }
  atualiza(dt) {
    const j = this.j, m = this.m, q = j.pescador.p, c = this.c; this.t -= dt; this.susto = Math.max(0, (this.susto || 0) - dt); this.sobeT = Math.max(0, (this.sobeT || 0) - dt); this.acima = this.sobeT > 0 || Math.sin(j.T * .045 + this.fase) >= 1 - 2 * NIVEL[this.id][2]; const dq = c.distanceTo(V3(q.x, 0, q.z));
    const bc = this.barco; if (bc) this.acompanha(bc, q, dq, dt); else this.some = false;
    this.descansa = Math.max(0, (this.descansa || 0) - dt); if (dq > 58 && !this.pressa && !this.some && !this.descansa && !(this.tq !== undefined && this.longeDele)) { this.descansa = 4; this.poe(j.cardumes.filter(x => x !== this && x.perto && this.mesmaTurma(x)).length < (this.brejo ? 3 : 2)); }
    const d = Math.hypot(this.alvo.x - c.x, this.alvo.z - c.z); if (d < 1.6 || this.t <= 0) this.rota();
    let g = Math.atan2(this.alvo.x - c.x, this.alvo.z - c.z); const guarda = bc ? 9.5 : LONGE; if (dq < guarda && !j.demo) { const f = Math.atan2(c.x - q.x, c.z - q.z); g += volta(f - g) * lim((guarda - dq) / 2.5, 0, .85); } // contorna o pescador
    const parado = !this.pressa && !this.susto && Math.sin(j.T * .19 + this.fase) > .62; this.vel = mix(this.vel, this.susto ? 2.6 : this.pressa ? 1.7 : parado ? .1 : .34 + .3 * this.f.forca, dt * 1.6); this.parado = parado;
    this.rumo += lim(volta(g - this.rumo), -1, 1) * dt * (this.susto || this.pressa ? 2 : .75); const x = c.x + Math.sin(this.rumo) * this.vel * dt, z = c.z + Math.cos(this.rumo) * this.vel * dt; if (this.fundoOk(x, z) || !this.fundoOk(c.x, c.z)) { c.x = x; c.z = z; } else { this.rumo += dt * 1.6; if (this.t < 25) this.rota(); }
  }
}

class Peixe {
  constructor(mundo, id, jogo, faixa) { // faixa: [mínimo, máximo] em kg, quando a água só tem filhote ou só tem peixe criado
    this.m = mundo; this.j = jogo; this.id = id; this.f = PEIXES[id]; this.faixa = faixa; this.pesa(2.1);
    this.cm = comprimento(id, this.kg); this.g = modeloPeixe(id); this.esc = Math.max(.2, this.cm / 100 * 1.12); this.g.scale.setScalar(this.esc); mundo.cena.add(this.g); this.so = vultoPeixe(this.g, id, mundo); mundo.cena.add(this.so);
    this.p = V3(); this.rumo = 0; this.k = Math.random() * 9; this.fase = Math.random() * 9; this.est = 'nada'; this.t = 0; this.curva = 0; this.recusa = 0; this.alvo = V3(); this.vel = .3; this.inc = 0; this.surge = 1; this.focinha = 0; this.lx = this.lz = 0;
  }
  pesa(k) { const [a, b] = this.f.kg, [u, v] = this.faixa || this.f.kg; this.kg = u + (v - u) * Math.pow(Math.random(), k); this.r = lim((this.kg - a) / (b - a), 0, 1); this.filhote = this.kg < a; }
  novoPorte(k) { this.pesa(k); this.cm = comprimento(this.id, this.kg); this.esc = Math.max(.2, this.cm / 100 * 1.12); this.g.scale.setScalar(this.esc); }
  assusta(o, f = 1) { // o susto passa para o cardume inteiro
    if (this.est === 'fisgado' || this.est === 'foto') return; const c = this.car; if (c && !c.susto) c.foge(o);
    for (const p of c ? c.px : [this]) if (p.est !== 'fisgado' && p.est !== 'foto' && (p === this || p.p.distanceTo(this.p) < 7)) { p.est = 'foge'; p.t = 1.5 + Math.random() * f; p.recusa = 9; const d = Math.atan2(p.p.x - o.x, p.p.z - o.z) + (Math.random() - .5) * .5; p.alvo.set(p.p.x + Math.sin(d) * 14, 0, p.p.z + Math.cos(d) * 14); }
  }
  gosto(mosca) { return (this.f.come[mosca.id] || .04) * this.j.fator(this); } // tamanho e cor da isca e a vara mudam quem se interessa
  /* altura em que ele nada agora, em metros (negativo) */
  casa(fundo) { const h = NIVEL[this.id][0], raso = .24 + this.esc * .1; if (this.car?.acima) return -raso; return -Math.max(raso, Math.min(h > .9 ? 3.6 : FUNDURA, h > .9 ? 9 : -fundo * h + Math.sin(this.j.T * .4 + this.k) * .12)); }
  /* 0 a 1: ele pega uma isca que está na altura y? Subir custa mais do que descer */
  alcanca(y) { const d = y - this.p.y, up = (this.j.ceva?.perto(this.p) ? 3 : NIVEL[this.id][1]) + this.esc * .25; return d > 0 ? suave(up + .5, up, d) : suave(2.4, 1.4, -d); }
  onde() { const f = this.m.alt(this.p.x, this.p.z); return this.p.y > -.62 ? 'na superfície' : this.p.y - f < .3 + this.esc * .3 ? 'no fundo' : 'a meia água'; }
  segue(certo) { this.est = 'segue'; this.t = 8; this.pac = 0; this.recusa = 0; this.certo = certo; this.focinha = 0; this.j.aviso('viu', this); }
  /* boca: o ponto entre os lábios, no mundo. fora > 0 fica à frente do focinho */
  boca(fora = 0, o = V3()) { const M = molde(this.id); this.bY ??= M.lado(.012, M.bh(.012))[1]; return o.set(0, this.bY, .5 + fora).multiplyScalar(this.g.scale.x).applyQuaternion(this.g.quaternion).add(this.p); }
  /* a mordida: arranca, abre a boca e fecha com a isca dentro */
  investe() { this.est = 'ataca'; this.tb = 0; this.Tb = .5 - .16 * this.f.forca; this.p0 = this.p.clone(); this.abreB = 0; this.vel = 1.6 + this.f.forca; }
  ataca(dt) {
    const j = this.j, m = this.m; if (!j.moscaAgua?.ok || j.batida) { this.volta_(2); return; } const q = j.linha.isca.o.position, meio = .5 * this.esc, k = Math.min(1, this.tb += dt / this.Tb), chao = m.alt(this.p.x, this.p.z) + this.esc * .13 + .03;
    this.rumo += volta(Math.atan2(q.x - this.p0.x, q.z - this.p0.z) - this.rumo) * Math.min(1, dt * 12); const sobe = lim((q.y - Math.max(chao, this.p0.y - this.esc * .1)) / meio, -.35, .56); // sobe de nariz para cima na isca que boia; reto na que afunda
    this.inc = mix(this.inc, -Math.asin(sobe), Math.min(1, dt * 13)); this.g.rotation.set(this.inc, this.rumo, 0, 'YXZ'); this.p.set(0, 0, 0); const c = V3(q.x, q.y, q.z).sub(this.boca()); this.p.copy(this.p0).lerp(c, k * k * (1.5 - .5 * k)); this.p.y = Math.min(this.p.y, -.02); this.curva = mix(this.curva, 0, dt * 6); this.abreB = suave(.3, .85, k);
    if (k >= 1) { this.est = 'bateu'; this.t = 1.15 + .35 * (1 - this.f.forca); this.tb = 0; this.andou = 0; this.yb = this.p.y; const P = j.pescador.p, a = Math.atan2(this.p.x - P.x, this.p.z - P.z); this.lado = Math.sign(volta(a - this.rumo)) || 1; j.mordeu(this); }
  }
  /* fechou a boca: vira e sai levando a isca, que arrasta a ponta da linha. Sem fisgada, cospe */
  leva(dt) {
    const j = this.j, m = this.m, u = this.tb += dt, v = (.35 + 1.1 * this.f.forca) * suave(.06, .26, u) * suave(.75 + this.esc * .35, .3, this.andou); this.abreB = Math.max(0, 1 - u / .13); this.vel = v + .4; this.gv = this.lado * 2.1 * suave(.05, .3, u) * suave(1.1, .55, u); this.rumo += this.gv * dt; this.curva = mix(this.curva, lim(-this.gv * .3, -.55, .55), dt * 7);
    this.inc = mix(this.inc, .2 * suave(.7, .2, u), Math.min(1, dt * 7)); const x = this.p.x + Math.sin(this.rumo) * v * dt, z = this.p.z + Math.cos(this.rumo) * v * dt, a = m.alt(x, z); if (a < -.2 - this.esc * .1) { this.p.x = x; this.p.z = z; this.andou += v * dt; } this.p.y = mix(this.p.y, Math.min(-.06, Math.max(Math.min(this.yb, -.16 - this.esc * .16), m.alt(this.p.x, this.p.z) + this.esc * .13 + .03)), Math.min(1, dt * 3.4));
    this.g.rotation.set(this.inc, this.rumo, lim(-this.gv * .22, -.5, .5), 'YXZ'); if (this.t <= 0) { j.escapouNaBatida(this); this.assusta(j.pescador.p); }
  }
  volta_(rec) { this.recusa = rec; this.est = 'nada'; this.t = 0; }
  atualiza(dt, T) {
    const j = this.j, m = this.m, mk = j.moscaAgua, P = j.pescador.p, car = this.car; this.t -= dt; this.recusa = Math.max(0, this.recusa - dt); if (this.sai) { this.surge -= dt * .3; if (this.surge <= 0) { this.surge = 0; return j.renova(this); } } else if (car.some && /nada|foge/.test(this.est)) this.surge = Math.max(0, this.surge - dt * .8); else this.surge = Math.min(1, this.surge + dt * .7); let vel = .4, giro = 2.2, inc = 0; const fundo = m.alt(this.p.x, this.p.z), chao = fundo + this.esc * .15 + .04; let prof = this.casa(fundo); const cv = !this.sai && this.est === 'nada' && j.ceva?.perto(this.p) ? j.ceva : null; if (cv) prof = -.24 - this.esc * .08;
    if (!j.demo && /nada|segue/.test(this.est)) { // passo pesado ou perto demais espanta; devagar, dá para chegar
      const d = Math.hypot(P.x - this.p.x, P.z - this.p.z), r = 2.6 + (m.alt(P.x, P.z) < -.05 ? (j.pescador.ruido ?? j.pescador.vel) * 1.5 : j.pescador.vel * .5); if (d < r && this.est !== 'segue') { this.assusta(P); j.aviso('espantou', this); }
    }
    if (this.est === 'nada') {
      car.vaga(this, this.alvo); const s = Math.sin(car.rumo), c = Math.cos(car.rumo), ao = (this.alvo.x - this.p.x) * s + (this.alvo.z - this.p.z) * c, longe = Math.hypot(this.alvo.x - this.p.x, this.alvo.z - this.p.z); vel = lim(car.vel + (longe > 2.5 ? longe * .5 : ao * .7), .06, longe > 4 ? 2.4 : 1.5) * (1 + .16 * Math.sin(T * 1.1 + this.k)); this.alvo.x += s * 1.7; this.alvo.z += c * 1.7; giro = 1.5;
      if (cv && !(this.sub > 0) && Math.random() < dt * .7) this.sub = 1.1; if (car.acima && this.f.sobe && Math.random() < dt * .08 && !(this.sub > 0)) this.sub = 1.1;
      if (FOCINHA.test(this.id) && this.focinha <= 0 && car.parado && fundo > -1 && Math.random() < dt * .3) this.focinha = 2.6;
      if (this.focinha > 0) { this.focinha -= dt; inc = .75; vel = .05; prof = chao + this.esc * .24; if (Math.random() < dt * 1.6) m.anel(this.p.x - Math.sin(this.rumo) * this.esc * .3, this.p.z - Math.cos(this.rumo) * this.esc * .3, .45); }
      if (mk && mk.ok && this.recusa <= 0) {
        const dx = mk.p.x - this.p.x, dz = mk.p.z - this.p.z, d = Math.hypot(dx, dz), g = this.gosto(mk.m) * (cv && mk.m.id === 'racao' ? 1.6 : 1) * this.alcanca(mk.p.y), fr = Math.cos(volta(Math.atan2(dx, dz) - this.rumo)); // de frente ele vê, de costas não
        if (car.pressa && d < 3.5 && g > .3) { car.pressa = 0; this.segue(true); } else if (d < 4 + g * 3 && Math.random() < dt * (g * 1.3 * mk.vida + .01) * (fr > .3 ? 1.7 : fr > -.3 ? .7 : .2)) this.segue();
      }
    } else if (this.est === 'segue') {
      if (!mk || !mk.ok) this.volta_(1); else {
        const d = Math.hypot(mk.p.x - this.p.x, mk.p.z - this.p.z), g = this.gosto(mk.m), perto = .5 * this.esc + .24, iy = j.linha.isca.o.position.y; this.alvo.set(mk.p.x, 0, mk.p.z); vel = Math.min(d > 1.6 + perto ? 1.75 : .35 + mk.vida * .9, Math.max(0, d - perto) * 2.4); giro = 4; prof = mix(prof, Math.min(-.12 - this.esc * .16, iy - .05), suave(4, 1, d)); this.pac += dt * (1.1 - mk.vida) * .9;
        if (d < perto + .3 && Math.abs(volta(Math.atan2(mk.p.x - this.p.x, mk.p.z - this.p.z) - this.rumo)) < .5 && Math.random() < dt * (.6 + g * 3.2) * (.25 + mk.vida)) {
          if (Math.random() < g * 1.05 + (this.certo ? .12 : 0) && !j.batida) this.investe(); else { this.volta_(8); j.aviso('recusou', this); }
        } else if (this.pac > 4.5 || this.t < -6) { this.volta_(7); if (d < 2.5) j.aviso('recusou', this); }
      }
    }
    if (this.est === 'foge') { vel = 4.4 * lim(this.t, .25, 1); giro = 6; prof = Math.max(-2.2, chao); if (this.t <= 0) this.est = 'nada'; }
    if (this.est === 'ataca') this.ataca(dt); else if (this.est === 'bateu') this.leva(dt);
    else if (this.est !== 'fisgado' && this.est !== 'foto') {
      const dif = volta(Math.atan2(this.alvo.x - this.p.x, this.alvo.z - this.p.z) - this.rumo), g = lim(dif * 1.6, -1, 1) * giro; this.gv = mix(this.gv || 0, g, Math.min(1, dt * 4)); this.rumo += this.gv * dt; this.curva = mix(this.curva, lim(-this.gv * .28, -.55, .55), dt * 4);
      this.vel = mix(this.vel, vel, Math.min(1, dt * (this.est === 'foge' ? 7 : 2.2))); const nx = this.p.x + Math.sin(this.rumo) * this.vel * dt, nz = this.p.z + Math.cos(this.rumo) * this.vel * dt, nf = m.alt(nx, nz); if (nf < -.22 - this.esc * .1 || nf < fundo || this.est === 'segue' && nf < -.12) { this.p.x = nx; this.p.z = nz; }
      if (this.sub > 0) { this.sub -= dt; prof = -.05 - this.esc * .04; if (this.sub <= .45 && this.sub + dt > .45) { m.anel(this.p.x, this.p.z, .8); m.respingo(this.p.x, .02, this.p.z, cv ? 12 : 5, cv ? 1.5 : 1); j.som('sobe', this.p); cv?.come(this.p); } }
      const y0 = this.p.y; this.p.y = mix(this.p.y, Math.min(-.04, Math.max(prof, chao)), Math.min(1, dt * 1.8)); this.inc = mix(this.inc, inc + lim((y0 - this.p.y) / Math.max(dt, .001) * .5, -.4, .4), dt * 3); this.g.rotation.set(this.inc, this.rumo, lim(-this.gv * .16, -.4, .4), 'YXZ');
    }
    this.pose(dt); this.g.position.copy(this.p); this.agua();
  }
  agua(chao) { // vulto, sombra no fundo e aparecimento gradual
    const ud = this.g.userData, un = ud.un, f = chao ?? this.m.alt(this.p.x, this.p.z), h = Math.max(0, this.p.y - f), s = this.so, seco = this.est === 'foto' && this.p.y > -.02, T = this.j.T, dt = lim(T - (this.tA ?? T), 0, .1); this.tA = T;
    const morde = this.est === 'ataca' || this.est === 'bateu', pego = morde || this.est === 'fisgado' || this.est === 'foto'; if (pego) this.surge = Math.min(1, this.surge + dt * 3); this.solido = lim((this.solido || 0) + (pego ? dt * (morde ? 5 : 4) : -dt * 1.4), 0, 1); const a = this.surge, q = seco ? 1 : this.solido, sol = q > 0; un.uS.value = q; if (sol) un.uP.value.set(this.p.x, this.p.y, this.p.z, this.g.scale.x);
    un.uF.value = a * (1 - q); ud.vu.visible = !seco && a > 0 && q < 1; const fora = seco || this.p.y > -.03; if (fora !== ud.fora) { ud.fora = fora; ud.corpo.castShadow = fora; this.g.children.forEach(o => o !== ud.vu && o.layers.set(fora ? 0 : SEM_REFLEXO)); } if (sol !== ud.sol) { ud.sol = sol; this.g.children.forEach(o => { if (o !== ud.vu) o.renderOrder = sol ? 2.5 : 0; }); }
    for (const m of ud.mats) m.opacity = sol ? a * q : a;
    // boca e guelra: respira devagar na água, arfa na mão e no passaguá, escancara ao bater na isca e no salto
    const fr = this.est === 'foto' ? .5 + .5 * Math.sin(T * 3.1 + this.k) : .5 + .5 * Math.sin(T * 2 + this.k), ab = morde ? .07 + .6 * this.abreB : this.est === 'fisgado' ? (this.p.y > .02 ? .5 : .24 + .08 * fr) : this.est === 'foto' ? .1 + .24 * fr : .03 + .05 * fr, kb = Math.min(1, dt * (morde ? 26 : 9)); un.uBo.value = mix(un.uBo.value, ab * (this.f.abre || 1), kb); un.uGu.value = mix(un.uGu.value, pego ? .004 + .013 * (1 - fr) : .003 * (1 - fr), kb);
    s.visible = !seco && f < -.1 && f > -2.6; if (s.visible) { const S = this.m.sol, x = this.p.x - S.x / Math.max(.35, S.y) * h * .6, z = this.p.z - S.z / Math.max(.35, S.y) * h * .6; s.position.set(x, this.m.alt(x, z) + .035, z); s.rotation.y = this.rumo; s.scale.set(this.esc * s.larg * (1 + h * .35), 1, this.esc * 1.02 * (1 + h * .12)); s.material.uniforms.a.value = .5 * a * lim(1.15 - h * .5, .2, 1); }
  }
  pose(dt, ritmo = 1) { const u = this.g.userData.un, v = this.vel || 0; this.fase += dt * (3 + v * 6) * ritmo / Math.sqrt(this.esc + .3); u.uN.value = this.fase; u.uA.value = .1 + Math.min(.2, v * .085); u.uC.value = this.curva * .5; }
  remove() { this.car?.sai(this); this.m.cena.remove(this.g, this.so); this.g.userData.libera(); this.so.material.dispose(); }
}
