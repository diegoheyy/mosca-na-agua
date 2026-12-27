/* Cenário: relevo, céu, água, vegetação, bichos, partículas. Tudo gerado por código. */
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const COR = c => new THREE.Color(c);
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

let semente = 7;
function hash(x, y) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + semente) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
function fbm(x, y, o = 4) { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * ruido(x, y); t += a; x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s / t; }
function sorteio(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- junta várias formas numa malha só, com cor por vértice ---------- */
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.f = []; }
  add(g, m, cor, o = {}) {
    g = g.index ? g.toNonIndexed() : g;
    if (o.chato) { g.computeVertexNormals(); }
    const P = g.attributes.position, N = g.attributes.normal, v = V3(), n = V3(), nm = new THREE.Matrix3();
    if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); }
      if (o.cima) n.lerp(V3(0, 1, 0), o.cima).normalize();
      const c = typeof cor === 'function' ? cor(v, n) : cor;
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b);
      this.s.push(typeof o.sway === 'function' ? o.sway(v) : o.sway || 0); this.f.push(o.folha || (o.cima ? .5 : 0));
    }
    return this;
  }
  fim() {
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3));
    g.setAttribute('sway', F(this.s, 1)); g.setAttribute('folha', F(this.f, 1));
    return g;
  }
}
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));
function entre(a, b, r1, r2, n = 7) { // cilindro entre dois pontos
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r1, d.length(), SIMPLES ? 3 : n, 1, SIMPLES);
  return [g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))];
}
function amassa(g, k, f, s = 0) {
  const P = g.attributes.position, v = V3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const e = 1 + k * (fbm(v.x * f + s + v.z * 1.7, v.y * f + s * 1.3 - v.z * f, 2) - .5) * 2;
    P.setXYZ(i, v.x * e, v.y * e, v.z * e);
  }
  return g;
}
const icoN = (r, d) => new THREE.IcosahedronGeometry(r, d);
function tufo(G, x, y, z, sx, sy, sz, cor, sd, o = {}) { // copa fofa com sombra embaixo e luz em cima
  const a = COR(cor), esc = a.clone().multiplyScalar(.36), cl = a.clone().lerp(COR('#fff6b8'), .22);
  const g = icoN(SIMPLES ? 1.07 : 1, SIMPLES ? 0 : o.det ?? 2); if (SIMPLES) { const N = g.attributes.normal, P = g.attributes.position; for (let i = 0; i < N.count; i++) N.setXYZ(i, P.getX(i) / 1.07, P.getY(i) / 1.07, P.getZ(i) / 1.07); } amassa(g, o.am ?? .22, 1.6, sd);
  G.add(g, M4(x, y, z, 0, sd, 0, sx, sy, sz), (v, n) => esc.clone().lerp(a, suave(-.8, .25, n.y)).lerp(cl, suave(.35, 1, n.y)), { sway: o.sway ?? .8, folha: 1 });
}

