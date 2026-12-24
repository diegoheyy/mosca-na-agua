/* Barra de São Chico: gramado, enrocamento de pedras, foz calma, bancos de areia, mar aberto e o sol nascendo atrás do morro.
   Coordenadas em metros; quem chega olha para -z. Rumo em graus a partir de -z, positivo para a direita (+x).
   As pedras são poliedros exatos: o pescador pisa no topo delas e não passa da última. */
const FOZ_X = 0, FOZ_Z = 14; // onde se começa, no gramado
const RAD = Math.PI / 180, noRumo = (g, r, y = 0) => V3(FOZ_X + Math.sin(g * RAD) * r, y, FOZ_Z - Math.cos(g * RAD) * r);

/* linhas d'água: terra firme com pedras (e o molhe), e os dois bancos de areia */
const MARGEM = [[-190, 52], [-130, 44], [-100, 38], [-62, 31.5], [-50.3, 26], [-49.8, 19], [-50.4, 13], [-48, 10.6], [-45.4, 13], [-44.6, 19], [-42, 22.6], [-28, 19], [-15, 16.2], [-11.4, 14.8], [-9.8, 12.6], [-9.2, 10], [-8, 6.7], [-5.2, 5.4], [-2.6, 7], [-.6, 8.8], [1.5, 9.3], [4.5, 10.5], [8, 12.2], [14, 14.3], [28, 18.5], [45, 23], [62, 27], [78, 29], [88, 25], [95, 16], [99, 4], [101, -16], [97, -41], [90, -64], [88, -90], [92, -190], [230, -190], [230, 230], [-190, 230]];
const AREIAS = [
  [[-190, 48], [-98, 42], [-91, 33], [-85, 20], [-80, 6], [-70, -8], [-56, -13], [-42, -8], [-30, -1.5], [-22, -2.4], [-14, -5], [-6, -7.2], [-1, -9.3], [-1.4, -12.4], [-6, -17], [-14, -28], [-23, -46], [-37, -72], [-56, -103], [-80, -114], [-120, -114], [-190, -108]],
  [[3, -64], [10, -43], [19, -27], [20.5, -10], [28, -2.4], [43, .8], [61, 1.4], [76, 3], [82, -1], [79, -26], [74, -48], [70, -76], [72, -126], [76, -190], [58, -190], [40, -136], [20, -111], [6, -94], [-2, -78]],
];
const RUA = [[-190, 74], [-150, 66], [-100, 57], [-62, 47.5], [-40, 42.5], [-20, 37], [0, 33.5], [25, 34], [50, 40], [75, 46], [100, 50], [150, 56], [190, 60]];
/* cor do céu por rumo e altura (graus), em luz linear: lilás e rosa do lado do mar, dourado do lado do sol */
const CEU_ALT = [1, 5, 8, 12, 17, 26], CEU_COR = {
  '-95': [.40, .40, .47, .65, .62, .58, .96, 1.0, .91, .64, .84, 1.19, .45, .59, 1.09, .33, .40, .82], '-58': [.46, .35, .36, .63, .50, .46, .98, .87, .76, .62, .82, 1.11, .47, .62, 1.1, .33, .40, .78],
  '-35': [.54, .33, .30, .62, .47, .40, .82, .76, .65, .56, .65, .86, .42, .50, .83, .27, .32, .55], '-5': [.64, .34, .22, .95, .50, .30, 1.3, .81, .48, .68, .64, .56, .42, .45, .50, .25, .28, .36],
  20: [.90, .40, .20, 1.1, .57, .28, 1.3, .82, .45, .77, .70, .53, .44, .48, .47, .27, .30, .35], 40: [1.5, .44, .17, 1.6, .57, .21, 1.5, .78, .33, .66, .63, .46, .37, .41, .41, .23, .26, .30],
  57: [1.24, .45, .19, 1.1, .60, .28, 1.0, .72, .39, .58, .60, .47, .36, .41, .42, .22, .25, .30], 93: [1.2, .55, .29, 1.25, .80, .42, .90, .83, .56, .57, .64, .61, .42, .47, .55, .27, .30, .39],
};

