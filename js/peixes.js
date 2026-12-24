/* Peixes: pintura da pele em canvas, corpo 3D e comportamento. */
const PERF_U = [0, .1, .25, .45, .7, .92, 1];
function perfil(a, u) { // curva suave pelos 7 pontos
  let i = 0; while (i < 5 && u > PERF_U[i + 1]) i++;
  const t = lim((u - PERF_U[i]) / (PERF_U[i + 1] - PERF_U[i]), 0, 1), p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(6, i + 2)];
  const v = .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  return Math.max(.004, v) * (u < .03 ? Math.sqrt(u / .03) * .75 + .25 : 1);
}
const CORPO = .82; // fração do comprimento que é corpo; o resto é cauda
const peleCache = {}, geoCache = {};

function pele(id) {
  if (peleCache[id]) return peleCache[id];
  const f = PEIXES[id], W = 768, HB = 200, c = document.createElement('canvas'); c.width = 1024; c.height = 432; // desenha em 768x320
  const x = c.getContext('2d'), r = sorteio(id.length * 77 + id.charCodeAt(1)), [dor, lado, bar] = f.cor;
  x.scale(1024 / W, 432 / 320); const X = u => u * W, Y = v => HB * (1 - v) + 0; // v: 0 barriga, 1 dorso
  let g = x.createLinearGradient(0, 0, 0, HB);
  g.addColorStop(0, dor); g.addColorStop(.17, dor); g.addColorStop(.42, lado); g.addColorStop(.66, lado); g.addColorStop(.86, bar); g.addColorStop(1, bar); x.fillStyle = g; x.fillRect(0, 0, W, HB);
  if (f.vermelho) { g = x.createLinearGradient(0, HB * .35, 0, HB); g.addColorStop(0, 'rgba(226,63,31,0)'); g.addColorStop(.5, 'rgba(226,63,31,.9)'); g.addColorStop(1, '#d6321a'); x.fillStyle = g; for (let u = 0; u < .78; u += .01) { x.globalAlpha = suave(.78, .42, u); x.fillRect(X(u), 0, W * .01 + .3, HB); } x.globalAlpha = 1; }
  const gota = (px, py, a, b, cor) => { x.fillStyle = cor; x.beginPath(); x.ellipse(px, py, a, b, 0, 0, TAU); x.fill(); };
  for (const p of f.pinta) {
    const k = p[0];
    if (k === 'faixa') { const [, cor, v, h, al] = p; const y = Y(v), q = h * HB; x.globalAlpha = al; const l = x.createLinearGradient(0, y - q / 2, 0, y + q / 2), t = COR(cor).getStyle().replace('rgb', 'rgba').replace(')', ',0)'); l.addColorStop(0, t); l.addColorStop(.5, cor); l.addColorStop(1, t); x.fillStyle = l; x.fillRect(X(.12), y - q / 2, W, q); x.globalAlpha = 1; }
    if (k === 'pintas') { const [, cor, n, r0, r1, u0, u1, v0, v1, halo] = p; for (let i = 0; i < n; i++) { const px = X(mix(u0, u1, r())), py = Y(mix(v0, v1, r())), q = mix(r0, r1, r()) * 1.25; if (halo) gota(px, py, q * 1.9, q * 1.7, halo); gota(px, py, q, q * .92, cor); } }
    if (k === 'barras') { const [, cor, us, w, v0, v1] = p; for (const u of us) { const l = x.createLinearGradient(X(u - w), 0, X(u + w), 0), t = cor + '00'; l.addColorStop(0, t); l.addColorStop(.3, cor + 'd0'); l.addColorStop(.7, cor + 'd0'); l.addColorStop(1, t); x.fillStyle = l; x.beginPath(); x.moveTo(X(u - w * 1.1), Y(v1)); x.lineTo(X(u + w * 1.1), Y(v1)); x.quadraticCurveTo(X(u + w * .9), Y(.5), X(u + w * .25), Y(v0)); x.lineTo(X(u - w * .25), Y(v0)); x.quadraticCurveTo(X(u - w * .9), Y(.5), X(u - w * 1.1), Y(v1)); x.fill(); } }
    if (k === 'ocelo' && p[1] <= 1) { const [, u, v, q, cor, anel] = p; if (anel) gota(X(u), Y(v), q * 1.75, q * 1.55, anel); gota(X(u), Y(v), q * 1.1, q, cor); }
    if (k === 'mancha') { const [, cor, v, h, n] = p; for (let i = 0; i < n * 3; i++) gota(X(.18 + i / n / 3 * .82), Y(v + (r() - .5) * .07), 9 + r() * 12, h * HB * (.4 + r() * .6), cor + 'a8'); }
    if (k === 'linhas') { const [, cor, n, al] = p; x.globalAlpha = al; x.strokeStyle = cor; x.lineWidth = 2.6; for (let i = 0; i < n; i++) { const v = .18 + i / n * .74; x.beginPath(); for (let u = .2; u <= 1; u += .02) x.lineTo(X(u), Y(v + Math.sin(u * 3) * .015)); x.setLineDash([7, 3]); x.stroke(); } x.setLineDash([]); x.globalAlpha = 1; }
    if (k === 'xis') { const [, cor, n, q, v0, v1] = p; x.strokeStyle = cor; x.lineWidth = 2.6; x.lineCap = 'round'; for (let i = 0; i < n; i++) { const px = X(mix(.22, .97, (i + r() * .8) / n)), py = Y(mix(v0, v1, r())), a = r() * .8; x.beginPath(); for (const g of [a, a + 1.57]) { x.moveTo(px - Math.cos(g) * q, py - Math.sin(g) * q); x.lineTo(px + Math.cos(g) * q, py + Math.sin(g) * q); } x.stroke(); } } // pintas em X do salmão
    if (k === 'lateral') { x.strokeStyle = p[1]; x.lineWidth = p[2] * 1.5; x.beginPath(); for (let u = .22; u <= 1; u += .02) x.lineTo(X(u), Y(.6 - .08 * suave(.2, .8, u))); x.stroke(); }
    if (k === 'cauda') { const [, cor, u0] = p; for (let i = 0; i < 420; i++) { const u = u0 + (1 - u0) * Math.sqrt(r()), v = r(); x.strokeStyle = cor; x.globalAlpha = .25 + .6 * suave(u0, 1, u); x.lineWidth = 2 + 3 * suave(u0, 1, u); x.beginPath(); x.arc(X(u), Y(v), 8, -1.2, 1.2); x.stroke(); } x.globalAlpha = 1; }
    if (k === 'vermic') { x.strokeStyle = p[1]; x.lineWidth = 2.6; x.lineCap = 'round'; for (let i = 0; i < 130; i++) { let px = X(.06 + r() * .94), py = Y(.7 + r() * .3); x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 3; j++) { px += (r() - .5) * 22; py += (r() - .5) * 12; x.lineTo(px, py); } x.stroke(); } }
    if (k === 'escamas' || k === 'escamasG') { const G = k === 'escamasG', q = G ? 21 : 9; x.lineWidth = G ? 2 : 1; for (let j = 0; j * q * .6 < HB * .96; j++) for (let i = 0; i < W * .8 / q; i++) { const px = W * .22 + i * q + (j % 2) * q / 2, py = j * q * .6 + 6; x.strokeStyle = G ? p[1] + '99' : `rgba(20,24,20,${p[1]})`; x.beginPath(); x.arc(px, py, q * .52, -1.1, 1.1); x.stroke(); x.strokeStyle = `rgba(255,255,255,${G ? .35 : p[1] * 1.1})`; x.beginPath(); x.arc(px - 1.5, py, q * .5, -1, 1); x.stroke(); } }
  }
  // brilho: cada escama reflete um pouco diferente, com uma faixa mais clara no flanco
  const claro = COR(lado).getHSL({}).l, q0 = f.pinta.some(p => p[0] === 'escamasG') ? 21 : 10; for (let j = 0; j * q0 * .6 < HB; j++) for (let i = 0; i < W * .8 / q0; i++) { const e = r(), px = W * .21 + i * q0 + (j % 2) * q0 / 2, py = j * q0 * .6 + 5; x.fillStyle = e < .55 ? `rgba(255,255,255,${(.05 + claro * .3) * e})` : `rgba(10,20,24,${(e - .55) * .2})`; x.beginPath(); x.ellipse(px, py, q0 * .5, q0 * .34, 0, 0, TAU); x.fill(); }
  g = x.createLinearGradient(0, Y(.8), 0, Y(.36)); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${.08 + claro * .16})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X(.2), 0, W, HB);
  // cabeça lisa: testa escura, bochecha com brilho, opérculo com sombra atrás
  const op = (d = 0) => { x.beginPath(); x.moveTo(X(.178 + d), Y(.9)); x.bezierCurveTo(X(.235 + d), Y(.72), X(.25 + d), Y(.38), X(.165 + d), Y(.06)); }, cabF = COR(dor).lerp(COR(lado), .55).getStyle(); x.save(); op(); x.lineTo(0, HB); x.lineTo(0, 0); x.closePath(); x.clip(); g = x.createLinearGradient(0, 0, 0, HB); g.addColorStop(0, dor); g.addColorStop(.3, dor); g.addColorStop(.52, cabF); g.addColorStop(.8, f.vermelho ? '#d94426' : COR(bar).lerp(COR(lado), .35).getStyle()); g.addColorStop(1, f.vermelho ? '#d6321a' : bar); x.globalAlpha = .82; x.fillStyle = g; x.fillRect(0, 0, W * .27, HB); x.globalAlpha = 1;
  g = x.createRadialGradient(X(.165), Y(.5), 4, X(.165), Y(.46), 62); g.addColorStop(0, `rgba(255,255,255,${.2 + claro * .3})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W * .27, HB); x.strokeStyle = 'rgba(20,18,14,.2)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(X(.125), Y(.66)); x.quadraticCurveTo(X(.165), Y(.4), X(.11), Y(.16)); x.stroke(); for (const p of f.pinta) if (p[0] === 'pintas' && p[5] < .15) { const n = Math.round(p[2] * .14); for (let i = 0; i < n; i++) gota(X(.05 + r() * .15), Y(mix(Math.max(.55, p[7]), Math.min(.95, p[8]), r())), p[4] * .95, p[4] * .85, p[1]); } x.restore();
  x.lineCap = 'round'; for (let i = 0; i < 5; i++) { x.strokeStyle = `rgba(20,14,10,${.2 - i * .035})`; x.lineWidth = 3; op(.003 + i * .0036); x.stroke(); } x.strokeStyle = 'rgba(120,24,18,.5)'; x.lineWidth = 2.2; op(.002); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.42)'; x.lineWidth = 2; op(-.005); x.stroke();
  const bo = f.boca || .08, by = f.bocaY || (f.queixo ? .62 : .44), cai = f.queixo ? .28 : .13, boca = (d, cor, l, k = 1) => { x.strokeStyle = cor; x.lineWidth = l; x.beginPath(); x.moveTo(-4, Y(by) + d); x.quadraticCurveTo(X(bo * .55), Y(by - cai * .25) + d, X(bo * k), Y(by - cai) + d); x.stroke(); }; boca(7, COR(bar).lerp(COR(lado), .4).multiplyScalar(.94).getStyle(), 9); boca(-6, 'rgba(255,255,255,.22)', 5, .95); boca(0, 'rgba(34,14,12,.88)', 4.4); boca(3, 'rgba(120,40,34,.45)', 2.4, .9); gota(X(.034), Y(.76), 3.4, 2.4, 'rgba(15,12,10,.65)'); // narina
  if (f.dentes) { x.fillStyle = '#fffdf2'; for (let i = 1; i < 8; i++) { const t = i / 8.5, px = X(bo * t), py = Y(by - cai * (.25 * 2 * t * (1 - t) + t * t)); x.beginPath(); x.moveTo(px - 3, py - 1); x.lineTo(px + 3, py - 1); x.lineTo(px, py + (i % 2 ? 9 : -8)); x.fill(); } }
  // nadadeiras (duas linhas de baixo): membrana translúcida, raios que se dividem e borda recortada. Em cima fica a ponta
  const nad = (y0, cor, corB) => { const k = COR(cor), kb = COR(corB || cor); g = x.createLinearGradient(0, y0, 0, y0 + 56); g.addColorStop(0, kb.clone().multiplyScalar(.72).getStyle()); g.addColorStop(.22, kb.getStyle()); g.addColorStop(.6, k.clone().lerp(COR('#fff'), .16).getStyle()); g.addColorStop(1, k.clone().multiplyScalar(.8).getStyle()); x.fillStyle = g; x.fillRect(0, y0, W, 60); for (let i = 0; i < W; i += 16) { x.strokeStyle = k.clone().multiplyScalar(.42).getStyle(); x.globalAlpha = .6; x.lineWidth = 2.6; x.beginPath(); x.moveTo(i, y0 + 60); x.lineTo(i, y0 + 30); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.moveTo(i, y0 + 31); x.lineTo(i - 3.500, y0); x.moveTo(i, y0 + 31); x.lineTo(i + 3.5, y0); x.stroke(); x.strokeStyle = '#fff'; x.globalAlpha = .26; x.lineWidth = 2; x.beginPath(); x.moveTo(i + 8, y0 + 60); x.lineTo(i + 8, y0 + 6); x.stroke(); } x.globalAlpha = 1; };
  nad(200, f.nad); nad(260, f.nadB || f.nad);
  if (f.nadPinta) { const [cor, n, q] = f.nadPinta; x.fillStyle = cor; for (let i = 0; i < n; i++) { x.beginPath(); x.ellipse((i + r()) / n * W, 212 + r() * 38, q * 6, q, 0, 0, TAU); x.fill(); } }
  if (f.nadListra) { x.fillStyle = f.nadListra; x.globalAlpha = .6; for (const y0 of [200, 260]) for (const y of [14, 27, 40]) for (let i = 0; i < W; i += 24) x.fillRect(i, y0 + y + (i / 24 % 2) * 2.5, 25, 5); x.globalAlpha = 1; }
  if (f.filete) { x.fillStyle = f.filete; x.fillRect(0, 260, W, 7); x.fillStyle = '#1c1c1c'; x.fillRect(0, 267, W, 5); }
  if (f.nadMeio) { x.fillStyle = f.nadMeio; x.fillRect(W * .44, 200, W * .12, 60); }
  const oc = f.pinta.find(p => p[0] === 'ocelo' && p[1] > 1); if (oc) { x.fillStyle = oc[5]; x.beginPath(); x.ellipse(W * .56, 226, 60, 19, 0, 0, TAU); x.fill(); x.fillStyle = oc[4]; x.beginPath(); x.ellipse(W * .56, 226, 36, 11, 0, 0, TAU); x.fill(); }
  x.globalCompositeOperation = 'destination-out'; for (const y0 of [200, 260]) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, y0 + 4, W, 40); x.save(); x.beginPath(); x.rect(0, y0, W, 20); x.clip(); x.fillStyle = '#000'; for (let i = 8; i < W; i += 16) { x.beginPath(); x.ellipse(i, y0 + 1, 5.5, 7, 0, 0, TAU); x.fill(); } x.restore(); } x.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return peleCache[id] = t;
}

function geoPeixe(id) {
  if (geoCache[id]) return geoCache[id];
  const f = PEIXES[id], HT = 320, pos = [], uv = [], cor = [], idx = [], z = u => .5 - u * CORPO, B = 200 / HT, vN = (linha, t) => 1 - ((linha ? 262 : 202) + (1 - t) * 54) / HT;
  const v = (a, b, c, u, w, k = 1) => { pos.push(a, b, c); uv.push(u, w); cor.push(k, k, k); return pos.length / 3 - 1; };
  const nU = 42, nA = 24, bo = f.boca || .08, by = f.bocaY || (f.queixo ? .62 : .44), cai = f.queixo ? .28 : .13;
  for (let i = 0; i <= nU; i++) {
    const u = (i / nU) ** 1.25, T = perfil(f.dorso, u), Bx = perfil(f.ventre, u), w = f.larg * (T + Bx) * .5 * mix(1, .55, suave(.55, 1, u)) * (1 + .12 * suave(.3, .05, u));
    for (let j = 0; j <= nA; j++) { const a = j / nA * TAU, s = Math.sin(a), c = Math.cos(a), y = s > 0 ? T * Math.abs(s) ** .92 : -Bx * Math.abs(s) ** .92; const h = (y + Bx) / (T + Bx), ue = .226 - .05 * ((h - .48) / .42) ** 2, gu = 1 + .055 * suave(ue - .1, ue - .015, u) * suave(ue + .012, ue, u) - .1 * Math.exp(-(((h - by + cai * (u / bo) ** 1.5) / .055) ** 2)) * suave(bo, bo * .7, u), fr = f.queixo ? .013 * suave(.62, .4, h) : -.01 * suave(.46, .3, h); v(Math.sign(c) * Math.abs(c) ** .85 * w * gu, y, z(u) + fr * suave(.07, 0, u), u, 1 - (1 - (y + Bx) / (T + Bx)) * (B - .022) - .002); }
  }
  for (let i = 0; i < nU; i++) for (let j = 0; j < nA; j++) { const a = i * (nA + 1) + j, b = a + nA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  // nadadeira: lençol de 3 faixas da base à ponta, com curva. curva(t, w) pode trocar o caminho reto
  const faixa = (n, base, ponta, linha, passo = (a, b, w) => a.map((q, k) => mix(q, b[k], w))) => { const p0 = pos.length / 3, R = 3; for (let i = 0; i <= n; i++) { const t = i / n, a = base(t), b = ponta(t); for (let k = 0; k <= R; k++) v(...passo(a, b, k / R, t), t, vN(linha, .02 + .96 * k / R)); if (i < n) for (let k = 0; k < R; k++) { const q = p0 + i * (R + 1) + k; idx.push(q, q + 1, q + R + 1, q + 1, q + R + 2, q + R + 1); } } };
  const forma = { raio: t => suave(-.04, .2, t) * (1 - t * .5) * (1 - .35 * suave(.82, 1, t)), esp: t => suave(-.05, .24, t) * (1 - t * .5) * (.84 + .16 * Math.abs(Math.cos(t * Math.PI * 7))), foice: t => t < .16 ? suave(-.02, .16, t) : .3 + .7 * Math.max(0, 1 - (t - .16) / .22) ** 1.7, fio: t => suave(-.04, .2, t) * (1 - t * .7) }, deita = (a, b, w) => [Math.sin(w * 2.2) * .003, mix(a[1], b[1], w), mix(a[2], b[2], w ** 1.35)];
  for (const [u0, u1, h, tp] of f.dorsal) { faixa(tp === 'esp' ? 28 : 16, t => { const u = mix(u0, u1, t); return [0, perfil(f.dorso, u) * .96, z(u)]; }, t => { const u = mix(u0, u1, t); return [0, perfil(f.dorso, u) + h * forma[tp](t), z(u) - h * .62 * (tp === 'foice' ? 1.1 : .85)]; }, 0, deita); if (tp === 'fio') faixa(4, t => [0, perfil(f.dorso, u1) + .02 * (1 - t), z(u1) - t * .14], t => [0, perfil(f.dorso, u1) + .008 - t * .03, z(u1) - t * .14], 0); }
  for (const [u0, u1, h, tp] of f.anal) faixa(14, t => { const u = mix(u0, u1, t); return [0, -perfil(f.ventre, u) * .96, z(u)]; }, t => { const u = mix(u0, u1, t); return [0, -perfil(f.ventre, u) - h * forma[tp](t), z(u) - h * .65]; }, 1, deita);
  if (f.adip) { const G = f.adip === 2, a0 = G ? .7 : .84, al = G ? .2 : .04, ah = G ? .04 : .028; faixa(G ? 9 : 5, t => { const u = a0 + t * al; return [0, perfil(f.dorso, u) * .95, z(u)]; }, t => { const u = a0 + t * al; return [0, perfil(f.dorso, u) + ah * Math.sin(Math.PI * (t * .8 + .2)), z(u) - .025]; }, 0); }
  { const [tp, L, A] = f.cauda, h0 = perfil(f.dorso, 1), zb = z(1) + .02; faixa(26, t => [0, (.5 - t) * 2 * h0 * .96, zb], t => { const q = t * 2 - 1, a = Math.abs(q), r = { garfo: .42 + .58 * a ** 1.35 - .07 * suave(.9, 1, a), reta: .9 + .1 * a - .07 * suave(.86, 1, a), redonda: .72 + .4 * Math.sqrt(Math.max(0, 1 - q * q * .86)), meialua: .3 + .7 * a ** 1.9 }[tp]; return [0, -q * A * (tp === 'redonda' ? .95 : 1.05), zb - (L + .01) * r * 1.15]; }, 0, (a, b, w) => [0, mix(a[1], b[1], w ** (tp === 'redonda' ? .72 : .86)), mix(a[2], b[2], w)]); }
  const leque = (s, x, y, zz, L, a0, a1, fora, n, linha, bs = .02) => faixa(n, t => [x, y + (.5 - t) * bs, zz - t * .006], t => { const a = mix(a0, a1, t), l = L * (1 - .5 * t ** .8) * (1 - .1 * suave(.12, 0, t)) * (1 - .2 * suave(.85, 1, t)); return [x + s * l * fora, y + (.5 - t) * bs - Math.sin(a) * l, zz - Math.cos(a) * l]; }, linha, (a, b, w) => [mix(a[0], b[0], Math.sin(w * Math.PI / 2)), mix(a[1], b[1], w), mix(a[2], b[2], w)]);
  for (const s of [-1, 1]) {
    const u = .222, w = f.larg * (perfil(f.dorso, u) + perfil(f.ventre, u)) * .5, y = -perfil(f.ventre, u) * .34; leque(s, s * w * .92, y, z(u), f.peit * 1.18, .05, .98, .42, 9, 1, .032);
    const u2 = f.larg > .5 || f.adip ? .5 : .33, y2 = -perfil(f.ventre, u2) * .9; leque(s, s * .016, y2, z(u2), .068, .55, 1.5, .32, 6, 1, .012);
    if (f.barbilhao === 3) for (const [L, x0, y0, dy] of [[.3, .03, .012, -.03], [.13, .022, -.02, -.07], [.1, .012, -.024, -.075]]) faixa(3, t => [s * (x0 + t * .004), y0 - t * .013, .487], t => [s * (x0 + L * .32), y0 + dy - t * .004, .487 - L * .85], 0, (a, b, w) => [mix(a[0], b[0], Math.sin(w * 1.57)), mix(a[1], b[1], w * w), mix(a[2], b[2], w)]);
    else if (f.barbilhao) faixa(3, t => [s * .006, -.004, .5 - t * .004], f.barbilhao === 2 ? t => [s * .03, -.05 + t * .004, .485] : t => [s * .02, .03 + t * .004, .58], 0);
  }
  if (f.presas) for (const s of [-1, 1]) { const a = v(s * .021, -.022, .474, .5, .385, 1.5), b = v(s * .027, -.022, .458, .5, .385, 1.5), c = v(s * .023, .026, .47, .5, .385, 1.5); idx.push(a, b, c); } // na cor clara da barriga
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  // costura do anel: alisa as normais
  const N = g.attributes.normal; for (let i = 0; i <= nU; i++) { const a = i * (nA + 1), b = a + nA, n = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); }
  return geoCache[id] = g;
}

const olhoGeo = (() => { const p = [], uv = [], ix = [], n = 16, R = 4; for (let j = 0; j <= R; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = j / R, y = Math.sin(a) * q, z = Math.cos(a) * q; p.push(Math.sqrt(1 - q * q * .98) * .42, y, z); uv.push(.5 + z * .5, .5 + y * .5); if (j < R && i < n) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } const g = new THREE.BufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; })(), olhoCache = {};
function olhoPeixe(f) { // íris metálica, pupila funda, anel escuro e um ponto de luz
  const cor = f.olhoCor || '#e8c25a', id = cor + f.cor[0]; if (olhoCache[id]) return olhoCache[id]; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), k = COR(cor), g = x.createRadialGradient(48, 44, 14, 48, 48, 42); x.fillStyle = COR(f.cor[0]).multiplyScalar(.6).getStyle(); x.fillRect(0, 0, 96, 96); g.addColorStop(0, k.clone().lerp(COR('#fff'), .6).getStyle()); g.addColorStop(.45, cor); g.addColorStop(1, k.clone().multiplyScalar(.45).getStyle()); x.fillStyle = g; x.beginPath(); x.arc(48, 48, 40, 0, TAU); x.fill(); x.strokeStyle = 'rgba(18,14,10,.85)'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#07090b'; x.beginPath(); x.ellipse(49, 48, 22, 23, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(42, 34, 8, 6.5, -.4, 0, TAU); x.fill(); x.globalAlpha = .5; x.beginPath(); x.arc(58, 60, 3.4, 0, TAU); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return olhoCache[id] = t;
}
function modeloPeixe(id) {
  const f = PEIXES[id], un = { uN: { value: 0 }, uA: { value: .05 }, uC: { value: 0 }, uB: { value: .25 + .75 * COR(f.cor[1]).getHSL({}).l }, uI: { value: f.furta ?? .12 }, uS: { value: 0 }, uP: { value: new THREE.Vector4(0, 0, 0, 1) }, uW: { value: COR('#ffffff') }, uK: { value: V3(0, 1, 0) } }, G = new THREE.Group();
  /* uS: peixe na linha ou na mão (0 a 1). Ele é desenhado depois da água, inteiro e sólido: a parte mergulhada fica onde está na
     tela, só que com a profundidade da superfície, e a cor da água entra conforme ela afunda. Assim nada aparece através dele. */
  const nada = olho => s => { Object.assign(s.uniforms, un); s.vertexShader = 'uniform float uN,uA,uC,uS;uniform vec4 uP;uniform vec3 uK;varying float vAg;\n' + s.vertexShader.replace('#include <begin_vertex>', olho ? '#include <begin_vertex>' : 'vec3 transformed=position;{float b=max(0.,.5-position.z);transformed.x+=sin(uN-b*5.)*uA*b*b*1.6+uC*(b-.45)*(b-.45);}').replace('#include <project_vertex>', `#include <project_vertex>
      vAg=1.;if(uS>0.&&cameraPosition.y>0.){vec3 w=(modelMatrix*vec4(transformed,1.)).xyz,c=cameraPosition-w;vAg=w.y;float H=.012+uK.x*1.7,q=(distance(cameraPosition,uP.xyz)-length(c))/(uP.w*.6);
      if(w.y<H){H+=.02+.02*clamp(q,-1.,1.);vec4 t=projectionMatrix*viewMatrix*vec4(w+c*clamp((H-w.y)/max(.05,c.y),0.,.97),1.);gl_Position.z=t.z/t.w*gl_Position.w;}}`);
    s.fragmentShader = 'uniform float uB,uI,uS;uniform vec3 uW,uK;varying float vAg;\n' + s.fragmentShader.replace('#include <opaque_fragment>', (olho ? '' : 'float nv=abs(dot(normalize(vViewPosition),normal));vec3 iris=mix(vec3(.5),.5+.5*cos(6.283*(nv*1.15+vec3(.02,.36,.7))),uI);outgoingLight+=(diffuseColor.rgb*.8+.04)*iris*uB*.42*smoothstep(1.,.35,nv);\n') + 'if(uS>0.)outgoingLight=mix(outgoingLight,uW,min(.86,1.-exp(min(vAg,0.)*uK.y)));\n#include <opaque_fragment>'); }; // brilho nas bordas, furta-cor só em quem tem
  const m = new THREE.MeshStandardMaterial({ map: pele(id), vertexColors: true, roughness: .31, metalness: .24, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: pele(id), emissiveIntensity: .1 }); m.onBeforeCompile = nada(false); m.customProgramCacheKey = () => 'peixe';
  const corpo = new THREE.Mesh(geoPeixe(id), m); corpo.castShadow = true; G.add(corpo);
  const ue = .088 + (f.boca || .08) * .12, T = perfil(f.dorso, ue), w = f.larg * (T + perfil(f.ventre, ue)) * .5 * (1 + .12 * suave(.3, .05, ue)), R = .0205 * (f.olho || 1), y = T * (f.olhoY || .34), sn = (y / T) ** (1 / .92), cs = Math.sqrt(1 - sn * sn), xo = w * cs ** .85, inc = Math.atan2(sn / T, cs / w); // o olho assenta na superfície do corpo, inclinado como ela
  const mi = new THREE.MeshStandardMaterial({ map: olhoPeixe(f), roughness: .12, emissive: '#ffffff', emissiveMap: olhoPeixe(f), emissiveIntensity: .16 }); mi.onBeforeCompile = nada(true); mi.customProgramCacheKey = () => 'olho'; mi.transparent = m.transparent = true; m.forceSinglePass = true; // sem isto o three desenha cada peixe duas vezes
  for (const s of [-1, 1]) { const o = new THREE.Mesh(olhoGeo, mi); o.position.set(s * xo * .985, y, .5 - ue * CORPO); o.rotation.set(0, s * -.14, s * inc * .8); o.scale.set(s * R * .9, R, R); G.add(o); }
  G.userData = { un, corpo, mats: [m, mi], libera() { m.dispose(); mi.dispose(); this.vu?.material.dispose(); this.so?.material.dispose(); } };
  return G;
}
/* Vulto: o mesmo peixe redesenhado, escuro, no plano da água. Cada ponto anda na direção da câmera até a superfície,
   então ele aparece no lugar certo da tela em qualquer água, ondula com ela e nunca passa na frente do pescador. */
const sombraGeo = new THREE.PlaneGeometry(1, 1); sombraGeo.rotateX(-Math.PI / 2);
function vultoPeixe(G, id, mundo) {
  const ud = G.userData, un = ud.un, L = mundo.L; un.uW.value.copy(COR(L.agua.funda)).lerp(COR(L.agua.rasa), .35).multiplyScalar(.8); un.uK.value.set(L.agua.onda, .9 + L.agua.turva * .6, 0); un.uF = { value: 1 }; un.uV = { value: 1 };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...un, map: { value: pele(id) }, uT: mundo.U.uT, uO: { value: L.agua.onda }, esc: { value: COR(L.agua.funda).multiplyScalar(.42) }, pol: mundo.uA.pol },
    vertexShader: `uniform float uN,uA,uC,uT,uO;varying vec2 vU;varying float vP,vD,vG;
      void main(){vec3 t=position;float b=max(0.,.5-position.z);t.x+=sin(uN-b*5.)*uA*b*b*1.6+uC*(b-.45)*(b-.45);vec3 w=(modelMatrix*vec4(t,1.)).xyz;vU=uv;vP=w.y;
      w.x+=sin(w.z*5.+uT*2.3)*.014*(1.+uO*8.);w.z+=sin(w.x*4.3-uT*1.9)*.014*(1.+uO*8.);vec3 c=cameraPosition-w;float H=.03+uO*1.7,k=clamp((H-w.y)/max(.05,c.y),0.,.97);w+=c*k;vD=distance(cameraPosition,w);vG=normalize(c).y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform float uF,uV,pol;uniform vec3 esc;varying vec2 vU;varying float vP,vD,vG;
      void main(){if(vP>.02||(vU.y>.375&&!gl_FrontFacing))discard;vec3 c=mix(esc,texture2D(map,vU).rgb*vec3(.5,.62,.6),.34*exp(vP*.7));
      float a=.74*exp(vP*.42)*mix(.42,1.,smoothstep(.04,.24,vG+pol*.1))*(1.-smoothstep(26.,44.,vD));gl_FragColor=vec4(c,a*uF*uV);}`,
  });
  const v = ud.vu = new THREE.Mesh(geoPeixe(id), m); v.renderOrder = 3; v.layers.set(SEM_REFLEXO); G.add(v);
  const f = PEIXES[id], so = ud.so = new THREE.Mesh(sombraGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float a;void main(){float r=length(vec2(u.x*(1.25+.5*u.y),u.y));gl_FragColor=vec4(.02,.07,.08,a*smoothstep(1.,.25,r));}' }));
  so.larg = 1.5 * f.larg * (Math.max(...f.dorso) + Math.max(...f.ventre)) + .1; so.renderOrder = 1; so.layers.set(SEM_REFLEXO); return so;
}
const comprimento = (id, kg) => Math.cbrt(kg * 1e5 / PEIXES[id].k); // cm

/* ---------- comportamento ---------- */
const JUNTOS = { lambari: 4, arcoiris: 3, bass: 1, traira: 1, marrom: 2, fontinalis: 2, salmao: 2, borboleta: 3, acu: 2, aruana: 2, cachorra: 1, piraputanga: 4, dourado: 3, pacu: 3, piranha: 4, tilapia: 5, carpa: 3, douradao: 2, ubarana: 3, permit: 2, tarpon: 2, flecha: 2, anchova: 5, peva: 2, xareu: 3, olhete: 2, perca: 3, pirarucu: 1, pintado: 2, barracuda: 2, galo: 4, tambacu: 3, carpacapim: 2, bagre: 3 };
const FUNDO = /ubarana|permit|traira|pacu|peva|carpa|pintado|bagre/, FOCINHA = /ubarana|permit/;
const LONGE = 7.5; // distância que os peixes guardam do pescador
const volta = a => ((a + Math.PI * 3) % TAU + TAU) % TAU - Math.PI;

/* Cardume: um guia invisível percorre a margem; os peixes nadam em formação atrás dele. */
class Cardume {
  constructor(mundo, jogo, id) { this.m = mundo; this.j = jogo; this.id = id; this.f = PEIXES[id]; this.px = []; this.c = V3(); this.alvo = V3(); this.rumo = 0; this.vel = .4; this.t = 0; this.fase = Math.random() * 9; this.perto = false; this.passadas = 0; this.pressa = 0; }
  get barco() { const b = this.j.barco; return b?.dentro ? b : null; } // com o pescador embarcado, os cardumes acompanham o caiaque
  lugarNaFila(p, n) { const e = Math.max(...this.px.map(x => x.esc), p.esc), l = n % 2 ? 1 : -1, k = Math.ceil(n / 2); p.lx = n ? l * k * (.42 + e * .5) + (Math.random() - .5) * .3 : 0; p.lz = n ? -k * (.5 + e * .75) - Math.random() * .4 : 0; }
  entra(p, rapido) { p.car = this; this.lugarNaFila(p, this.px.length); this.px.push(p); if (!rapido) { this.vaga(p, p.p); p.rumo = this.rumo; p.surge = 0; } }
  sai(p) { this.px = this.px.filter(x => x !== p); }
  get raso() { return .5 + Math.max(.3, ...this.px.map(p => p.esc)) * .16; } // água mínima para o grupo
  fundoOk(x, z) { return Math.abs(x) < 132 && Math.abs(z) < 132 && this.m.alt(x, z) < -this.raso && (this.m.S(x, z) > (this.barco && !this.m.praia ? -999 : -46)); }
  vaga(p, o) { const s = Math.sin(this.rumo), c = Math.cos(this.rumo), T = this.j.T, lx = p.lx + Math.sin(T * .31 + p.k) * .22, lz = p.lz + Math.sin(T * .23 + p.k * 2) * .3; return o.set(this.c.x + s * lz + c * lx, 0, this.c.z + c * lz - s * lx); }
  livre(a, b, q, r) { // o caminho passa por água funda o bastante e longe do pescador?
    for (let i = 1; i <= 8; i++) { const t = i / 8, x = mix(a.x, b.x, t), z = mix(a.z, b.z, t); if (!this.fundoOk(x, z)) return false; if ((x - q.x) ** 2 + (z - q.z) ** 2 < Math.min(r * r, (a.x - q.x) ** 2 + (a.z - q.z) ** 2 - .5)) return false; } return true;
  }
  rota() {
    const cv = this.j.ceva; if (cv?.ativa && (this.f.come.racao || 0) > .3) for (let i = 0; i < 30; i++) { const g = Math.random() * TAU, r = 1 + Math.random() * 1.7, x = cv.c.x + Math.sin(g) * r, z = cv.c.z + Math.cos(g) * r; if (!this.fundoOk(x, z) || Math.hypot(x - this.c.x, z - this.c.z) < 1.7) continue; this.alvo.set(x, 0, z); this.t = 7; this.perto = true; this.passadas = 0; this.pressa = this.c.distanceTo(cv.c) > 5 ? 1 : 0; return true; }
    const j = this.j, q = j.pescador.p, pertoDe = this.barco ? 9.5 : LONGE + 1, outros = j.cardumes.filter(c => c !== this && c.perto).length; this.passadas = this.perto ? this.passadas + 1 : 0; this.perto = outros < 2 || this.perto && outros < 3 && this.passadas < 4; let [a, b] = this.perto ? [9, 19] : [24, 40]; const o = V3(); this.t = 26; this.pressa = 0;
    if (this.barco) { this.perto = outros < 3 || this.perto && outros < 4 && this.passadas < 5; [a, b] = this.perto ? [10.5, 20] : [26, 38]; }
    for (let i = 0; i < 70; i++) { const g = Math.random() * TAU, r = a + Math.random() * (b - a) + (i > 45 ? (i - 45) * .6 : 0); o.set(q.x + Math.sin(g) * r, 0, q.z + Math.cos(g) * r); if (o.distanceTo(this.c) < 5 || !this.livre(this.c, o, q, pertoDe)) continue; this.alvo.copy(o); return true; }
    for (let i = 0; i < 40; i++) { const g = Math.random() * TAU, r = 3 + Math.random() * 7; o.set(this.c.x + Math.sin(g) * r, 0, this.c.z + Math.cos(g) * r); if (this.fundoOk(o.x, o.z) && o.distanceTo(q) > Math.min(LONGE, this.c.distanceTo(q))) { this.alvo.copy(o); return true; } } return false;
  }
  poe(perto, de) { // coloca o grupo num ponto novo; os peixes surgem do fundo, sem aparecer de repente
    const q = de || (this.j.pescador ? this.j.pescador.p : V3(this.m.inicio.x, 0, this.m.inicio.z)), [a, b] = perto ? [10, 17] : [24, 40], P = this.j.pescador?.p; let ok = false;
    for (let i = 0; i < 260 && !ok; i++) { const g = Math.random() * TAU, r = a + Math.random() * (b - a) + i * .06, x = q.x + Math.sin(g) * r, z = q.z + Math.cos(g) * r; if (this.fundoOk(x, z) && (!P || Math.hypot(P.x - x, P.z - z) > 9)) { this.c.set(x, 0, z); ok = true; } }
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
    const j = this.j, m = this.m, q = j.pescador.p, c = this.c; this.t -= dt; this.susto = Math.max(0, (this.susto || 0) - dt); const dq = c.distanceTo(V3(q.x, 0, q.z));
    const bc = this.barco; if (bc) this.acompanha(bc, q, dq, dt); else this.some = false;
    if (dq > 58 && !this.pressa && !this.some) this.poe(j.cardumes.filter(x => x !== this && x.perto).length < 2);
    const d = Math.hypot(this.alvo.x - c.x, this.alvo.z - c.z); if (d < 1.6 || this.t <= 0) this.rota();
    let g = Math.atan2(this.alvo.x - c.x, this.alvo.z - c.z); const guarda = bc ? 9.5 : LONGE; if (dq < guarda && !j.demo) { const f = Math.atan2(c.x - q.x, c.z - q.z); g += volta(f - g) * lim((guarda - dq) / 2.5, 0, .85); } // contorna o pescador
    const parado = !this.pressa && !this.susto && Math.sin(j.T * .19 + this.fase) > .62; this.vel = mix(this.vel, this.susto ? 2.6 : this.pressa ? 1.7 : parado ? .1 : .34 + .3 * this.f.forca, dt * 1.6); this.parado = parado;
    this.rumo += lim(volta(g - this.rumo), -1, 1) * dt * (this.susto || this.pressa ? 2 : .75); const x = c.x + Math.sin(this.rumo) * this.vel * dt, z = c.z + Math.cos(this.rumo) * this.vel * dt; if (this.fundoOk(x, z) || !this.fundoOk(c.x, c.z)) { c.x = x; c.z = z; } else { this.rumo += dt * 1.6; if (this.t < 25) this.rota(); }
  }
}

class Peixe {
  constructor(mundo, id, jogo) {
    this.m = mundo; this.j = jogo; this.id = id; this.f = PEIXES[id]; const [a, b] = this.f.kg; this.kg = a + (b - a) * Math.pow(Math.random(), 2.1); this.r = (this.kg - a) / (b - a);
    this.cm = comprimento(id, this.kg); this.g = modeloPeixe(id); this.esc = Math.max(.2, this.cm / 100 * 1.12); this.g.scale.setScalar(this.esc); mundo.cena.add(this.g); this.so = vultoPeixe(this.g, id, mundo); mundo.cena.add(this.so);
    this.p = V3(); this.rumo = 0; this.k = Math.random() * 9; this.fase = Math.random() * 9; this.est = 'nada'; this.t = 0; this.curva = 0; this.recusa = 0; this.alvo = V3(); this.vel = .3; this.inc = 0; this.surge = 1; this.focinha = 0; this.lx = this.lz = 0;
  }
  novoPorte(k) { const [a, b] = this.f.kg; this.kg = a + (b - a) * Math.pow(Math.random(), k); this.r = (this.kg - a) / (b - a); this.cm = comprimento(this.id, this.kg); this.esc = Math.max(.2, this.cm / 100 * 1.12); this.g.scale.setScalar(this.esc); }
  assusta(o, f = 1) { // o susto passa para o cardume inteiro
    if (this.est === 'fisgado' || this.est === 'foto') return; const c = this.car; if (c && !c.susto) c.foge(o);
    for (const p of c ? c.px : [this]) if (p.est !== 'fisgado' && p.est !== 'foto' && (p === this || p.p.distanceTo(this.p) < 7)) { p.est = 'foge'; p.t = 1.5 + Math.random() * f; p.recusa = 9; const d = Math.atan2(p.p.x - o.x, p.p.z - o.z) + (Math.random() - .5) * .5; p.alvo.set(p.p.x + Math.sin(d) * 14, 0, p.p.z + Math.cos(d) * 14); }
  }
  gosto(mosca) { return (this.f.come[mosca.id] || .04) * this.j.fator(this); } // tamanho e cor da isca e a vara mudam quem se interessa
  segue(certo) { this.est = 'segue'; this.t = 8; this.pac = 0; this.recusa = 0; this.certo = certo; this.focinha = 0; this.j.aviso('viu', this); }
  volta_(rec) { this.recusa = rec; this.est = 'nada'; this.t = 0; }
  atualiza(dt, T) {
    const j = this.j, m = this.m, mk = j.moscaAgua, P = j.pescador.p, car = this.car; this.t -= dt; this.recusa = Math.max(0, this.recusa - dt); if (this.sai) { this.surge -= dt * .3; if (this.surge <= 0) { this.surge = 0; return j.renova(this); } } else if (car.some && /nada|foge/.test(this.est)) this.surge = Math.max(0, this.surge - dt * .8); else this.surge = Math.min(1, this.surge + dt * .7); let vel = .4, giro = 2.2, inc = 0, prof = -.42 - this.esc * .1; const fundo = m.alt(this.p.x, this.p.z), chao = fundo + this.esc * .15 + .04; if (FUNDO.test(this.id)) prof = Math.max(-1.15, chao + .06); const cv = !this.sai && this.est === 'nada' && j.ceva?.perto(this.p) ? j.ceva : null; if (cv) prof = -.24 - this.esc * .08;
    if (!j.demo && /nada|segue/.test(this.est)) { // passo pesado ou perto demais espanta; devagar, dá para chegar
      const d = Math.hypot(P.x - this.p.x, P.z - this.p.z), r = 2.6 + (m.alt(P.x, P.z) < -.05 ? (j.pescador.ruido ?? j.pescador.vel) * 1.5 : j.pescador.vel * .5); if (d < r && this.est !== 'segue') { this.assusta(P); j.aviso('espantou', this); }
    }
    if (this.est === 'nada') {
      car.vaga(this, this.alvo); const s = Math.sin(car.rumo), c = Math.cos(car.rumo), ao = (this.alvo.x - this.p.x) * s + (this.alvo.z - this.p.z) * c, longe = Math.hypot(this.alvo.x - this.p.x, this.alvo.z - this.p.z); vel = lim(car.vel + (longe > 2.5 ? longe * .5 : ao * .7), .06, longe > 4 ? 2.4 : 1.5) * (1 + .16 * Math.sin(T * 1.1 + this.k)); this.alvo.x += s * 1.7; this.alvo.z += c * 1.7; giro = 1.5;
      if (cv && !(this.sub > 0) && Math.random() < dt * .7) this.sub = 1.1; if (this.f.sobe && Math.random() < dt * .04 && !(this.sub > 0)) this.sub = 1.1;
      if (FOCINHA.test(this.id) && this.focinha <= 0 && car.parado && fundo > -1 && Math.random() < dt * .3) this.focinha = 2.6;
      if (this.focinha > 0) { this.focinha -= dt; inc = .75; vel = .05; prof = chao + this.esc * .24; if (Math.random() < dt * 1.6) m.anel(this.p.x - Math.sin(this.rumo) * this.esc * .3, this.p.z - Math.cos(this.rumo) * this.esc * .3, .45); }
      if (mk && mk.ok && this.recusa <= 0) {
        const dx = mk.p.x - this.p.x, dz = mk.p.z - this.p.z, d = Math.hypot(dx, dz), g = this.gosto(mk.m) * (cv && mk.m.id === 'racao' ? 1.6 : 1), fr = Math.cos(volta(Math.atan2(dx, dz) - this.rumo)); // de frente ele vê, de costas não
        if (car.pressa && d < 3.5 && g > .3) { car.pressa = 0; this.segue(true); } else if (d < 4 + g * 3 && Math.random() < dt * (g * 1.3 * mk.vida + .01) * (fr > .3 ? 1.7 : fr > -.3 ? .7 : .2)) this.segue();
      }
    } else if (this.est === 'segue') {
      if (!mk || !mk.ok) this.volta_(1); else {
        const d = Math.hypot(mk.p.x - this.p.x, mk.p.z - this.p.z), g = this.gosto(mk.m); this.alvo.set(mk.p.x, 0, mk.p.z); vel = d > 1.6 ? 1.75 : .35 + mk.vida * .9; giro = 4; prof = mix(prof, Math.min(-.12, mk.p.y - .12), suave(4, 1, d)); this.pac += dt * (1.1 - mk.vida) * .9;
        if (d < .45 + this.esc * .45 && Math.random() < dt * (.6 + g * 3.2) * (.25 + mk.vida)) {
          if (Math.random() < g * 1.05 + (this.certo ? .12 : 0) && !j.batida) { this.est = 'bateu'; this.t = 1.15 + .35 * (1 - this.f.forca); j.mordeu(this); } else { this.volta_(8); j.aviso('recusou', this); }
        } else if (this.pac > 4.5 || this.t < -6) { this.volta_(7); if (d < 2.5) j.aviso('recusou', this); }
      }
    } else if (this.est === 'bateu') { if (mk) { this.p.x = mk.p.x - Math.sin(this.rumo) * this.esc * .45; this.p.z = mk.p.z - Math.cos(this.rumo) * this.esc * .45; prof = -.1 - this.esc * .08; } vel = 0; if (this.t <= 0) { j.escapouNaBatida(this); this.assusta(P); } }
    else if (this.est === 'foge') { vel = 4.4 * lim(this.t, .25, 1); giro = 6; prof = Math.max(-1.5, chao); if (this.t <= 0) this.est = 'nada'; }
    if (this.est !== 'fisgado' && this.est !== 'foto') {
      const dif = volta(Math.atan2(this.alvo.x - this.p.x, this.alvo.z - this.p.z) - this.rumo), g = lim(dif * 1.6, -1, 1) * giro; this.gv = mix(this.gv || 0, g, Math.min(1, dt * 4)); if (this.est !== 'bateu') this.rumo += this.gv * dt; this.curva = mix(this.curva, lim(-this.gv * .28, -.55, .55), dt * 4);
      this.vel = mix(this.vel, vel, Math.min(1, dt * (this.est === 'foge' ? 7 : 2.2))); const nx = this.p.x + Math.sin(this.rumo) * this.vel * dt, nz = this.p.z + Math.cos(this.rumo) * this.vel * dt, nf = m.alt(nx, nz); if (nf < -.22 - this.esc * .1 || nf < fundo || this.est === 'segue' && nf < -.12) { this.p.x = nx; this.p.z = nz; }
      if (this.sub > 0) { this.sub -= dt; prof = -.05 - this.esc * .04; if (this.sub <= .45 && this.sub + dt > .45) { m.anel(this.p.x, this.p.z, .8); m.respingo(this.p.x, .02, this.p.z, cv ? 12 : 5, cv ? 1.5 : 1); j.som('sobe', this.p); cv?.come(this.p); } }
      const y0 = this.p.y; this.p.y = mix(this.p.y, Math.min(-.04, Math.max(prof, chao)), Math.min(1, dt * 1.8)); this.inc = mix(this.inc, inc + lim((y0 - this.p.y) / Math.max(dt, .001) * .5, -.4, .4), dt * 3); this.g.rotation.set(this.inc, this.rumo, lim(-this.gv * .16, -.4, .4), 'YXZ');
    }
    this.pose(dt); this.g.position.copy(this.p); this.agua();
  }
  agua(chao) { // vulto, sombra no fundo e aparecimento gradual
    const ud = this.g.userData, un = ud.un, f = chao ?? this.m.alt(this.p.x, this.p.z), h = Math.max(0, this.p.y - f), s = this.so, seco = this.est === 'foto' && this.p.y > -.02, T = this.j.T, dt = lim(T - (this.tA ?? T), 0, .1); this.tA = T;
    const pego = this.est === 'fisgado' || this.est === 'foto'; if (pego) this.surge = Math.min(1, this.surge + dt * 3); this.solido = lim((this.solido || 0) + (pego ? dt * 4 : -dt * 1.4), 0, 1); const a = this.surge, q = seco ? 1 : this.solido, sol = q > 0; un.uS.value = q; if (sol) un.uP.value.set(this.p.x, this.p.y, this.p.z, this.g.scale.x);
    un.uF.value = a * (1 - q); ud.vu.visible = !seco && a > 0 && q < 1; const fora = seco || this.p.y > -.03; if (fora !== ud.fora) { ud.fora = fora; ud.corpo.castShadow = fora; this.g.children.forEach(o => o !== ud.vu && o.layers.set(fora ? 0 : SEM_REFLEXO)); } if (sol !== ud.sol) { ud.sol = sol; this.g.children.forEach(o => { if (o !== ud.vu) o.renderOrder = sol ? 2.5 : 0; }); }
    for (const m of ud.mats) m.opacity = sol ? a * q : a;
    s.visible = !seco && f < -.1 && f > -2.6; if (s.visible) { const S = this.m.sol, x = this.p.x - S.x / Math.max(.35, S.y) * h * .6, z = this.p.z - S.z / Math.max(.35, S.y) * h * .6; s.position.set(x, this.m.alt(x, z) + .035, z); s.rotation.y = this.rumo; s.scale.set(this.esc * s.larg * (1 + h * .35), 1, this.esc * 1.02 * (1 + h * .12)); s.material.uniforms.a.value = .5 * a * lim(1.15 - h * .5, .2, 1); }
  }
  pose(dt, ritmo = 1) { const u = this.g.userData.un, v = this.vel || 0; this.fase += dt * (3 + v * 6) * ritmo / Math.sqrt(this.esc + .3); u.uN.value = this.fase; u.uA.value = .13 + Math.min(.34, v * .13); u.uC.value = this.curva * .5; }
  remove() { this.car?.sai(this); this.m.cena.remove(this.g, this.so); this.g.userData.libera(); this.so.material.dispose(); }
}