/* ---------- plantas e objetos ---------- */
const FLORA = {
  araucaria(r) {
    const G = new Geo(), h = 11, tr = COR('#6b5a4c');
    G.add(...entre(V3(0, -.6, 0), V3(.1, h * .55, 0), .34, .26, 9), tr); G.add(...entre(V3(.1, h * .55, 0), V3(0, h + .3, 0), .26, .12, 8), tr);
    [[h - 2.3, 9, 3.5, .8], [h - 1.1, 8, 2.9, .95], [h + .1, 6, 1.9, .9]].forEach(([y, n, L, up], k) => {
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + k * .5 + r() * .25, l = L * (.85 + r() * .3), c = Math.cos(a), s = Math.sin(a);
        const m = V3(c * l * .6, y - .12, s * l * .6), e = V3(c * l, y + up * .7, s * l);
        G.add(...entre(V3(0, y - .25, 0), m, .07, .055, 5), tr); G.add(...entre(m, e, .055, .04, 5), tr);
        tufo(G, e.x, e.y + .2, e.z, .95, .5, .95, r() < .5 ? '#3f6b35' : '#4b7a3c', i + k * 9, { det: 1, sway: .5 });
      }
    });
    tufo(G, 0, h + .95, 0, 1.1, .5, 1.1, '#4f8040', 3, { det: 1, sway: .5 });
    return G.fim();
  },
  conifera(r) {
    const G = new Geo(), h = 9; G.add(...entre(V3(0, -.6, 0), V3(0, h * .8, 0), .22, .05, 7), COR('#5b4636'));
    for (let i = 0; i < 9; i++) {
      const t = i / 8, y = 1.1 + t * (h - 1.6), R = mix(1.95, .32, t) * (.92 + r() * .16), g = new THREE.ConeGeometry(R, 1.75 - t * .5, SIMPLES ? 7 : 13, SIMPLES ? 1 : 2, true), P = g.attributes.position;
      for (let j = 0; j < P.count; j++) { const x = P.getX(j), z = P.getZ(j), q = Math.hypot(x, z) / R, a = Math.atan2(z, x), k = 1 + .2 * Math.sin(a * 6 + i) * q; P.setXYZ(j, x * k, P.getY(j) - q * q * .25 * (1 + Math.sin(a * 6 + i)), z * k); }
      g.computeVertexNormals();
      const a = COR('#2f5a40'), b = COR('#5e8a4e');
      G.add(g, M4(0, y, 0, 0, r() * 6), v => a.clone().multiplyScalar(.55).lerp(b, suave(.1, 1, Math.hypot(v.x, v.z) / R) * .9), { sway: .25 + t * .6, folha: 1, cima: .35 });
    }
    return G.fim();
  },
  arvore(r, cor = '#5c8a3a', o = {}) {
    const G = new Geo(), h = o.h || 6, tr = COR(o.tronco || '#6a5340'), R = o.R || 1.65;
    const topo = V3((r() - .5) * .8, h * .55, (r() - .5) * .8); G.add(...entre(V3(0, -.6, 0), topo, .26, .16, 8), tr);
    const n = o.n || 8;
    for (let i = 0; i < n; i++) {
      const a = i / (n - 1) * TAU, q = i === n - 1 ? 0 : 1, e = V3(topo.x + Math.cos(a) * R * q * (.8 + r() * .4), h * (.68 + r() * .16) + (1 - q) * h * .2, topo.z + Math.sin(a) * R * q * (.8 + r() * .4));
      G.add(...entre(topo, e, .1, .05, 5), tr);
      const s = R * (.68 + r() * .25); tufo(G, e.x, e.y, e.z, s, s * (o.ach || .74), s, cor, i * 3 + r() * 9, { det: o.petalas ? 2 : 1 });
    }
    if (o.petalas && !SIMPLES) for (let i = 0; i < 90; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 2.9; G.add(new THREE.CircleGeometry(.055 + r() * .05, 5), M4(Math.cos(a) * q, .1 + r() * .06, Math.sin(a) * q, -Math.PI / 2 + (r() - .5) * .5, r() * 6), COR(cor)); }
    return G.fim();
  },
  lenga: (r, c) => FLORA.arvore(r, c || '#d8742c', { h: 6.4, R: 1.35, n: 9, ach: .85, tronco: '#7d7064' }),
  ipe: (r, c) => FLORA.arvore(r, c || '#f7c21c', { h: 6.8, R: 1.75, n: 9, ach: .62, tronco: '#4d3f36', petalas: 1 }),
  selva(r) {
    const G = new Geo(), h = 12, tr = COR('#8a7a66'); G.add(...entre(V3(0, -.6, 0), V3(.3, h * .75, .1), .36, .2, 8), tr);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; G.add(...entre(V3(Math.cos(a) * .8, -.3, Math.sin(a) * .8), V3(0, 1.5, 0), .1, .06, 4), tr); }
    const cs = ['#2f6a2c', '#437a30', '#3a7038', '#5c8c34'];
    for (let i = 0; i < 9; i++) { const a = i / 8 * TAU, q = i === 8 ? 0 : 1, x = Math.cos(a) * 2.5 * q, z = Math.sin(a) * 2.5 * q, y = h * (.7 + r() * .16) + (1 - q) * 1.6; G.add(...entre(V3(.2, h * .6, 0), V3(x, y, z), .1, .05, 4), tr); tufo(G, x, y, z, 1.9 + r() * .5, 1.05, 1.9 + r() * .5, cs[i % 4], i * 5 + r() * 9); }
    for (let i = 0; i < 6; i++) { const a = r() * TAU, x = Math.cos(a) * 2.4, z = Math.sin(a) * 2.4; G.add(...entre(V3(x, h * .72, z), V3(x + .2, h * .72 - 2 - r() * 4, z), .02, .02, 3), COR('#4c6a34'), { sway: 1 }); }
    return G.fim();
  },
  leque(r, h, cor, n) { // palmeiras de folha em leque: buriti e carandá
    const G = new Geo(), tr = COR('#857562'); for (let i = 0; i < 8; i++) G.add(...entre(V3(0, h * i / 8 - (i ? 0 : .6), 0), V3(0, h * (i + 1) / 8, 0), .2 - i * .006, .175 - i * .006, 8), tr.clone().multiplyScalar(i % 2 ? .85 : 1.05));
    const a0 = COR(cor), b0 = COR(cor).lerp(COR('#f4f0a0'), .35);
    for (let i = 0; i < n; i++) {
      const az = i * 2.399, el = mix(1.25, -.65, i / n), L = 1.25 + r() * .3, d = V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), e = V3(0, h, 0).addScaledVector(d, L);
      G.add(...entre(V3(0, h, 0), e, .03, .02, 4), a0, { sway: .6 });
      const p = [], lado = V3(-Math.sin(az), 0, Math.cos(az)), up = lado.clone().cross(d);
      for (let k = 0; k < 11; k++) { const t = (k / 10 - .5) * 3.5, dir = d.clone().multiplyScalar(Math.cos(t)).addScaledVector(lado, Math.sin(t)), w = d.clone().multiplyScalar(-Math.sin(t)).addScaledVector(lado, Math.cos(t)).multiplyScalar(.16), m = e.clone().addScaledVector(dir, .6).addScaledVector(up, .05), f = e.clone().addScaledVector(dir, 1.15 + r() * .15); f.y -= .18; p.push(e, m.clone().add(w), m.clone().sub(w), m.clone().add(w), f, m.clone().sub(w)); }
      const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); G.add(g, null, v => a0.clone().multiplyScalar(.7).lerp(b0, lim(v.distanceTo(e) / 1.2, 0, 1)), { sway: 1, cima: .55 });
    }
    return G.fim();
  },
  buriti: r => FLORA.leque(r, 8.5, '#4f8a34', 20),
  caranda: r => FLORA.leque(r, 6.6, '#6f9a4c', 18),
  coqueiro(r) {
    const G = new Geo(), h = 8, c = r() * 1.4 + 1, pt = t => V3(c * t * t * 1.5, h * t, 0), tr = COR('#a08b72');
    for (let i = 0; i < 12; i++) G.add(...entre(pt(i / 12).add(V3(0, i ? 0 : -.7, 0)), pt((i + 1) / 12), .2 - i * .008, .18 - i * .008, 7), tr.clone().multiplyScalar(i % 2 ? .82 : 1.05), { sway: (i / 12) ** 2 * .5 });
    const T = pt(1), a0 = COR('#4f8f35'), b0 = COR('#b4cf5c');
    for (let i = 0; i < 5; i++) G.add(icoN(.17, 1), M4(T.x + Math.cos(i * 1.3) * .25, T.y - .2, Math.sin(i * 1.3) * .25), COR(i % 2 ? '#8a6a30' : '#7d9a3a'), { sway: .5 });
    for (let i = 0; i < 17; i++) {
      const az = i * 2.399, el = mix(1.15, -.35, i / 17), L = 3 + r() * .6, dh = V3(Math.cos(az), 0, Math.sin(az)), lado = V3(-dh.z, 0, dh.x), p = [];
      const P = t => T.clone().addScaledVector(dh, L * t * Math.cos(el * (1 - t * .5))).add(V3(0, Math.sin(el) * L * t - 1.9 * t * t, 0));
      for (let k = 0; k < 15; k++) { const t = .1 + k / 15 * .9, b = P(t), b2 = P(t + .055), w = .78 * Math.sin(Math.PI * Math.min(1, t * .9 + .12)) + .1; for (const s of [-1, 1]) { const q = b2.clone().addScaledVector(lado, s * w).addScaledVector(dh, .22); q.y -= w * .42; p.push(...(s > 0 ? [b, b2, q] : [b2, b, q])); } }
      const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); G.add(g, null, v => a0.clone().multiplyScalar(.62).lerp(b0, lim(v.distanceTo(T) / 3.6, 0, 1)), { sway: 1.3, cima: .5 });
    }
    return G.fim();
  },
  /* touceira de bananeira: pés de alturas diferentes, folhas largas rasgadas pelo vento, cacho com coração e palha seca */
  bananeira(r, cor = '#6fa33a', o = {}) {
    const G = new Geo(), pes = o.pes || 3, a0 = COR(cor), claro = COR(cor).lerp(COR('#e6ef8e'), .42), nerv = COR('#d9e39a'), seca = COR('#a98a4c'), pal = COR('#8fa05a'), pal2 = COR('#7a5f3c');
    const folha = (T, az, el, L, W, vel, seg) => { // nervura em arco; cada lado é feito de tiras soltas
      const dh = V3(Math.cos(az), 0, Math.sin(az)), lado = V3(-dh.z, 0, dh.x), P = t => T.clone().addScaledVector(dh, L * t * Math.cos(el * (1 - t * .55))).add(V3(0, Math.sin(el) * L * t - L * (.66 - .24 * Math.sin(el)) * t * t, 0)), p = [], ns = [];
      for (let k = 0; k < seg; k++) for (const s of [-1, 1]) {
        const t0 = .13 + k / seg * .87, t1 = .13 + (k + 1) / seg * .87 - (r() < .5 ? .006 + r() * .018 : 0), w = t => W * Math.pow(Math.sin(Math.PI * Math.min(1, t * .87 + .1)), .5), cai = .12 + r() * .4, b0 = P(t0), b1 = P(t1), q0 = b0.clone().addScaledVector(lado, s * w(t0)).addScaledVector(dh, .1), q1 = b1.clone().addScaledVector(lado, s * w(t1) * (.9 + r() * .1)).addScaledVector(dh, .1); q0.y -= w(t0) * cai; q1.y -= w(t1) * cai; p.push(...(s > 0 ? [b0, b1, q0, b1, q1, q0] : [b1, b0, q0, q1, b1, q0]));
      }
      if (SIMPLES) { const q = p.splice(0); for (let k = 0; k + 1 < seg; k += 2) for (const s of [0, 1]) { const u = (k * 2 + s) * 6, v = u + 12, [b0, q0, b1, q1] = s ? [q[u], q[u + 2], q[v + 1], q[v + 4]] : [q[u + 1], q[u + 2], q[v], q[v + 3]]; p.push(...(s ? [b0, b1, q0, b1, q1, q0] : [b1, b0, q0, q1, b1, q0])); } }
      const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); const f0 = a0.clone().lerp(seca, vel), f1 = claro.clone().lerp(seca, vel * .9); G.add(g, null, v => { const d = v.clone().sub(T), l = Math.abs(d.dot(lado)) / W; return f0.clone().multiplyScalar(.7 + .3 * Math.min(1, d.length() / L)).lerp(f1, suave(.1, .95, d.length() / L) * .8).lerp(seca, suave(.75, 1.1, l) * .25); }, { sway: v => .25 + v.distanceTo(T) * .55, cima: .5 });
      if (!o.leve && !SIMPLES) { const q = []; for (let k = 0; k < 5; k++) { const u = P(k / 5).add(V3(0, .012, 0)), v = P((k + 1) / 5 - .01).add(V3(0, .012, 0)), w0 = lado.clone().multiplyScalar(.032 - k * .005), w1 = lado.clone().multiplyScalar(.027 - k * .005); q.push(u.clone().add(w0), u.clone().sub(w0), v.clone().add(w1), u.clone().sub(w0), v.clone().sub(w1), v.clone().add(w1)); } const n = new THREE.BufferGeometry().setFromPoints(q); n.computeVertexNormals(); G.add(n, null, nerv.clone().lerp(f1, .25), { sway: v => .25 + v.distanceTo(T) * .55, cima: .7 }); }
    };
    for (let i = 0; i < pes; i++) {
      const a = i / pes * TAU + r(), q = i ? .5 + r() * .5 : .12, h = i === 0 ? 2.7 + r() * .5 : i === 1 ? 2 + r() * .5 : .9 + r() * .5, B = V3(Math.cos(a) * q, -.3, Math.sin(a) * q), T = B.clone().add(V3(Math.cos(a) * h * .1, h + .3, Math.sin(a) * h * .1)), R = .075 + h * .028, N = o.leve ? 8 : i < 2 ? 9 : 6, L = (o.leve ? 1.75 : 1.5) + h * .36;
      G.add(...entre(B, T, R * 1.25, R * .7, o.leve ? 5 : 8), v => pal.clone().lerp(pal2, suave(.45, .75, fbm(v.x * 6 + i, v.y * 1.3 + v.z * 6, 2)) * .8).multiplyScalar(.8 + v.y * .1));
      for (let k = 0; k < N; k++) folha(T, a + k * 2.4 + r() * .5, mix(1.42, .18, (k / (N - 1)) ** .8), L * (.82 + r() * .3), ((o.leve ? .36 : .29) + h * .055) * (.9 + r() * .25), k > N - 2 ? .3 + r() * .5 : r() * .12, o.leve ? 5 : 8);
      if (!o.leve && i < 2 && !SIMPLES) for (let k = 0; k < 3; k++) { const z = a + 2 + k * 2.1, m = T.clone().add(V3(Math.cos(z) * R, -.25 - k * .3, Math.sin(z) * R)), g = new THREE.BufferGeometry().setFromPoints([m, m.clone().add(V3(Math.cos(z + .8) * .16, -.35, Math.sin(z + .8) * .16)), m.clone().add(V3(Math.cos(z) * .22, -1.15, Math.sin(z) * .22)), m, m.clone().add(V3(Math.cos(z) * .22, -1.15, Math.sin(z) * .22)), m.clone().add(V3(Math.cos(z - .8) * .16, -.35, Math.sin(z - .8) * .16))]); g.computeVertexNormals(); G.add(g, null, seca, { sway: .5, cima: .3 }); } // palha seca pendurada
      if (!o.leve && i === 0 && !SIMPLES) { // cacho: engaço arqueado, pencas e coração roxo
        const z = a + .9, d = V3(Math.cos(z), 0, Math.sin(z)), e = [T.clone(), T.clone().addScaledVector(d, .38).add(V3(0, .18, 0)), T.clone().addScaledVector(d, .55).add(V3(0, -.25, 0)), T.clone().addScaledVector(d, .57).add(V3(0, -1.2, 0))]; for (let k = 0; k < 3; k++) G.add(...entre(e[k], e[k + 1], .035, .028, 5), pal, { sway: .5 });
        for (let k = 0; k < 4; k++) for (let j = 0; j < 7; j++) { const w = j / 7 * TAU + k * .4, y = e[2].y - .02 - k * .17, ro = .19 - k * .014, c = COR('#8fae3c').lerp(COR('#f2cf3a'), lim(.75 - k * .16 + (r() - .5) * .2, 0, 1)); G.add(...entre(V3(e[2].x + Math.cos(w) * .05, y, e[2].z + Math.sin(w) * .05), V3(e[2].x + Math.cos(w) * ro, y + .1, e[2].z + Math.sin(w) * ro), .038, .026, 3), c, { sway: .5 }); }
        G.add(new THREE.SphereGeometry(.11, 8, 7), M4(e[3].x, e[3].y - .12, e[3].z, 0, 0, 0, .85, 1.75, .85), COR('#7d2f4e'), { sway: .5 });
      }
    }
    return G.fim();
  },
  bananal: (r, c) => FLORA.bananeira(r, c || '#6a9c3a', { pes: 2, leve: 1 }), // versão leve, para fechar o fundo
  arbusto(r, cor = '#5b8038') { const G = new Geo(); for (let i = 0; i < 5; i++) { const a = r() * TAU, q = i ? .55 : 0, s = .45 + r() * .3; tufo(G, Math.cos(a) * q, s * .55, Math.sin(a) * q, s, s * .8, s, cor, i * 4 + r() * 5, { det: 1, sway: .4 }); } return G.fim(); },
  moita(r, cor = '#4f7a36') { // sub-bosque fechado: barato, vai às centenas
    const G = new Geo(), c2 = COR(cor).lerp(COR('#c9cf6a'), .28), c3 = COR(cor).multiplyScalar(.72); for (let i = 0; i < 4; i++) { const a = i * 1.9 + r(), q = i ? .8 : 0, s = .7 + r() * .45; tufo(G, Math.cos(a) * q, s * .5, Math.sin(a) * q, s * 1.1, s * .85, s, i === 1 ? c2 : i === 2 ? c3 : cor, i * 4 + r() * 9, { det: 1, sway: .35, am: .42 }); }
    return G.fim();
  },
  bosque(r, cor = '#3f6f34') { // árvore de fundo, para fechar a mata
    const G = new Geo(), h = 7.5, tr = COR('#5d4c3e'), c2 = COR(cor).lerp(COR('#d6d070'), .22), c3 = COR(cor).multiplyScalar(.74); G.add(...entre(V3(0, -.6, 0), V3(.2, h * .7, 0), .24, .12, 5), tr);
    [[0, .92, 0, 1.7], [1.35, .68, .3, 1.75], [-1, .72, 1.05, 1.6], [-.4, .6, -1.25, 1.7], [.3, .42, .9, 1.35]].forEach(([x, y, z, s], i) => tufo(G, x, h * y, z, s * (.9 + r() * .25), s * .82, s, i % 3 === 1 ? c2 : i % 3 === 2 ? c3 : cor, i * 5 + r() * 9, { det: 1, sway: .55, am: .34 })); return G.fim();
  },
  capimalto(r, cor = '#7f9a3e') {
    const G = new Geo(), a = COR(cor), b = COR(cor).lerp(COR('#f0e6a0'), .5);
    for (let i = 0; i < 20; i++) { const az = r() * TAU, q = Math.sqrt(r()) * .42, h = .55 + r() * .65, x = Math.cos(az) * q, z = Math.sin(az) * q, l = .18 + r() * .4, w = .02, g = new THREE.BufferGeometry().setFromPoints([V3(x - w, -.08, z), V3(x + w, -.08, z), V3(x + l * .35 + w, h * .62, z), V3(x - w, -.08, z), V3(x + l * .35 + w, h * .62, z), V3(x + l * .35 - w, h * .62, z), V3(x + l * .35 - w, h * .62, z), V3(x + l * .35 + w, h * .62, z), V3(x + l, h, z)]); g.computeVertexNormals(); G.add(g, M4(0, 0, 0, 0, az * 3), v => a.clone().multiplyScalar(.55).lerp(b, lim(v.y / 1.05, 0, 1)), { sway: v => Math.max(0, v.y) * 1.3, cima: .8 }); }
    return G.fim();
  },
  samambaia(r, cor = '#4f8a3a') {
    const G = new Geo(), a = COR(cor).multiplyScalar(.6), b = COR(cor).lerp(COR('#d2e070'), .35);
    for (let i = 0; i < 9; i++) { const az = i / 9 * TAU + r() * .4, L = .8 + r() * .4, d = V3(Math.cos(az), 0, Math.sin(az)), lado = V3(-d.z, 0, d.x), P = t => d.clone().multiplyScalar(L * t).add(V3(0, .1 + 1.15 * t - 1.05 * t * t, 0)), p = []; for (let k = 0; k < 7; k++) { const t = .1 + k / 7 * .9, u = P(t), v = P(t + .11), w = .26 * Math.sin(Math.PI * Math.min(1, t * .85 + .12)) + .02; for (const s of [-1, 1]) { const q = v.clone().addScaledVector(lado, s * w); q.y -= w * .3; p.push(...(s > 0 ? [u, v, q] : [v, u, q])); } } const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); G.add(g, null, v => a.clone().lerp(b, lim(Math.hypot(v.x, v.z), 0, 1)), { sway: .8, cima: .7 }); }
    return G.fim();
  },
  pedra(r, cor = '#85817a') { const G = new Geo(), a = COR(cor), m = COR('#73804c'); G.add(amassa(icoN(1, 2), .45, 1.1, r() * 50), M4(0, .1, 0, r(), r() * 6, 0, 1.1, .72, .9), (v, n) => a.clone().multiplyScalar(.72 + .4 * suave(-.5, 1, n.y)).lerp(m, suave(.75, 1, n.y) * .5), { folha: .1 }); return G.fim(); },
  matacao(r) { const G = new Geo(), a = COR('#a8968a'), e = COR('#4a4541'); G.add(amassa(icoN(1, 3), .3, .8, r() * 50), M4(0, .25, 0, 0, r() * 6, 0, 1.35, .95, 1.1), (v, n) => a.clone().multiplyScalar(.62 + .5 * suave(-.6, 1, n.y) + (fbm(v.x * 5, v.z * 5 + v.y * 4, 3) - .5) * .5).lerp(e, 1 - suave(-.05, .4, v.y)), { folha: .1 }); return G.fim(); },
  junco(r) {
    const G = new Geo(), a = COR('#5d7f38'), b = COR('#b8bf62');
    for (let i = 0; i < 11; i++) { const az = r() * TAU, q = r() * .32, h = 1 + r() * .8, x = Math.cos(az) * q, z = Math.sin(az) * q, l = (r() - .5) * .5, w = .022, g = new THREE.BufferGeometry().setFromPoints([V3(x - w, -.9, z), V3(x + w, -.9, z), V3(x + l * .4 + w, h * .6, z), V3(x - w, -.9, z), V3(x + l * .4 + w, h * .6, z), V3(x + l * .4 - w, h * .6, z), V3(x + l * .4 - w, h * .6, z), V3(x + l * .4 + w, h * .6, z), V3(x + l, h, z + l * .3)]); g.computeVertexNormals(); G.add(g, M4(0, 0, 0, 0, az * 3), v => a.clone().multiplyScalar(.7).lerp(b, lim(v.y / 1.5, 0, 1)), { sway: v => Math.max(0, v.y) * 1.1, cima: .8 }); if (i < 3) G.add(new THREE.CapsuleGeometry(.035, .16, 2, 5), M4(x + l * .7, h * 1.02, z), COR('#6b4526'), { sway: h * 1.1 }); }
    return G.fim();
  },
  paliteiro(r) {
    const G = new Geo(), a = COR('#8b7a69'), e = COR('#3a3029'), h = 3.4 + r() * 2, cor = v => e.clone().lerp(a, suave(.1, .7, v.y)).multiplyScalar(.8 + fbm(v.x * 9, v.y * 1.4, 2) * .4), k = (r() - .5) * .8;
    G.add(...entre(V3(0, -7, 0), V3(k * .4, h * .5, 0), .26, .17, 8), cor); G.add(...entre(V3(k * .4, h * .5, 0), V3(k, h, .1), .17, .05, 7), cor);
    for (let i = 0; i < 4; i++) { const y = h * (.35 + i * .16), az = r() * TAU, l = .5 + r() * .9; G.add(...entre(V3(k * y / h, y, 0), V3(k * y / h + Math.cos(az) * l, y + l * .7, Math.sin(az) * l), .06, .015, 5), cor); }
    return G.fim();
  },
  vitoria(r) {
    const G = new Geo(), v0 = COR('#6f9a3a'), v1 = COR('#8fb84a'), borda = COR('#a85a5a');
    const D = (x, z, R) => { G.add(new THREE.CircleGeometry(R, 22, .12, TAU - .24), M4(x, .035, z, -Math.PI / 2, x * 9), v => v0.clone().lerp(v1, .5 + .5 * Math.sin(Math.atan2(v.z - z, v.x - x) * 16))); G.add(new THREE.CylinderGeometry(R * 1.05, R, .12, 22, 1, true), M4(x, .085, z), v => v.y > .1 ? v1 : borda); };
    D(0, 0, 1); D(1.5, .75, .62); D(-.7, 1.35, .48);
    if (r() < .9) for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + k * .3; G.add(new THREE.SphereGeometry(.1, 5, 4), M4(.95 + Math.cos(a) * .11 * (2 - k) * .7, .16 + k * .09, -.95 + Math.sin(a) * .11 * (2 - k) * .7, 0, -a, .7, 1.3, .3, .6), COR(k ? '#ffffff' : '#f2a6c8')); }
    return G.fim();
  },
  tronco(r) { const G = new Geo(), a = COR('#8a7560'), m = COR('#6f8a42'); G.add(new THREE.CylinderGeometry(.3, .38, 5, 10, 4), M4(0, .26, 0, 0, .4, Math.PI / 2), (v, n) => a.clone().multiplyScalar(.7 + fbm(v.x * 2, v.y * 12, 2) * .5).lerp(m, suave(.6, 1, n.y) * .7)); G.add(...entre(V3(.5, .3, 0), V3(1.2, 1.2, .5), .1, .04, 5), a); G.add(...entre(V3(-1, .3, 0), V3(-1.3, 1, -.6), .09, .03, 5), a); return G.fim(); },
  casco(G, L, W, H, c1, c2, c3) { // casco de canoa
    const n = 18, m = 8, p = [], q = (i, j) => { const u = i / n * 2 - 1, w = W * Math.sqrt(Math.max(0, 1 - u ** 4 * .999)), a = (j / m - .5) * Math.PI, y = H * (1 - Math.cos(a)) + u ** 4 * H * .7; return V3(Math.sin(a) * w, y, u * L / 2); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); p.push(a, c, b, a, d, c); }
    const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); G.add(g, null, v => { const t = v.y / H; return t < .45 ? c1 : t < .75 ? c2 : c3; });
  },
  quiosque(r) { // telhado de sapê, mesa e bancos
    const G = new Geo(), m = COR('#7a5636'), s0 = COR('#8f6d3c'), s1 = COR('#d9b872'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; G.add(...entre(V3(Math.cos(a) * 1.75, -.5, Math.sin(a) * 1.75), V3(Math.cos(a) * 1.75, 2.35, Math.sin(a) * 1.75), .085, .075, 7), m); }
    for (const [R, h, y] of [[2.7, 1.25, 2.75], [1.7, 1.15, 3.35], [.8, .7, 3.95]]) { const g = new THREE.ConeGeometry(R, h, 26, 3, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = Math.hypot(P.getX(i), P.getZ(i)) / R; P.setY(i, P.getY(i) - q * q * .16 * (1 + Math.sin(i * 7.3))); } g.computeVertexNormals(); G.add(g, M4(0, y, 0), v => s0.clone().lerp(s1, fbm(Math.atan2(v.z, v.x) * 9, v.y * 2, 2))); }
    G.add(new THREE.CylinderGeometry(.62, .62, .07, 18), M4(0, .82, 0), COR('#a87c4e')); G.add(...entre(V3(0, -.2, 0), V3(0, .8, 0), .1, .09, 7), m); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; G.add(new THREE.CylinderGeometry(.2, .18, .46, 10), M4(Math.cos(a) * 1.05, .22, Math.sin(a) * 1.05), COR('#8d6642')); } return G.fim();
  },
  trapiche(r) { // +z aponta para o meio do tanque
    const G = new Geo(), a = COR('#a98a66'), e = COR('#6f5740'); for (let i = 0; i < 24; i++) G.add(new THREE.BoxGeometry(1.5, .06, .27), M4((r() - .5) * .05, .46, -1.8 + i * .29, 0, (r() - .5) * .03), a.clone().multiplyScalar(.82 + r() * .32)); for (const z of [-1.5, .6, 2.7, 4.7]) for (const x of [-.66, .66]) { G.add(...entre(V3(x, -4, z), V3(x, z > 0 ? 1.15 : .46, z), .07, .06, 7), e); } for (const x of [-.66, .66]) { G.add(...entre(V3(x, 1.02, .6), V3(x, 1.02, 4.7), .035, .035, 5), e); G.add(...entre(V3(x, .4, -1.8), V3(x, .4, 5), .05, .05, 5), e); } return G.fim();
  },
  banco(r) { const G = new Geo(), a = COR('#b58a5a'), e = COR('#5f4a38'); for (const z of [-.16, 0, .16]) G.add(new THREE.BoxGeometry(1.5, .045, .13), M4(0, .46, z), a); for (const y of [.7, .87]) G.add(new THREE.BoxGeometry(1.5, .12, .04), M4(0, y, -.27, -.14), a); for (const x of [-.6, .6]) { G.add(new THREE.BoxGeometry(.07, .5, .4), M4(x, .22, 0), e); G.add(new THREE.BoxGeometry(.07, .55, .06), M4(x, .7, -.26, -.14), e); } return G.fim(); },
  canoa(r) { const G = new Geo(), c = [['#e8493a', '#ffffff', '#f7c21c'], ['#2f7fc4', '#f7e2a0', '#e8493a'], ['#2f9a6a', '#ffffff', '#2f5fa4']][Math.floor(r() * 3)].map(COR); FLORA.casco(G, 6, .62, .55, ...c); for (const z of [-1.4, 0, 1.4]) G.add(new THREE.BoxGeometry(1.15, .05, .26), M4(0, .48, z), COR('#9a7a55')); G.add(...entre(V3(-.3, .55, -2.2), V3(.35, .62, 1.9), .025, .025, 5), COR('#c9a26a')); for (const z of [-1.8, 1.8]) G.add(...entre(V3(-.8, 0, z), V3(.8, 0, z), .09, .09, 6), COR('#7a5f45')); return G.fim(); },
  jangada(r) {
    const G = new Geo(), v = ['#ffffff', '#f7c21c', '#ff7a4a'][Math.floor(r() * 3)]; for (let i = 0; i < 6; i++) G.add(new THREE.CapsuleGeometry(.17, 4.6, 3, 7), M4((i - 2.5) * .31, .25, 0, Math.PI / 2), COR(i % 2 ? '#c9a577' : '#b8905f'));
    G.add(...entre(V3(0, .3, -.8), V3(.1, 5.4, -.4), .07, .035, 6), COR('#8a6a48')); G.add(new THREE.BoxGeometry(1.3, .3, .3), M4(0, .55, 1.2), COR('#2f7fc4'));
    const p = [], A = V3(.05, .9, -.7), B = V3(.1, 5.2, -.4), C = V3(1, 1, 2.7), q = (a, b) => { const w = A.clone().multiplyScalar(1 - a - b).addScaledVector(B, a).addScaledVector(C, b); w.x += Math.sin(Math.PI * Math.min(1, b + a * .5)) * .45 * (1 - a); return w; }, N = 7;
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { p.push(q(i / N, j / N), q((i + 1) / N, j / N), q(i / N, (j + 1) / N)); if (j < N - i - 1) p.push(q((i + 1) / N, j / N), q((i + 1) / N, (j + 1) / N), q(i / N, (j + 1) / N)); }
    const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); G.add(g, null, COR(v), { sway: .3 }); return G.fim();
  },
  guarda(r) {
    const G = new Geo(), c = [['#ff5a4a', '#fff'], ['#1fa0c8', '#fff'], ['#f7b81c', '#fff']][Math.floor(r() * 3)].map(COR); G.add(...entre(V3(0, -.3, 0), V3(.15, 2.3, 0), .03, .03, 6), COR('#e8e2d4'));
    for (let i = 0; i < 10; i++) { const g = new THREE.ConeGeometry(1.5, .55, 2, 1, true, i / 10 * TAU, TAU / 10); G.add(g, M4(.15, 2.2, 0, .08, 0, .06), c[i % 2], { cima: .4 }); }
    G.add(new THREE.BoxGeometry(.55, .05, 1.5), M4(1.1, .3, .2, -.12), c[0]); for (const z of [-.4, .8]) for (const x of [.86, 1.34]) G.add(...entre(V3(x, 0, z), V3(x, .32, z), .025, .025, 4), COR('#b98f5f')); return G.fim();
  },
};
for (const k of ['araucaria', 'conifera', 'arvore', 'selva', 'bananeira', 'arbusto', 'moita', 'bosque']) FLORA[k] = comLonge(FLORA[k]);