class Foz {
  constructor(L) {
    this.L = L; this.solBaixo = V3(Math.sin(43.6 * RAD) * Math.cos(.04), Math.sin(.04), -Math.cos(43.6 * RAD) * Math.cos(.04)); this.inicio = { x: FOZ_X, z: FOZ_Z }; this.barco = { x: 7.1, z: 9.2, a: 4.2 };
    const chaikin = p => p.flatMap(([x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return [[x * .75 + u * .25, z * .75 + v * .25], [x * .25 + u * .75, z * .25 + v * .75]]; });
    this.N = 301; this.gb = this.grade([chaikin(MARGEM)], .35); this.ga = this.grade(AREIAS.map(chaikin), 1.1); this.pedras = []; this.casas = new Map(); this.obstB = []; this.preso = 0;
  }
  /* distância até a linha d'água numa grade de 1 m: positiva em terra, negativa na água */
  grade(polis, tremor) {
    const N = this.N, g = new Float32Array(N * N).fill(-1e9); for (const p of polis) { const n = p.length; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - 150, z = j - 150; let d = 1e9, dentro = false; for (let k = 0, q = n - 1; k < n; q = k++) { const ax = p[q][0], az = p[q][1], ux = p[k][0] - ax, uz = p[k][1] - az, wx = x - ax, wz = z - az, t = Math.max(0, Math.min(1, (wx * ux + wz * uz) / (ux * ux + uz * uz))), ex = wx - ux * t, ez = wz - uz * t; d = Math.min(d, ex * ex + ez * ez); if ((az > z) !== (p[k][1] > z) && x < ax + (z - az) / uz * ux) dentro = !dentro; } const s = (dentro ? 1 : -1) * Math.sqrt(d) + (fbm(x * .13 + 40, z * .13, 2) - .5) * tremor * 2 * Math.min(1, Math.sqrt(d) * .2 + .4); if (s > g[j * N + i]) g[j * N + i] = s; } } return g;
  }
  le(g, x, z) { const N = this.N, a = lim(x + 150, 0, N - 1.001), b = lim(z + 150, 0, N - 1.001), i = a | 0, j = b | 0, f = a - i, h = b - j, k = j * N + i; return (g[k] * (1 - f) + g[k + 1] * f) * (1 - h) + (g[k + N] * (1 - f) + g[k + N + 1] * f) * h; }
  margem(x, z) { return this.le(this.gb, x, z); }
  areia(x, z) { return this.le(this.ga, x, z); }
  S(x, z) { return Math.max(this.margem(x, z), this.areia(x, z)); }
  alt(x, z) {
    const b = this.margem(x, z), a = this.areia(x, z), n = fbm(x * .06 + 9, z * .06, 3) - .5; let hb, ha;
    if (b > 0) hb = 1.2 * suave(-.4, 3.2, b) - .016 * (1 - Math.min(1, b)) + n * .22 * Math.min(1, b / 9) + .008 * Math.min(40, Math.max(0, b - 3)); else { const q = -b; hb = -Math.min(3.5, q < 3 ? q * .62 : 1.86 + (q - 3) * .24) - .02; }
    if (a > 0) ha = .015 + .55 * (1 - Math.exp(-a * .1)) + n * .5 * suave(2, 16, a) + .75 * suave(.52, .74, fbm(x * .05 + 3, z * .07, 3)) * suave(12, 24, a); else { const q = -a; ha = -Math.min(3.5, q < 5 ? q * .125 : .625 + (q - 5) * .32) - .015; }
    return Math.max(hb, ha);
  }
  rua(x) { let i = 0; while (i < RUA.length - 2 && x > RUA[i + 1][0]) i++; const [a, p] = RUA[i], [b, q] = RUA[i + 1], o = RUA[Math.max(0, i - 1)], c = RUA[Math.min(RUA.length - 1, i + 2)], h = b - a, t = lim((x - a) / h, 0, 1), m0 = (q - o[1]) / (b - o[0]) * h, m1 = (c[1] - p) / (c[0] - a) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * q + (t3 - t2) * m1; }
  forada(x, z) { const d = this.rua(x + 1) - this.rua(x - 1); return (z - this.rua(x)) / Math.hypot(1, d / 2); } // distância até o eixo da rua: positiva do lado das casas
  grama(x, z) { return this.margem(x, z) > Math.max(2.3, this.areia(x, z)) && this.forada(x, z) < -6.4 && x < 104; }
  cor(c, x, z, y, n) {
    const b = this.margem(x, z), a = this.areia(x, z), A = COR(this.L.chao.areia), molhada = COR('#77736f'), lodo = COR('#4a4c48'), v = COR(this.L.chao.grama).lerp(COR(this.L.chao.grama2), suave(.3, .7, n));
    if (a > b) { if (a > 0) c.copy(molhada).lerp(A, suave(.5, 7, a + (n - .5) * 5)).multiplyScalar(.93 + (n - .5) * .3); else c.copy(molhada).lerp(COR(this.L.chao.fundo), suave(0, 7, -a)); if (x > -2) c.multiplyScalar(mix(1, .66, suave(0, 26, x))); }
    else if (b > 0) c.copy(COR('#3d3c3b')).lerp(COR('#7a7858'), suave(1.9, 2.9, b)).lerp(v, suave(2.4, 4.2, b + (n - .5) * 1.6)); else c.copy(lodo).lerp(COR(this.L.chao.fundo), suave(0, 6, -b));
    if (a <= 0 && b <= 0 && y > -.25) c.lerp(molhada.lerp(A, suave(.05, .4, y)).multiplyScalar(x > 60 ? .7 : 1), suave(-.25, .02, y)); // coroa de areia da barra
  }

