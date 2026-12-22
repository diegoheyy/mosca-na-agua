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
  const f = PEIXES[id], W = 768, H = 256, HB = 200, c = document.createElement('canvas'); c.width = W; c.height = H + 64;
  const x = c.getContext('2d'), r = sorteio(id.length * 77 + id.charCodeAt(1)), [dor, lado, bar] = f.cor;
  const X = u => u * W, Y = v => HB * (1 - v) + 0; // v: 0 barriga, 1 dorso
  let g = x.createLinearGradient(0, 0, 0, HB);
  g.addColorStop(0, dor); g.addColorStop(.17, dor); g.addColorStop(.42, lado); g.addColorStop(.66, lado); g.addColorStop(.86, bar); g.addColorStop(1, bar); x.fillStyle = g; x.fillRect(0, 0, W, HB);
  if (f.vermelho) { g = x.createLinearGradient(0, HB * .35, 0, HB); g.addColorStop(0, 'rgba(226,63,31,0)'); g.addColorStop(.5, 'rgba(226,63,31,.9)'); g.addColorStop(1, '#d6321a'); x.fillStyle = g; x.fillRect(0, 0, W * .62, HB); }
  const gota = (px, py, a, b, cor) => { x.fillStyle = cor; x.beginPath(); x.ellipse(px, py, a, b, 0, 0, TAU); x.fill(); };
  for (const p of f.pinta) {
    const k = p[0];
    if (k === 'faixa') { const [, cor, v, h, al] = p; const y = Y(v), q = h * HB; x.globalAlpha = al; const l = x.createLinearGradient(0, y - q / 2, 0, y + q / 2), t = COR(cor).getStyle().replace('rgb', 'rgba').replace(')', ',0)'); l.addColorStop(0, t); l.addColorStop(.5, cor); l.addColorStop(1, t); x.fillStyle = l; x.fillRect(X(.12), y - q / 2, W, q); x.globalAlpha = 1; }
    if (k === 'pintas') { const [, cor, n, r0, r1, u0, u1, v0, v1, halo] = p; for (let i = 0; i < n; i++) { const px = X(mix(u0, u1, r())), py = Y(mix(v0, v1, r())), q = mix(r0, r1, r()) * 1.25; if (halo) gota(px, py, q * 1.9, q * 1.7, halo); gota(px, py, q, q * .92, cor); } }
    if (k === 'barras') { const [, cor, us, w, v0, v1] = p; for (const u of us) { const l = x.createLinearGradient(X(u - w), 0, X(u + w), 0), t = cor + '00'; l.addColorStop(0, t); l.addColorStop(.3, cor + 'd0'); l.addColorStop(.7, cor + 'd0'); l.addColorStop(1, t); x.fillStyle = l; x.beginPath(); x.moveTo(X(u - w * 1.1), Y(v1)); x.lineTo(X(u + w * 1.1), Y(v1)); x.quadraticCurveTo(X(u + w * .9), Y(.5), X(u + w * .25), Y(v0)); x.lineTo(X(u - w * .25), Y(v0)); x.quadraticCurveTo(X(u - w * .9), Y(.5), X(u - w * 1.1), Y(v1)); x.fill(); } }
    if (k === 'ocelo' && p[1] <= 1) { const [, u, v, q, cor, anel] = p; if (anel) gota(X(u), Y(v), q * 1.75, q * 1.55, anel); gota(X(u), Y(v), q * 1.1, q, cor); }
    if (k === 'mancha') { const [, cor, v, h, n] = p; for (let i = 0; i < n * 3; i++) gota(X(.18 + i / n / 3 * .82), Y(v + (r() - .5) * .07), 9 + r() * 12, h * HB * (.4 + r() * .6), cor + 'a8'); }
    if (k === 'linhas') { const [, cor, n, al] = p; x.globalAlpha = al; x.strokeStyle = cor; x.lineWidth = 2.6; for (let i = 0; i < n; i++) { const v = .18 + i / n * .74; x.beginPath(); for (let u = .2; u <= 1; u += .02) x.lineTo(X(u), Y(v + Math.sin(u * 3) * .015)); x.setLineDash([7, 3]); x.stroke(); } x.setLineDash([]); x.globalAlpha = 1; }
    if (k === 'lateral') { x.strokeStyle = p[1]; x.lineWidth = p[2] * 1.5; x.beginPath(); for (let u = .22; u <= 1; u += .02) x.lineTo(X(u), Y(.6 - .08 * suave(.2, .8, u))); x.stroke(); }
    if (k === 'vermic') { x.strokeStyle = p[1]; x.lineWidth = 2.6; x.lineCap = 'round'; for (let i = 0; i < 130; i++) { let px = X(.06 + r() * .94), py = Y(.7 + r() * .3); x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 3; j++) { px += (r() - .5) * 22; py += (r() - .5) * 12; x.lineTo(px, py); } x.stroke(); } }
    if (k === 'escamas' || k === 'escamasG') { const G = k === 'escamasG', q = G ? 21 : 9; x.lineWidth = G ? 2 : 1; for (let j = 0; j * q * .6 < HB * .96; j++) for (let i = 0; i < W * .8 / q; i++) { const px = W * .22 + i * q + (j % 2) * q / 2, py = j * q * .6 + 6; x.strokeStyle = G ? p[1] + '99' : `rgba(20,24,20,${p[1]})`; x.beginPath(); x.arc(px, py, q * .52, -1.1, 1.1); x.stroke(); x.strokeStyle = `rgba(255,255,255,${G ? .35 : p[1] * 1.1})`; x.beginPath(); x.arc(px - 1.5, py, q * .5, -1, 1); x.stroke(); } }
  }
  // cabeça: opérculo, boca
  g = x.createLinearGradient(0, 0, X(.24), 0); g.addColorStop(0, dor + 'b0'); g.addColorStop(1, dor + '00'); x.fillStyle = g; x.fillRect(0, 0, X(.24), HB * .55);
  x.strokeStyle = 'rgba(25,20,15,.55)'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(X(.185), Y(.86)); x.quadraticCurveTo(X(.27), Y(.5), X(.17), Y(.1)); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(X(.178), Y(.84)); x.quadraticCurveTo(X(.258), Y(.5), X(.162), Y(.12)); x.stroke();
  const bo = f.boca || .08, by = f.queixo ? .62 : .42; x.strokeStyle = 'rgba(30,14,12,.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, Y(by)); x.quadraticCurveTo(X(bo * .6), Y(by - .02), X(bo), Y(by - .24)); x.stroke();
  // faixa das nadadeiras (linha de baixo): raios
  const nad = (y0, cor, corB) => { g = x.createLinearGradient(0, y0, 0, y0 + 56); g.addColorStop(0, corB || cor); g.addColorStop(1, cor); x.fillStyle = g; x.fillRect(0, y0, W, 60); x.strokeStyle = 'rgba(20,15,10,.32)'; x.lineWidth = 2; for (let i = 0; i < W; i += 13) { x.beginPath(); x.moveTo(i, y0); x.lineTo(i, y0 + 60); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.22)'; for (let i = 6; i < W; i += 13) { x.beginPath(); x.moveTo(i, y0); x.lineTo(i, y0 + 60); x.stroke(); } };
  nad(200, f.nad); nad(260, f.nadB || f.nad);
  if (f.filete) { x.fillStyle = f.filete; x.fillRect(0, 260, W, 7); x.fillStyle = '#1c1c1c'; x.fillRect(0, 267, W, 5); }
  if (f.nadMeio) { x.fillStyle = f.nadMeio; x.fillRect(W * .44, 200, W * .12, 60); }
  const oc = f.pinta.find(p => p[0] === 'ocelo' && p[1] > 1); if (oc) { x.fillStyle = oc[5]; x.beginPath(); x.ellipse(W * .56, 226, 60, 19, 0, 0, TAU); x.fill(); x.fillStyle = oc[4]; x.beginPath(); x.ellipse(W * .56, 226, 36, 11, 0, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return peleCache[id] = t;
}

function geoPeixe(id) {
  if (geoCache[id]) return geoCache[id];
  const f = PEIXES[id], HT = 320, pos = [], uv = [], cor = [], idx = [], z = u => .5 - u * CORPO, B = 200 / HT, vN = (linha, t) => 1 - ((linha ? 262 : 202) + (1 - t) * 54) / HT;
  const v = (a, b, c, u, w, k = 1) => { pos.push(a, b, c); uv.push(u, w); cor.push(k, k, k); return pos.length / 3 - 1; };
  const nU = 34, nA = 18;
  for (let i = 0; i <= nU; i++) {
    const u = (i / nU) ** 1.25, T = perfil(f.dorso, u), Bx = perfil(f.ventre, u), w = f.larg * (T + Bx) * .5 * mix(1, .55, suave(.55, 1, u)) * (1 + .12 * suave(.3, .05, u));
    for (let j = 0; j <= nA; j++) { const a = j / nA * TAU, s = Math.sin(a), c = Math.cos(a), y = s > 0 ? T * Math.abs(s) ** .92 : -Bx * Math.abs(s) ** .92; v(Math.sign(c) * Math.abs(c) ** .85 * w, y, z(u), u, 1 - (1 - (y + Bx) / (T + Bx)) * (B - .006) - .002); }
  }
  for (let i = 0; i < nU; i++) for (let j = 0; j < nA; j++) { const a = i * (nA + 1) + j, b = a + nA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const faixa = (n, base, ponta, linha) => { const p0 = pos.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, a = base(t), b = ponta(t); v(...a, t, vN(linha, .02)); v(...b, t, vN(linha, .98)); if (i < n) { const q = p0 + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } };
  const forma = { raio: t => (Math.min(1, t * 5) * (1 - t * .55)), esp: t => Math.min(1, t * 4) * (1 - t * .5) * (.82 + .18 * Math.abs(Math.sin(t * 22))), foice: t => t < .16 ? t / .16 : .3 + .7 * Math.max(0, 1 - (t - .16) / .2) ** 1.5, fio: t => Math.min(1, t * 5) * (1 - t * .7) };
  for (const [u0, u1, h, tp] of f.dorsal) { faixa(16, t => { const u = mix(u0, u1, t); return [0, perfil(f.dorso, u) * .96, z(u)]; }, t => { const u = mix(u0, u1, t); return [0, perfil(f.dorso, u) + h * forma[tp](t), z(u) - h * .55 * (tp === 'foice' ? 1.1 : .8)]; }, 0); if (tp === 'fio') faixa(4, t => [0, perfil(f.dorso, u1) + .02 * (1 - t), z(u1) - t * .14], t => [0, perfil(f.dorso, u1) + .008 - t * .03, z(u1) - t * .14], 0); }
  for (const [u0, u1, h, tp] of f.anal) faixa(14, t => { const u = mix(u0, u1, t); return [0, -perfil(f.ventre, u) * .96, z(u)]; }, t => { const u = mix(u0, u1, t); return [0, -perfil(f.ventre, u) - h * forma[tp](t), z(u) - h * .6]; }, 1);
  if (f.adip) faixa(5, t => { const u = .84 + t * .04; return [0, perfil(f.dorso, u) * .95, z(u)]; }, t => { const u = .84 + t * .04; return [0, perfil(f.dorso, u) + .026 * Math.sin(Math.PI * (t * .8 + .2)), z(u) - .025]; }, 0);
  { const [tp, L, A] = f.cauda, h0 = perfil(f.dorso, 1), zb = z(1) + .012; faixa(22, t => [0, mix(h0, -h0, t) * .95, zb], t => { const q = t * 2 - 1, a = Math.abs(q), r = { garfo: .42 + .58 * a ** 1.3, reta: .88 + .12 * a, redonda: .72 + .4 * Math.sqrt(Math.max(0, 1 - q * q * .8)), meialua: .3 + .7 * a ** 1.9 }[tp]; return [0, -q * A * (tp === 'redonda' ? .95 : 1.05), zb - L * r * 1.15]; }, 0); }
  for (const s of [-1, 1]) {
    const u = .215, w = f.larg * (perfil(f.dorso, u) + perfil(f.ventre, u)) * .5, y = -perfil(f.ventre, u) * .3, P = f.peit;
    faixa(6, t => [s * w * .93, y + (t - .5) * .028, z(u) - t * .008], t => [s * (w * .93 + P * .55 * (1 - t * .3)), y - .012 - P * .32 * (t * 1.2 + .1), z(u) - P * (1.05 - t * .55)], 1);
    const u2 = f.larg > .5 || f.adip ? .5 : .33, y2 = -perfil(f.ventre, u2) * .93; faixa(5, t => [s * .014, y2, z(u2) - t * .025], t => [s * .045, y2 - .055 * (1 - t * .5), z(u2) - .03 - t * .02], 1);
    if (f.barbilhao) faixa(3, t => [s * .006, -.004, .5 - t * .004], t => [s * .02, .03 + t * .004, .58], 0);
  }
  if (f.presas) for (const s of [-1, 1]) { const a = v(s * .012, -.004, .465, .5, .999, 3), b = v(s * .012, -.004, .452, .5, .999, 3), c = v(s * .013, .045, .462, .5, .999, 3); idx.push(a, b, c); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  // costura do anel: alisa as normais
  const N = g.attributes.normal; for (let i = 0; i <= nU; i++) { const a = i * (nA + 1), b = a + nA, n = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); }
  return geoCache[id] = g;
}

const olhoGeo = new THREE.SphereGeometry(1, 14, 10);
function modeloPeixe(id) {
  const f = PEIXES[id], un = { uN: { value: 0 }, uA: { value: .05 }, uC: { value: 0 } }, G = new THREE.Group();
  const nada = s => { Object.assign(s.uniforms, un); s.vertexShader = 'uniform float uN,uA,uC;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;{float b=max(0.,.5-position.z);transformed.x+=sin(uN-b*5.)*uA*b*b*1.6+uC*(b-.45)*(b-.45);}'); };
  const m = new THREE.MeshStandardMaterial({ map: pele(id), vertexColors: true, roughness: .36, metalness: .22, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: pele(id), emissiveIntensity: .1 }); m.onBeforeCompile = nada; m.customProgramCacheKey = () => 'peixe';
  const corpo = new THREE.Mesh(geoPeixe(id), m); corpo.castShadow = true; corpo.frustumCulled = false; G.add(corpo);
  const ue = .085 + (f.boca || .08) * .12, w = f.larg * (perfil(f.dorso, ue) + perfil(f.ventre, ue)) * .5, R = .0165 * (f.olho || 1), y = perfil(f.dorso, ue) * .36;
  const mi = new THREE.MeshStandardMaterial({ color: f.olhoCor || '#e8c25a', roughness: .25 }), mp = new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: .08 });
  for (const s of [-1, 1]) { const o = new THREE.Mesh(olhoGeo, mi); o.position.set(s * w * .94, y, .5 - ue * CORPO); o.scale.set(R * .5, R, R); const p = new THREE.Mesh(olhoGeo, mp); p.position.set(s * (w * .94 + R * .22), y, .5 - ue * CORPO + .001); p.scale.set(R * .38, R * .58, R * .58); G.add(o, p); }
  G.userData = { un, mats: [m, mi, mp], libera() { m.dispose(); mi.dispose(); mp.dispose(); } };
  return G;
}
const comprimento = (id, kg) => Math.cbrt(kg * 1e5 / PEIXES[id].k); // cm