const GLSL_RUIDO = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float r3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

const TAM = 300, RES = 190; // lado do relevo em metros e divisões
const SEM_REFLEXO = 1;      // camada só da câmera principal (capim, partículas)

function criaMundo(L) {
  semente = L.id.length * 131 + L.id.charCodeAt(0) * 17 + L.id.charCodeAt(1);
  const rnd = sorteio(semente), cena = new THREE.Scene(), U = { uT: { value: 0 }, uV: { value: L.vento } };
  const praia = L.tipo === 'praia', rio = L.tipo === 'rio', [f1, f2, f3] = L.fases;
  const sol = V3(Math.sin(L.sol[0]) * Math.cos(L.sol[1]), Math.sin(L.sol[1]), Math.cos(L.sol[0]) * Math.cos(L.sol[1]));
  const lixo = [];
  const g_ = o => (lixo.push(o), o);

  /* ----- relevo: s = distância até a margem (+ terra, - água) ----- */
  const Raio = a => L.raio * (1 + .15 * Math.sin(2 * a + f1) + .09 * Math.sin(3 * a + f2) + .05 * Math.sin(5 * a + f3));
  const costa = x => 5 * Math.sin(x * .03 + f1) + 2.6 * Math.sin(x * .075 + f2) - (L.baia || 0) * x * x;
  // rio: corre ao longo de x em curvas largas e some atrás do mato nas duas pontas
  const leito = x => 4.6 * Math.sin(x * .031 + f1) + 2.1 * Math.sin(x * .067 + f2) + Math.sign(x) * .011 * Math.max(0, Math.abs(x) - 60) ** 2, largR = x => L.raio * (1 + .09 * Math.sin(x * .047 + f3));
  const Srio = (x, z) => Math.abs(z - leito(x)) / Math.hypot(1, leito(x + .5) - leito(x - .5)) - largR(x);
  const foz = L.tipo === 'foz' ? new Foz(L) : L.tipo === 'rancho' ? new Rancho(L) : null; // lugares com mapa próprio: relevo, cores e cenário em foz.js e rancho.js
  const S = foz ? (x, z) => foz.S(x, z) : rio ? Srio : praia ? (x, z) => z - costa(x) + 20 : (x, z) => Math.hypot(x, z) - Raio(Math.atan2(z, x));
  const [k1, dRaso, k2, pMax] = L.banco, borda = new Borda(L, S, { costa, foz }); // onde e como o mapa acaba: borda.js
  const altF = (x, z) => borda.relevo(x, z, altN(x, z)), altN = (x, z) => {
    if (foz) return foz.alt(x, z);
    const s = S(x, z);
    if (s < 0) { const q = -s, o = (fbm(x * .11, z * .11, 3) - .5) * Math.min(.5, q * .05); return -Math.min(pMax, q < dRaso ? q * k1 : dRaso * k1 + (q - dRaso) * k2) - .02 + o * (praia ? .5 : 1); }
    const n = fbm(x * .045 + 9, z * .045, 4), b = Math.min(1, s / 12);
    return .02 + s * (praia ? .055 : .05) * (1 - .3 * suave(10, 60, s)) + b * (n - .35) * 1.7 + suave(18, 95, s) * L.morro * (.35 + fbm(x * .017, z * .017 + 4, 3) * 1.2);
  };
  let malhaY = null; // depois de pronta a malha, todo mundo pisa exatamente nela
  const alt = (x, z) => {
    if (!malhaY) return altF(x, z); const d = TAM / RES, a = lim((x + TAM / 2) / d, 0, RES - .001), b = lim((z + TAM / 2) / d, 0, RES - .001), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, W = RES + 1, y00 = malhaY[j * W + i], y10 = malhaY[j * W + i + 1], y01 = malhaY[(j + 1) * W + i], y11 = malhaY[(j + 1) * W + i + 1];
    return f + g < 1 ? y00 + (y10 - y00) * f + (y01 - y00) * g : y11 + (y01 - y11) * (1 - f) + (y10 - y11) * (1 - g);
  };
  const inicio = foz ? foz.inicio : rio ? { x: 0, z: leito(0) + largR(0) + 3 } : praia ? { x: 0, z: costa(0) - 20 + 3.2 } : { x: 0, z: Raio(Math.PI / 2) + 3 };

  const naPonte = L.ponte ? { x: L.ponte, zm: leito(L.ponte), meia: largR(L.ponte) + 3.3 } : null; // eixo da ponte
  const longeP = (x, z, f) => !naPonte || Math.abs(x - naPonte.x) > f || Math.abs(z - naPonte.zm) > naPonte.meia + f + 1.5;
  const trilhaP = (x, z) => { // caminho batido do ponto de partida até a ponte
    if (!naPonte) return 0; const px = naPonte.x, z0 = naPonte.zm - naPonte.meia, z1 = naPonte.zm + naPonte.meia, t = lim((x - inicio.x) / (px - inicio.x), 0, 1), d = Math.hypot(x - mix(inicio.x, px, t), z - mix(inicio.z + .5, z1 + 1, t));
    return suave(1.7, .6, Math.min(d, Math.hypot(x - px, Math.max(0, z0 - 7 - z, z - z0 - 1))));
  };
  const cA = COR(L.chao.areia), cG = COR(L.chao.grama), cG2 = COR(L.chao.grama2), cR = COR(L.chao.rocha), cF = COR(L.chao.fundo), cG0 = cG.clone(), cM = COR(L.chao.mata || L.chao.grama).multiplyScalar(L.chao.mata ? 1 : .55);
  const gT = g_(new THREE.PlaneGeometry(TAM, TAM, RES, RES)); gT.rotateX(-Math.PI / 2);
  const P = gT.attributes.position, colT = new Float32Array(P.count * 3), dados = new Uint16Array(P.count * 4), HF = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < P.count; i++) P.setY(i, alt(P.getX(i), P.getZ(i)));
  gT.computeVertexNormals(); malhaY = new Float32Array(P.count); for (let i = 0; i < P.count; i++) malhaY[i] = P.getY(i);
  const gMin = L.gramaMin || 2.4;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), y = P.getY(i), s = S(x, z), n = fbm(x * .16, z * .16, 3), incl = 1 - gT.attributes.normal.getY(i), c = cA.clone();
    if (s < 0) c.lerp(cF, suave(0, 8, -s) * (.7 + n * .5)).multiplyScalar(.95 + (n - .5) * .5);
    else { c.multiplyScalar(mix(.72, 1, suave(.1, 1.6, s))); cG.copy(cG0).lerp(cM, suave(gMin + 5, gMin + 24, s + (n - .5) * 14) * .72); c.lerp(cG.clone().lerp(cG2, suave(.35, .65, n)), suave(gMin - 1.4, gMin + 2, s + (n - .5) * 5)); c.lerp(cR, suave(.22, .42, incl)); if (rio) c.lerp(cA, trilhaP(x, z) * .85); }
    foz?.cor(c, x, z, y, n);
    c.toArray(colT, i * 3);
    dados[i * 4] = HF(y); dados[i * 4 + 1] = HF(lim(borda.espuma(x, z, s), -200, 200)); dados[i * 4 + 2] = HF(n); dados[i * 4 + 3] = HF(1);
  }
  gT.setAttribute('color', new THREE.BufferAttribute(colT, 3));
  const texH = g_(new THREE.DataTexture(dados, RES + 1, RES + 1, THREE.RGBAFormat, THREE.HalfFloatType)); texH.magFilter = texH.minFilter = THREE.LinearFilter; texH.needsUpdate = true;
  const nT = 256, nd = new Uint8Array(nT * nT * 4), ond = []; { const r = sorteio(5); for (let i = 0; i < 26; i++) { const a = r() * TAU, f = 1 + Math.floor(r() * 9); ond.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * TAU, 1 / (1 + f * .7)]); } }
  for (let j = 0; j < nT; j++) for (let i = 0; i < nT; i++) { let dx = 0, dy = 0, h = 0; for (const [a, b, p, k] of ond) { const w = (a * i + b * j) / nT * TAU + p, c = Math.cos(w) * k; dx += a * c; dy += b * c; h += Math.sin(w) * k; } const q = (j * nT + i) * 4; nd[q] = lim(128 + dx * 7, 0, 255); nd[q + 1] = lim(128 + dy * 7, 0, 255); nd[q + 2] = lim(128 + h * 26, 0, 255); nd[q + 3] = 255; }
  const texN = g_(new THREE.DataTexture(nd, nT, nT)); texN.wrapS = texN.wrapT = THREE.RepeatWrapping; texN.magFilter = THREE.LinearFilter; texN.minFilter = THREE.LinearMipmapLinearFilter; texN.generateMipmaps = true; texN.anisotropy = 4; texN.needsUpdate = true;
  const mT = g_(new THREE.MeshLambertMaterial({ vertexColors: true }));
  mT.onBeforeCompile = s => {
    s.uniforms.uT = U.uT; s.uniforms.uSol = { value: COR(L.luz[0]) }; s.uniforms.uN = { value: texN }; s.uniforms.uD = { value: DETALHE.tom }; s.uniforms.uR = { value: DETALHE.rel }; s.uniforms.uCeu = { value: COR(L.ceu.meio) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uT;uniform vec3 uSol,uCeu;uniform sampler2D uN,uD,uR;vec2 rel_;float molh_;' + GLSL_CAUSTICA)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb*=.74+.52*texture2D(uN,vW.xz*.13).z;
      {float ld=length(vViewPosition),pt=smoothstep(38.,5.,ld),gv=smoothstep(.0,.05,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));vec4 d1=texture2D(uD,vW.xz*.4),d2=texture2D(uD,vW.xz*.057+.3);
      diffuseColor.rgb*=1.+pt*((d1.b-.5)*mix(.3,1.1,gv)+(d1.g-.5)*mix(.3,.22,gv))+(d2.b-.5)*.34;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.16,1.04,.72),gv*smoothstep(.5,.75,d2.r)*.55);
      rel_=(texture2D(uR,vW.xz*.4).rg-.5)*pt*mix(.5,2.,gv);
      molh_=smoothstep(.17,.035,vW.y+(d2.b-.5)*.12)*smoothstep(-.12,.0,vW.y);diffuseColor.rgb*=mix(1.,.66,molh_);rel_*=1.-.75*molh_;}
      if(vW.y<.03){float c=caustica(uN,vW.xz,uT);diffuseColor.rgb+=uSol*c*smoothstep(.03,-.25,vW.y)*exp(vW.y*${(praia ? .7 : .7 + L.agua.turva * 1.9).toFixed(2)})*.3;diffuseColor.rgb*=mix(.35,1.,exp(vW.y*${(praia ? .12 : .3).toFixed(2)}));}`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(rel_.x,0.,rel_.y,0.)).xyz);')
      .replace('#include <opaque_fragment>', `if(molh_>.01){vec3 vv=normalize(vViewPosition),hh=normalize(vv+directionalLights[0].direction);float fr=pow(1.-saturate(dot(vv,normal)),4.);outgoingLight+=molh_*(directLight.color*pow(saturate(dot(normal,hh)),70.)*.5+mix(uCeu,diffuseColor.rgb*2.,.45)*(.01+.34*fr));} // areia molhada espelha o céu
      #include <opaque_fragment>`);
  };
  const terra = new THREE.Mesh(gT, mT); terra.receiveShadow = true; terra.renderOrder = 1; cena.add(terra); // depois da mata: o que ela cobre não é pintado duas vezes

  /* ----- luz ----- */
  const cN = COR(L.nevoa[0]); cena.fog = new THREE.FogExp2(cN, L.nevoa[1]);
  const luz = new THREE.DirectionalLight(L.luz[0], L.luz[1]); luz.castShadow = true;
  const sh = luz.shadow; sh.mapSize.set(2048, 2048); Object.assign(sh.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190 }); sh.bias = -.0006; sh.normalBias = .06; sh.radius = 1.5;
  cena.add(luz, luz.target); cena.add(new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]));

  /* ----- céu ----- */
  const ceu = new THREE.Mesh(g_(new THREE.SphereGeometry(1500, 32, 24)), g_(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uT: U.uT, a: { value: COR(L.ceu.topo) }, b: { value: COR(L.ceu.meio) }, c: { value: COR(L.ceu.baixo) }, nv: { value: COR(L.ceu.nuvem) }, sb: { value: COR(L.ceu.sombra) }, ne: { value: cN }, S: { value: sol }, sc: { value: COR(L.luz[0]) }, nuv: { value: null } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', // sempre no fundo: o plano de corte do reflexo não pode comer o céu
   
    fragmentShader: `varying vec3 d;uniform float uT;uniform vec3 a,b,c,nv,sb,ne,S,sc;${GLSL_NEVOA}
      uniform sampler2D nuv;
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);
      vec3 col=mix(c,b,smoothstep(0.,.2,y));col=mix(col,a,smoothstep(.12,.7,y));
      float m=max(dot(v,S),0.);col+=sc*(pow(m,6.)*.16+pow(m,60.)*.38+pow(m,700.)*1.3);col+=sc*smoothstep(.9992,.99985,m)*8.;
      vec2 nu=texture2D(nuv,vec2(atan(v.z,v.x)/6.28318+.5+uT*.0004,asin(y)/1.5708)).rg;
      vec3 nc=mix(sb,nv,nu.g)+sc*pow(m,8.)*.5;col=mix(col,nc,nu.r*.88*(1.-.85*pow(m,220.)));
      col=mix(col,nevoaC(ne,m,sc),1.-smoothstep(-.01,.085,v.y));gl_FragColor=vec4(col,1.);}` })));
  const alvoN = g_(new THREE.WebGLRenderTarget(1536, 512, { depthBuffer: false })); alvoN.texture.wrapS = THREE.RepeatWrapping; ceu.material.uniforms.nuv.value = alvoN.texture;
  const mN = g_(new THREE.ShaderMaterial({ depthTest: false, uniforms: { S: { value: sol }, cob: { value: L.ceu.cobre }, o: { value: rnd() * 40 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform vec3 S;uniform float cob,o;${GLSL_RUIDO}
      float f3(vec3 p){return r3(p)*.48+r3(p*2.1+3.)*.27+r3(p*4.3+7.)*.14+r3(p*8.7)*.07+r3(p*17.)*.04;}
      void main(){float a=(u.x-.5)*6.28318,e=u.y*1.5708,y=sin(e);vec3 p=vec3(vec2(cos(a),sin(a))*cos(e)/(y+.2)*vec2(1.15,1.6),o);
      float n=f3(p),l=f3(p+vec3(S.x,S.z,0.)*.2);gl_FragColor=vec4(smoothstep(1.-cob,1.-cob+.2,n)*smoothstep(.02,.15,y),smoothstep(-.1,.13,n-l+.03),0.,1.);}` }));
  ceu.frustumCulled = false; ceu.renderOrder = 1.5; /* último dos sólidos: só pinta onde sobrou céu */ cena.add(ceu);

  /* ----- montanhas ao longe ----- */
  L.montes.forEach((m, k) => {
    const nA = 250, nR = 15, arco = m.arco || [0, TAU], g = new THREE.BufferGeometry(), pos = [], col = [], idx = [], dist = [], c0 = COR(m.c), c1 = COR(m.t), nv = COR('#f7fbff');
    for (let j = 0; j <= nR; j++) for (let i = 0; i <= nA; i++) {
      const a = mix(arco[0], arco[1], i / nA), t = j / nR, r = m.r * (1 + t * .62), x = Math.cos(a) * r, z = Math.sin(a) * r;
      const q = i / nA, ponta = m.arco ? Math.sin(Math.PI * q) ** .45 : 1;
      let h = Math.max(0, (1 - Math.abs(fbm(Math.cos(a) * (2.6 + k) + 20 + k * 7, Math.sin(a) * (2.6 + k) + 20 + t * .9, m.manso ? 3 : 5) * 2 - 1) * 1.15)); h = (h ** (m.mata ? 1.2 : m.manso ? 1.15 : 1.55)) * m.alt;
      const y = -4 + h * Math.sin(Math.PI * Math.min(1, t * 1.02 + .02)) ** .8 * ponta + (m.mata ? ruido(x * .35, z * .35) * 2.6 * Math.min(1, t * 6) * ponta : 0);
      pos.push(x, y, z);
      const c = c0.clone().lerp(c1, lim(y / m.alt + (hash(i, j + 50) - .5) * .25, 0, 1)); if (m.neve) c.lerp(nv, suave(m.neve - .05, m.neve + .07, y / m.alt + (hash(i, j) - .5) * .34)); dist.push(m.nev * .62 + .3 * (1 - lim(y / m.alt * 1.6, 0, 1))); col.push(c.r, c.g, c.b);
      if (i < nA && j < nR) { const w = nA + 1, p = j * w + i; idx.push(p, p + 1, p + w, p + 1, p + w + 1, p + w); }
    }
    g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('dist', new THREE.Float32BufferAttribute(dist, 1)); g.computeVertexNormals();
    const mM = g_(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })), esc = (m.mata ? 1.9 : .8) / m.r; // de longe: textura de mata ou de rocha, com a névoa do lugar por cima
    mM.onBeforeCompile = s => {
      s.uniforms.uD = { value: DETALHE.tom }; s.uniforms.uR = { value: DETALHE.rel }; s.uniforms.uNe = { value: cN }; s.uniforms.uE = { value: esc }; s.uniforms.uSc = { value: COR(L.luz[0]) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float dist;varying float vDi;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDi=dist;vO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDi;varying vec3 vO;uniform sampler2D uD,uR;uniform vec3 uNe,uSc;uniform float uE;vec2 rel_;' + GLSL_NEVOA)
        .replace('#include <color_fragment>', '#include <color_fragment>\n{vec2 q=vO.xz*uE+vO.y*uE*vec2(1.3,.7);vec4 d=texture2D(uD,q),e=texture2D(uD,q*3.1+.2);diffuseColor.rgb*=.5+.55*d.b+.5*e.b;rel_=(texture2D(uR,q).rg-.5)*1.5+(texture2D(uR,q*3.1+.2).rg-.5)*1.2;}')
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(rel_.x,0.,rel_.y,0.)).xyz);')
        .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,nevoaC(uNe,dot(normalize(-vViewPosition),directionalLights[0].direction),uSc),clamp(vDi,0.,1.));\n#include <opaque_fragment>');
    }; mM.customProgramCacheKey = () => 'monte'; cena.add(new THREE.Mesh(g_(g), mM));
  });

  /* ----- vegetação ----- */
  const mV = g_(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mV.onBeforeCompile = s => {
    s.uniforms.uT = U.uT; s.uniforms.uV = U.uV; s.uniforms.uD = { value: DETALHE.tom }; s.uniforms.uR = { value: DETALHE.rel }; s.uniforms.uN = { value: texN }; s.uniforms.uCeu = { value: COR(L.ceu.meio) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway;attribute float folha;attribute vec3 nc;uniform float uT,uV;varying float vF,vTr,vAl;varying vec3 vO,vNc,vNo;')
      .replace('#include <begin_vertex>', `vec3 transformed=position;vec3 io=vec3(0.);
      #ifdef USE_INSTANCING
      io=instanceMatrix[3].xyz;
      #endif
      float w=sway*uV;transformed.x+=(sin(uT*1.4+io.x*.35+position.y*.7)+.5*sin(uT*3.1+io.z+position.x*2.))*.05*w;transformed.z+=cos(uT*1.1+io.z*.4+position.x*.8)*.04*w;vF=folha;vO=position;vTr=folha>.8?1.:folha>.2?min(1.,sway*2.5):0.;vNc=nc;vNo=normal;vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      vO=(instanceMatrix*vec4(position,1.)).xyz;vNc=mat3(instanceMatrix)*vNc;vNo=mat3(instanceMatrix)*vNo;wp=instanceMatrix*wp;
      #endif
      vNc=normalMatrix*vNc;vAl=(modelMatrix*wp).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF,vTr,vAl;varying vec3 vO,vNc,vNo;uniform float uT;uniform vec3 uCeu;uniform sampler2D uD,uR,uN;vec2 rel_;float molh_;' + GLSL_PLANO + GLSL_CAUSTICA)
      .replace('#include <color_fragment>', `#include <color_fragment>
      rel_=vec2(0.);molh_=0.;
      if(vF>.8){vec2 q=plano(vO,vNo);float a=texture2D(uD,q*.37).r,b=texture2D(uD,q*.31+.17).g;float pf=smoothstep(16.,3.,length(vViewPosition));rel_=(texture2D(uR,q*.42).rg-.5)*1.5+(texture2D(uR,q*1.3).rg-.5)*2.2*pf;b=mix(b,texture2D(uD,q*1.3).b*1.5-.25,.6*pf);if(length(vViewPosition)<1.5+1.3*b)discard; // folha colada na câmera some, para o mato não tapar o jogo
      diffuseColor.rgb*=.5+.5*a+.6*b;if(abs(dot(normalize(vNormal),normalize(vViewPosition)))<.18*a+.62*b)discard;}
      else if(vF>.05&&vF<.15){vec2 q=plano(vO,vNo);vec4 d=texture2D(uD,q*.17),e=texture2D(uD,q*.63+.4);diffuseColor.rgb*=.42+.5*d.a+.62*e.a;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,1.02,.72),smoothstep(.5,.8,d.r)*.7);rel_=(texture2D(uR,q*.17).ba-.5)*1.5+(texture2D(uR,q*.63+.4).ba-.5)*1.1;
      molh_=smoothstep(.42,.08,vAl+(d.r-.5)*.3)*step(-.05,vAl);diffuseColor.rgb*=mix(1.,.5,smoothstep(.42,.08,vAl+(d.r-.5)*.3));if(vAl<0.)diffuseColor.rgb*=1.+1.6*caustica(uN,vO.xz+vO.y*.4,uT)*smoothstep(0.,-.2,vAl)*exp(vAl*.8);} // pedra: fendas, limo, faixa molhada e a luz da água dançando no que está mergulhado
      else if(vF<.05)diffuseColor.rgb*=.88+.24*texture2D(uD,plano(vO,vNo)*vec2(.5,.33)).g;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      if(vF>.2&&vF<.8)normal=normalize(vNormal);else if(vF>.8)normal=normalize(dot(vNc,vNc)>.01?vNc:vNormal);
      if(vF>.05){vec3 w=abs(vNo);normal=normalize(normal+(viewMatrix*vec4(w.y>max(w.x,w.z)?vec3(rel_.x,0.,rel_.y):w.x>w.z?vec3(0.,rel_.y,rel_.x):vec3(rel_.x,rel_.y,0.),0.)).xyz);}`)
      .replace('#include <opaque_fragment>', `if(molh_>.01){vec3 vv=normalize(vViewPosition),hh=normalize(vv+directionalLights[0].direction);outgoingLight+=molh_*(directLight.color*pow(saturate(dot(normal,hh)),45.)*.3+uCeu*.3*pow(1.-saturate(dot(vv,normal)),4.));}` + contraluz('vTr', 'vF>.8?.9:vF>.2?.25:.35'));
  };
  const obst = [], arvores = [], ocup = [];
  if (naPonte) for (const s of [-1, 1]) for (let q = -2; q < 5; q++) ocup.push([naPonte.x, naPonte.zm + s * (naPonte.meia + q), 1.5]); // cabeceiras livres
  const altos = { bananeira: 1, araucaria: 1, conifera: 1, arvore: 1, lenga: 1, ipe: 1, selva: 1, buriti: 1, caranda: 1, coqueiro: 1, paliteiro: 1 };
  const tapa = [], rala = [], lods = [];
  const inst = (geo, lista, cor, sombra = true, bloco = 100) => {
    g_(geo); const B = new Map(); lista.forEach((q, i) => { const k = Math.round(q.elements[12] / bloco) * 64 + Math.round(q.elements[14] / bloco); (B.get(k) || B.set(k, []).get(k)).push(i); });
    return [...B.values()].map(ids => { const m = new THREE.InstancedMesh(geo, mV, ids.length); ids.forEach((i, k) => { m.setMatrixAt(k, lista[i]); if (cor) m.setColorAt(k, cor[i]); }); m.castShadow = sombra; m.receiveShadow = true; m.userData.n = ids.length; m.computeBoundingSphere(); m.boundingSphere.radius += 1; cena.add(m);
      if (geo.longe) { // guarda a lista inteira; reparte() divide entre a versão completa e a simples
        const l = m.longe = new THREE.InstancedMesh(g_(geo.longe), mV, ids.length); l.castShadow = sombra; l.receiveShadow = true; l.boundingSphere = m.boundingSphere; l.count = 0; l.visible = false; m.userData.perto = geo; m.userData.M = m.instanceMatrix.array.slice(); if (cor) { l.instanceColor = m.instanceColor.clone(); m.userData.C = m.instanceColor.array.slice(); } cena.add(l); lods.push(m);
      } return m; });
  };
  [...L.flora, ...(L.mata || [])].forEach(([tipo, n, s0, s1, e0, e1, cor], ordem) => {
    const miudo = /moita|capimalto|samambaia/.test(tipo), fundo = /bosque|bananal/.test(tipo), denso = ordem >= L.flora.length;
    const listas = [[], []], cores = [[], []], grande = altos[tipo];
    for (let k = 0, t = 0; k < n && t < n * 60; t++) {
      const x = (rnd() - .5) * (/banan/.test(tipo) ? 170 : 260), z = (rnd() - .5) * 260, s = S(x, z); if (s < s0 || s > s1) continue;
      const di = Math.hypot(x - inicio.x, z - inicio.z); if ((grande || fundo) && di < (tipo === 'bananeira' ? 10 : 17)) continue; if (rio && (!longeP(x, z, 1.6) || trilhaP(x, z) > .1 || tipo === 'bananeira' && Math.abs(x - inicio.x) < 5 && z > inicio.z && di < 24)) continue; if (di < (tipo === 'moita' ? 8 : 3.5)) continue; if (denso && di > 16 && fbm(x * .05 + ordem * 5, z * .05, 2) < .36) continue;
      if (miudo && Math.abs(x - inicio.x) < 4 && z < inicio.z) continue;
      if (/junco|vitoria|pedra|matacao|jangada|canoa|guarda|tronco/.test(tipo) && Math.abs(x - inicio.x) < 6 && z < inicio.z + 6 && z > inicio.z - 30) continue;
      if (/jangada|canoa|guarda|tronco|quiosque|trapiche|banco/.test(tipo) && (di > 34 || /quiosque|trapiche/.test(tipo) && (di < 12 || Math.abs(x - inicio.x) < 9))) continue;
      const e = mix(e0, e1, rnd()), rr = grande ? 2.1 : fundo ? 1.5 : tipo === 'quiosque' ? 3.2 : tipo === 'trapiche' ? 2.6 : tipo === 'moita' ? .55 : miudo ? .1 : /matacao/.test(tipo) ? 1.6 * e : .7;
      if (ocup.some(o => (o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + rr) ** 2)) continue;
      ocup.push([x, z, rr]); const v = k % 2, y = /paliteiro|vitoria|trapiche/.test(tipo) ? 0 : alt(x, z) - (/matacao|pedra/.test(tipo) ? .25 * e : .05);
      const giro = /jangada|canoa/.test(tipo) ? .6 + rnd() * .5 : /trapiche|banco/.test(tipo) ? Math.atan2(-x, -z) : rnd() * TAU;
      const mt = M4(x, y, z, 0, giro, 0, e, e * (.9 + rnd() * .2), e), b = .82 + rnd() * .32, tom = new THREE.Color(b * (1 + (rnd() - .5) * .16), b, b * (1 - rnd() * .1)); if (borda.fim(x, z) < -11.5 && (!(grande || fundo) || k % 2)) { k++; continue; } // atrás da mata fechada ninguém vê
      listas[v].push(mt); cores[v].push(tom);
      if (grande || fundo) tapa.push([x, z, 1.5 * e, 9]); else if (/moita|arbusto|matacao/.test(tipo)) tapa.push([x, z, 1.15 * e, 1.3 * e]); if (tipo === 'quiosque') { arvores.push([x, z, 2.7]); obst.push([x, z, 2]); tapa.push([x, z, 2.8, 4]); } else if (tipo === 'trapiche') for (let q = -1.6; q < 5.2; q += .8) obst.push([x + Math.sin(giro) * q, z + Math.cos(giro) * q, .8]); else if (tipo === 'banco') obst.push([x, z, .7]); if (fundo) { arvores.push([x, z, 1.6 * e]); obst.push([x, z, .4 * e]); } else if (grande) { arvores.push([x, z, 1.5 * e]); obst.push([x, z, .45 * e]); } else if (/pedra|matacao|jangada|canoa/.test(tipo)) obst.push([x, z, (tipo === 'matacao' ? 1.25 : tipo === 'pedra' ? .85 : 1.3) * e]);
      k++;
    }
    listas.forEach((l, v) => { if (!l.length) return; const c = Array.isArray(cor) ? cor[v % cor.length] : cor, q = inst(FLORA[tipo](rnd, c), l, cores[v], !/vitoria|junco|capimalto|samambaia/.test(tipo)); if (miudo) q.forEach(m => m.layers.set(SEM_REFLEXO)); if (denso) { rala.push(...q); q.forEach(m => { m.userData.ralo = true; }); } });
  });
  let capim = null;
  { // capim e flores perto da margem
    const w = COR('#ffffff'), tufoC = (n, lar) => { const G = new Geo(); for (let j = 0; j < n; j++) { const i = Math.round(j * 9 / n); const a = i * 1.9, x = Math.cos(a) * .15 * (i % 4), z = Math.sin(a) * .15 * (i % 4), h = .2 + (i % 4) * .07, l = .1 + (i % 3) * .05, d = V3(Math.cos(a * 1.7), 0, Math.sin(a * 1.7)), p = V3(-d.z, 0, d.x).multiplyScalar(lar), b = V3(x, 0, z), m = b.clone().addScaledVector(d, l * .3).add(V3(0, h * .6, 0)), t = b.clone().addScaledVector(d, l).add(V3(0, h, 0)); const g = new THREE.BufferGeometry().setFromPoints([b.clone().sub(p), b.clone().add(p), m.clone().add(p), b.clone().sub(p), m.clone().add(p), m.clone().sub(p), m.clone().sub(p), m.clone().add(p), t]); g.computeVertexNormals(); G.add(g, null, v => w.clone().multiplyScalar(.5 + v.y * 1.6), { sway: v => v.y * 3, cima: 1 }); } return G.fim(); }, gC = tufoC(9, .014); gC.longe = tufoC(4, .03);
    const l = [], c = [], ca = COR(L.grama[0]), cb = COR(L.grama[1]), fl = [], fc = [];
    for (let t = 0; l.length < L.grama[2] * 1.15 && t < 2e5; t++) { const pt = rnd() < .72, x = pt ? inicio.x + (rnd() - .5) * 84 : (rnd() - .5) * 230, z = pt ? inicio.z + (rnd() - .5) * 60 : (rnd() - .5) * 230, s = S(x, z); if (s < gMin - 1.2 || s > 40 || foz && !foz.grama(x, z)) continue; if (rio && (!longeP(x, z, 1.15) || trilhaP(x, z) > .45)) continue; const n = fbm(x * .16, z * .16, 3); if (rnd() > .3 + n) continue; if (rnd() < s / 44) continue; const e = (.75 + rnd() * .9) * (L.capimE || 1); l.push(M4(x, alt(x, z) - .02, z, 0, rnd() * 6, 0, e, e * (.8 + n * .7), e)); c.push(ca.clone().lerp(cb, lim(n * 1.5 - .25 + (rnd() - .5) * .4, 0, 1))); if (fl.length < 420 && rnd() < (L.florE ?? .07) && n > .45) { fl.push(M4(x + .1, alt(x, z), z, 0, rnd() * 6, 0, .8 + rnd() * .6)); fc.push(COR(L.flores[Math.floor(rnd() * L.flores.length)])); } }
    capim = inst(gC, l, c, false, 60); capim.forEach(m => { m.layers.set(SEM_REFLEXO); m.userData.capim = true; });
    const F = new Geo(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; F.add(new THREE.CircleGeometry(.045, 6), M4(Math.cos(a) * .045, .42, Math.sin(a) * .045, -1.3, -a), w, { sway: 1.2, cima: 1 }); } F.add(...entre(V3(), V3(0, .42, 0), .008, .006, 3), COR('#6d8a3c'), { sway: v => v.y * 2.6 });
    if (fl.length) inst(F.fim(), fl, fc, false).forEach(m => m.layers.set(SEM_REFLEXO));
  }

  /* ----- água ----- */
  const aneis = Array.from({ length: 14 }, () => new THREE.Vector4(0, 0, -99, 0)); let iA = 0;
  const gA = g_(new THREE.PlaneGeometry(2, 2, 140, 140)); gA.rotateX(-Math.PI / 2); { const p = gA.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * (Math.abs(v) * 90 + Math.abs(v) ** 5 * 1250); p.setXYZ(i, f(p.getX(i)), 0, f(p.getZ(i))); } }
  const uA = { uD: { value: DETALHE.tom }, uT: U.uT, uH: { value: texH }, uN: { value: texN }, uR: { value: null }, uM: { value: new THREE.Matrix4() }, uTem: { value: 1 }, rasa: { value: COR(L.agua.rasa) }, funda: { value: COR(L.agua.funda) }, k: { value: new THREE.Vector4(L.agua.turva, L.agua.amin, L.agua.amax, L.agua.onda) }, mar: { value: praia ? 1 : 0 }, S: { value: sol }, sc: { value: COR(L.luz[0]) }, ne: { value: cN }, nd: { value: L.nevoa[1] }, ceuC: { value: COR(L.ceu.meio) }, an: { value: aneis }, pol: { value: 0 }, cor: { value: L.corrente || 0 } };
  const mA = g_(new THREE.ShaderMaterial({
    transparent: true, uniforms: uA,
    vertexShader: `uniform float uT,mar;uniform vec4 k;uniform sampler2D uH;uniform mat4 uM;varying vec3 vW;varying vec4 vR;
      void main(){vec3 p=position;vec2 uv=(p.xz/${TAM.toFixed(1)}+.5)*${(RES/(RES+1)).toFixed(5)}+${(.5/(RES+1)).toFixed(6)};float h=texture2D(uH,clamp(uv,.002,.998)).r;float f=clamp(-h/1.4,.12,1.);
      p.y=k.w*f*(sin(p.z*.42-uT*1.25+p.x*.06)*.9+sin(p.x*.31+p.z*.17-uT*.9)*.6);vW=p;vR=uM*vec4(p.x,0.,p.z,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uT,mar,nd,pol,uTem,cor;uniform vec4 k;uniform sampler2D uH,uN,uR,uD;uniform vec3 rasa,funda,S,sc,ne,ceuC;uniform vec4 an[14];varying vec3 vW;varying vec4 vR;${GLSL_NEVOA}
      void main(){vec2 p=vW.xz;vec2 uv=(p/${TAM.toFixed(1)}+.5)*${(RES/(RES+1)).toFixed(5)}+${(.5/(RES+1)).toFixed(6)};vec4 H=texture2D(uH,clamp(uv,.002,.998));float fora=smoothstep(.44,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
      float d=max(vW.y-H.r,0.)+fora*4.;float s=mix(H.g,-60.,smoothstep(.0,.3,fora));vec3 C=cameraPosition-vW;float D=length(C);vec3 V=C/D;
      vec2 pc=p-vec2(uT*cor,0.);vec3 a=texture2D(uN,pc*.045+vec2(uT*.011,uT*.017)).xyz,b=texture2D(uN,pc*.13-vec2(uT*.02,-uT*.012)).xyz,c=texture2D(uN,pc*.41+vec2(-uT*.03,uT*.035)).xyz;
      vec2 n=(a.xy-.5)*1.1+(b.xy-.5)*.8+(c.xy-.5)*.5*exp(-D*.03);n*=(.16+k.w*1.8)*mix(1.,.45,smoothstep(20.,160.,D));
      float brilho=0.;for(int i=0;i<14;i++){float t=uT-an[i].z;if(t<0.||t>5.)continue;vec2 q=p-an[i].xy;float r=length(q)+.001,fr=t*.95;float w=exp(-pow((r-fr)*2.6,2.))*an[i].w*exp(-t*.85);float o=cos((r-fr)*13.);n+=q/r*o*w*.55;brilho+=max(o,0.)*w;}
      vec3 N=normalize(vec3(n.x,1.,n.y));float nv=clamp(dot(N,V),0.,1.);float fre=.025+.975*pow(1.-nv,5.);fre*=mix(1.,.22,pol);
      vec2 ru=vR.xy/vR.w+n*vec2(.1,.16);vec3 R=mix(ceuC,texture2D(uR,clamp(ru,.002,.998)).rgb,uTem);
      float e=1.-exp(-d*k.x*1.5);vec3 col=mix(rasa,funda,e);float A=mix(k.y,k.z*mix(1.,.8,pol),1.-exp(-d*k.x*2.2));A=mix(A,1.,fora);
      vec3 L=max(sc,.0)*.95;col*=L*.5+.5;
      col+=rasa*max(0.,(a.z+b.z-1.))*.35*(1.-e*.8);
      float sp=pow(max(dot(reflect(-S,N),V),0.),mix(260.,900.,.4));col=mix(col,R,fre);
      float es=0.;float nz=texture2D(uN,pc*.22+uT*.02).z*.55+texture2D(uN,pc*.6-uT*.03).z*.45;
      if(mar>.5){float ph=s*.46-uT*.8+(a.z-.5)*4.+sin(p.x*.08)*1.2;float o=sin(ph);es=smoothstep(.62,1.,o)*smoothstep(-19.,-7.,s)*smoothstep(.36,.62,nz)*(.35+.65*smoothstep(-14.,-2.,s));es+=smoothstep(-1.9-.8*sin(uT*.8+p.x*.1),-.2,s)*smoothstep(.3,.6,nz)*.9;}
      else es=smoothstep(.16,.0,d)*smoothstep(.42,.6,nz)*.4;
      es=clamp(es,0.,1.);es*=.45+1.1*smoothstep(.25,.7,texture2D(uD,pc*.55+n*.12).b);es=min(es,1.);col=mix(col,vec3(1.)*(sc*.35+.65),es);col+=brilho*.28*sc;col+=sc*sp*2.6*(1.-pol*.7);
      {vec2 g=texture2D(uN,pc*1.7+vec2(uT*.06,-uT*.05)).xy-.5;vec3 N2=normalize(vec3(N.x+g.x*.55,N.y,N.z+g.y*.55));float ci=smoothstep(.982,.998,dot(reflect(-S,N2),V))*smoothstep(70.,14.,D)*(1.-pol*.8);col+=sc*ci*1.7;sp=max(sp,ci*.5);} // pontos de sol nas ondinhas
      A=max(max(A,fre),max(es,min(sp*2.,1.)));A*=smoothstep(0.,.045,d);
      float fg=nevoaF(nd,-C,cameraPosition.y);vec3 nS=nevoaC(ne,dot(-V,S),sc);fg=max(fg,smoothstep(500.,1250.,D));col=mix(col,nS,fg);A=max(A,fg);gl_FragColor=vec4(col,A);}`,
  }));
  const agua = new THREE.Mesh(gA, mA); agua.frustumCulled = false; agua.renderOrder = 2; cena.add(agua);
  const ondaY = (x, z) => { const t = U.uT.value, f = lim(-alt(x, z) / 1.4, .12, 1); return L.agua.onda * f * (Math.sin(z * .42 - t * 1.25 + x * .06) * .9 + Math.sin(x * .31 + z * .17 - t * .9) * .6); };

  /* ----- partículas (gotas, espuma) ----- */
  const NP = 420, gP = g_(new THREE.BufferGeometry()), pp = new Float32Array(NP * 3).fill(-99), pv = new Float32Array(NP * 3), pl = new Float32Array(NP), pt = new Float32Array(NP); let iP = 0;
  gP.setAttribute('position', new THREE.BufferAttribute(pp, 3)); gP.setAttribute('v', new THREE.BufferAttribute(pt, 1));
  const gotas = new THREE.Points(gP, g_(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: COR('#ffffff').lerp(COR(L.luz[0]), .4) } }, vertexShader: 'attribute float v;varying float a;void main(){a=v;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=(12.+30.*v)*clamp(7./-m.z,.1,1.)*mix(.5,1.,smoothstep(2.,8.,-m.z))*.46;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(c*1.15,smoothstep(.5,.15,r)*min(1.,a*2.)*.85);}' })));
  gotas.frustumCulled = false; gotas.renderOrder = 4; gotas.layers.set(SEM_REFLEXO); cena.add(gotas);
  const respingo = (x, y, z, n = 12, f = 1.6) => { for (let i = 0; i < n; i++) { const k = iP++ % NP, a = Math.random() * TAU, h = Math.random(); pp.set([x + Math.cos(a) * .08, y, z + Math.sin(a) * .08], k * 3); pv.set([Math.cos(a) * f * .45 * h, f * (.6 + Math.random() * .9), Math.sin(a) * f * .45 * h], k * 3); pl[k] = .35 + f * .22 + Math.random() * .2; pt[k] = 1; } };
  const anel = (x, z, amp = 1) => { aneis[iA++ % 14].set(x, z, U.uT.value, amp); };

  /* ----- neblina, bichos ----- */
  const moveis = [];
  if (L.neblina) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = g_(new THREE.CanvasTexture(c)); for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(g_(new THREE.SpriteMaterial({ map: t, color: '#fff0de', opacity: .13, transparent: true, depthWrite: false, fog: false }))), a = rnd() * TAU, q = Math.sqrt(rnd()) * 60; s.position.set(Math.cos(a) * q, -.3 - rnd() * .2, Math.sin(a) * q - 8); s.center.set(.5, 0); /* a borda de baixo, já transparente, encosta na água: não risca a superfície */ s.scale.set(30 + rnd() * 26, 4 + rnd() * 3.5, 1); s.layers.set(SEM_REFLEXO); s.renderOrder = 5; cena.add(s); const x0 = s.position.x, f = rnd() * 9; moveis.push(t => { s.position.x = x0 + Math.sin(t * .05 + f) * 9; }); }
  }
  const malha = (G, sombra = true) => { const m = new THREE.Mesh(g_(G.fim()), mV); m.castShadow = sombra; return m; };
  const asa = (cor, L1, L2) => { const G = new Geo(), g = new THREE.BufferGeometry().setFromPoints([V3(0, 0, .16), V3(L1, .02, .12), V3(0, 0, -.16), V3(L1, .02, .12), V3(L1, .02, -.1), V3(0, 0, -.16), V3(L1, .02, .12), V3(L1 + L2, 0, -.14), V3(L1, .02, -.1)]); g.computeVertexNormals(); G.add(g, null, v => v.x > L1 + .1 ? COR('#4a5058') : COR(cor), { cima: 1 }); return G; };
  for (let i = 0; i < (L.gaivotas || 0); i++) {
    const p = new THREE.Group(), G = new Geo(); G.add(new THREE.SphereGeometry(.12, 8, 6), M4(0, 0, 0, 0, 0, 0, .8, .8, 2.3), COR('#ffffff'), { cima: .8 }); G.add(new THREE.ConeGeometry(.03, .12, 5), M4(0, 0, .32, Math.PI / 2), COR('#f2a51c')); p.add(malha(G, false));
    const a1 = malha(asa('#e6ebee', .42, .5), false), a2 = a1.clone(); a2.scale.x = -1; p.add(a1, a2); p.scale.setScalar(1.35); cena.add(p); const R = 14 + rnd() * 30, h = 8 + rnd() * 12, f = rnd() * TAU, v = .1 + rnd() * .1, cx = (rnd() - .5) * 50, cz = -30 + rnd() * 24;
    moveis.push(t => { const a = f + t * v; p.position.set(cx + Math.cos(a) * R, h + Math.sin(t * .4 + f) * 1.5, cz + Math.sin(a) * R * .7); p.rotation.set(0, -a, .25, 'YXZ'); const b = Math.sin(t * 5 + f) * .5 * suave(-.2, .5, Math.sin(t * .5 + f)) + .12; a1.rotation.z = b; a2.rotation.z = -b; });
  }
  const naMargem = (s0, s1, longe) => { for (let t = 0; t < 4000; t++) { const x = inicio.x + (rnd() - .5) * 90, z = inicio.z + (rnd() - .5) * 70, s = S(x, z); if (s > s0 && s < s1 && Math.hypot(x - inicio.x, z - inicio.z) > longe) return [x, z]; } return [40, 40]; };
  for (let i = 0; i < (L.garcas || 0); i++) { // garça-branca
    const G = new Geo(), b = COR('#fbfbf5'), pr = COR('#2c2a28'); G.add(new THREE.SphereGeometry(.17, 10, 8), M4(0, .86, 0, .45, 0, 0, .85, .85, 1.8), b); for (const x of [-.06, .06]) G.add(...entre(V3(x, -.4, 0), V3(x, .75, 0), .012, .014, 4), pr);
    const c = [V3(0, .95, .22), V3(0, 1.15, .34), V3(0, 1.32, .24), V3(0, 1.5, .26)]; for (let k = 0; k < 3; k++) G.add(...entre(c[k], c[k + 1], .045 - k * .006, .04 - k * .006, 6), b); G.add(new THREE.SphereGeometry(.055, 7, 6), M4(0, 1.52, .3, 0, 0, 0, .8, .8, 1.4), b); G.add(new THREE.ConeGeometry(.018, .2, 5), M4(0, 1.51, .46, Math.PI / 2), COR('#f0b01c'));
    const m = malha(G), [x, z] = foz ? foz.garca(i) : naMargem(-5, -.6, 9); m.position.set(x, alt(x, z) + .12, z); m.scale.setScalar(1.05); cena.add(m); const f = rnd() * 9; moveis.push(t => { m.rotation.y = f + Math.sin(t * .13 + f) * 1.1; });
  }
  for (let i = 0; i < (L.capivaras || 0); i++) {
    const G = new Geo(), b = COR('#9a6a3f'), e = COR('#6b472b'), k = (v, n) => b.clone().multiplyScalar(.75 + .35 * suave(-.6, .8, n.y)); G.add(new THREE.SphereGeometry(.3, 14, 10), M4(0, .5, 0, 0, 0, 0, .9, .85, 1.75), k); G.add(new THREE.SphereGeometry(.2, 10, 8), M4(0, .72, .55, -.35, 0, 0, .85, .9, 1.25), k); G.add(new THREE.BoxGeometry(.2, .2, .22, 2, 2, 2), M4(0, .7, .77), e);
    for (const x of [-.11, .11]) { G.add(new THREE.SphereGeometry(.045, 6, 5), M4(x, .9, .42), e); G.add(new THREE.SphereGeometry(.022, 5, 4), M4(x * 1.35, .8, .66), COR('#120c08')); for (const z of [-.33, .3]) G.add(...entre(V3(x * 1.3, .4, z), V3(x * 1.3, 0, z), .075, .05, 6), e); }
    const m = malha(G), [x, z] = naMargem(.6, 6, 10); m.position.set(x, alt(x, z), z); m.scale.setScalar(i % 3 ? 1.1 : .6); cena.add(m); const f = rnd() * 9; obst.push([x, z, .5]); moveis.push(t => { m.rotation.set(Math.max(0, Math.sin(t * .35 + f)) * .1, f + Math.sin(t * .1 + f) * .35, 0); });
  }
  if (L.aerador) { // aerador do tanque: rodas de pá jogando água
    const G = new Geo(), z0 = inicio.z - 27, x0 = -13; for (const x of [-.7, .7]) G.add(new THREE.CapsuleGeometry(.2, 1.3, 4, 9), M4(x, .06, 0, Math.PI / 2), COR('#2f6fb0')); G.add(new THREE.BoxGeometry(1.5, .08, .35), M4(0, .3, 0), COR('#5a6468')); G.add(new THREE.BoxGeometry(.42, .34, .42), M4(0, .5, 0), COR('#e0a52a')); const b = malha(G); b.position.set(x0, 0, z0); b.rotation.y = .5; cena.add(b);
    const R = new Geo(); for (const x of [-.42, .42]) for (let i = 0; i < 8; i++) R.add(new THREE.BoxGeometry(.2, .42, .03), M4(x, Math.cos(i / 8 * TAU) * .24, Math.sin(i / 8 * TAU) * .24, i / 8 * TAU), COR('#e9eef0')); const w = malha(R); w.position.y = .28; b.add(w); let ta = 0; moveis.push(t => { w.rotation.x = t * 7; if (Math.random() < .6) respingo(x0 + (Math.random() - .5) * 1.1, .3, z0 + (Math.random() - .5) * .8, 2, 1.7); if (t > ta || t < ta - 9) { ta = t + 1.4; anel(x0, z0, 1.1); } });
  }
  for (let i = 0; i < (L.patos || 0); i++) {
    const G = new Geo(), b = COR(i % 2 ? '#8a6a48' : '#f4f1e6'), h = COR(i % 2 ? '#2f6a4a' : '#f4f1e6'); G.add(new THREE.SphereGeometry(.17, 12, 8), M4(0, .08, 0, 0, 0, 0, .85, .72, 1.5), b); G.add(new THREE.ConeGeometry(.08, .2, 6), M4(0, .15, -.26, -1.1), b); G.add(...entre(V3(0, .1, .17), V3(0, .3, .22), .05, .04, 6), h); G.add(new THREE.SphereGeometry(.07, 9, 7), M4(0, .33, .24), h); G.add(new THREE.BoxGeometry(.05, .02, .09), M4(0, .32, .33), COR('#eba22c'));
    const p = malha(G), q = i * .55; cena.add(p); moveis.push(t => { const a = t * .06 - q * .14, x = 15 + Math.cos(a) * 6 + (i % 2) * .5, z = inicio.z - 24 + Math.sin(a) * 7; p.position.set(x, Math.sin(t * 2 + i) * .012, z); p.rotation.y = -a; });
  }
  foz?.monta({ cena, mV, inst, obst, arvores, tapa, ceu, mN, mT, uA, mA, alt, g_ }); borda.monta({ cena, mV, inst, obst, tapa, alt, g_ });
  { // sombra de contato: o chão escurece ao pé de árvore, moita e pedra
    const A = new Map(), k_ = (x, z) => Math.round(x / 6) * 1000 + Math.round(z / 6); for (const t of tapa) { const q = k_(t[0], t[1]); (A.get(q) || A.set(q, []).get(q)).push(t); }
    const ao = (x, z) => { let v = 1; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, r, h] of A.get(k_(x + i * 6, z + j * 6)) || []) { const R = Math.min(5.5, r * (h > 5 ? 2 : 1.7)), d = Math.hypot(x - a, z - b); if (d < R) v *= 1 - .42 * (1 - d / R); } return Math.max(.45, v); };
    const c = gT.attributes.color; for (let i = 0; i < P.count; i++) { const v = ao(P.getX(i), P.getZ(i)); if (v < 1 && P.getY(i) > -.3) c.setXYZ(i, c.getX(i) * v, c.getY(i) * v, c.getZ(i) * v); }
    for (const m of capim) { const { M, C } = m.userData; for (let i = 0; i < m.userData.n; i++) { const v = ao(M[i * 16 + 12], M[i * 16 + 14]); for (let j = 0; j < 3; j++) C[i * 3 + j] *= v; } }
  }
  const ponte = naPonte ? new Ponte(cena, mV, naPonte.x, naPonte.zm, naPonte.meia, alt, obst, g_) : null, piso = ponte ? (x, z) => ponte.em ? ponte.piso(z) : alt(x, z) : foz ? (x, z) => foz.piso(x, z) : alt; // piso: onde o pescador pisa
  // efeméridas dançando sobre a água
  const nE = praia || foz && !foz.rancho ? 0 : 70, gE = g_(new THREE.BufferGeometry()), pe = new Float32Array(Math.max(1, nE) * 3), be = Array.from({ length: nE }, () => [(rnd() - .5) * 26, .3 + rnd() * 1.6, -rnd() * 22 + 2, rnd() * 9]);
  if (nE) { gE.setAttribute('position', new THREE.BufferAttribute(pe, 3)); const m = new THREE.Points(gE, g_(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(46./-m.z,2.,9.);gl_Position=projectionMatrix*m;}', fragmentShader: 'void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.95,.76,smoothstep(.5,.2,r)*.8);}' }))); m.frustumCulled = false; m.layers.set(SEM_REFLEXO); cena.add(m); moveis.push(t => { be.forEach(([x, y, z, f], i) => { pe[i * 3] = inicio.x + x + Math.sin(t * .9 + f) * .8; pe[i * 3 + 1] = y + Math.abs(Math.sin(t * 1.7 + f * 3)) * .6; pe[i * 3 + 2] = inicio.z + z + Math.cos(t * .7 + f) * .8; }); gE.attributes.position.needsUpdate = true; }); }

  const jaRep = { p: V3(0, 1e6, 0), n: -1 };
  /* de perto a planta completa, de longe a simples; só refaz a divisão quando a câmera anda */
  const reparte = (cp, nivel) => {
    if (jaRep.n === nivel && jaRep.p.distanceToSquared(cp) < 6) return; jaRep.p.copy(cp); jaRep.n = nivel; const R = [42, 34, 27, 20][nivel] ** 2;
    for (const m of lods) {
      const l = m.longe, { M, C, n, ralo, capim } = m.userData, R1 = capim ? R * .16 : R, N = capim ? Math.round(n * [1, .85, .6, .35][nivel]) : ralo ? Math.ceil(n * [1, .9, .7, .5][nivel]) : n, A = m.instanceMatrix.array, B = l.instanceMatrix.array, a = m.instanceColor?.array, b = l.instanceColor?.array; let p = 0, q = 0;
      for (let i = 0; i < N; i++) { const o = i * 16, d2 = (M[o + 12] - cp.x) ** 2 + (M[o + 14] - cp.z) ** 2, perto = d2 < R1; if (capim && (d2 > 3900 || d2 > 1000 && i % 2)) continue; const k = perto ? p++ : q++, D = perto ? A : B, d = perto ? a : b; for (let j = 0; j < 16; j++) D[k * 16 + j] = M[o + j]; if (C) for (let j = 0; j < 3; j++) d[k * 3 + j] = C[i * 3 + j]; }
      m.count = p; l.count = q; m.visible = p > 0; l.visible = q > 0; l.layers.mask = m.layers.mask; for (const w of [m, l]) { w.instanceMatrix.needsUpdate = true; if (w.instanceColor) w.instanceColor.needsUpdate = true; }
    }
  };
  /* no reflexo todas as plantas são as simples */
  const simples = v => { for (const m of lods) m.geometry = v ? m.userData.perto.longe : m.userData.perto; };

  return {
    reparte, simples,
    assa(pintor) { pintor.passe(mN, alvoN); this.assa = null; },
    ponte, piso, rio, foz, borda,
    capim, rala, tapa, L, cena, alt, S, sol, luz, agua, uA, U, obst, arvores, inicio, ondaY, anel, respingo, praia,
    atualiza(t, dt, foco) {
      U.uT.value = t; ceu.position.copy(foco).setY(0);
      luz.target.position.copy(foco); luz.position.copy(foco).addScaledVector(sol, 80);
      moveis.forEach(f => f(t)); ponte?.quadro(dt); foz?.quadro?.(t, dt, foco); foz?.gente?.forEach(q => q.atualiza(t, dt, foco));
      for (let i = 0; i < NP; i++) if (pl[i] > 0) { pl[i] -= dt; pv[i * 3 + 1] -= 9 * dt; for (let k = 0; k < 3; k++) pp[i * 3 + k] += pv[i * 3 + k] * dt; pt[i] = lim(pl[i] * 2.4, 0, 1); if (pl[i] <= 0 || pp[i * 3 + 1] < -.05) { pl[i] = 0; pp[i * 3 + 1] = -99; } }
      gP.attributes.position.needsUpdate = gP.attributes.v.needsUpdate = true;
    },
    libera() { foz?.gente?.forEach(q => q.remove()); lixo.forEach(o => o.dispose()); cena.traverse(o => o.isInstancedMesh && o.dispose()); sh.map && sh.map.dispose(); },
  };
}