  /* ---------- pedras ---------- */
  static poliedro(r, n) { // sólido convexo cortado por n planos: arestas vivas, poucas faces
    const pl = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .7, q = Math.sqrt(1 - y * y), v = V3(Math.cos(a) * q + (r() - .5) * .5, y + (r() - .5) * .4, Math.sin(a) * q + (r() - .5) * .5).normalize(); pl.push([v.x, v.y, v.z, .7 + r() * .28]); }
    const G = new Geo(), W = COR('#ffffff'); for (let i = 0; i < n; i++) {
      const m = V3(pl[i][0], pl[i][1], pl[i][2]), u = V3(Math.abs(m.y) > .8 ? 1 : 0, Math.abs(m.y) > .8 ? 0 : 1, 0).cross(m).normalize(), w = m.clone().cross(u), o = m.clone().multiplyScalar(pl[i][3]); let f = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => o.clone().addScaledVector(u, a * 3).addScaledVector(w, b * 3));
      for (let k = 0; k < n && f.length; k++) if (k !== i) { const [a, b, c, d] = pl[k], D = p => a * p.x + b * p.y + c * p.z - d, s = []; f.forEach((p, q) => { const t = f[(q + 1) % f.length], A = D(p), B = D(t); if (A <= 0) s.push(p); if (A * B < 0) s.push(p.clone().lerp(t, A / (A - B))); }); f = s; }
      if (f.length < 3) continue; const p = []; for (let k = 1; k < f.length - 1; k++) p.push(f[0], f[k], f[k + 1]); const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); G.add(g, null, W.clone().multiplyScalar(.84 + r() * .26));
    } return { pl, geo: G.fim() };
  }
  poePedras(o, r) {
    const tipos = Array.from({ length: 7 }, (_, i) => Foz.poliedro(r, [17, 20, 16, 22, 19, 15, 18][i])), listas = tipos.map(() => []), cores = tipos.map(() => []), azul = ['#787a7c', '#90918f', '#686b6f', '#838482', '#a09f9a'].map(COR), terra = ['#7f7462', '#6e6455', '#8b8070'].map(COR), preta = COR('#3c3a3c');
    const uma = (x, z, e, ey, dy = .2, giro) => {
      const b = this.margem(x, z), t = Math.floor(r() * tipos.length), h = this.altF(x, z), M = M4(x, dy === null ? mix(-.2, .3, suave(-.75, .3, b)) - ey * .84 : h + dy * e, z, (r() - .5) * .5, giro ?? r() * TAU, (r() - .5) * .5, e * (.9 + r() * .5), ey * (.85 + r() * .3), e * (.8 + r() * .3)), c = r() < .24 ? terra[Math.floor(r() * 3)] : azul[Math.floor(r() * 5)], k = c.clone().multiplyScalar(.82 + r() * .32).lerp(preta, suave(.75, -.35, b + r() * .3) * .78);
      const p = { x, z, e: e * 1.35, inv: M.clone().invert(), pl: tipos[t].pl }, q = Math.round(x / 1.5) + ',' + Math.round(z / 1.5); (this.casas.get(q) || this.casas.set(q, []).get(q)).push(p); listas[t].push(M); cores[t].push(k); if (b < 1.4) this.obstB.push([x, z, e * .95]);
    };
    for (let x = -112; x < 104; x += .72) for (let z = -92; z < 46; z += .72) { // uma pedra por casa, com folga ao acaso
      const px = x + (r() - .5) * .6, pz = z + (r() - .5) * .6, b = this.margem(px, pz); if (b < -1.15 || b > 2.45 || this.areia(px, pz) > -1.2) continue; const longe = Math.hypot(px - FOZ_X, pz - FOZ_Z); if (longe > 45 && (b > 2 || r() < .4)) continue; if (longe > 80 && r() < .35) continue;
      const beira = b < -.05, e = beira ? .44 + r() * .18 : r() < (longe < 6 ? .04 : .12) ? .56 + r() * .18 : .26 + r() * .22; uma(px, pz, e * (longe > 45 ? 1.4 : 1), beira ? .4 : e * .68, beira ? null : .08);
    }
    for (let x = -9; x < 13; x += .7) for (let z = 4; z < 17; z += .7) { const px = x + (r() - .5) * .5, pz = z + (r() - .5) * .5, b = this.margem(px, pz); if (b < -.95 || b > .2) continue; const e = .46 + r() * .16; uma(px, pz, e, Math.max(.24, Math.min(.5, .16 - this.altF(px, pz) * .8)), null); } // na beira de quem chega, degraus baixos rente à água
    for (let i = 0, n = 0; i < 5000 && n < 330; i++) { const x = -1.5 + r() * 15, z = 7 + r() * 12, b = this.margem(x, z), d = Math.hypot(x - 8.5, z - 15.6); if (b < 1.4 || b > (d < 2 ? 4.4 : 3.3) || r() < suave(2, 3.6, b) * .7) continue; const e = .11 + r() * .16; uma(x, z, e, e * .8, .3); n++; } // cascalho solto entre as pedras e a grama
    const mP = o.g_(new THREE.MeshLambertMaterial({ vertexColors: true })); mP.onBeforeCompile = s => { // grão de granito e veios
      s.uniforms.uN = o.uA.uN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 w0=vec4(position,1.);vec3 n0=normal;\n#ifdef USE_INSTANCING\nw0=instanceMatrix*w0;n0=mat3(instanceMatrix)*n0;\n#endif\nvO=w0.xyz;vNm=n0;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vNm;uniform sampler2D uN;').replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an=abs(vNm);vec2 q=an.y>max(an.x,an.z)?vO.xz:an.x>an.z?vO.zy:vO.xy;float g1=texture2D(uN,q*.55).z;q=mat2(.8,.6,-.6,.8)*q+vec2(g1,-g1)*.35;float g2=texture2D(uN,q*vec2(1.9,1.3)+.3).z,g3=texture2D(uN,q*vec2(6.1,4.7)).z;diffuseColor.rgb*=(1.+.75*(g1-.5)+.6*(g2-.5)+.95*(g3-.5))*mix(.42,1.,smoothstep(-.05,.3,vO.y));`);
    };
    listas.forEach((l, t) => o.inst(tipos[t].geo, l, cores[t], true, 34).forEach(m => { m.material = mP; }));
  }
  /* topo da pedra naquele ponto: raio vertical contra os planos do poliedro */
  topo(p, x, z) { const e = p.inv.elements, ox = e[0] * x + e[4] * 9 + e[8] * z + e[12], oy = e[1] * x + e[5] * 9 + e[9] * z + e[13], oz = e[2] * x + e[6] * 9 + e[10] * z + e[14], dx = -e[4], dy = -e[5], dz = -e[6]; let a = 0, b = 1e9; for (const [u, v, w, d] of p.pl) { const q = u * dx + v * dy + w * dz, f = d - (u * ox + v * oy + w * oz); if (Math.abs(q) < 1e-6) { if (f < 0) return -99; } else if (q < 0) a = Math.max(a, f / q); else b = Math.min(b, f / q); } return a < b ? 9 - a : -99; }
  piso(x, z) { let y = this.altM(x, z); const b = this.margem(x, z); if (b > 5 || b < -2.4) return y; const i = Math.round(x / 1.5), j = Math.round(z / 1.5); for (let k = -1; k < 2; k++) for (let q = -1; q < 2; q++) for (const p of this.casas.get((i + k) + ',' + (j + q)) || []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < p.e * p.e) y = Math.max(y, this.topo(p, x, z)); return y; }

  /* ---------- por onde se anda ---------- */
  naPedra(p) { const b = this.margem(p.x, p.z); return b > this.areia(p.x, p.z) && b < 5; }
  anda(p, x, z) {
    if (this.forada(x, z) > 4.8 && this.forada(x, z) > this.forada(p.x, p.z)) return false; const b = this.margem(x, z), a = this.areia(x, z); if (a > b && a > -9) return true; // na areia vale a regra de sempre: entra até a cintura
    if (b > 5) return true; const y = this.piso(x, z), dentro = b > this.margem(p.x, p.z); if (!dentro && (b < -.85 || b < .3 && y < -.34)) return false; return y - p.y < .85 || dentro;
  }
  rumoAgua(x, z) { const e = 1.2, u = V3(this.S(x - e, z) - this.S(x + e, z), 0, this.S(x, z - e) - this.S(x, z + e)); return u.lengthSq() < 1e-6 ? u.set(0, 0, -1) : u.normalize(); }
  falta(P) { return this.S(P.x, P.z) > -.35 && this.preso < 1.5; } // ainda não chegou à beira (e não está preso em nada)
  /* na briga ele desce sozinho até a beira para usar o passaguá; o peixe espera dentro d'água */
  desce(j, dt) {
    const P = j.pescador.p, b = j.briga; if (!b || j.barco?.dentro || j.demo) return; const s = this.S(P.x, P.z), q = b.px.p; if (b.t < .1) this.preso = 0; if (s < -.6) return; if (this.falta(P)) for (let i = 0; i < 12 && this.altM(q.x, q.z) > -.4; i++) q.addScaledVector(this.rumoAgua(q.x, q.z), .1); if (b.D > 32) return; const u = this.rumoAgua(P.x, P.z), v = (s > 3 ? 2.6 : 1.5) * dt;
    for (const g of [0, .5, -.5, 1, -1]) { const c = Math.cos(g), k = Math.sin(g), x = P.x + (u.x * c - u.z * k) * v, z = P.z + (u.z * c + u.x * k) * v; if (!this.anda(P, x, z) || this.obst.some(([ox, oz, r]) => (x - ox) ** 2 + (z - oz) ** 2 < (r + .28) ** 2)) continue; P.x = x; P.z = z; j.pescador.vel = s > 3 ? 2.3 : 1.3; return; }
    this.preso += dt;
  }

  /* ---------- montagem ---------- */
  monta(o) {
    this.altM = o.alt; this.altF = o.alt; this.obst = o.obst; const r = sorteio(77); this.poePedras(o, r); this.ceu(o); this.agua(o); this.chao(o.mT); this.longe(o, r); this.cidade(o, r); this.mato(o, r); this.obstB.push(...o.obst);
  }
  ceu(o) {
    const W = 144, H = 48, d = new Uint16Array(W * H * 4), F = THREE.DataUtils.toHalfFloat, az = Object.keys(CEU_COR).map(Number).sort((a, b) => a - b), nA = CEU_ALT.length, cub = (t, a, b, c, d) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    const col = (k, e, c) => { const T = CEU_COR[az[(k + az.length * 4) % az.length]]; let i = 0; while (i < nA - 2 && e > CEU_ALT[i + 1]) i++; const t = (e - CEU_ALT[i]) / (CEU_ALT[i + 1] - CEU_ALT[i]), g = q => T[lim(q, 0, nA - 1) * 3 + c]; return e > 26 ? g(5) * mix(1, .78, suave(26, 45, e)) : e < 1 ? g(0) : cub(t, g(i - 1), g(i), g(i + 1), g(i + 2)); };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let a = (i + .5) / W * 360 - 180, k = az.length - 1; const e = j / (H - 1) * 46; for (let q = 0; q < az.length; q++) if (a >= az[q]) k = q; if (a < az[0]) a += 360; const a0 = az[k], a1 = k === az.length - 1 ? az[0] + 360 : az[k + 1], t = (a - a0) / (a1 - a0); for (let c = 0; c < 3; c++) d[(j * W + i) * 4 + c] = F(Math.max(.02, mix(col(k, e, c), col(k + 1, e, c), t * t * (3 - 2 * t) * .5 + t * .5))); d[(j * W + i) * 4 + 3] = F(1); }
    const lut = this.lut = o.g_(new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType)); lut.wrapS = THREE.RepeatWrapping; lut.magFilter = lut.minFilter = THREE.LinearFilter; lut.needsUpdate = true;
    const m = o.ceu.material; m.uniforms.S.value = this.solBaixo; m.uniforms.lut = { value: lut };
    m.fragmentShader = `varying vec3 d;uniform float uT;uniform vec3 S;uniform sampler2D nuv,lut;
      void main(){vec3 v=normalize(d);float e=asin(clamp(v.y,-1.,1.)),u=atan(v.x,-v.z)/6.28318+.5,m=max(dot(v,S),0.);
      vec3 col=texture2D(lut,vec2(u,clamp(e/.8029,0.,1.)*.979+.0104)).rgb;
      vec4 nu=texture2D(nuv,vec2(u+uT*.00005,sqrt(max(e,0.)/1.5708)));
      col=mix(col,col*1.12+vec3(.09,.07,.075),nu.b);col=mix(col,vec3(.42,.24,.25)+vec3(.5,.2,.05)*pow(m,20.),nu.a*.62);
      col+=vec3(1.,.40,.04)*(pow(m,14.)*.10+pow(m,110.)*.7);col=mix(col,col*vec3(1.04,.84,.5),pow(m,9.)*smoothstep(.3,.06,e)*.8);
      col=mix(col,mix(vec3(.95,.4,.15),vec3(2.7,.98,.1),nu.g)*(.75+.5*pow(m,60.)),nu.r);
      col+=vec3(1.,.6,.14)*pow(m,900.)*2.6+vec3(1.,.82,.5)*smoothstep(.99955,.99975,m)*9.;
      gl_FragColor=vec4(col,1.);}`;
    o.mN.fragmentShader = `varying vec2 u;${GLSL_RUIDO}
      float f3(vec3 p){return r3(p)*.5+r3(p*2.1+3.)*.27+r3(p*4.3+7.)*.15+r3(p*8.7)*.08;}
      void main(){float a=(u.x-.5)*360.,e=u.y*u.y*90.,s=a-44.6;
      float w=mix(3.5,16.5,smoothstep(2.6,10.,e)),bo=f3(vec3(a*.35,e*1.1,3.));
      float M=smoothstep(w,w*.55,abs(s)+(bo-.5)*9.)*smoothstep(12.2,10.6,e+(bo-.5)*2.6+abs(s)*.04)*smoothstep(1.8,3.6,e);
      float li=f3(vec3(a*.26+e*.3,e*2.5,9.)),fi=r3(vec3(a*.95,e*6.2,2.));float r=M*smoothstep(.3,.56,li*.72+fi*.28+.1*M);
      float p=length(vec2((s+11.5)/2.6,(e-15.2-(s+11.5)*-.06)/.42));r=max(r,smoothstep(1.2,.35,p+(li-.5)*.8)*.8);
      float g=clamp(smoothstep(.42,.72,li*.6+fi*.4)+smoothstep(6.,2.,abs(s))*smoothstep(7.,4.,e)*.6,0.,1.);
      float ci=f3(vec3(a*.045+e*.1,e*.2-a*.02,5.)),cf=f3(vec3(a*.16+e*.4,e*.55-a*.09,1.));float c=smoothstep(.46,.8,ci*.6+cf*.4)*smoothstep(3.,14.,e)*smoothstep(75.,40.,e)*(.45+.55*smoothstep(-70.,10.,a)*smoothstep(110.,60.,a));
      c=max(c,smoothstep(3.2,.4,abs(s+7.+(e-20.)*-.12+(cf-.5)*5.))*smoothstep(11.,20.,e)*smoothstep(46.,24.,e)*.7);
      float dk=smoothstep(.5,.68,f3(vec3(a*.055,e*1.5,12.))*.75+r3(vec3(a*.4,e*3.,4.))*.25)*smoothstep(1.6,3.,e)*smoothstep(8.5,4.5,e)*smoothstep(-48.,-12.,a)*smoothstep(78.,48.,a);
      gl_FragColor=vec4(r,g,c,dk);}`;
  }
  agua(o) { // horizonte na cor do céu daquele lado, rebentação na barra e o encrespado da corrente
    const m = o.mA, u = o.uA; u.S.value = this.solBaixo; u.sc.value = COR('#ffb060'); u.lut = { value: this.lut }; const troca = (a, b) => { if (!m.fragmentShader.includes(a)) console.warn('foz: trecho da água mudou', a); m.fragmentShader = m.fragmentShader.replace(a, b); };
    troca('void main(){', 'uniform sampler2D lut;vec3 ceuEm(vec3 d,float e){return texture2D(lut,vec2(atan(d.x,-d.z)/6.28318+.5,e)).rgb;}\nvoid main(){');
    troca('n*=(.16+k.w*1.8)', 'float cr=0.;{vec2 q=(p-vec2(10.,-10.))/vec2(8.,3.2);cr=exp(-dot(q,q));q=(p-vec2(-17.,6.))/vec2(10.,4.5);cr+=.6*exp(-dot(q,q));cr*=smoothstep(.42,.6,b.z);}n*=(1.+2.2*cr)*(.16+k.w*1.8)');
    troca('vec3 N=normalize(', 'n+=(texture2D(uN,pc*1.15+vec2(uT*.05,-uT*.04)).xy-.5)*.3*exp(-D*.03)+(texture2D(uN,pc*vec2(.3,.62)-vec2(uT*.03,0.)).xy-.5)*.24*exp(-D*.009);vec3 N=normalize(');
    troca('mix(ceuC,texture2D', 'mix(ceuEm(-V,.12+.5*V.y+n.y*.3),texture2D');
    troca('es=clamp(es,0.,1.);', `{float ab=smoothstep(-52.,-84.,p.y)*smoothstep(-150.,-100.,-D);float ph=s*.3-uT*.62+(a.z-.5)*5.+p.x*.05;es+=ab*smoothstep(.72,1.,sin(ph))*smoothstep(-62.,-24.,s)*smoothstep(.4,.6,nz)*.9;
      float bx=abs(p.y+102.+sin(p.x*.06)*7.);es+=smoothstep(7.,1.,bx)*smoothstep(-46.,-20.,p.x)*smoothstep(34.,12.,p.x)*smoothstep(.46,.62,nz)*.7;}es=clamp(es,0.,1.);`);
    troca('col=mix(col,ne,fg)', 'col=mix(col,ceuEm(-V,.0104)*mix(vec3(.62,.74,.92),vec3(.86,.84,.84),smoothstep(-.2,.75,dot(normalize(V.xz),-normalize(S.xz)))),fg)');
  }
  chao(m) { // grama aparada e areia: grão fino por cima do relevo
    const antes = m.onBeforeCompile; m.onBeforeCompile = s => { antes(s); s.fragmentShader = s.fragmentShader.replace('if(vW.y<.03)', `float g0=texture2D(uN,vW.xz*.037).z,g3=texture2D(uN,mat2(.83,.56,-.56,.83)*vW.xz*.93+g0*.6).z-.5,g4=texture2D(uN,mat2(.42,-.91,.91,.42)*vW.xz*3.7+g0*1.7).z-.5,ld=length(vViewPosition),gv=smoothstep(.0,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)*.98);
      diffuseColor.rgb*=1.+gv*(g3*.6*smoothstep(26.,9.,ld)+g4*1.15*smoothstep(11.,3.,ld))+(1.-gv)*(g3*.12+g4*.1);diffuseColor.rgb+=gv*max(g4,0.)*smoothstep(11.,3.,ld)*vec3(.07,.07,.025);if(vW.y<.03)`); }; m.customProgramCacheKey = () => 'foz';
  }
  /* morro e ilhas: faixa de relevo com a silhueta medida em graus */
  longe(o, r) {
    const mat = o.g_(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, side: THREE.DoubleSide }));
    const serra = (perfil, R, fundo, c0, c1, copa) => {
      const g0 = perfil[0][0], g1 = perfil[perfil.length - 1][0], nA = Math.max(10, Math.round((g1 - g0) * 5)), nR = 7, pos = [], cor = [], idx = [], a = COR(c0), b = COR(c1), topo = Math.max(...perfil.map(p => p[1]));
      const h = g => { let i = 0; while (i < perfil.length - 2 && g > perfil[i + 1][0]) i++; const [x, p] = perfil[i], [y, q] = perfil[i + 1], t = lim((g - x) / (y - x), 0, 1); return mix(p, q, t * t * (3 - 2 * t) * .6 + t * .4); };
      for (let j = 0; j <= nR; j++) for (let i = 0; i <= nA; i++) { const g = mix(g0, g1, i / nA), t = j / nR, q = R + fundo * t, H = Math.tan(h(g) * RAD) * q, p = noRumo(g, q), y = -2 + (H + 2) * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) + (ruido(i * .55, j * 1.3) - .35) * copa * Math.min(1, H / 8) * Math.min(1, t * 5); pos.push(p.x, y, p.z); const c = a.clone().lerp(b, lim(y / (Math.tan(topo * RAD) * R) + (hash(i + 7, j) - .5) * .35, 0, 1)); cor.push(c.r, c.g, c.b); if (i < nA && j < nR) { const w = nA + 1, k = j * w + i; idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } }
      const g = o.g_(new THREE.BufferGeometry()); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.computeVertexNormals(); o.cena.add(new THREE.Mesh(g, mat));
    };
    serra([[-4.4, 0], [-1, 1.05], [4.5, 2.05], [8, 1.6], [13.5, 3.4], [18.6, 4.05], [24, 3.7], [28.8, 2.15], [32, 1.05], [33.7, 1.5], [35.6, .65], [37.5, 0]], 620, 170, '#171d21', '#20282c', 5);
    serra([[-109.5, 0], [-107.5, 1.1], [-104.5, 2.55], [-101.5, 2.3], [-99, 1.3], [-97.3, 0]], 1230, 160, '#95a2b6', '#a3b0c4', 2); serra([[-55, 0], [-53, .55], [-51, 1], [-49, .75], [-46, .12], [-44.5, 0]], 1250, 120, '#98a4b6', '#a6b1c4', 2);
    serra([[-61.6, 0], [-60.6, .4], [-59.4, 0]], 1250, 60, '#6b7891', '#8590a8', 2); serra([[-58.6, 0], [-57.2, .42], [-55.6, 0]], 1250, 60, '#6b7891', '#8590a8', 2); serra([[-33.4, 0], [-32.4, .8], [-31.2, 1.1], [-30, .7], [-28.9, 0]], 1230, 80, '#6f7a8c', '#838da0', 3);
    const G = new Geo(), W = COR('#6f6a66'); for (let i = 0; i < 34; i++) { const g = 7 + r() * 25, p = noRumo(g, 612 + r() * 14, 1 + r() * 5), e = 1.4 + r() * 2; G.add(new THREE.BoxGeometry(e * 1.6, e, 4), M4(p.x, p.y, p.z, 0, -g * RAD), W.clone().multiplyScalar(.45 + r() * .5)); } o.cena.add(new THREE.Mesh(o.g_(G.fim()), mat)); // casinhas ao pé do morro
  }
  /* postes, rua, calçada, casas e o prédio branco */
  cidade(o, r) {
    const G = new Geo(), solto = (G, sombra = true) => { const m = new THREE.Mesh(o.g_(G.fim()), o.mV); m.castShadow = sombra; m.receiveShadow = true; o.cena.add(m); return m; }, br = COR('#eef0f0');
    { const P = new Geo(); P.add(new THREE.CylinderGeometry(.055, .1, 8, 8), M4(0, 3.9, 0), br); P.add(new THREE.CylinderGeometry(.17, .2, .5, 8), M4(0, .2, 0), br); for (const s of [-1, 1]) { P.add(...entre(V3(0, 6.9, 0), V3(s * 1.25, 7.02, 0), .03, .025, 5), br); P.add(...entre(V3(s * 1.2, 7.02, 0), V3(0, 7.9, 0), .014, .014, 4), br); P.add(...entre(V3(0, 6.1, 0), V3(s * .62, 6.95, 0), .025, .02, 5), br); for (const k of [.22, .42]) P.add(...entre(V3(s * k, 6.15 + k * 1.2, 0), V3(s * k, 6.95, 0), .013, .013, 3), br); P.add(new THREE.BoxGeometry(.46, .08, .2), M4(s * 1.3, 6.97, 0), COR('#cfd4d6')); }
      const l = [[-24, 24.2], [-43, 30.5], [-64, 37], [-86, 43], [-4, 27.5], [18, 26.5], [37, 29], [57, 33.6], [77, 38], [96, 41]].map(([x, z]) => { o.obst.push([x, z, .2]); return M4(x, o.alt(x, z), z, 0, Math.PI / 2 - Math.atan((this.rua(x + 1) - this.rua(x - 1)) / 2)); }); o.inst(P.fim(), l, null, true, 60); }
    const faixa = (d0, d1, c, y0, x0 = -112, x1 = 112) => { const p = [], N = V3(); for (let x = x0; x < x1; x += 2) { const q = (x, d) => { const k = (this.rua(x + 1) - this.rua(x - 1)) / 2, n = Math.hypot(1, k), X = x - d * k / n, Z = this.rua(x) + d / n; return V3(X, o.alt(X, Z) + y0, Z); }; const n = 4; for (let i = 0; i < n; i++) { const a = q(x, mix(d0, d1, i / n)), b = q(x + 2, mix(d0, d1, i / n)), c = q(x + 2, mix(d0, d1, (i + 1) / n)), e = q(x, mix(d0, d1, (i + 1) / n)); p.push(a, c, b, a, e, c); } } const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); G.add(g, null, v => c.clone().multiplyScalar(.9 + .2 * ruido(v.x * .7, v.z * .7)), { cima: .9 }); };
    faixa(-6.1, -3.9, COR('#a9a49c'), .13); faixa(-3.9, 3.6, COR('#55565a'), .07); faixa(3.6, 5.2, COR('#a09b94'), .13);
    const casa = (x, z, giro, w, d, h, parede, telha) => { const y = o.alt(x, z) - .15, M = M4(x, y, z, 0, giro), P = COR(parede), T = COR(telha), E = COR('#2c3338'), add = (g, m, c, q) => G.add(g, M.clone().multiply(m), c, q); add(new THREE.BoxGeometry(w, h, d), M4(0, h / 2, 0), P); const t = new THREE.ConeGeometry(1, 1.5, 4, 1); t.rotateY(Math.PI / 4); add(t, M4(0, h + .72, 0, 0, 0, 0, w * .78, 1, d * .78), T); for (let a = 0; a < Math.floor(h / 2.9); a++) for (let i = -1; i < 2; i++) add(new THREE.BoxGeometry(w * .17, 1.15, .1), M4(i * w * .3, 1.6 + a * 2.9, -d / 2), E); add(new THREE.BoxGeometry(w + 2.4, 1.3, .18), M4(0, .7, -d / 2 - 2.6), P.clone().lerp(COR('#ffffff'), .3)); };
    const pc = ['#d9cdb0', '#e4dfd4', '#c9b48a', '#d4c0ae', '#b9c4c4', '#e6d29a'], tc = ['#8f5a44', '#7a4f40', '#9c6a50', '#6f6a68']; for (let x = -118, i = 0; x < 104; x += 14 + r() * 4, i++) { const z = this.rua(x) + 12.5 + r() * 2, k = (this.rua(x + 1) - this.rua(x - 1)) / 2; casa(x, z, -Math.atan(k), 8 + r() * 3.5, 7 + r() * 2, r() < .3 ? 5.9 : 3.1, pc[i % 6], tc[Math.floor(r() * 4)]); }
    for (const [x, z, h] of [[113, 13, 3.1], [116, -2, 5.9], [114, -19, 3.1], [113, -36, 5.9], [109, -52, 3.1], [106, -72, 5.9], [104, -90, 3.1]]) casa(x, z, Math.PI / 2, 9 + r() * 3, 8, h, COR(pc[Math.floor(r() * 6)]).multiplyScalar(.34), '#33291f'); // do outro lado do rio
    { const x = 110, z = 30, y = o.alt(x, z) - .2, M = M4(x, y, z, 0, Math.PI / 2 + .12), v = COR('#3d4a54'), add = (g, m, c) => G.add(g, M.clone().multiply(m), c); add(new THREE.BoxGeometry(13.4, 10.4, 8.4), M4(0, 5.2, 0), COR('#dfe1e2')); for (let a = 0; a < 3; a++) { add(new THREE.BoxGeometry(12.6, 2.1, .3), M4(0, 2 + a * 3.4, -4.25), v); add(new THREE.BoxGeometry(14, .3, 1.7), M4(0, .7 + a * 3.4, -4.9), br); for (let i = -3; i < 4; i++) add(new THREE.BoxGeometry(.24, 2.2, .4), M4(i * 2.05, 2 + a * 3.4, -4.3), br); add(new THREE.BoxGeometry(.3, 2, 7), M4(-6.75, 2 + a * 3.4, 0), v); } add(new THREE.BoxGeometry(14, .5, 9), M4(0, 10.6, 0), br); add(new THREE.BoxGeometry(4.4, 2.5, 4), M4(-1, 12, 0), COR('#5b6064')); add(new THREE.BoxGeometry(3.4, .5, 3), M4(-1, 13.4, 0), COR('#42464a')); }
    this.povo(o);
    solto(G);
  }
  /* gente na praia: casal passeando, corrida, quem olha o mar, conversa e um passeio com o caramelo */
  povo(o) {
    const q = { cena: o.cena, alt: o.alt, obst: o.obst, g_: o.g_, piso: (x, z) => this.piso(x, z) }, perto = [[-9, -13.5], [-19, -10.5], [-31, -8.5], [-43, -14.5], [-57, -20]], longe = [[10, -56], [15.5, -41], [24, -27], [25.5, -13], [34, -5]];
    const f = new Figurantes(q, [
      { modo: 'anda', rota: perto, vai_e_volta: true, gente: 'loira' }, { modo: 'anda', rota: perto, com: 0, gente: 'surfista' },
      { modo: 'anda', rota: longe, vai_e_volta: true, gente: 'senhor' }, { modo: 'parado', x: 29, z: -13, rumo: Math.PI * .97, gente: 'ruiva' },
      { modo: 'conversa', x: -25, z: -15.5, rumo: 1.2, gente: 'amiga' }, { modo: 'conversa', x: -23.55, z: -14.95, rumo: -1.95, gente: 'rapaz' }, { modo: 'crianca', x: -28, z: -17, r: 3, gente: 'menina' },
    ]); this.gente = [f, new Bichos(q, [{ tipo: 'cachorro', n: 1, area: [-150, -130, 100, 40], op: { dono: f.l[2] } }])];
  }
  /* palmeiras, árvores da rua e da outra margem, restinga */
  mato(o, r) {
    const planta = (geos, l, sombra = true, bloco = 60) => { const L = geos.map(() => []), C = geos.map(() => []); l.forEach(([x, z, e, ey = e, c = 1], i) => { const k = i % geos.length; L[k].push(M4(x, o.alt(x, z) - .08, z, 0, r() * TAU, 0, e, ey, e)); const b = (.8 + r() * .3) * c; C[k].push(new THREE.Color(b, b, b * .95)); }); geos.forEach((g, k) => L[k].length && o.inst(g, L[k], C[k], sombra, bloco)); };
    const tronco = (x, z, r, copa) => { o.obst.push([x, z, r]); if (copa) o.arvores.push([x, z, copa * .6]); o.tapa.push([x, z, copa || .8, 6]); };
    const palmas = [[-37.6, 28.5, .62], [-33.5, 31.5, .55], [-46.5, 34.5, .7], [-55, 36, .6], [-71, 41, .7], [-13, 29.5, .62], [28, 29.8, .6], [47, 33.5, .7], [66, 37.5, .62], [90, 33.5, .75], [102, 22, .7]]; palmas.forEach(([x, z]) => tronco(x, z, .25, 0)); for (let i = 0; i < 7; i++) { const e = .75 + r() * .4; palmas.push([104 + r() * 22, 6 - i * 17 - r() * 6, e, e, .32]); }
    const ruaA = []; for (let x = -112; x < 100; x += 9 + r() * 7) ruaA.push([x, this.rua(x) + (r() < .5 ? 7.4 : 20 + r() * 5), .75 + r() * .45]); ruaA.push([-50, 38, .8], [42, 34, .95], [84, 40, .8], [-8, 30.5, .72]); [ruaA, palmas].forEach(l => l.forEach(q => { q[3] ??= q[2]; q[4] ??= .6; })); ruaA.slice(-4).forEach(([x, z]) => tronco(x, z, .4, 0)); planta([FLORA.arvore(r, '#4c6f34', { R: 2.1, ach: .5, h: 5.6 }), FLORA.arvore(r, '#58793a', { R: 1.8, ach: .6 })], ruaA); planta([FLORA.coqueiro(r), FLORA.coqueiro(r)], palmas);
    const fundo = [], sebe = []; for (let i = 0; i < 1500 && fundo.length < 120; i++) { const x = 92 + r() * 55, z = 14 - r() * 160, b = this.margem(x, z); if (b < 6 || b > 40 || fundo.some(q => Math.hypot(q[0] - x, q[1] - z) < 4)) continue; fundo.push([x, z, .7 + r() * .55, .55 + r() * .5, .2]); } for (let x = -120; x < 110; x += 7) { fundo.push([x + r() * 4, this.rua(x) + 27 + r() * 9, .9 + r() * .5]); }
    planta([FLORA.bosque(r, '#3f5f34'), FLORA.bosque(r, '#4c6a38')], fundo, false, 80); for (let i = 0; i < 2500 && sebe.length < 110; i++) { const x = 88 + r() * 25, z = 24 - r() * 140, b = this.margem(x, z); if (b > 3.4 && b < 8) sebe.push([x, z, .9 + r() * .7, .8 + r() * .5, .28]); } for (const [x, z, n, ab] of [[-40, 32, 7, 4], [-52, 35, 6, 4], [-62, 38, 6, 5]]) for (let i = 0; i < n; i++) sebe.push([x + (r() - .5) * ab, z + (r() - .5) * 2, .6 + r() * .4]);
    planta([FLORA.moita(r, '#3f6a34')], sebe, false); const rest = [], cap = []; for (const [x, z, a, b, n] of [[-62, -58, 13, 6, 40], [-86, -52, 15, 7, 38], [-46, -52, 7, 4, 18], [-110, -60, 14, 9, 30], [50, -78, 8, 18, 24]]) for (let i = 0; i < n; i++) { const g = r() * TAU, q = Math.sqrt(r()), X = x + Math.cos(g) * q * a, Z = z + Math.sin(g) * q * b; if (this.areia(X, Z) < 6) continue; rest.push([X, Z, .8 + r() * .8, .28 + r() * .3]); if (i % 2) cap.push([X + r(), Z + r(), 1.2 + r(), .6 + r() * .4]); }
    planta([FLORA.moita(r, '#6c8a48')], rest, false); planta([FLORA.capimalto(r, '#8a9a58')], cap, false); planta([FLORA.capimalto(r, '#7d5a48')], [[-5.6, 9.2, .8, .4], [-5.2, 9.7, .7, .35], [-6, 9.8, .7, .3], [-36, -20, 1.4, .6], [-35, -20.6, 1.2, .5], [-30, -24, 1.2, .5]], false); planta([FLORA.capimalto(r, '#8f9a4e')], Array.from({ length: 70 }, () => [-9 + r() * 24, 5 + r() * 14]).filter(([x, z]) => { const b = this.margem(x, z); return b > 1.7 && b < 3.4; }).map(([x, z]) => [x, z, .42 + r() * .22, .2 + r() * .18]), false);
  }
  /* garças na beira da areia */
  garca(i) { const l = [[-30, -2], [-9, -9.4], [35, -5], [16, -32], [-68, -7]][i % 5]; for (let k = 0; k < 30 && this.S(...l) > -.5; k++) { const u = this.rumoAgua(...l); l[0] += u.x * .3; l[1] += u.z * .3; } return l; }
}