/* ---------- comportamento ---------- */
class Peixe {
  constructor(mundo, id, jogo) {
    this.m = mundo; this.j = jogo; this.id = id; this.f = PEIXES[id]; const [a, b] = this.f.kg; this.kg = a + (b - a) * Math.pow(Math.random(), 2.1);
    this.cm = comprimento(id, this.kg); this.g = modeloPeixe(id); this.esc = Math.max(.2, this.cm / 100 * 1.12); this.g.scale.setScalar(this.esc); mundo.cena.add(this.g);
    this.p = V3(); this.v = V3(); this.rumo = Math.random() * TAU; this.fase = Math.random() * 9; this.est = 'nada'; this.t = Math.random() * 3; this.med = 0; this.curva = 0; this.recusa = 0; this.alvo = V3(); this.nasce();
  }
  ponto(o = this.alvo) { // sorteia um ponto alcançável, de preferência perto do pescador
    const q = this.j.pescador ? this.j.pescador.p : V3(this.m.inicio.x, 0, this.m.inicio.z);
    for (let i = 0; i < 60; i++) { const a = Math.random() * TAU, r = 5 + Math.random() * 25, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, s = this.m.S(x, z); if (Math.abs(x) < 135 && Math.abs(z) < 135 && this.m.alt(x, z) < -.4 - this.esc * .18 && s > -45) { o.set(x, 0, z); return true; } }
    o.set(q.x + (Math.random() - .5) * 20, 0, q.z - 18 - Math.random() * 8); return false;
  }
  nasce() { this.ponto(this.p); this.p.y = -.5; this.ponto(); }
  assusta(o, f = 1) { if (this.est === 'fisgado') return; this.est = 'foge'; this.t = 2.5 + Math.random() * 2 * f; this.recusa = 9; const d = Math.atan2(this.p.x - o.x, this.p.z - o.z) + (Math.random() - .5); this.rumo = d; this.alvo.set(this.p.x + Math.sin(d) * 16, 0, this.p.z + Math.cos(d) * 16); }
  gosto(mosca) { return this.f.come[mosca.id] || .04; }
  atualiza(dt, T) {
    const j = this.j, m = this.m, mk = j.moscaAgua; this.t -= dt; this.recusa = Math.max(0, this.recusa - dt); let vel = .45, prof = -.75;
    if (this.est === 'nada') {
      if (this.p.distanceTo(V3(this.alvo.x, this.p.y, this.alvo.z)) < 1.2 || this.t < -14) { this.ponto(); this.t = Math.random() * 6; }
      vel = this.t > 0 ? .12 : .5;
      if (this.f.sobe && Math.random() < dt * .045 && this.p.y > -1.2) { m.anel(this.p.x, this.p.z, .8); m.respingo(this.p.x, .02, this.p.z, 5, 1); j.som('sobe', this.p); this.sub = .5; }
      if (mk && mk.ok && this.recusa <= 0) {
        const d = Math.hypot(mk.p.x - this.p.x, mk.p.z - this.p.z), g = this.gosto(mk.m);
        if (d < 5.5 + g * 3.5 && Math.random() < dt * (g * 1.5 * mk.vida + .015)) { this.est = 'segue'; this.t = 7; this.pac = 0; }
      }
    } else if (this.est === 'segue') {
      if (!mk || !mk.ok) { this.est = 'nada'; this.t = 0; } else {
        const d = Math.hypot(mk.p.x - this.p.x, mk.p.z - this.p.z), g = this.gosto(mk.m); this.alvo.set(mk.p.x, 0, mk.p.z); vel = d > 1.6 ? 1.7 : .35 + mk.vida * .9; prof = mk.p.y - .22; this.pac += dt * (1.1 - mk.vida) * .9;
        if (d < .45 + this.esc * .45 && Math.random() < dt * (.5 + g * 3.2) * (.25 + mk.vida)) {
          if (Math.random() < g * 1.05 && !j.batida) { this.est = 'bateu'; this.t = 1.15 + .35 * (1 - this.f.forca); j.mordeu(this); } else { this.recusa = 8; this.est = 'nada'; this.ponto(); this.t = 0; j.aviso('recusou', this); }
        } else if (this.pac > 4.5 || this.t < -6) { this.recusa = 7; this.est = 'nada'; this.ponto(); this.t = 0; if (d < 2.5) j.aviso('recusou', this); }
      }
    } else if (this.est === 'bateu') { if (mk) { this.p.x = mk.p.x; this.p.z = mk.p.z; } vel = 0; if (this.t <= 0) { j.escapouNaBatida(this); this.assusta(j.pescador.p); } }
    else if (this.est === 'foge') { vel = 4.2 * lim(this.t, .2, 1); prof = -1.6; if (this.t <= 0) { this.est = 'nada'; this.ponto(); } }
    if (this.est !== 'fisgado' && this.est !== 'foto') {
      const d = Math.atan2(this.alvo.x - this.p.x, this.alvo.z - this.p.z); let dif = ((d - this.rumo + Math.PI * 3) % TAU) - Math.PI; const g = lim(dif, -1, 1) * dt * (this.est === 'nada' ? 1.3 : 4.5); this.rumo += g; this.curva = mix(this.curva, lim(-dif * .5, -.5, .5), dt * 3);
      this.vel = mix(this.vel || 0, vel, dt * 3); this.p.x += Math.sin(this.rumo) * this.vel * dt; this.p.z += Math.cos(this.rumo) * this.vel * dt;
      const fundo = m.alt(this.p.x, this.p.z); if (fundo > -.3 && this.est !== 'bateu') { this.ponto(); this.p.x -= Math.sin(this.rumo) * this.vel * dt * 1.6; this.p.z -= Math.cos(this.rumo) * this.vel * dt * 1.6; }
      if (this.sub > 0) { this.sub -= dt; prof = -.08; }
      this.p.y = mix(this.p.y, Math.max(prof - this.esc * .06, fundo + this.esc * .16), dt * 2.4); this.g.rotation.set(0, this.rumo, 0, 'YXZ');
    }
    this.pose(dt); this.g.position.copy(this.p);
  }
  pose(dt, ritmo = 1) { const u = this.g.userData.un, v = this.vel || 0; this.fase += dt * (4 + v * 5) * ritmo / Math.sqrt(this.esc + .3); u.uN.value = this.fase; u.uA.value = .16 + Math.min(.32, v * .08); u.uC.value = this.curva * .5; }
  remove() { this.m.cena.remove(this.g); this.g.userData.libera(); }
}