/* ---------- pintura final: reflexo, brilho, cor ---------- */
class Pintor {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.escala = 1; this.leve = false; this.nivel = 0; this.nq = 0; r.shadowMap.autoUpdate = false;
    const HFt = { type: THREE.HalfFloatType };
    this.alvo = new THREE.WebGLRenderTarget(4, 4, { ...HFt, samples: 4 }); this.b1 = new THREE.WebGLRenderTarget(4, 4, { ...HFt, depthBuffer: false }); this.b2 = this.b1.clone(); this.b3 = this.b1.clone(); this.refl = new THREE.WebGLRenderTarget(4, 4, HFt);
    this.cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.cenaQ = new THREE.Scene(); this.cenaQ.add(this.q);
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (un, fs) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: 'varying vec2 u;' + fs, depthTest: false, depthWrite: false });
    this.mL = M({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;vec3 sao(vec3 c){return vec3(c.r>0.?min(c.r,6.):0.,c.g>0.?min(c.g,6.):0.,c.b>0.?min(c.b,6.):0.);} /* um ponto estourado não vira clarão */ void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=sao(texture2D(t,u+vec2(i,j)*p).rgb);c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.8,1.7,l),1.);}');
    this.mB = M({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.19;for(int i=1;i<7;i++){float w=exp(-float(i*i)*.07)*.19;c+=(texture2D(t,u+p*float(i)*1.6).rgb+texture2D(t,u-p*float(i)*1.6).rgb)*w;}gl_FragColor=vec4(c*.72,1.);}');
    /* raios: o clarão em volta do sol é arrastado para longe dele; o que está na frente recorta os fachos */
    this.mR = M({ t: { value: null }, s: { value: new THREE.Vector2() }, as: { value: 1 } }, `uniform sampler2D t;uniform vec2 s;uniform float as;
      void main(){vec2 d=(s-u)*.055,p=u+d*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 c=vec3(0.);float w=1.;for(int i=0;i<16;i++){vec2 q=(p-s)*vec2(as,1.);c+=min(texture2D(t,p).rgb,vec3(2.5))*w*smoothstep(.55,.05,length(q));w*=.93;p+=d;}gl_FragColor=vec4(c*.075,1.);}`);
    this.mF = M({ t: { value: null }, b: { value: null }, ra: { value: null }, kr: { value: 0 }, e: { value: 1 }, fo: { value: 0 }, luz: { value: new THREE.Color(1, 1, 1) }, som: { value: new THREE.Color(1, 1, 1) }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t,b,ra;uniform float e,fo,kr;uniform vec3 luz,som;uniform vec2 px;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float lu(vec2 o){vec3 c=texture2D(t,u+o*px).rgb;float l=dot(c,vec3(.3,.59,.11));return sqrt(l/(l+.6));}
      vec3 liso(){vec3 c=texture2D(t,u).rgb;if(px.x<=0.)return c;float a=lu(vec2(-1.,-1.)),d=lu(vec2(1.,-1.)),g=lu(vec2(-1.,1.)),h=lu(vec2(1.,1.)),m=lu(vec2(0.)),mi=min(m,min(min(a,d),min(g,h))),ma=max(m,max(max(a,d),max(g,h)));if(ma-mi<max(.03,ma*.1))return c;
      vec2 r=vec2(g+h-a-d,a+g-d-h);float q=1./(min(abs(r.x),abs(r.y))+max((a+d+g+h)*.03,.008));r=clamp(r*q,-6.,6.)*px;vec3 A=.5*(texture2D(t,u-r*.1667).rgb+texture2D(t,u+r*.1667).rgb),B=A*.5+.25*(texture2D(t,u-r*.5).rgb+texture2D(t,u+r*.5).rgb);float l=dot(B,vec3(.3,.59,.11));l=sqrt(l/(l+.6));return l<mi||l>ma?A:B;}
      void main(){vec3 c=liso()+texture2D(b,u).rgb*.55;if(kr>0.)c+=texture2D(ra,u).rgb*kr;c=aces(c*e*.82);c=pow(c,vec3(1./2.2));
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.18);c*=mix(vec3(1.),mix(som,luz,smoothstep(.05,.75,l)),.4);vec2 q=u-.5;c*=1.-dot(q,q)*.42;gl_FragColor=vec4(c,1.);}`);
    this.cv = new THREE.PerspectiveCamera(); this.pl = new THREE.Plane(); this.cp = new THREE.Vector4(); this.qv = new THREE.Vector4();
  }
  tamanho(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75) * this.escala; this.r.setPixelRatio(1); this.r.setSize(Math.round(w * dpr), Math.round(h * dpr), false); const W = Math.max(4, Math.round(w * dpr)), H = Math.max(4, Math.round(h * dpr));
    this.alvo.setSize(W, H); this.b1.setSize(W >> 2, H >> 2); this.b2.setSize(W >> 2, H >> 2); this.b3.setSize(W >> 2, H >> 2); { const k = [2, 2, 2.6, 3.2][this.nivel]; this.refl.setSize(Math.max(4, Math.round(W / k)), Math.max(4, Math.round(H / k))); } this.w = W; this.h = H; this.ult = null; // reflexo e sombra saem de novo já no próximo quadro
  }
  qualidade(n, leve = false) { // 0 completo ... 3 mínimo. leve: escolha da pessoa, também desliga o reflexo
    this.nivel = n; this.escala = [1, 1, .85, .7][n]; this.leve = leve; const s = n ? 0 : 4; /* a suavização por amostras custa quase metade do quadro: só na melhor; nas outras ela é feita no passe final */ if (this.alvo.samples !== s) { this.alvo.samples = s; this.alvo.dispose(); }
  }
  aquece(mundo, cam) { this.r.setRenderTarget(this.alvo); this.r.compile(mundo.cena, cam); this.r.setRenderTarget(null); } // monta os shaders ainda na tela de carregamento
  passe(m, alvo) { this.q.material = m; this.r.setRenderTarget(alvo); this.r.render(this.cenaQ, this.cq); }
  espelho(mundo, cam) {
    const c = this.cv, up = V3(0, 1, 0).applyQuaternion(cam.quaternion), d = V3(0, 0, -1).applyQuaternion(cam.quaternion);
    c.position.set(cam.position.x, -cam.position.y, cam.position.z); c.up.set(up.x, -up.y, up.z); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.far = cam.far; c.near = cam.near; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    mundo.uA.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.pl.setFromNormalAndCoplanarPoint(V3(0, 1, 0), V3(0, -.04, 0)).applyMatrix4(c.matrixWorldInverse); const k = this.cp.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), e = c.projectionMatrix.elements, q = this.qv;
    q.set((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w;
    const su = this.r.shadowMap.needsUpdate; this.r.shadowMap.needsUpdate = false; mundo.agua.visible = false; mundo.simples(true); this.r.setRenderTarget(this.refl); this.r.clear(); this.r.render(mundo.cena, c); mundo.simples(false); mundo.agua.visible = true; this.r.shadowMap.needsUpdate = su;
  }
  raios(mundo, cam) { // só com sol baixo, na tela e em máquina com folga
    if (this.nivel > 1 || this.leve) return 0; const S = mundo.uA.S.value, f = 1 - suave(.3, .7, S.y); if (f <= 0) return 0; const p = this.ps ||= V3(); p.copy(cam.position).addScaledVector(S, 1000).project(cam); if (p.z > 1) return 0;
    const k = f * (1 - suave(.95, 1.5, Math.max(Math.abs(p.x), Math.abs(p.y)))); if (k < .02) return 0; const u = this.mR.uniforms; u.t.value = this.b1.texture; u.s.value.set(p.x * .5 + .5, p.y * .5 + .5); u.as.value = this.w / this.h; this.passe(this.mR, this.b3); return k * .3;
  }
  pinta(mundo, cam) {
    const r = this.r; r.info.reset(); mundo.assa && mundo.assa(this); cam.layers.enable(SEM_REFLEXO); cam.updateMatrixWorld();
    mundo.uA.uTem.value = this.leve ? 0 : 1; mundo.uA.uR.value = null;
    // sombra e reflexo se revezam: cada um é refeito a cada dois quadros
    const troca = mundo !== this.ult; this.ult = mundo; this.nq++; { const s = mundo.luz.shadow, t = [2048, 1536, 1024, 1024][this.nivel]; if (s.mapSize.x !== t) { s.mapSize.set(t, t); s.map?.dispose(); s.map = null; } } if (troca || this.nq % 2) r.shadowMap.needsUpdate = true;
    const cp = cam.position; for (const m of mundo.rala) if (!m.longe) m.count = Math.ceil(m.userData.n * [1, .9, .7, .5][this.nivel]); mundo.reparte(cp, this.nivel);
    if (!this.leve) { const E = this.ultE ||= { p: V3(0, 1e6, 0), q: new THREE.Quaternion() }, pulou = E.p.distanceToSquared(cp) > .5 || E.q.angleTo(cam.quaternion) > .15; /* corte de câmera: o reflexo antigo não serve */ if (troca || pulou || this.nq % 2 === 0) { this.espelho(mundo, cam); E.p.copy(cp); E.q.copy(cam.quaternion); } mundo.uA.uR.value = this.refl.texture; }
    r.setRenderTarget(this.alvo); r.clear(); r.render(mundo.cena, cam);
    this.mL.uniforms.t.value = this.alvo.texture; this.mL.uniforms.p.value.set(1.5 / this.w, 1.5 / this.h); this.passe(this.mL, this.b1); const kr = this.raios(mundo, cam);
    for (let i = 0; i < 2; i++) { const k = 1 + i * 1.7; this.mB.uniforms.t.value = this.b1.texture; this.mB.uniforms.p.value.set(4 * k / this.w, 0); this.passe(this.mB, this.b2); this.mB.uniforms.t.value = this.b2.texture; this.mB.uniforms.p.value.set(0, 4 * k / this.h); this.passe(this.mB, this.b1); }
    this.mF.uniforms.t.value = this.alvo.texture; this.mF.uniforms.px.value.set(this.alvo.samples ? 0 : 1 / this.w, 1 / this.h); this.mF.uniforms.b.value = this.b1.texture; this.mF.uniforms.ra.value = this.b3.texture; this.mF.uniforms.kr.value = kr; { const t = mundo.L.tom; this.mF.uniforms.luz.value.set(t ? t[0] : '#ffffff').convertLinearToSRGB(); this.mF.uniforms.som.value.set(t ? t[1] : '#ffffff').convertLinearToSRGB(); if (t) { for (const c of [this.mF.uniforms.luz.value, this.mF.uniforms.som.value]) c.multiplyScalar(1 / (c.r * .3 + c.g * .59 + c.b * .11)); } } this.passe(this.mF, null);
  }
}
