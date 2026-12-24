/* Bichos do rancho. Cada ser é UMA malha com ossos (uma chamada de desenho), lisa nas juntas, com cor por vértice.
   Massa monta a malha; Ser guarda pose, passada e ossos (figurantes.js usa os dois); Bichos cuida do comportamento.
   Local: +z é a frente, +x é o lado esquerdo do bicho, y = 0 é o chão. Medidas em metros. */

/* ---------- malha: tubos que se fundem uns nos outros ---------- */
class Massa {
  /* ossos: [nome, pai, x, y, z]. longe: versão econômica, para quem está a distância */
  constructor(ossos, longe) { this.ossos = ossos; this.nb = ossos.length; this.ix = {}; ossos.forEach((o, i) => { this.ix[o[0]] = i; }); this.longe = longe; this.T = []; this.F = []; }
  w(s) { const a = new Float32Array(this.nb), l = s.split('+'); l.forEach(n => { if (!(n in this.ix)) throw new Error('osso ' + n); a[this.ix[n]] += 1 / l.length; }); return a; }
  /* p: pontos [x, y, z, meia largura, meia altura, osso]. A largura é medida ao longo de o.ref (x por padrão).
     o: n lados, sub divisões, k raio da fusão, solto (não funde), cap [início, fim], cor(p, n, a, t, v), forma(a, t), perto (some de longe) */
  tubo(p, o = {}) {
    if (this.longe && o.perto) return this; const sub = this.longe ? 1 : o.sub ?? 2, n = this.longe ? Math.max(o.nl || 4, Math.round((o.n || 8) * .55)) : o.n || 8, R = []; let os = null;
    const q = p.map(l => { if (l[5]) os = this.w(l[5]); return [l[0], l[1], l[2], l[3], l[4] ?? l[3], os]; }), N = q.length, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < N; i++) for (let k = 0; k < (i < N - 1 ? sub : 1); k++) {
      const t = k / sub, A = q[Math.max(0, i - 1)], B = q[i], C = q[Math.min(N - 1, i + 1)], D = q[Math.min(N - 1, i + 2)], v = [0, 1, 2, 3, 4].map(j => k ? o.reto ? mix(B[j], C[j], t) : cr(A[j], B[j], C[j], D[j], t) : B[j]);
      R.push({ c: V3(v[0], v[1], v[2]), rx: Math.max(.0008, v[3]), ry: Math.max(.0008, v[4]), t: i + t, w: k ? B[5].map((x, j) => mix(x, C[5][j], t)) : B[5] });
    }
    const ref = o.ref || V3(1, 0, 0); R.forEach((r, i) => { r.T = R[Math.min(R.length - 1, i + 1)].c.clone().sub(R[Math.max(0, i - 1)].c).normalize(); r.S = ref.clone().addScaledVector(r.T, -ref.dot(r.T)).normalize(); r.U = r.T.clone().cross(r.S); });
    const [c0, c1] = o.cap || [1, 1], L = [], polo = [], ponta = (r, s, k) => { const h = Math.min(r.rx, r.ry) * k; if (!this.longe && k > .3) { const a = { ...r, c: r.c.clone().addScaledVector(r.T, s * h * .62), rx: r.rx * .76, ry: r.ry * .76 }; s < 0 ? L.unshift(a) : L.push(a); } polo[s < 0 ? 0 : 1] = r.c.clone().addScaledVector(r.T, s * h); };
    L.push(...R); ponta(R[0], -1, c0); ponta(R[R.length - 1], 1, c1);
    const P = [], I = [], inf = []; L.forEach((r, j) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, f = o.forma ? o.forma(a, r.t) : 1; P.push(r.c.clone().addScaledVector(r.S, Math.sin(a) * r.rx * f).addScaledVector(r.U, Math.cos(a) * r.ry * f)); inf.push([a, r.t, r.w]); if (j) { const b = (j - 1) * n, c = j * n, e = (i + 1) % n; I.push(b + i, c + i, b + e, b + e, c + i, c + e); } } });
    const u = P.length; P.push(polo[0], polo[1]); inf.push([0, 0, R[0].w], [0, N - 1, R[R.length - 1].w]); for (let i = 0; i < n; i++) { const e = (i + 1) % n, b = (L.length - 1) * n; I.push(u, i, e, u + 1, b + e, b + i); }
    const x = o.solto ? null : new THREE.Box3().setFromPoints(P); this.T.push({ P, I, inf, R, o, x, k: o.k ?? .05 }); return this;
  }
  /* peça pronta (olho, bico) presa a um osso só */
  peca(g, m, osso, cor, perto) { if (!(perto && this.longe)) this.F.push([g.index ? g : g, m, this.w(osso), cor]); return this; }
  /* distância de p até o tubo B, com a direção e os ossos do ponto mais próximo */
  static ate(B, p, s) {
    let d = 1e9; const R = B.R; for (let i = 0; i < R.length - 1; i++) {
      const a = R[i], b = R[i + 1], ax = a.c.x, ay = a.c.y, az = a.c.z, ux = b.c.x - ax, uy = b.c.y - ay, uz = b.c.z - az, t = Math.max(0, Math.min(1, ((p.x - ax) * ux + (p.y - ay) * uy + (p.z - az) * uz) / (ux * ux + uy * uy + uz * uz || 1))), rx = a.rx + (b.rx - a.rx) * t, ry = a.ry + (b.ry - a.ry) * t;
      const wx = p.x - ax - ux * t, wy = p.y - ay - uy * t, wz = p.z - az - uz * t, S = a.S, e = wx * S.x + wy * S.y + wz * S.z, q = ry / rx, qx = wx - S.x * e, qy = wy - S.y * e, qz = wz - S.z * e, l = Math.sqrt(e * e * q * q + qx * qx + qy * qy + qz * qz), v = (l - ry) * Math.min(1, 1 / q);
      if (v < d) { d = v; const g = e * q * q; s.gx = qx + S.x * g; s.gy = qy + S.y * g; s.gz = qz + S.z * g; s.i = i; s.t = t; }
    } const l = Math.hypot(s.gx, s.gy, s.gz) || 1; s.gx /= l; s.gy /= l; s.gz /= l; return d;
  }
  /* funde os tubos, tira normais e ossos. Devolve a forma; a cor entra em pinta() */
  fim() {
    const pos = [], nor = [], si = [], sw = [], idx = [], quem = [], s = {}, nb = this.nb, p = V3(), n = V3(), a = V3(), b = V3(), W = new Float32Array(nb);
    const solda = w => { let k = [...w.keys()].filter(i => w[i] > .004).sort((x, y) => w[y] - w[x]).slice(0, 4), t = k.reduce((z, i) => z + w[i], 0); for (let i = 0; i < 4; i++) { si.push(k[i] ?? 0); sw.push(i < k.length ? w[k[i]] / t : 0); } };
    for (const T of this.T) {
      const b0 = pos.length / 3, N = T.P.map(() => V3()); for (let i = 0; i < T.I.length; i += 3) { const [x, y, z] = [T.I[i], T.I[i + 1], T.I[i + 2]]; a.copy(T.P[y]).sub(T.P[x]).cross(b.copy(T.P[z]).sub(T.P[x])); N[x].add(a); N[y].add(a); N[z].add(a); }
      const viz = T.o.solto ? [] : this.T.filter(B => B !== T && !B.o.solto && B.x.clone().expandByScalar(.1).intersectsBox(T.x));
      T.P.forEach((q, i) => {
        n.copy(N[i]).normalize(); p.copy(q); const [an, t, w0] = T.inf[i]; W.set(w0); let e = 0; const perto = viz.filter(B => { const d = B.x.distanceToPoint(q); return d < Math.min(T.k, B.k) * 1.2 && (B.d0 = Massa.ate(B, q, s)) < Math.min(T.k, B.k) * 1.1; });
        if (perto.length && !perto.some(B => B.d0 < -.3 * Math.min(T.k, B.k))) {
          for (let v = 0; v < 5; v++) { p.copy(q).addScaledVector(n, e); let f = e; for (const B of perto) { const k = Math.min(T.k, B.k), d = Massa.ate(B, p, s), h = Math.max(k - Math.abs(f - d), 0) / k; f = Math.min(f, d) - h * h * k * .25; } e = Math.min(e - f * .85, T.k * .7); }
          p.copy(q).addScaledVector(n, e); let f = e; a.copy(n); for (const B of perto) { const k = Math.min(T.k, B.k), d = Massa.ate(B, p, s), h = Math.max(k - Math.abs(f - d), 0) / k, z = f < d ? 1 - h * .5 : h * .5, r0 = B.R[s.i].w, r1 = B.R[s.i + 1].w; a.multiplyScalar(z).add(b.set(s.gx, s.gy, s.gz).multiplyScalar(1 - z)); for (let j = 0; j < nb; j++) W[j] = W[j] * z + (r0[j] + (r1[j] - r0[j]) * s.t) * (1 - z); f = Math.min(f, d) - h * h * k * .25; } n.copy(a).normalize();
        }
        pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); solda(W); quem.push([T.o.cor, an, t, T.o.id]);
      }); for (const i of T.I) idx.push(b0 + i);
    }
    for (const [g, m, w, cor] of this.F) { const b0 = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); solda(w); quem.push([cor, 0, 0]); } if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(b0 + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(b0 + i); }
    const F = (v, k) => new THREE.Float32BufferAttribute(v, k); return { p: F(pos, 3), n: F(nor, 3), i: new THREE.BufferAttribute(new Uint16Array(idx), 1), si: new THREE.Uint16BufferAttribute(si, 4), sw: F(sw, 4), quem, tri: idx.length / 3 };
  }
  /* cor: uma cor (de fundo), ou [detalhe, fundo, m]: vale o detalhe onde m > 0 e o fundo onde m < 0, com divisa nítida dentro do triângulo.
     m = 3: olho, com brilho (4 em diante: pupila) */
  static pinta(f, v) {
    const g = new THREE.BufferGeometry(), c1 = [], c2 = [], mk = [], p = V3(), n = V3(); f.quem.forEach(([cor, a, t, id], i) => { p.fromBufferAttribute(f.p, i); n.fromBufferAttribute(f.n, i); let c = typeof cor === 'function' ? cor(p, n, a, t, v, id) : cor; if (c.isColor) c = [c, c, -1]; const k = 1 - .2 * suave(.1, -.9, n.y); c1.push(c[0].r * k, c[0].g * k, c[0].b * k); c2.push(c[1].r * k, c[1].g * k, c[1].b * k); mk.push(c[2]); });
    const F = (v, k) => new THREE.Float32BufferAttribute(v, k); g.setIndex(f.i); g.setAttribute('position', f.p); g.setAttribute('normal', f.n); g.setAttribute('skinIndex', f.si); g.setAttribute('skinWeight', f.sw); g.setAttribute('color', F(c1, 3)); g.setAttribute('cor2', F(c2, 3)); g.setAttribute('mk', F(mk, 1)); g.userData.tri = f.tri; return g;
  }
  /* material de pelo ou de pano: divisa das duas cores, grão, luz de contorno e brilho do olho */
  static material(g_, pelo) {
    const c = document.createElement('canvas'), N = c.width = c.height = 64, x = c.getContext('2d'), d = x.createImageData(N, N), r = sorteio(5), a = Array.from({ length: N * N }, r); for (let i = 0; i < N * N; i++) { const y = i / N | 0, q = i % N, m = k => a[y * N + (q + k + N) % N]; d.data.set([255 * (pelo ? (m(0) + m(1) + m(2) + m(3)) / 4 * 1.7 - .35 : a[i]), 255 * a[(i * 7 + 3) % (N * N)], 0, 255], i * 4); } x.putImageData(d, 0, 0);
    const t = g_(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = g_(new THREE.MeshLambertMaterial({ vertexColors: true })), f = pelo ? [5, 11, .17, .09] : [14, 14, .07, .02];
    m.onBeforeCompile = s => {
      s.uniforms.uG = { value: t }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cor2;attribute float mk;varying vec3 vC2;varying float vMk;varying vec3 vO;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC2=cor2;vMk=mk;vO=position;vNo=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC2;varying float vMk;varying vec3 vO;varying vec3 vNo;uniform sampler2D uG;')
        .replace('#include <color_fragment>', `vec3 an=abs(vNo);vec2 qg=an.x>max(an.y,an.z)?vO.zy:an.y>an.z?vO.zx:vO.yx;float gr=texture2D(uG,qg*vec2(${f[0].toFixed(1)},${f[1].toFixed(1)})).r-.5;float mm=vMk>2.?vMk-4.:vMk+gr*${f[3]};float lm=max(fwidth(vMk),.004);
        diffuseColor.rgb*=mix(vC2,vColor,smoothstep(-lm,lm,mm));if(vMk<2.)diffuseColor.rgb*=1.+gr*${f[2] * 2};`)
        .replace('#include <opaque_fragment>', `vec3 nv=normalize(normal);float bo=1.-saturate(dot(nv,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*bo*bo*bo*.45;if(vMk>2.)outgoingLight+=vec3(1.4)*smoothstep(${pelo ? '.93,.97' : '.972,.985'},dot(nv,normalize(vec3(-.25,.5,.75))));
        #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'ser' + pelo; return m;
  }
}
/* forma pronta de um tipo, nas duas distâncias, e as cores de cada variação. Fica guardada entre um mapa e outro */
class Modelo {
  constructor(c) { // c: { ossos, faz(M), pernas: [[osso1, osso2, osso3 | null, quadril, junta, pé, defasagem]] }
    Object.assign(this, c); this.ix = {}; c.ossos.forEach((o, i) => { this.ix[o[0]] = i; }); this.nb = c.ossos.length; this.pai = c.ossos.map(o => o[1] === null ? -1 : this.ix[o[1]]); this.piv = new Float32Array(c.ossos.flatMap(o => o.slice(2))); this.f = []; this.g = [new Map(), new Map()];
    this.pe = c.pernas.map(([a, b, d, h, j, f, off]) => { const L1 = Math.hypot(j[1] - h[1], j[2] - h[2]), L2 = Math.hypot(f[1] - j[1], f[2] - j[2]), ang = (p, q) => Math.atan2(q[2] - p[2], p[1] - q[1]); return { a: this.ix[a], b: this.ix[b], c: d ? this.ix[d] : -1, h, j, f, off, L1, L2, t1: ang(h, j), t2: ang(j, f), s: Math.sign(ang(h, j) - ang(h, f)) || 1 }; });
  }
  geo(longe, v) { const m = this.g[+longe]; if (!m.has(v)) { if (!this.f[+longe]) { const M = new Massa(this.ossos, longe); this.faz(M); this.f[+longe] = M.fim(); } m.set(v, Massa.pinta(this.f[+longe], v)); } return m.get(v); }
}

/* ---------- um ser: malha, ossos e pernas que pisam de verdade ---------- */
class Ser {
  constructor(o, mod, v, mat, esc = 1) {
    this.o = o; this.mod = mod; this.v = v; this.e = esc; const nb = mod.nb; this.M = new Float32Array(nb * 16); for (let i = 0; i < nb; i++) this.M[i * 16] = this.M[i * 16 + 5] = this.M[i * 16 + 10] = this.M[i * 16 + 15] = 1;
    this.rot = new Float32Array(nb * 3); this.tr = new Float32Array(nb * 3); this.es = new Float32Array(nb * 3).fill(1); this.tex = o.g_(new THREE.DataTexture(this.M, 4, nb, THREE.RGBAFormat, THREE.FloatType)); this.tex.needsUpdate = true;
    const m = this.m = new THREE.SkinnedMesh(o.g_(mod.geo(false, v)), mat); o.g_(mod.geo(true, v)); m.skeleton = { boneTexture: this.tex, update() { } }; m.bindMode = 'detached'; m.boundingSphere = new THREE.Sphere(V3(0, mod.alto * .5, 0), mod.alto * 1.15); m.scale.setScalar(esc); m.castShadow = true; m.receiveShadow = true; m.rotation.order = 'YXZ'; m.onBeforeRender = () => { this.visto = Ser.q; }; this.visto = -99; o.cena.add(m);
    this.p = V3(); this.yaw = 0; this.vel = 0; this.giro = 0; this.fase = Math.random(); this.t = Math.random() * 50; this.ac = 0; this.d = 0; this.pes = mod.pe.map(() => ({ x: 0, z: 0, ax: 0, az: 0, bx: 0, bz: 0, ar: 0, u: 0, novo: 1 })); this.lod = false; this.pisca = Math.random() * 4;
  }
  chao(x, z) { return this.o.piso ? this.o.piso(x, z) : this.o.alt(x, z); }
  poe(x, z, yaw) { this.p.set(x, this.chao(x, z), z); this.yaw = yaw; this.pes.forEach(f => { f.novo = 1; }); this.aplica(); }
  r(osso, x, y = 0, z = 0) { const i = this.mod.ix[osso] * 3; this.rot[i] += x; this.rot[i + 1] += y; this.rot[i + 2] += z; }
  mv(osso, x, y, z) { const i = this.mod.ix[osso] * 3; this.tr[i] += x; this.tr[i + 1] += y; this.tr[i + 2] += z; }
  tam(osso, x, y = x, z = x) { const i = this.mod.ix[osso] * 3; this.es[i] = x; this.es[i + 1] = y; this.es[i + 2] = z; }
  /* distância: escolhe malha, sombra e camada; devolve se vale animar neste quadro */
  olho(P) {
    const d = this.d = P ? Math.hypot(P.x - this.p.x, P.z - this.p.z) : 0, m = this.m, k = this.mod.lod || 14; if (d > k * (this.lod ? .9 : 1.05) !== this.lod) { this.lod = !this.lod; m.geometry = this.mod.geo(this.lod, this.v); }
    m.castShadow = d < 34 && d < k * 2.6; const c = d < 26 && !(this.mod.alto < .3 && d > 9) ? 0 : SEM_REFLEXO; if (c !== this.cam) { this.cam = c; m.layers.set(c); } return d < 70 && Ser.q - this.visto < 4;
  }
  /* passos: cada pé fica plantado no mundo e só sai do lugar quando chega a vez dele. an: { passo (m por ciclo), ar (fração no ar), alto, off } */
  pisa(dt, an, incl = 0) {
    const v = this.vel, E = this.e, s = Math.sin(this.yaw), c = Math.cos(this.yaw), anda = v > .04 * E, M = this.mod, tol = M.tol; let erro = false, ar = false;
    this.pes.forEach((f, i) => { const h = M.pe[i].f, hx = this.p.x + (h[0] * c + h[2] * s) * E, hz = this.p.z + (h[2] * c - h[0] * s) * E, q = Math.hypot(f.x - hx, f.z - hz); if (f.novo || q > M.alto * E * 1.5) { f.x = f.bx = hx; f.z = f.bz = hz; f.novo = f.ar = 0; } f.hx = hx; f.hz = hz; if (q > tol * E) erro = true; if (f.ar) ar = true; });
    const rit = anda ? v / (an.passo * E) : 1.25 / Math.sqrt(M.alto * E), vai = anda || erro || ar; if (vai) this.fase = (this.fase + dt * rit) % 1;
    this.pes.forEach((f, i) => {
      const q = M.pe[i], fi = (this.fase + (an.off ? an.off[i] : q.off)) % 1, w = an.ar; if (!f.ar && vai && fi < w * .5 && (anda || Math.hypot(f.x - f.hx, f.z - f.hz) > tol * E * .4)) { f.ar = 1; f.ax = f.x; f.az = f.z; }
      if (f.ar) { const u = f.u = fi < w ? fi / w : 1, k = anda ? ((1 - u) * w + (1 - w) * .5) / rit * v : 0; f.bx = f.hx + s * k; f.bz = f.hz + c * k; const g = u * u * (3 - 2 * u); f.x = mix(f.ax, f.bx, g); f.z = mix(f.az, f.bz, g); if (u >= 1) f.ar = f.u = 0; }
      const dx = (f.x - this.p.x) / E, dz = (f.z - this.p.z) / E, lx = dx * c - dz * s, lz = dx * s + dz * c, sobe = f.ar ? Math.sin(Math.PI * f.u) * an.alto * (anda ? Math.min(1, .5 + v / E) : .6) : 0; f.lz = lz; f.sobe = sobe;
      this.perna(q, lx, q.f[1] + sobe + incl * lz, lz, f, an);
    }); return vai;
  }
  /* dobra a perna (dois ossos) até o pé chegar em (x, y, z) local */
  perna(q, x, y, z, f, an) {
    const R = this.rot, T = this.tr, r = this.mod.ix.raiz * 3, hx = q.h[0] + T[r], hy = q.h[1] + T[r + 1], hz = q.h[2] + T[r + 2], pt = an?.pe ? an.pe(f, this) : 0; if (pt) y += Math.max(0, pt) * (this.mod.calca || 0);
    const dz = z - hz, dy = hy - y, dx = x - hx - (q.f[0] - q.h[0]), D = lim(Math.hypot(dz, dy), Math.abs(q.L1 - q.L2) * 1.05 + .001, (q.L1 + q.L2) * .9995), a = Math.acos(lim((q.L1 * q.L1 + D * D - q.L2 * q.L2) / (2 * q.L1 * D), -1, 1)), t1 = Math.atan2(dz, dy) + q.s * a, jz = Math.sin(t1) * q.L1, jy = Math.cos(t1) * q.L1, dir = Math.atan2(dz, dy), t2 = Math.atan2(Math.sin(dir) * D - jz, Math.cos(dir) * D - jy), i = q.a * 3, j = q.b * 3;
    R[i] = -(t1 - q.t1); R[i + 2] = Math.atan2(dx, Math.max(.05, dy)); R[j] = -(t2 - q.t2) - R[i]; if (q.c >= 0) R[q.c * 3] = -R[i] - R[j] + pt;
  }
  zera() { this.rot.fill(0); this.tr.fill(0); }
  /* pose -> matriz de cada osso (x' = R·S·(x - pivô) + pivô + desvio, encadeada pelo pai) */
  arma() {
    const { rot: r, tr: t, es: e, M } = this, { pai, piv, nb } = this.mod; for (let i = 0; i < nb; i++) {
      const k = i * 3, o = i * 16, q = pai[i] * 16, x = r[k], y = r[k + 1], z = r[k + 2], px = piv[k], py = piv[k + 1], pz = piv[k + 2], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), ex = e[k], ey = e[k + 1], ez = e[k + 2];
      const a0 = (cy * cz + sy * sx * sz) * ex, a1 = cx * sz * ex, a2 = (cy * sx * sz - sy * cz) * ex, b0 = (sy * sx * cz - cy * sz) * ey, b1 = cx * cz * ey, b2 = (sy * sz + cy * sx * cz) * ey, c0 = sy * cx * ez, c1 = -sx * ez, c2 = cy * cx * ez;
      const d0 = px + t[k] - a0 * px - b0 * py - c0 * pz, d1 = py + t[k + 1] - a1 * px - b1 * py - c1 * pz, d2 = pz + t[k + 2] - a2 * px - b2 * py - c2 * pz;
      if (q < 0) { M[o] = a0; M[o + 1] = a1; M[o + 2] = a2; M[o + 4] = b0; M[o + 5] = b1; M[o + 6] = b2; M[o + 8] = c0; M[o + 9] = c1; M[o + 10] = c2; M[o + 12] = d0; M[o + 13] = d1; M[o + 14] = d2; continue; }
      const A = M[q], B = M[q + 1], C = M[q + 2], D = M[q + 4], E = M[q + 5], F = M[q + 6], G = M[q + 8], H = M[q + 9], I = M[q + 10];
      M[o] = A * a0 + D * a1 + G * a2; M[o + 1] = B * a0 + E * a1 + H * a2; M[o + 2] = C * a0 + F * a1 + I * a2; M[o + 4] = A * b0 + D * b1 + G * b2; M[o + 5] = B * b0 + E * b1 + H * b2; M[o + 6] = C * b0 + F * b1 + I * b2;
      M[o + 8] = A * c0 + D * c1 + G * c2; M[o + 9] = B * c0 + E * c1 + H * c2; M[o + 10] = C * c0 + F * c1 + I * c2; M[o + 12] = A * d0 + D * d1 + G * d2 + M[q + 12]; M[o + 13] = B * d0 + E * d1 + H * d2 + M[q + 13]; M[o + 14] = C * d0 + F * d1 + I * d2 + M[q + 14];
    } this.tex.needsUpdate = true;
  }
  /* onde foi parar um ponto da forma de repouso, na pose atual (local) */
  onde(osso, x, y, z) { const M = this.M, o = this.mod.ix[osso] * 16; return V3(M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12], M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13], M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); }
  aplica() { this.m.position.copy(this.p); this.m.rotation.y = this.yaw; }
  remove() { this.o.cena.remove(this.m); this.tex.dispose(); }
}
Ser.q = 0; // quadro atual

/* obstáculos em casas de 4 m, para achar só os que estão perto */
class Casas {
  constructor(obst) { this.obst = obst; this.n = -1; }
  em(x, z) {
    if (this.n !== this.obst.length) { this.n = this.obst.length; this.m = new Map(); for (const b of this.obst) if (!b.bicho) for (let i = Math.floor((b[0] - b[2] - 1.2) / 4); i <= Math.floor((b[0] + b[2] + 1.2) / 4); i++) for (let j = Math.floor((b[1] - b[2] - 1.2) / 4); j <= Math.floor((b[1] + b[2] + 1.2) / 4); j++) { const k = i * 512 + j; (this.m.get(k) || this.m.set(k, []).get(k)).push(b); } }
    return this.m.get(Math.floor(x / 4) * 512 + Math.floor(z / 4)) || [];
  }
  /* cabe um corpo de raio r em (x, z)? Quem já está dentro de um obstáculo pode sair */
  livre(x, z, r, x0 = 1e9, z0 = 1e9) { for (const [a, b, q] of this.em(x, z)) { const d = (x - a) ** 2 + (z - b) ** 2; if (d < (q + r) ** 2 && d < (x0 - a) ** 2 + (z0 - b) ** 2) return false; } return true; }
}

/* ---------- modelos ---------- */
const sino = (x, s) => Math.exp(-(x * x) / (s * s));
const fazBichos = (() => {
const cz = (a, b, t) => a.clone().lerp(b, t), malhado = (p, f, s, o = 3) => fbm(p.x * f + s * 7.3 + 40, (p.y + p.z * .35) * f + s * 3.1 + 20, o) * .5 + fbm(p.z * f + s * 5.7 + 60, (p.y + p.x) * f * .8 + s + 9, o) * .5 - .5;
/* tufo de pelos, crina, pena: tubo achatado solto. l: pontos completos */
const fita = (M, l, cor, o = {}) => M.tubo(l, { solto: 1, n: 6, sub: 1, cap: [.2, .6], cor, ...o });
/* quadrúpede. c.corpo: [z, y, meia largura, meia altura]; pesc, cab, queixo, pernas: [y, z, largura, altura] */
const quad = c => {
  const pv = c.piv, F = c.frente, T = c.tras, ossos = [['raiz', null, 0, pv.tronco[0], pv.tronco[1]], ['tronco', 'raiz', 0, pv.tronco[0], pv.tronco[1]], ['pesc', 'tronco', 0, ...pv.pesc], ['pesc2', 'pesc', 0, ...pv.pesc2], ['cabeca', 'pesc2', 0, ...pv.cabeca], ['boca', 'cabeca', 0, ...pv.boca], ['lingua', 'boca', 0, ...pv.lingua], ['olhos', 'cabeca', 0, c.olho[1], c.olho[2]], ['orE', 'cabeca', ...c.orelha], ['orD', 'cabeca', -c.orelha[0], c.orelha[1], c.orelha[2]], ['rabo', 'tronco', 0, ...pv.rabo], ['rabo2', 'rabo', 0, ...pv.rabo2]], pernas = [], off = [.25, .75, 0, .5];
  [['F', F], ['T', T]].forEach(([l, q], j) => ['E', 'D'].forEach((d, i) => { const s = i ? -1 : 1, n = 'P' + l + d, H = q.p[0], J = q.p[q.junta], Z = q.p[q.p.length - 1], h = [q.x * s, H[0], H[1]], jt = [q.x * s, J[0], J[1]], f = [(q.xp ?? q.x) * s, Z[0], Z[1]]; ossos.push([n + 1, 'raiz', ...h], [n + 2, n + 1, ...jt]); pernas.push([n + 1, n + 2, null, h, jt, f, off[j * 2 + i]]); }));
  const cor = c.cor, sag = (l, o) => l.map(p => [0, p[0], p[1], p[2], p[3], p[4] || o]);
  return new Modelo({
    ...c, ossos, pernas, faz(M) {
      M.tubo(c.corpo.map(([z, y, a, b]) => [0, y, z, a, b, 'tronco']), { n: c.nc || 18, nl: 9, k: c.k || .08, cor, forma: c.forma, id: 'corpo' });
      M.tubo(c.pesc.map((p, i) => [0, ...p, i === 0 ? 'pesc+tronco' : i < c.pesc.length - 1 ? i === 1 && c.pesc.length > 3 ? 'pesc' : 'pesc+pesc2' : 'pesc2+cabeca']), { n: 14, nl: 7, k: c.k || .08, cor, id: 'pesc' });
      M.tubo(sag(c.cab, 'cabeca'), { n: 14, nl: 7, k: c.kc || .03, cor, cap: c.capC || [1, .7], id: 'cab' }); M.tubo(sag(c.queixo, 'boca'), { n: 8, k: c.kc || .03, cor, perto: 1, id: 'queixo' });
      [['F', F], ['T', T]].forEach(([l, q]) => ['E', 'D'].forEach((d, i) => { const s = i ? -1 : 1, n = 'P' + l + d; M.tubo(q.p.map(([y, z, a, b], k) => [mix(q.x, q.xp ?? q.x, Math.min(1, k / q.junta)) * s, y, z, a, b, k < q.junta ? n + 1 : k === q.junta ? n + '1+' + n + 2 : n + 2]), { n: 9, nl: 4, sub: q.sub || 1, k: (c.kp || c.k || .08) * .9, cor, cap: [.6, 0], id: 'perna' }); }));
      const [ex, ey, ez, er] = c.olho; for (const s of [1, -1]) M.peca(new THREE.SphereGeometry(er, 8, 6), M4(ex * s, ey, ez, 0, s * .5, 0, .62, .95, 1.1), 'olhos', c.iris ? (p, n, a, t, v) => [COR('#0a0705'), COR(c.iris[v] || c.iris[0]), 4 + (c.barra ? (c.barra - Math.abs(n.y)) * 3 : (n.x * s * c.mira[0] + n.y * .1 + n.z * c.mira[1] - c.mira[2]) * 6)] : [COR('#0d0906'), COR('#0d0906'), 3], true); c.extra(M, cor);
    },
  });
};
/* orelha: folha dobrada, com o lado de dentro de outra cor. l: pontos [x, y, z, largura] do lado esquerdo */
const orelhas = (M, l, fora, dentro, o = {}) => { for (const s of [1, -1]) M.tubo(l.map(([x, y, z, w]) => [x * s, y, z, w, w * (o.esp || .22), s > 0 ? 'orE' : 'orD']), { solto: 1, n: 6, nl: 4, sub: 2, cap: [.4, .5], ref: V3((o.ref?.[0] || 0) * s, o.ref?.[1] ?? 0, o.ref?.[2] ?? 1), cor: (p, n, a, t, v) => { const f = o.face ? n.x * o.face[0] * s + n.y * o.face[1] + n.z * o.face[2] : n.z; return [typeof dentro === 'function' ? dentro(v) : dentro, typeof fora === 'function' ? fora(p, n, a, t, v) : fora, (f - .25) * 1.2]; } }); };
const PRETO = COR('#1d1a1a'), ALVO = COR('#f4f0e8'), ROSA = COR('#dba094'), CASCO = COR('#4a423a'), LINGUA = COR('#d4707a');
const casco = (p, h, c, cc = CASCO) => p.y < h * 1.6 ? [cc, c, (h - p.y) / h * 1.5] : null, lingua = (M, y, z, w, l) => fita(M, [[0, y, z, w, w * .3, 'lingua'], [0, y - l * .3, z + l * .6, w * 1.05, w * .3], [0, y - l, z + l * .8, w * .7, w * .25]], LINGUA, { perto: 1 });

return () => {
  const B = {};
  /* ----- vaca holandesa ----- */
  const corVaca = (p, n, a, t, v, id) => {
    if (p.y < .11) return casco(p, .075, ALVO); if (id === 'cab' || id === 'queixo') { const f = suave(1.385, 1.45, p.z - (v ? .03 : 0)) * (v ? .6 : .92); return [cz(PRETO, ROSA, f), cz(ALVO, ROSA, f), id === 'cab' ? (Math.abs(p.x) - .036 + Math.max(0, p.z - 1.22) * .1 + (n.y < 0 ? .1 : 0) + Math.max(0, p.y - 1.5) * 2) * 22 : 1]; }
    const m = malhado(p, 1.5, v * 3 + 1) * 1.1 + .05 - .7 * suave(.82, .6, p.y) + .6 * suave(.55, .75, p.z) * suave(.95, 1.1, p.y) - .5 * sino(p.z + p.y * .4 - 1.13, .06) * (v ? 0 : 1); return [PRETO, ALVO, lim(m * 5, -1.5, 1.5)];
  };
  B.vaca = quad({
    alto: 1.5, raio: .62, tol: .09, lod: 20, k: .1, kp: .11, kc: .04, piv: { tronco: [1, -.1], pesc: [.95, .5], pesc2: [1.3, .88], cabeca: [1.44, 1.1], boca: [1.36, 1.18], lingua: [1.22, 1.4], rabo: [1.34, -.86], rabo2: [.98, -.95] },
    corpo: [[-.87, 1.22, .1, .11], [-.8, 1.19, .2, .2], [-.6, 1.12, .265, .3], [-.25, 1.02, .325, .385], [.12, 1.0, .315, .395], [.42, 1.05, .25, .36], [.62, 1.1, .19, .28], [.74, 1.12, .1, .17]],
    forma: (a, t) => 1 + .07 * sino(a > Math.PI ? a - TAU : a, .3) * (t < 6 ? 1 : 0) + (t > 1 && t < 2.6 ? .09 * sino(Math.abs(a > Math.PI ? a - TAU : a) - .75, .3) : 0),
    pesc: [[1.12, .52, .15, .27], [1.22, .74, .115, .22], [1.33, .94, .095, .165], [1.42, 1.08, .085, .125]], cab: [[1.475, 1.04, .075, .075], [1.485, 1.12, .1, .1], [1.42, 1.22, .102, .105], [1.32, 1.34, .08, .088], [1.24, 1.425, .086, .08], [1.2, 1.47, .078, .064]], queixo: [[1.32, 1.17, .072, .08], [1.21, 1.3, .052, .055], [1.155, 1.39, .05, .04]],
    frente: { x: .165, xp: .15, junta: 4, p: [[1.0, .47, .085, .15], [.84, .46, .07, .11], [.72, .475, .056, .075], [.57, .485, .048, .056], [.47, .485, .053, .054], [.38, .48, .036, .042], [.22, .475, .034, .04], [.14, .485, .042, .048], [.085, .505, .044, .052], [0, .525, .056, .07]] },
    tras: { x: .175, xp: .16, junta: 4, p: [[1.08, -.56, .1, .24], [.9, -.54, .1, .2], [.75, -.57, .07, .125], [.62, -.64, .05, .075], [.52, -.69, .045, .062], [.42, -.685, .034, .045], [.24, -.65, .034, .04], [.14, -.625, .042, .048], [.085, -.605, .044, .052], [0, -.585, .056, .07]] },
    olho: [.092, 1.43, 1.2, .03], orelha: [.085, 1.5, 1.09], cor: corVaca, comer: [0.05, 0.8, 1], anda: { passo: 1.15, ar: .36, alto: .1 }, corre: { passo: 1.7, ar: .5, alto: .16, off: [0, .5, .5, 0] }, vel: .55, foge: 2.2, olhar: 1.05, muzzle: [1.2, 1.5],
    extra(M, cor) {
      orelhas(M, [[.08, 1.5, 1.09, .03], [.15, 1.515, 1.07, .062], [.23, 1.5, 1.05, .06], [.3, 1.47, 1.045, .02]], PRETO, COR('#8a6058'), { ref: [0, 1, .25], face: [0, -.2, 1] });
      M.tubo([[0, .72, -.38, .1, .1, 'tronco'], [0, .64, -.37, .13, .15], [0, .575, -.36, .1, .11]], { n: 10, k: .07, cor: ROSA }); for (const s of [1, -1]) for (const z of [-.42, -.31]) fita(M, [[.055 * s, .57, z, .017, .017, 'tronco'], [.06 * s, .5, z, .013, .013]], cz(ROSA, COR('#b06a60'), .4), { perto: 1, n: 5 });
      M.tubo([[0, 1.36, -.82, .035, .035, 'rabo'], [0, 1.3, -.92, .026, .026, 'rabo'], [0, 1.0, -.955, .018, .018, 'rabo+rabo2'], [0, .74, -.95, .016, .016, 'rabo2']], { n: 6, solto: 1, sub: 1, cor: ALVO }); fita(M, [[0, .8, -.95, .018, .018, 'rabo2'], [0, .66, -.955, .042, .042], [0, .54, -.95, .03, .03], [0, .47, -.95, .006, .006]], (p, n, a, t, v) => v === 1 ? ALVO : PRETO);
      for (const s of [1, -1]) M.peca(new THREE.SphereGeometry(.014, 5, 4), M4(.04 * s, 1.232, 1.502, 0, 0, 0, 1, .8, .5), 'cabeca', COR('#2a1a18'), true); lingua(M, 1.2, 1.44, .028, .1);
    },
  });
  /* ----- bezerro: 0 e 2 marrom, 1 cinza com mancha branca na testa ----- */
  const bz = [['#8a5232', '#c79467'], ['#77706c', '#a39c96'], ['#6f3f28', '#a86d47']].map(l => l.map(COR));
  B.bezerro = quad({
    alto: .95, raio: .4, tol: .06, lod: 15, k: .07, kc: .03, piv: { tronco: [.68, -.05], pesc: [.62, .3], pesc2: [.85, .5], cabeca: [.95, .57], boca: [.9, .63], lingua: [.8, .78], rabo: [.79, -.45], rabo2: [.55, -.5] },
    corpo: [[-.47, .72, .05, .06], [-.42, .715, .115, .115], [-.27, .685, .145, .165], [-.04, .655, .15, .185], [.18, .66, .14, .185], [.34, .69, .105, .145], [.43, .71, .055, .08]],
    pesc: [[.72, .3, .085, .14], [.81, .42, .066, .11], [.89, .51, .056, .085], [.95, .57, .052, .07]], cab: [[.988, .54, .056, .056], [.995, .6, .074, .072], [.95, .67, .071, .074], [.88, .745, .056, .06], [.835, .8, .057, .054], [.815, .83, .05, .042]], queixo: [[.89, .64, .05, .052], [.825, .71, .038, .036], [.79, .775, .036, .028]],
    frente: { x: .095, xp: .085, junta: 4, p: [[.64, .27, .052, .09], [.54, .265, .044, .062], [.46, .27, .036, .046], [.37, .277, .032, .036], [.31, .278, .037, .038], [.25, .275, .025, .029], [.14, .272, .025, .029], [.09, .28, .031, .035], [.055, .29, .032, .038], [0, .3, .04, .049]] },
    tras: { x: .1, xp: .09, junta: 4, p: [[.7, -.31, .062, .14], [.58, -.3, .062, .118], [.48, -.32, .044, .074], [.4, -.37, .034, .048], [.335, -.405, .032, .043], [.27, -.4, .024, .031], [.15, -.38, .025, .029], [.09, -.365, .031, .035], [.055, -.35, .032, .038], [0, -.335, .04, .049]] },
    olho: [.0655, .955, .655, .0215], orelha: [.055, .995, .58], comer: [0.06, 0.75, 1], anda: { passo: .8, ar: .38, alto: .09 }, corre: { passo: 1.35, ar: .5, alto: .16, off: [0, .15, .5, .65] }, vel: .6, foge: 2.6, olhar: 1.1, muzzle: [.8, .88],
    cor: (p, n, a, t, v, id) => { const [e, c] = bz[v], k = cz(e, c, suave(.62, .42, p.y) * .7 + suave(.3, -.8, n.y) * .35); if (p.y < .07) return casco(p, .05, k); if (id === 'queixo') return cz(k, c, .6); if (id === 'cab') { const f = suave(.78, .84, p.z), u = COR(v === 1 ? '#3a3330' : '#a5776a'); if (f > 0) return [u, cz(cz(k, c, suave(.7, .78, p.z)), u, f), -1]; } if (id === 'cab') return [ALVO, k, v === 1 ? (.036 - Math.abs(p.x) - Math.abs(p.y - .965) * .35 + (n.y > .1 ? .01 : -.05)) * 26 : -1]; return k; },
    extra(M, cor) {
      const o = (p, n, a, t, v) => cz(bz[v][0], PRETO, .25); orelhas(M, [[.052, .995, .585, .022], [.105, 1.0, .57, .048], [.165, .975, .56, .046], [.215, .94, .555, .015]], o, COR('#c99a88'), { ref: [0, 1, .25], face: [0, -.2, 1] }); M.tubo([[0, .8, -.43, .024, .024, 'rabo'], [0, .76, -.49, .018, .018], [0, .58, -.505, .013, .013, 'rabo+rabo2'], [0, .47, -.5, .012, .012, 'rabo2']], { n: 5, solto: 1, sub: 1, cor }); fita(M, [[0, .49, -.5, .013, .013, 'rabo2'], [0, .42, -.505, .026, .026], [0, .33, -.5, .005, .005]], o);
      for (const s of [1, -1]) M.peca(new THREE.SphereGeometry(.009, 5, 4), M4(.026 * s, .832, .853, 0, 0, 0, 1, .8, .5), 'cabeca', PRETO, true); lingua(M, .79, .83, .018, .07);
    },
  });
  /* ----- cavalo: 0 castanho, 1 alazão, 2 tordilho ----- */
  const cv = [['#7a4426', '#17120f', '#5a3220'], ['#a3592c', '#e0b878', '#8a4a26'], ['#b9b4ac', '#6f6a66', '#8d8882']].map(l => l.map(COR));
  B.cavalo = quad({
    alto: 1.75, raio: .6, tol: .09, lod: 21, k: .1, kp: .11, kc: .035, piv: { tronco: [1.1, -.1], pesc: [1.06, .46], pesc2: [1.5, .82], cabeca: [1.8, 1.02], boca: [1.7, 1.12], lingua: [1.48, 1.42], rabo: [1.36, -.78], rabo2: [.95, -.93] },
    corpo: [[-.8, 1.22, .08, .1], [-.73, 1.21, .19, .2], [-.52, 1.17, .255, .305], [-.15, 1.12, .25, .33], [.2, 1.11, .25, .355], [.46, 1.15, .215, .34], [.62, 1.17, .15, .24], [.71, 1.17, .08, .13]],
    pesc: [[1.2, .47, .13, .28], [1.4, .7, .09, .215], [1.6, .88, .068, .155], [1.76, .99, .058, .115]], cab: [[1.87, 1.0, .05, .055], [1.86, 1.08, .074, .085], [1.76, 1.19, .08, .105], [1.63, 1.315, .06, .075], [1.52, 1.415, .05, .054], [1.46, 1.475, .052, .048], [1.435, 1.5, .044, .038]], queixo: [[1.72, 1.12, .062, .09], [1.56, 1.29, .04, .045], [1.43, 1.42, .038, .032]],
    frente: { x: .15, xp: .13, junta: 4, p: [[1.02, .46, .08, .15], [.88, .45, .068, .11], [.74, .455, .054, .074], [.58, .465, .045, .05], [.49, .467, .049, .05], [.41, .462, .033, .038], [.24, .455, .03, .036], [.14, .47, .038, .042], [.075, .5, .036, .042], [.055, .508, .05, .058], [0, .525, .058, .072]] },
    tras: { x: .165, xp: .14, junta: 4, p: [[1.12, -.52, .1, .25], [.94, -.5, .102, .2], [.77, -.54, .066, .115], [.64, -.62, .046, .068], [.55, -.67, .046, .06], [.45, -.665, .035, .046], [.26, -.635, .032, .038], [.14, -.61, .039, .044], [.075, -.575, .036, .042], [.055, -.565, .05, .058], [0, -.55, .058, .072]] },
    olho: [.0725, 1.775, 1.17, .027], orelha: [.045, 1.93, 1.05], comer: [0.04, 0.55, 0.85], anda: { passo: 1.45, ar: .38, alto: .12 }, corre: { passo: 2.5, ar: .55, alto: .22, off: [0, .5, .5, 0] }, vel: .75, foge: 3.6, olhar: 1.0, muzzle: [1.43, 1.52],
    cor: (p, n, a, t, v, id) => { const [e, c, m] = cv[v]; if (p.y < .098) return casco(p, .062, v === 1 ? ALVO : cz(c, PRETO, .3)); if (p.z > 1.35 && p.y > 1.3) return cz(e, cz(c, PRETO, .5), suave(1.38, 1.47, p.z) * .75); if (id === 'cab') return [ALVO, e, v === 2 ? -1 : (v ? .026 : .02) * 28 - Math.abs(p.x) * 28 - Math.max(0, Math.abs(p.y - (v ? 1.7 : 1.82)) - (v ? .16 : .03)) * 30 - (n.y > .05 && n.z > 0 ? 0 : 1)]; const pr = suave(.62, .42, p.y); return v === 1 ? [ALVO, e, p.z < 0 ? (.2 - p.y) * 20 : -1] : cz(cz(e, m, suave(.3, -.9, n.y) * .5), v ? m : c, pr); },
    extra(M, cor) {
      const cr = (p, n, a, t, v) => cz(cv[v][1], cv[v][0], .12 * (1 + Math.sin(a * 3 + p.y * 40))), e = (p, n, a, t, v) => cv[v][0]; orelhas(M, [[.04, 1.92, 1.04, .02], [.052, 1.965, 1.05, .032], [.058, 2.01, 1.06, .026], [.055, 2.055, 1.075, .005]], e, (v) => cz(cv[v][2], PRETO, .45), { ref: [1, 0, -.4], face: [.4, 0, 1], esp: .3 });
      M.tubo([[0, 1.95, 1.02, .018, .03, 'cabeca'], [-.02, 1.9, .93, .032, .085, 'pesc2+cabeca'], [-.045, 1.74, .81, .036, .13, 'pesc2'], [-.055, 1.57, .66, .036, .14, 'pesc'], [-.04, 1.45, .48, .026, .075, 'pesc+tronco'], [-.01, 1.43, .36, .012, .02, 'tronco']], { solto: 1, n: 10, nl: 6, sub: 3, cor: cr, forma: (a, t) => 1 + .1 * Math.sin(t * 9) * (Math.cos(a) < 0 ? 1 : .15) });
      fita(M, [[0, 1.95, 1.04, .03, .02, 'cabeca'], [.008, 1.885, 1.155, .034, .016], [.012, 1.8, 1.235, .02, .01], [.012, 1.75, 1.275, .004, .004]], cr, { perto: 1 }); M.tubo([[0, 1.37, -.76, .04, .04, 'rabo'], [0, 1.32, -.88, .05, .05], [0, 1.1, -.94, .07, .06, 'rabo+rabo2'], [0, .8, -.96, .075, .06, 'rabo2'], [0, .56, -.95, .045, .035], [0, .44, -.945, .006, .006]], { solto: 1, n: 8, sub: 2, cor: cr, forma: (a, t) => 1 + .12 * Math.sin(a * 4) });
      for (const s of [1, -1]) M.peca(new THREE.SphereGeometry(.013, 5, 4), M4(.03 * s, 1.475, 1.5, 0, 0, 0, .8, 1.2, .5), 'cabeca', PRETO, true); lingua(M, 1.45, 1.46, .02, .06);
    },
  });
  /* ----- ovelha Dorper: corpo branco, cabeça preta ----- */
  B.ovelha = quad({
    alto: .82, raio: .36, tol: .05, lod: 14, k: .07, kc: .03, piv: { tronco: [.52, 0], pesc: [.5, .26], pesc2: [.7, .43], cabeca: [.79, .5], boca: [.74, .55], lingua: [.68, .68], rabo: [.62, -.43], rabo2: [.5, -.47] },
    corpo: [[-.46, .54, .06, .07], [-.41, .54, .145, .15], [-.24, .525, .195, .2], [-.02, .51, .207, .215], [.18, .52, .19, .21], [.33, .55, .145, .17], [.42, .57, .07, .09]],
    pesc: [[.58, .28, .12, .16], [.67, .385, .09, .12], [.745, .455, .07, .09], [.79, .5, .058, .068]], cab: [[.825, .465, .045, .045], [.83, .52, .064, .062], [.79, .585, .062, .064], [.735, .655, .048, .05], [.695, .71, .041, .04], [.68, .735, .034, .031]], queixo: [[.75, .55, .046, .046], [.695, .62, .032, .032], [.665, .68, .028, .023]],
    frente: { x: .105, xp: .1, junta: 4, p: [[.5, .24, .055, .085], [.41, .235, .044, .058], [.34, .24, .036, .042], [.27, .246, .031, .033], [.23, .247, .033, .034], [.19, .244, .023, .026], [.1, .242, .023, .026], [.065, .25, .028, .031], [.04, .256, .028, .033], [0, .264, .033, .042]] },
    tras: { x: .115, xp: .105, junta: 4, p: [[.54, -.27, .07, .13], [.44, -.265, .064, .105], [.36, -.29, .042, .062], [.29, -.335, .031, .04], [.24, -.36, .029, .037], [.19, -.355, .022, .027], [.105, -.34, .023, .026], [.065, -.325, .028, .031], [.04, -.318, .028, .033], [0, -.306, .033, .042]] },
    olho: [.057, .795, .577, .016], orelha: [.05, .815, .505], comer: [0.08, 0.69, 0.9], anda: { passo: .55, ar: .4, alto: .06 }, corre: { passo: 1.1, ar: .52, alto: .1, off: [0, .12, .5, .62] }, vel: .45, foge: 2.7, olhar: .95, muzzle: [.68, .76],
    forma: (a, t) => 1 + .035 * (ruido(a * 3.2 + 9, t * 3 + 4) - .5), cor: (p, n) => { if (p.y < .05) return casco(p, .036, ALVO, COR('#3a332e')); const m = (p.z * .8 + p.y * .75 - .845 + (fbm(p.x * 14 + 3, p.y * 14, 2) - .5) * .05) * 20; return [PRETO, cz(ALVO, COR('#d9cdb8'), suave(-.2, -.9, n.y) * .7 + ruido(p.z * 22, p.y * 22 + p.x * 15) * .22), p.y > .45 ? lim(m, -1, 1) : -1]; },
    extra(M) {
      orelhas(M, [[.045, .82, .505, .018], [.09, .805, .5, .034], [.135, .77, .495, .034], [.165, .735, .492, .012]], PRETO, COR('#4a3c3a'), { ref: [0, .8, .6], face: [0, -.4, 1] }); M.tubo([[0, .63, -.41, .035, .03, 'rabo'], [0, .58, -.47, .034, .026], [0, .48, -.485, .026, .022, 'rabo2'], [0, .42, -.48, .012, .012]], { n: 7, solto: 1, sub: 1, cor: ALVO });
      for (const s of [1, -1]) M.peca(new THREE.SphereGeometry(.007, 5, 4), M4(.017 * s, .692, .752, 0, 0, 0, 1, .8, .6), 'cabeca', COR('#4a3434'), true); lingua(M, .675, .71, .013, .05);
    },
  });
  /* ----- cabra: 0 branca, 1 parda com faixas, 2 preta e branca ----- */
  const cb = [['#efe8da', '#d8c9ae'], ['#a4683c', '#3a2a20'], ['#2e2a29', '#f1ece2']].map(l => l.map(COR));
  B.cabra = quad({
    alto: .92, raio: .33, tol: .05, lod: 14, k: .06, kc: .025, piv: { tronco: [.56, 0], pesc: [.53, .23], pesc2: [.77, .4], cabeca: [.87, .47], boca: [.83, .53], lingua: [.76, .68], rabo: [.67, -.4], rabo2: [.72, -.46] },
    corpo: [[-.43, .6, .05, .06], [-.385, .6, .11, .115], [-.23, .565, .14, .165], [-.02, .54, .155, .195], [.17, .55, .135, .185], [.31, .575, .1, .145], [.39, .59, .05, .08]], forma: (a, t) => 1 + .05 * sino(a > Math.PI ? a - TAU : a, .25),
    pesc: [[.61, .26, .075, .14], [.71, .36, .056, .1], [.8, .43, .047, .075], [.87, .475, .043, .058]], cab: [[.905, .455, .036, .036], [.91, .5, .052, .052], [.88, .56, .053, .057], [.825, .63, .04, .043], [.78, .69, .034, .034], [.765, .715, .028, .026]], queixo: [[.84, .53, .038, .042], [.785, .6, .027, .028], [.75, .665, .024, .02]],
    frente: { x: .085, xp: .08, junta: 4, p: [[.54, .24, .045, .085], [.45, .235, .038, .056], [.38, .24, .032, .04], [.3, .247, .027, .03], [.255, .248, .031, .032], [.21, .245, .02, .023], [.11, .243, .02, .023], [.07, .25, .025, .028], [.045, .257, .025, .03], [0, .266, .031, .04]] },
    tras: { x: .09, xp: .085, junta: 4, p: [[.6, -.28, .056, .125], [.49, -.272, .052, .1], [.4, -.295, .036, .06], [.32, -.345, .027, .037], [.265, -.375, .027, .034], [.21, -.37, .019, .025], [.115, -.352, .02, .023], [.07, -.338, .025, .028], [.045, -.33, .025, .03], [0, -.318, .031, .04]] },
    olho: [.049, .888, .55, .0155], orelha: [.045, .905, .49], comer: [0.08, 0.65, 0.9], anda: { passo: .62, ar: .4, alto: .07 }, corre: { passo: 1.2, ar: .52, alto: .13, off: [0, .12, .5, .62] }, vel: .55, foge: 2.6, olhar: 1.1, muzzle: [.765, .74],
    iris: ['#c99a3a'], barra: .38,
    cor: (p, n, a, t, v) => { const [e, c] = cb[v]; if (p.y < .055) return casco(p, .04, v === 1 ? c : e, COR('#3a332e')); if (v === 0) return cz(e, c, suave(.2, -.9, n.y) * .6 + suave(.3, .1, p.y) * .3); if (v === 1) { const f = p.z > .5 && p.y > .74 ? Math.abs(p.x) - .02 > .025 ? -1 : 1 : 0; return [c, e, f ? (.012 - Math.abs(Math.abs(p.x) - .036)) * 60 : p.y < .27 ? 1 : lim((Math.max(n.y - .9, .42 - p.y - .1)) * 9, -1, 1)]; } return [c, e, lim((malhado(p, 3.6, 2) + (Math.abs(p.z - .02) < .16 ? .16 : -.12)) * 9 + (p.y < .2 ? 1.4 : 0), -1, 1)]; },
    extra(M, cor) {
      const ch = COR('#7d6c58'); for (const s of [1, -1]) M.tubo([[.022 * s, .94, .485, .017, .021, 'cabeca'], [.034 * s, 1.0, .465, .0145, .019], [.05 * s, 1.05, .42, .011, .015], [.066 * s, 1.07, .365, .007, .009], [.078 * s, 1.06, .32, .003, .003]], { solto: 1, n: 6, sub: 2, cor: (p, n, a, t) => cz(ch, COR('#3f352c'), .5 + .5 * Math.sin(t * 16)) });
      orelhas(M, [[.042, .905, .49, .014], [.085, .905, .485, .028], [.13, .885, .487, .026], [.165, .86, .492, .008]], cor, COR('#c99a88'), { ref: [0, 1, .3], face: [0, -.3, 1] }); fita(M, [[0, .765, .645, .015, .013, 'boca'], [0, .71, .645, .017, .012], [0, .65, .635, .004, .004]], (p, n, a, t, v) => cb[v][v === 0 ? 1 : 0]); M.tubo([[0, .67, -.38, .025, .02, 'rabo'], [0, .73, -.43, .026, .016], [0, .79, -.445, .012, .01, 'rabo2']], { solto: 1, n: 6, sub: 1, cor });
      for (const s of [1, -1]) M.peca(new THREE.SphereGeometry(.006, 5, 4), M4(.014 * s, .775, .728, 0, 0, 0, 1, .8, .6), 'cabeca', COR('#5a4440'), true); lingua(M, .76, .69, .011, .045);
    },
  });
  /* ----- porca: 0 rosa, 1 cinza ----- */
  const focinho = (z, r) => (p, n, a, t) => cz(COR('#c9837a'), COR('#a8635c'), .3), pc = [['#e2a897', '#c98a7a'], ['#8b8380', '#b39a92']].map(l => l.map(COR));
  const narinas = (M, y, z, d, r, o) => { M.tubo([[0, y, z - .06 * o, .05 * o, .046 * o, 'cabeca'], [0, y, z - .025 * o, .071 * o, .066 * o], [0, y + .003 * o, z, .067 * o, .062 * o]], { solto: 1, n: 12, nl: 6, sub: 1, cap: [0, .05], cor: focinho() }); for (const s of [1, -1]) M.peca(new THREE.SphereGeometry(r, 6, 4), M4(d * s, y + .002, z + .005 * o, 0, 0, 0, .7, 1.1, .35), 'cabeca', COR('#5a2c2a'), true); };
  B.porca = quad({
    alto: .82, raio: .5, tol: .06, lod: 16, k: .09, kc: .04, piv: { tronco: [.48, 0], pesc: [.5, .44], pesc2: [.51, .56], cabeca: [.53, .64], boca: [.46, .72], lingua: [.38, .9], rabo: [.6, -.63], rabo2: [.6, -.68] },
    corpo: [[-.65, .52, .1, .11], [-.58, .51, .19, .2], [-.36, .475, .24, .26], [-.02, .455, .25, .262], [.28, .47, .24, .258], [.46, .5, .205, .235], [.58, .51, .13, .16]], forma: (a, t) => 1 + .04 * sino(Math.PI - a, .8) * (t > 1 && t < 5 ? 1 : 0),
    pesc: [[.5, .44, .195, .22], [.52, .56, .165, .195], [.53, .64, .14, .165]], cab: [[.555, .6, .125, .13], [.545, .7, .13, .138], [.5, .8, .1, .105], [.445, .89, .07, .068], [.42, .955, .058, .055], [.415, .985, .056, .052]], capC: [1, .1], queixo: [[.45, .7, .09, .08], [.4, .82, .055, .045], [.375, .9, .036, .03]],
    frente: { x: .15, xp: .145, junta: 3, sub: 1, p: [[.44, .34, .08, .13], [.32, .335, .068, .09], [.235, .345, .05, .058], [.175, .355, .043, .046], [.1, .35, .037, .041], [.055, .36, .041, .046], [0, .375, .044, .056]] },
    tras: { x: .15, xp: .145, junta: 3, p: [[.48, -.4, .11, .2], [.35, -.385, .092, .145], [.26, -.42, .058, .076], [.185, -.46, .042, .052], [.1, -.44, .037, .042], [.055, -.425, .041, .046], [0, -.41, .044, .056]] },
    olho: [.104, .565, .77, .015], orelha: [.085, .65, .67], cor: (p, n, a, t, v) => { const [e, c] = pc[v]; if (p.y < .06) return casco(p, .045, e, COR('#7a5a50')); return cz(e, c, suave(.5, -.7, n.y) * .5 + (fbm(p.z * 5, p.y * 5 + p.x * 4, 2) - .4) * .7 + (v ? suave(.85, 1, p.z) * .8 : 0)); }, comer: [0.05, 0.8, 0.4], anda: { passo: .62, ar: .4, alto: .055 }, corre: { passo: 1.05, ar: .5, alto: .08, off: [0, .5, .5, 0] }, vel: .4, foge: 1.8, olhar: .65, muzzle: [.36, .99],
    extra(M, cor) {
      narinas(M, .418, 1.0, .021, .014, 1); orelhas(M, [[.075, .66, .64, .06], [.115, .7, .7, .078], [.13, .66, .79, .062], [.12, .59, .86, .015]], cor, (v) => cz(pc[v][1], COR('#b8685e'), .5), { ref: [1, .5, .1], face: [.1, -.7, -.6], esp: .14 }); const l = []; for (let i = 0; i < 9; i++) { const a = i / 8 * TAU * 1.35; l.push([Math.sin(a) * .035, .6 + Math.cos(a) * .035 - .02, -.65 - i * .011, .013 - i * .001, .013 - i * .001, i < 2 ? 'rabo' : 'rabo2']); } M.tubo(l, { solto: 1, n: 5, sub: 1, cor, perto: 1 });
      for (const s of [1, -1]) for (let i = 0; i < 5; i++) M.peca(new THREE.SphereGeometry(.014, 5, 4), M4(.085 * s, .205 + Math.abs(i - 2) * .006, -.24 + i * .11), 'tronco', COR('#c07a70'), true); lingua(M, .385, .88, .02, .06);
    },
  });
  /* ----- leitão: 0 branco com pintas, 1 laranja com pintas, 2 e 3 idem com outras pintas ----- */
  const lt = ['#efdccd', '#cf8040', '#f0d3c4', '#b8683a'].map(COR);
  B.leitao = quad({
    alto: .3, raio: .17, tol: .03, lod: 9, k: .035, kc: .016, piv: { tronco: [.18, 0], pesc: [.19, .14], pesc2: [.2, .175], cabeca: [.21, .2], boca: [.185, .23], lingua: [.165, .28], rabo: [.215, -.19], rabo2: [.215, -.205] },
    corpo: [[-.2, .19, .03, .034], [-.175, .188, .062, .066], [-.09, .182, .079, .084], [.02, .178, .081, .085], [.11, .184, .075, .081], [.17, .19, .05, .058]],
    pesc: [[.19, .13, .066, .075], [.2, .175, .06, .068], [.207, .2, .055, .062]], cab: [[.216, .185, .052, .053], [.219, .22, .058, .059], [.206, .257, .043, .045], [.19, .29, .029, .029], [.184, .315, .025, .024]], capC: [1, .1], queixo: [[.185, .22, .036, .032], [.172, .262, .022, .019], [.165, .287, .015, .012]],
    frente: { x: .048, junta: 3, p: [[.165, .1, .03, .046], [.12, .1, .024, .031], [.09, .102, .019, .022], [.066, .105, .017, .018], [.034, .104, .015, .017], [0, .11, .017, .022]] }, tras: { x: .05, junta: 3, p: [[.175, -.125, .04, .066], [.13, -.12, .033, .05], [.095, -.13, .021, .028], [.068, -.143, .017, .02], [.034, -.137, .015, .017], [0, -.13, .017, .022]] },
    olho: [.047, .227, .245, .0085], orelha: [.036, .26, .205], comer: [0.08, 0.8, 0.4], anda: { passo: .26, ar: .42, alto: .028 }, corre: { passo: .5, ar: .52, alto: .045, off: [0, .12, .5, .62] }, vel: .32, foge: 1.6, olhar: .7, muzzle: [.165, .325],
    cor: (p, n, a, t, v) => { if (p.y < .024) return casco(p, .017, lt[v], COR('#5a4438')); const k = p.z > .28 ? 0 : ruido(p.x * 24 + v * 13 + 50, p.y * 26 + 11) * .42 + ruido(p.z * 25 + v * 5 + 30.4, p.y * 24 + p.x * 9 + 70) * .58; return [COR('#2a2220'), cz(lt[v], COR('#d99a8a'), suave(.2, -.9, n.y) * .45 + suave(.25, .31, p.z) * .5), lim((k - .64) * 9, -1.4, 1.4)]; },
    extra(M, cor) { narinas(M, .184, .322, .0095, .0062, .44); orelhas(M, [[.032, .262, .2, .02], [.047, .288, .212, .027], [.055, .288, .24, .021], [.054, .27, .262, .005]], (p, n, a, t, v) => v % 2 ? lt[v] : COR('#3a2c2a'), COR('#d08a7c'), { ref: [1, .4, 0], face: [0, -.7, .6], esp: .16 }); const l = []; for (let i = 0; i < 7; i++) { const a = i / 6 * TAU * 1.1; l.push([Math.sin(a) * .013, .215 + Math.cos(a) * .013, -.19 - i * .006, .0055 - i * .0005, .0055 - i * .0005, 'rabo']); } M.tubo(l, { solto: 1, n: 4, sub: 1, cor: (p, n, a, t, v) => lt[v], perto: 1 }); },
  });
  /* ----- cachorro caramelo ----- */
  const cr = COR('#c58443'), cl = COR('#ecc894'), cr2 = COR('#7c4c28');
  B.cachorro = quad({
    alto: .7, raio: .3, tol: .045, lod: 13, k: .05, kc: .02, piv: { tronco: [.42, 0], pesc: [.45, .24], pesc2: [.53, .31], cabeca: [.6, .36], boca: [.605, .42], lingua: [.58, .53], rabo: [.475, -.33], rabo2: [.6, -.44] },
    corpo: [[-.35, .43, .045, .05], [-.305, .432, .083, .085], [-.17, .425, .08, .088], [0, .41, .09, .115], [.15, .405, .1, .137], [.25, .42, .084, .122], [.32, .435, .045, .07]],
    pesc: [[.445, .23, .076, .105], [.51, .295, .062, .082], [.57, .34, .055, .068], [.61, .37, .052, .058]], cab: [[.64, .345, .044, .044], [.65, .39, .063, .058], [.64, .445, .064, .062], [.612, .5, .046, .046], [.597, .55, .033, .035], [.592, .59, .028, .029], [.594, .61, .022, .022]], queixo: [[.598, .43, .044, .038], [.578, .5, .028, .021], [.57, .57, .02, .014]],
    frente: { x: .08, xp: .072, junta: 2, p: [[.4, .19, .045, .08], [.34, .175, .038, .055], [.285, .165, .031, .041], [.2, .185, .024, .027], [.11, .195, .021, .023], [.06, .197, .022, .024], [.025, .212, .028, .038], [0, .222, .028, .042]] },
    tras: { x: .075, xp: .072, junta: 3, p: [[.42, -.245, .05, .105], [.33, -.23, .045, .078], [.25, -.265, .031, .045], [.165, -.335, .021, .029], [.1, -.327, .02, .022], [.06, -.32, .021, .023], [.025, -.305, .027, .037], [0, -.295, .027, .041]] },
    olho: [.0465, .655, .485, .0135], orelha: [.045, .69, .385], comer: [0.2, 0.67, 0.7], anda: { passo: .62, ar: .42, alto: .06 }, corre: { passo: 1.35, ar: .55, alto: .12, off: [0, .12, .5, .62] }, vel: .8, foge: 3.4, olhar: 1.0, muzzle: [.58, .63],
    iris: ['#5a3216'], mira: [.75, .66, .72], cor: (p, n, a, t, v, id) => { const k = Math.max(suave(.1, -.7, n.y) * suave(.2, .1, p.y - .3) * .0 + suave(-.1, -.8, n.y) * .75, suave(.16, .04, p.y) * .8, p.z > .25 && p.z < .37 && p.y < .47 ? suave(.1, .8, n.z) * .8 : 0); if (id === 'cab' || id === 'queixo') return cz(cr, cz(cl, COR('#8a5a3a'), .1), suave(.47, .56, p.z - Math.max(0, p.y - .62) * .9 + (p.y < .6 ? .03 : 0))); return cz(cz(cr, cr2, suave(.6, 1, n.y) * .28), cl, k); },
    extra(M, cor) {
      M.peca(new THREE.SphereGeometry(.018, 8, 6), M4(0, .609, .622, 0, 0, 0, 1.1, .85, .8), 'cabeca', [COR('#120d0c'), COR('#120d0c'), 3]); orelhas(M, [[.036, .688, .385, .026], [.058, .722, .383, .036], [.083, .722, .388, .037], [.1, .69, .398, .029], [.107, .645, .41, .008]], cr2, cr2, { esp: .2 });
      M.tubo([[0, .475, -.32, .026, .026, 'rabo'], [0, .52, -.4, .024, .024], [0, .6, -.455, .025, .025, 'rabo+rabo2'], [0, .69, -.45, .022, .022, 'rabo2'], [0, .74, -.4, .008, .008]], { solto: 1, n: 7, sub: 2, cor: (p, n, a, t) => cz(cr, cl, suave(3, 4, t) * .8 + suave(-.45, -.5, p.z) * .4) }); lingua(M, .585, .575, .016, .06); fita(M, [[0, .58, .52, .02, .004, 'boca'], [0, .57, .6, .014, .004]], COR('#2a1614'), { perto: 1 });
      M.tubo([[0, .522, .278, .073, .1, 'pesc'], [0, .544, .294, .0705, .094]], { solto: 1, n: 14, nl: 8, sub: 1, cap: [0, 0], ref: V3(1, 0, 0), cor: COR('#b5382c'), perto: 1 });
    },
  });
  /* ----- gato: 0 branco, 1 malhado (tigrado cinza), 2 branco com laranja ----- */
  const gt = ['#f3efe8', '#8d8071', '#f3efe8'].map(COR);
  B.gato = quad({
    alto: .34, raio: .17, tol: .03, lod: 9, k: .028, kc: .012, piv: { tronco: [.21, 0], pesc: [.225, .13], pesc2: [.245, .16], cabeca: [.265, .185], boca: [.262, .215], lingua: [.255, .245], rabo: [.235, -.185], rabo2: [.31, -.265] },
    corpo: [[-.205, .218, .026, .03], [-.18, .217, .05, .055], [-.08, .21, .053, .06], [.03, .203, .054, .066], [.11, .205, .052, .064], [.165, .217, .032, .042]],
    pesc: [[.222, .13, .044, .052], [.245, .16, .038, .044], [.262, .182, .036, .039]], cab: [[.276, .165, .032, .032], [.283, .19, .047, .043], [.279, .217, .047, .043], [.268, .24, .034, .031], [.263, .257, .021, .017]], queixo: [[.258, .215, .028, .02], [.255, .238, .018, .012], [.254, .247, .01, .008]],
    frente: { x: .04, xp: .034, junta: 2, p: [[.2, .1, .024, .04], [.165, .09, .02, .028], [.135, .085, .016, .021], [.09, .098, .0135, .015], [.04, .103, .0125, .0135], [.016, .11, .0155, .02], [0, .114, .015, .021]] }, tras: { x: .04, xp: .036, junta: 3, p: [[.21, -.14, .03, .055], [.16, -.13, .027, .042], [.115, -.145, .018, .025], [.075, -.18, .0125, .017], [.04, -.175, .012, .013], [.016, -.166, .0155, .02], [0, -.162, .015, .021]] },
    olho: [.0255, .287, .2445, .0105], orelha: [.028, .315, .185], comer: [0.15, 0.71, 0.6], anda: { passo: .34, ar: .4, alto: .03 }, corre: { passo: .8, ar: .54, alto: .06, off: [0, .12, .5, .62] }, vel: .38, foge: 2.6, olhar: 1.0, muzzle: [.255, .27],
    iris: ['#6fb2c6', '#a9bd52', '#c9a63c'], mira: [.5, .86, .87],
    cor: (p, n, a, t, v) => { if (v === 0) return gt[0]; if (v === 1) { const b = suave(-.2, -.9, n.y) * .7 + (p.z > .235 ? .7 : 0) + suave(.03, .015, p.y) * .8; return [COR('#54483d'), cz(gt[1], ALVO, Math.min(.9, b)), lim((Math.sin(p.z * 95 + Math.sin(p.y * 40) * .8 + ruido(p.z * 18, p.y * 18) * 1.4) - .3 - b * 2) * .7, -1, 1)]; } return [COR('#d9853a'), gt[2], lim((malhado(p, 11, 4) - .07 + (p.y > .27 && p.z < .24 && p.x > 0 ? .3 : 0) - (p.y < .12 ? .5 : 0)) * 9, -1, 1)]; },
    extra(M, cor) {
      const c = (p, n, a, t, v) => v === 1 ? COR('#6b5f52') : v === 2 ? COR('#d9853a') : gt[0]; orelhas(M, [[.026, .308, .188, .021], [.031, .328, .188, .0155], [.036, .348, .186, .003]], c, COR('#dba094'), { ref: [.86, 0, -.5], face: [.5, 0, .86], esp: .26 }); M.peca(new THREE.SphereGeometry(.0055, 6, 4), M4(0, .271, .2695, 0, 0, 0, 1.1, .8, .7), 'cabeca', COR('#d98a86'), true);
      M.tubo([[0, .23, -.185, .014, .014, 'rabo'], [0, .26, -.235, .0135, .0135], [0, .32, -.27, .0135, .0135, 'rabo+rabo2'], [0, .385, -.27, .0135, .0135, 'rabo2'], [0, .425, -.24, .007, .007]], { solto: 1, n: 7, sub: 2, cor: (p, n, a, t, v) => v === 1 ? cz(COR('#54483d'), gt[1], .5 + .5 * Math.sin(t * 12)) : c(p, n, a, t, v) }); for (const s of [1, -1]) for (const k of [0, 1]) M.peca(new THREE.CylinderGeometry(.0004, .0008, .055, 3), M4(.038 * s, .266 - k * .007, .25, 0, 0, s * (1.45 + k * .22)), 'cabeca', ALVO, true); lingua(M, .257, .25, .006, .02);
    },
  });

  /* ---------- aves ---------- */
  const ave = c => {
    const V = c.piv, ossos = [['raiz', null, 0, ...V.tronco], ['tronco', 'raiz', 0, ...V.tronco], ['pesc', 'tronco', 0, ...V.pesc], ['pesc2', 'pesc', 0, ...V.pesc2], ['cabeca', 'pesc2', 0, ...V.cabeca], ['boca', 'cabeca', 0, ...V.boca], ['olhos', 'cabeca', 0, c.olho[1], c.olho[2]], ['asaE', 'tronco', ...c.ombro], ['asaD', 'tronco', -c.ombro[0], c.ombro[1], c.ombro[2]], ['rabo', 'tronco', 0, ...V.rabo]], pernas = [], q = c.perna;
    ['E', 'D'].forEach((d, i) => { const s = i ? -1 : 1, h = [q.x * s, ...q.h], j = [q.x * s, ...q.j], f = [q.x * s, ...q.f]; ossos.push(['P1' + d, 'raiz', ...h], ['P2' + d, 'P1' + d, ...j], ['PE' + d, 'P2' + d, ...f]); pernas.push(['P1' + d, 'P2' + d, 'PE' + d, h, j, f, i * .5]); });
    return new Modelo({
      ...c, ossos, pernas, ave: 1, pePose: null, faz(M) {
        const cor = c.cor; M.tubo(c.corpo.map(([z, y, a, b]) => [0, y, z, a, b, 'tronco']), { n: 14, nl: 7, k: c.k, cor }); M.tubo([...c.pesc, ...c.cab].map(([y, z, a, b], i) => [0, y, z, a, b, i === 0 ? 'pesc+tronco' : i < c.pesc.length - 1 ? i === 1 ? 'pesc' : 'pesc+pesc2' : i === c.pesc.length - 1 ? 'pesc2+cabeca' : 'cabeca']), { n: 10, nl: 6, k: c.k, cor });
        for (const s of [1, -1]) { const d = s > 0 ? 'E' : 'D', x = q.x * s; M.tubo([[x, q.h[0], q.h[1], q.r[0], q.r[0] * 1.25, 'P1' + d], [x, mix(q.h[0], q.j[0], .5), mix(q.h[1], q.j[1], .5), q.r[0] * .72, q.r[0] * .8], [x, ...q.j, q.r[1] * 1.25, q.r[1] * 1.25, 'P1' + d + '+P2' + d], [x, ...q.f, q.r[1], q.r[1], 'P2' + d]], { n: 6, nl: 4, sub: 1, k: c.k, cor: (p, n, a, t, v) => [c.corPerna, cor(p, n, a, t, v).isColor ? cor(p, n, a, t, v) : cor(p, n, a, t, v)[1], lim((t - 1.45) * 2, -1, 1)] });
          const D = q.dedo; if (c.membrana) M.tubo([[x, q.f[0], q.f[1] - D * .15, q.r[1], q.r[1] * .7, 'PE' + d], [x, .006, q.f[1] + D * .35, D * .26, .006], [x, .005, q.f[1] + D, D * .5, .004]], { solto: 1, n: 6, nl: 4, sub: 1, cap: [.3, .1], cor: c.corPerna }); else for (const [g, l] of [[0, 1], [.55, .85], [-.55, .85], [Math.PI, .5]]) M.tubo([[x, q.f[0] * .7, q.f[1], q.r[1] * .9, q.r[1] * .8, 'PE' + d], [x + Math.sin(g) * D * l, .003, q.f[1] + Math.cos(g) * D * l, q.r[1] * .45, q.r[1] * .4]], { solto: 1, n: 4, sub: 1, cor: c.corPerna, perto: 1, ref: V3(Math.cos(g), 0, -Math.sin(g)) });
          M.tubo(c.asa.map(([y, z, dx, h], i) => [(c.ombro[0] + dx) * s, y, z, c.espAsa, h, 'asa' + d]), { solto: 1, n: 8, nl: 5, sub: 2, cap: [.6, .3], cor: c.corAsa || cor });
          const [ex, ey, ez, er] = c.olho; M.peca(new THREE.SphereGeometry(er, 7, 5), M4(ex * s, ey, ez, 0, 0, 0, .5, 1, 1), 'olhos', c.corOlho || [COR('#0b0806'), COR('#0b0806'), 3], true);
        } c.extra(M, cor);
      },
    });
  };
  const bico = (M, y, z, w, l, cor, chato = 1) => { M.tubo([[0, y, z, w * chato, w, 'cabeca'], [0, y - w * .1, z + l * .5, w * .75 * chato, w * .62], [0, y - w * .55, z + l, w * .22 * chato * chato, w * .2]], { solto: 1, n: 6, nl: 4, sub: 1, cap: [0, .5], cor }); M.tubo([[0, y - w * .7, z, w * .7 * chato, w * .3, 'boca'], [0, y - w * .85, z + l * .8, w * .3 * chato, w * .15]], { solto: 1, n: 5, sub: 1, cor, perto: 1 }); };
  const AMAR = COR('#e0a52e'), LARAN = COR('#e88a26'), CRISTA = COR('#c9281f');
  /* ----- galinha: 0 vermelha, 1 branca, 2 preta, 3 carijó, 4 amarela ----- */
  const gl = [['#a5521f', '#6f3012'], ['#f2ece0', '#d9cfbc'], ['#26262c', '#1f4038'], ['#e8e4dc', '#4a4644'], ['#d39a4a', '#a86a2a']].map(l => l.map(COR));
  const corGal = (p, n, a, t, v) => { const [e, c] = gl[v]; if (p.z > .106 && p.y > .315) return [CRISTA, cz(e, c, .2), lim((p.z - .128 - Math.max(0, p.y - .335) * 1.5) * 60, -1, 1)]; if (v === 3) return cz(e, c, .12 + .75 * suave(.3, .75, ruido(p.z * 120 + p.x * 80, p.y * 130)) * suave(.3, .24, p.y) + .15 * suave(.24, .3, p.y)); return cz(e, c, .15 + .5 * ruido(p.z * 45 + p.x * 30, p.y * 60) + (p.z < -.1 ? .3 : 0) - (p.y > .25 && v !== 2 ? .3 : 0)); };
  const ga = { alto: .42, raio: .16, tol: .03, lod: 9, k: .035, piv: { tronco: [.17, 0], pesc: [.225, .08], pesc2: [.275, .1], cabeca: [.32, .112], boca: [.325, .14], rabo: [.23, -.1] }, ombro: [.072, .225, .055], espAsa: .013, corPerna: AMAR, comer: [0.55, 0.58, 1.2], anda: { passo: .3, ar: .42, alto: .035 }, corre: { passo: .55, ar: .5, alto: .05 }, vel: .38, foge: 2.2, olhar: 1.2, muzzle: [.32, .175] };
  B.galinha = ave({
    ...ga, corpo: [[-.15, .24, .022, .03], [-.115, .225, .05, .055], [-.05, .202, .074, .078], [.02, .188, .08, .086], [.075, .194, .068, .076], [.115, .212, .034, .045]], pesc: [[.215, .07, .047, .057], [.26, .094, .031, .036], [.3, .108, .0225, .025]], cab: [[.325, .113, .022, .0235], [.333, .128, .022, .022], [.329, .142, .014, .015]],
    perna: { x: .036, h: [.155, .005], j: [.085, -.014], f: [.012, .004], r: [.034, .0065], dedo: .05 }, asa: [[.232, .06, 0, .03], [.218, .01, .008, .055], [.208, -.06, .003, .048], [.212, -.13, -.018, .018]], olho: [.0185, .337, .131, .005], cor: corGal,
    extra(M, cor) { bico(M, .328, .15, .0095, .026, AMAR); M.tubo([[0, .345, .108, .0045, .008, 'cabeca'], [0, .358, .12, .004, .017], [0, .356, .137, .004, .011], [0, .345, .149, .003, .005]], { solto: 1, n: 6, nl: 4, sub: 2, cor: CRISTA, forma: (a, t) => 1 + .3 * Math.sin(t * 11) * Math.cos(a) }); for (const s of [1, -1]) fita(M, [[.006 * s, .317, .145, .005, .003, 'cabeca'], [.007 * s, .302, .146, .007, .004], [.007 * s, .293, .145, .003, .003]], CRISTA, { perto: 1 });
      for (let i = 0; i < 5; i++) { const s = (i - 2) / 2; M.tubo([[s * .02, .23, -.11, .012, .03, 'rabo'], [s * .035, .285, -.165, .009, .038], [s * .042, .335, -.2 + Math.abs(s) * .012, .004, .022]], { solto: 1, n: 5, nl: 4, sub: 2, cor: (p, n, a, t, v) => cz(gl[v][1], gl[v][0], v === 3 ? .5 + .5 * Math.sin(t * 9) : v === 1 ? .7 : .25), perto: i % 2 }); } },
  });
  /* ----- galo ----- */
  const gv = [['#8f2f12', '#e08a2a', '#143c34'], ['#f0e9da', '#f6d489', '#2a2a30']].map(l => l.map(COR));
  B.galo = ave({
    ...ga, alto: .6, foge: 2, piv: { tronco: [.24, 0], pesc: [.32, .085], pesc2: [.39, .115], cabeca: [.455, .135], boca: [.46, .165], rabo: [.32, -.11] }, ombro: [.08, .31, .06], corpo: [[-.16, .33, .025, .035], [-.12, .315, .053, .06], [-.05, .288, .078, .085], [.02, .272, .086, .096], [.08, .283, .075, .09], [.125, .305, .038, .055]], pesc: [[.3, .075, .055, .07], [.365, .108, .04, .049], [.425, .128, .028, .032]], cab: [[.46, .137, .025, .027], [.47, .155, .024, .025], [.465, .172, .015, .016]],
    perna: { x: .042, h: [.23, .005], j: [.125, -.018], f: [.014, .004], r: [.042, .008], dedo: .062 }, asa: [[.315, .065, 0, .035], [.3, .01, .01, .062], [.288, -.07, .003, .052], [.29, -.145, -.02, .018]], olho: [.0205, .475, .157, .0055], muzzle: [.455, .215], comer: [0.6, 0.57, 1.2], anda: { passo: .4, ar: .4, alto: .05 }, corre: { passo: .7, ar: .5, alto: .07 },
    cor: (p, n, a, t, v) => { const [e, c, r] = gv[v]; if (p.z > .13 && p.y > .445) return [CRISTA, c, lim((p.z - .152 - Math.max(0, p.y - .475) * 1.5) * 50, -1, 1)]; if (p.y > .3 && p.z > .03) return cz(c, e, suave(.36, .3, p.y) * .7 + ruido(p.x * 90, p.z * 90) * .3); return p.y < .25 || p.z > .09 ? cz(r, e, .1) : cz(e, r, ruido(p.z * 40, p.y * 40) * .35 + suave(.27, .24, p.y) * .5); }, corAsa: (p, n, a, t, v) => cz(gv[v][0], gv[v][2], suave(1.2, 2.4, t)),
    extra(M) { bico(M, .464, .182, .011, .032, AMAR); M.tubo([[0, .48, .128, .006, .012, 'cabeca'], [0, .51, .135, .0055, .032], [0, .515, .158, .0055, .03], [0, .495, .18, .004, .012]], { solto: 1, n: 7, nl: 4, sub: 3, cor: CRISTA, forma: (a, t) => 1 + .32 * Math.sin(t * 11) * Math.max(0, Math.cos(a)) }); for (const s of [1, -1]) fita(M, [[.008 * s, .452, .176, .007, .005, 'cabeca'], [.01 * s, .43, .18, .01, .006], [.009 * s, .41, .178, .004, .004]], CRISTA);
      for (let i = 0; i < 9; i++) { const s = (i - 4) / 4, h = 1 - Math.abs(s) * .45; M.tubo([[s * .02, .32, -.12, .01, .025, 'rabo'], [s * .045, .32 + .13 * h, -.2, .008, .03], [s * .062, .32 + .17 * h, -.29, .007, .028], [s * .07, .32 + .09 * h, -.36, .005, .018], [s * .07, .3 - .02 * h, -.385, .002, .005]], { solto: 1, n: 5, nl: 4, sub: 2, cor: (p, n, a, t, v) => cz(gv[v][2], COR('#2f7a64'), v ? .1 : .5 * ruido(t * 3, i)), perto: i % 2 }); } },
  });
  /* ----- pintinho ----- */
  B.pintinho = ave({
    alto: .13, raio: .08, tol: .014, lod: 6, k: .014, piv: { tronco: [.05, 0], pesc: [.066, .018], pesc2: [.075, .024], cabeca: [.083, .028], boca: [.087, .045], rabo: [.056, -.03] }, ombro: [.029, .06, .012], espAsa: .005, corPerna: COR('#e39a4a'), comer: [0.5, 0.71, 1.1], anda: { passo: .1, ar: .45, alto: .012 }, corre: { passo: .2, ar: .5, alto: .02 }, vel: .25, foge: 1.3, olhar: 1.1, muzzle: [.085, .062],
    corpo: [[-.042, .058, .008, .009], [-.03, .056, .023, .023], [-.005, .052, .032, .031], [.02, .054, .029, .029], [.036, .06, .015, .017]], pesc: [[.064, .018, .023, .024], [.076, .024, .019, .019]], cab: [[.088, .028, .021, .021], [.091, .038, .018, .018], [.09, .046, .009, .01]], perna: { x: .014, h: [.042, .002], j: [.024, -.005], f: [.005, .001], r: [.01, .0026], dedo: .018 }, asa: [[.062, .012, 0, .01], [.056, -.006, .003, .014], [.054, -.026, -.004, .006]], olho: [.0165, .093, .039, .0038],
    cor: (p, n, a, t, v) => cz(COR(['#f4cf57', '#e9b84a', '#b98a52'][v]), COR('#fff0b0'), suave(.2, -.8, n.y) * .5), extra(M) { bico(M, .087, .049, .0058, .012, COR('#e08a3a')); },
  });
  /* ----- ganso: 0 branco, 1 pardo ----- */
  const gn = [['#f5f2ea', '#e2ddd0'], ['#8a7f72', '#efe9dc']].map(l => l.map(COR));
  B.ganso = ave({
    alto: .8, raio: .28, tol: .05, lod: 13, k: .06, piv: { tronco: [.28, 0], pesc: [.36, .15], pesc2: [.52, .235], cabeca: [.69, .24], boca: [.705, .275], rabo: [.34, -.2] }, ombro: [.105, .36, .1], espAsa: .022, corPerna: LARAN, membrana: 1, comer: [0.3, 0.42, 1.25], anda: { passo: .42, ar: .42, alto: .045 }, corre: { passo: .7, ar: .5, alto: .06 }, vel: .4, foge: 1.8, olhar: 1.3, muzzle: [.7, .36],
    corpo: [[-.3, .365, .02, .018], [-.24, .345, .065, .055], [-.1, .31, .12, .125], [.05, .29, .13, .142], [.15, .31, .1, .115], [.215, .34, .045, .06]], pesc: [[.35, .13, .068, .09], [.44, .205, .04, .048], [.55, .236, .03, .033], [.66, .235, .028, .031]], cab: [[.705, .24, .032, .035], [.718, .272, .031, .032], [.708, .3, .02, .022]],
    perna: { x: .062, h: [.24, -.02], j: [.12, -.05], f: [.016, -.01], r: [.058, .011], dedo: .1 }, asa: [[.375, .11, 0, .05], [.35, .02, .012, .09], [.345, -.1, .002, .08], [.36, -.23, -.04, .03]], olho: [.0275, .725, .275, .008],
    cor: (p, n, a, t, v) => cz(gn[v][0], gn[v][1], v ? suave(.3, -.4, n.y) * suave(.5, .42, p.y) + (ruido(p.z * 40, p.y * 25) > .6 ? .25 : 0) : suave(.4, -.9, n.y)), corAsa: (p, n, a, t, v) => cz(gn[v][0], v ? COR('#5a5048') : gn[v][1], .5 + .5 * Math.sin(p.y * 130 + p.z * 45)),
    extra(M, cor) { bico(M, .705, .305, .019, .062, LARAN, 1.05); M.tubo([[0, .35, -.22, .06, .03, 'rabo'], [0, .375, -.31, .055, .014], [0, .39, -.37, .025, .006]], { solto: 1, n: 7, nl: 4, sub: 1, cor }); },
  });
  /* ----- pato em terra: 0 branco, 1 macho de cabeça verde, 2 fêmea parda ----- */
  const pt = [['#f4f0e6', '#f4f0e6', '#e6e0d2'], ['#a49c94', '#1f5f44', '#5a4a3e'], ['#94714c', '#8a6744', '#5f452e']].map(l => l.map(COR));
  B.pato = ave({
    alto: .42, raio: .18, tol: .035, lod: 10, k: .035, piv: { tronco: [.15, 0], pesc: [.2, .09], pesc2: [.27, .125], cabeca: [.335, .135], boca: [.345, .165], rabo: [.185, -.13] }, ombro: [.064, .205, .06], espAsa: .013, corPerna: LARAN, membrana: 1, comer: [0.4, 0.45, 1.15], anda: { passo: .24, ar: .42, alto: .028 }, corre: { passo: .42, ar: .5, alto: .035 }, vel: .3, foge: 1.6, olhar: 1.2, muzzle: [.335, .22],
    corpo: [[-.19, .205, .015, .014], [-.15, .19, .042, .037], [-.06, .168, .074, .076], [.035, .158, .079, .084], [.095, .172, .06, .068], [.13, .19, .028, .036]], pesc: [[.19, .075, .043, .053], [.24, .115, .027, .031], [.3, .128, .0235, .026]], cab: [[.343, .132, .026, .028], [.352, .155, .0265, .027], [.345, .176, .017, .017]],
    perna: { x: .04, h: [.125, -.02], j: [.062, -.035], f: [.01, -.01], r: [.034, .0075], dedo: .062 }, asa: [[.21, .065, 0, .028], [.196, .01, .008, .05], [.192, -.06, .002, .045], [.2, -.14, -.022, .016]], olho: [.0235, .357, .158, .0052],
    cor: (p, n, a, t, v) => { const [c, h, d] = pt[v]; if (v === 1 && p.y > .2 && p.z > .07) return p.y > .262 ? h : p.y > .25 ? ALVO : cz(COR('#6b3f2a'), c, .2); return v ? cz(c, d, ruido(p.z * 60, p.y * 40 + p.x * 40) * .6 + (v === 1 && p.z > .07 ? .5 : 0)) : cz(c, d, suave(.4, -.9, n.y)); }, corAsa: (p, n, a, t, v) => v === 1 && t > 1.6 && t < 2.3 ? COR('#2f5aa8') : cz(pt[v][0], pt[v][2], .4 + .3 * Math.sin(p.y * 190 + p.z * 60)),
    extra(M, cor) { bico(M, .343, .18, .013, .05, (p, n, a, t, v) => v === 1 ? COR('#d6b62e') : LARAN, 1.5); M.tubo([[0, .195, -.14, .036, .018, 'rabo'], [0, .215, -.2, .03, .008], [0, .228, -.235, .012, .004]], { solto: 1, n: 6, nl: 4, sub: 1, cor }); },
  });
  return B;
};
})();

/* ---------- comportamento ---------- */
/* jeito: medo (raio em que foge de quem corre), vem (vai cheirar), segue; som; textos do carinho; gesto e duração */
const JEITO = {
  vaca: { nome: 'vaca', artigo: 'a', vem: 1, som: 'mugido', gesto: ['lambe', 3.4], pasta: .7, deita: .1, solido: .55, txt: ['A vaca lambeu a sua mão. Língua áspera!', 'Ela fechou os olhos de contente', 'Muuu! Quer mais carinho atrás da orelha'] },
  bezerro: { nome: 'bezerro', artigo: 'o', vem: 1, som: 'mugidinho', gesto: ['lambe', 2.6], pasta: .5, deita: .15, solido: .32, txt: ['O bezerro tentou mamar no seu dedo', 'Que focinho molhado!', 'Ele ficou todo serelepe'] },
  ovelha: { nome: 'ovelha', artigo: 'a', medo: 4, som: 'balido', gesto: ['encosta', 2.6], pasta: .72, deita: .08, bando: 1, txt: ['Bééé! Ela gostou do cafuné', 'A ovelha encostou a cabeça em você', 'Macia que nem travesseiro'] },
  cabra: { nome: 'cabra', artigo: 'a', vem: 1, som: 'balidinho', gesto: ['pula', 1.7], pasta: .55, deita: .06, txt: ['A cabra deu um pulo de alegria', 'Cuidado: ela quer comer a sua camisa', 'Barbicha aprovada!'] },
  porca: { nome: 'porca', artigo: 'a', som: 'ronco', gesto: ['tomba', 7.5], pasta: .5, tomba: .3, solido: .42, txt: ['Ela se jogou no chão pedindo coceira na barriga', 'Oinc! Barriga para cima é sinal de amizade', 'A porca suspirou de felicidade'] },
  leitao: { nome: 'leitão', artigo: 'o', medo: 2.4, lider: 'porca', som: 'ronquinho', gesto: ['gira', 1.6], pasta: .5, txt: ['O leitão rodopiou de alegria', 'Oinc, oinc! Rabinho a mil', 'Ele quer brincar de pega-pega'] },
  galinha: { nome: 'galinha', artigo: 'a', medo: 3, som: 'cacarejo', gesto: ['asas', 1.6], pasta: .7, txt: ['Có có có! Ela veio ver se tem milho', 'A galinha estufou as penas', 'Hoje tem ovo caipira'] },
  galo: { nome: 'galo', artigo: 'o', medo: 1.8, som: 'galo', gesto: ['canta', 2.6], pasta: .4, txt: ['Cocoricóóó!', 'O galo cantou só para você', 'Ele manda no terreiro'] },
  pintinho: { nome: 'pintinho', artigo: 'o', medo: 1.6, lider: 'galinha', som: 'piu', gesto: ['asas', 1.4], pasta: .55, txt: ['Piu, piu! Cabe na palma da mão', 'O pintinho piou contente', 'Que bolinha de penugem!'] },
  cavalo: { nome: 'cavalo', artigo: 'o', vem: 1, som: 'relincho', gesto: ['nega', 2.8], pasta: .65, solido: .55, txt: ['O cavalo baixou a cabeça para o carinho', 'Ele bufou quentinho na sua mão', 'Trote amigo garantido'] },
  ganso: { nome: 'ganso', artigo: 'o', som: 'grasnado', gesto: ['asas', 2], pasta: .5, bravo: 1, txt: ['O ganso abriu as asas: quem manda aqui é ele', 'Honk! Hoje ele está de bom humor', 'Ele deixou passar a mão. Raro!'] },
  pato: { nome: 'pato', artigo: 'o', medo: 2.4, som: 'quaque', gesto: ['asas', 1.7], pasta: .5, txt: ['Quac! Rabinho balançando', 'O pato pediu mais um pãozinho', 'Ele te seguiria até a lagoa'] },
  gato: { nome: 'gato', artigo: 'o', som: 'miado', gesto: ['rola', 5], pasta: 0, deita: .45, txt: ['O gato rolou no chão, ronronando', 'Miau. Pode continuar', 'Ele escolheu você'] },
  cachorro: { nome: 'cachorro', artigo: 'o', segue: 1, som: 'latido', gesto: ['festa', 3.2], pasta: .1, deita: .3, txt: ['O caramelo pulou de alegria!', 'Melhor amigo do pescador', 'Rabo abanando a mil por hora'] },
};
const voltaA = a => Math.atan2(Math.sin(a), Math.cos(a)), rumoA = (de, x, z) => Math.atan2(x - de.x, z - de.z);

class Bichos {
  /* o: { cena, alt, obst, g_, piso?, som? }. som(nome, k): se vier, os bichos também fazem barulho sozinhos quando o pescador está por perto */
  constructor(o, lista) {
    this.o = o; Bichos.M ||= fazBichos(); this.mat = Massa.material(o.g_, true); this.casas = new Casas(o.obst); this.l = []; this.vP = 0; this.uP = null; this.tS = 4; this.cor_ = []; this.fila = 0; const vistos = {};
    for (const e of lista) {
      const M = Bichos.M[e.tipo]; if (!M) { console.warn('bicho desconhecido', e.tipo); continue; } const a = Bichos.area(e.area), nv = { vaca: 2, bezerro: 3, cavalo: 3, cabra: 3, porca: 2, leitao: 4, galinha: 5, galo: 2, pintinho: 3, ganso: 2, pato: 3, gato: 3 }[e.tipo] || 1;
      for (let i = 0; i < (e.n ?? 1); i++) {
        const k = vistos[e.tipo] = (vistos[e.tipo] ?? -1) + 1, b = new Ser(o, M, (e.op?.v ?? k) % nv, this.mat, (e.op?.esc || 1) * (.94 + Math.random() * .12)); Object.assign(b, { tipo: e.tipo, J: JEITO[e.tipo], a, raio: M.raio * b.e, est: 'para', tE: Math.random() * 5, vA: 0, yA: 0, gx: 0, gz: 0, tD: Math.random() * .3, baixa: 0, olhaK: 0, oy: 0, op_: 0, deK: 0, toK: 0, calma: Math.random() * 6, gesto: null, orelha: 0, tO: Math.random() * 4, bica: 0, raiva: 0, n: k });
        b.info = { tipo: b.tipo, nome: b.J.nome, artigo: b.J.artigo, feito: false }; Object.defineProperty(b.info, 'b', { value: b }); let x, z, t = 0; do { [x, z] = a.sorte(); } while (t++ < 90 && !this.cabe(b, x, z, true)); if (e.op?.parado) b.fixo = 1; b.poe(x, z, e.op?.rumo ?? Math.random() * TAU); b.yA = b.yaw; if (b.J.solido) { b.ob = [x, z, b.J.solido * b.e]; b.ob.bicho = 1; o.obst.push(b.ob); } this.l.push(b);
      }
    }
    for (const b of this.l) if (b.J.lider) { const c = this.l.filter(q => q.tipo === b.J.lider).sort((p, q) => p.p.distanceToSquared(b.p) - q.p.distanceToSquared(b.p))[0]; if (c && c.p.distanceTo(b.p) < 40) { b.lider = c; b.lug = (c.seg = (c.seg || 0) + 1) - 1; b.atras = b.lug ? c.ult : c; c.ult = b; if (b.tipo === 'pintinho') b.atras = null; const a = Math.random() * TAU, d = c.raio + .3 + b.lug * .12; for (let k = 0; k < 12; k++) { const x = c.p.x + Math.sin(a + k) * d, z = c.p.z + Math.cos(a + k) * d; if (this.cabe(b, x, z, true)) { b.poe(x, z, c.yaw); break; } } } }
    lista.forEach(e => { if (e.op?.dono) this.l.filter(b => b.tipo === e.tipo).slice(-(e.n ?? 1)).forEach(b => { b.lider = b.atras = e.op.dono; b.lug = 0; b.calma = 1e9; const d = e.op.dono; b.poe(d.p.x - Math.sin(d.yaw) * .9, d.p.z - Math.cos(d.yaw) * .9, d.yaw); }); });
    /* corações do carinho */
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 34); x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(-34, -4, -18, -28, 0, -12); x.bezierCurveTo(18, -28, 34, -4, 0, 20); x.fillStyle = '#e8364f'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#ffd9dd'; x.stroke(); x.beginPath(); x.ellipse(-10, -9, 4, 6, .6, 0, TAU); x.fillStyle = 'rgba(255,255,255,.75)'; x.fill();
    const tx = o.g_(new THREE.CanvasTexture(c)); tx.colorSpace = THREE.SRGBColorSpace; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(o.g_(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }))); s.visible = false; s.layers.set(SEM_REFLEXO); s.renderOrder = 6; o.cena.add(s); this.cor_.push({ s, t: 9 }); }
  }
  static area(a) { // retângulo [x0, z0, x1, z1] ou círculo { x, z, r }
    if (Array.isArray(a)) { const x0 = Math.min(a[0], a[2]), x1 = Math.max(a[0], a[2]), z0 = Math.min(a[1], a[3]), z1 = Math.max(a[1], a[3]); return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, dentro: (x, z, m = 0) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m, sorte: () => [mix(x0, x1, Math.random()), mix(z0, z1, Math.random())] }; }
    return { cx: a.x, cz: a.z, dentro: (x, z, m = 0) => Math.hypot(x - a.x, z - a.z) < a.r - m, sorte: () => { const g = Math.random() * TAU, q = Math.sqrt(Math.random()) * a.r; return [a.x + Math.sin(g) * q, a.z + Math.cos(g) * q]; } };
  }
  cabe(b, x, z, nasce) {
    const p = b.p, r = b.raio; if (!(b.est === 'segue' && !nasce) && !b.a.dentro(x, z, Math.min(r * .8, .5)) && !(!nasce && !b.a.dentro(p.x, p.z, Math.min(r * .8, .5)) && Math.hypot(x - b.a.cx, z - b.a.cz) < Math.hypot(p.x - b.a.cx, p.z - b.a.cz))) return false;
    if (this.o.alt(x, z) < .1 || !this.casas.livre(x, z, r * .75, nasce ? undefined : p.x, p.z)) return false;
    for (const c of this.l) if (c !== b) { const d = (c.p.x - x) ** 2 + (c.p.z - z) ** 2, q = (c.raio + r) * (b.lider ? .62 : .85); if (d < q * q && (nasce || d < (c.p.x - p.x) ** 2 + (c.p.z - p.z) ** 2)) return false; }
    const P = this.uP; if (P && !nasce) { const d = (P.x - x) ** 2 + (P.z - z) ** 2, q = Math.min(r, .5) + .42; if (d < q * q && d < (P.x - p.x) ** 2 + (P.z - p.z) ** 2) return false; } return true;
  }
  vai(b, est, t) { b.est = est; b.tE = t; }
  meta(b, longe = 7) { for (let i = 0; i < 14; i++) { const [x, z] = b.a.sorte(); if (Math.hypot(x - b.p.x, z - b.p.z) < longe && this.cabe(b, x, z, true)) { b.gx = x; b.gz = z; return true; } } return false; }
  /* o que fazer agora */
  decide(b, P, dP) {
    const J = b.J, r = Math.random(); if (b.fixo) return this.vai(b, r < J.pasta ? 'come' : 'para', 5 + r * 8); if (b.tipo === 'galo' && r < .16) { b.gesto = { n: 'canta', t: 0, T: 2.6 }; if (P) this.som(b, 'galo', dP); return this.vai(b, 'para', 3); }
    if (b.est !== 'deita' && r < (J.deita || 0)) return this.vai(b, 'deita', 14 + Math.random() * 25); if (b.est !== 'tomba' && J.tomba && r < J.tomba) return this.vai(b, 'tomba', 14 + Math.random() * 16); const q = Math.random();
    if (/come|para/.test(b.est) && q < .5 && this.meta(b, J.bando ? 5 : 8 * Math.min(1, .35 + b.mod.alto))) return this.vai(b, 'anda', 14); this.vai(b, q < J.pasta + .1 ? 'come' : 'para', 3 + Math.random() * 7 * (b.mod.ave ? .5 : 1));
  }
  som(b, n, dP) { if (this.o.som && dP < 24) this.o.som(n, lim(1.15 - dP / 22, .1, 1)); }

  /* para onde ir e em que velocidade */
  passo(b, dt, P) {
    const J = b.J, M = b.mod, p = b.p, dP = P ? Math.hypot(P.x - p.x, P.z - p.z) : 99, corre = this.vP > 3; b.tE -= dt; b.calma -= dt; let v = 0, tx, tz, para = .12; const g = b.gesto;
    if (g) { g.t += dt; if (g.t > g.T) { b.gesto = null; if (b.est === 'gesto') this.vai(b, 'para', 1.5); } }
    else {
      if (J.medo && P && dP < J.medo && (corre || dP < .75 && this.vP > 1) && b.est !== 'foge') { if (b.est !== 'segue') this.som(b, J.som, dP); this.vai(b, 'foge', 1.3 + Math.random()); }
      else if (J.vem && P && dP < 7 && dP > .5 && b.calma < 0 && !corre && !/deita|vem|cheira/.test(b.est) && !b.fixo && b.a.dentro(p.x + (P.x - p.x) * .3, p.z + (P.z - p.z) * .3)) { b.calma = 18 + Math.random() * 25; this.vai(b, 'vem', 14); }
      else if (J.segue && P && dP < 9 && b.calma < 0 && b.est !== 'segue' && !b.fixo) { this.vai(b, 'segue', 22 + Math.random() * 14); this.som(b, J.som, dP); }
      if (b.lider && !/foge|gesto/.test(b.est)) { // leitões em fila, pintinhos em volta
        const c = b.lider, a = b.atras, dc = Math.hypot(c.p.x - p.x, c.p.z - p.z), k = c.raio + b.raio; if (a && c.vel > .05) { const f = (a.raio + b.raio) * (a === c ? .95 : 1.15); b.gx = a.p.x - Math.sin(a.yaw) * f; b.gz = a.p.z - Math.cos(a.yaw) * f; b.est = 'fila'; b.tE = .6; } else if (dc > k + 1.1 + b.lug * .1 && b.est !== 'fila' || b.est === 'fila' && b.tE < 0 && dc > k + 1) { const s = c.toK > .5 ? c.yaw + Math.PI / 2 * -1 : b.n * 2.4 + Math.floor(b.t / 9); b.gx = c.p.x + Math.sin(s) * (k + .25) + Math.sin(c.yaw) * ((b.lug % 5) - 2) * .14; b.gz = c.p.z + Math.cos(s) * (k + .25) + Math.cos(c.yaw) * ((b.lug % 5) - 2) * .14; b.est = 'fila'; b.tE = 2.5; }
      }
      if (b.tE < 0) { if (b.est === 'vem') this.vai(b, 'cheira', 4); else { if (/cheira|segue/.test(b.est)) b.calma = 16 + Math.random() * 22; this.decide(b, P, dP); } }
      switch (b.est) {
        case 'anda': tx = b.gx; tz = b.gz; v = M.vel; break;
        case 'fila': { tx = b.gx; tz = b.gz; const d = Math.hypot(tx - p.x, tz - p.z); v = lim(d * 1.6, M.vel * .5, M.foge * .8); para = b.raio * .35; if (d < para && !(b.atras && b.lider.vel > .05)) { b.yA = b.lider.toK > .5 ? b.lider.yaw + Math.PI / 2 : b.yA; this.vai(b, Math.random() < .7 ? 'come' : 'para', 2 + Math.random() * 4); } break; }
        case 'vem': { const lon = M.muzzle[1] * b.e + .5; if (!P || dP > 10) { this.vai(b, 'para', 1); break; } if (dP < lon + .12) { this.vai(b, 'cheira', 5 + Math.random() * 3); this.som(b, J.som, dP); } else { tx = P.x; tz = P.z; v = M.vel * (dP > lon + 1 ? 1.05 : .6); } break; }
        case 'cheira': if (dP > 4) this.vai(b, 'para', .5); else { const y = rumoA(p, P.x, P.z); if (Math.abs(voltaA(y - b.yaw)) > .5) b.yA = y; } break;
        case 'segue': if (!P || dP > 24) { this.vai(b, 'para', 1); break; } if (dP > (b.vel > .1 ? 2 : 3)) { tx = P.x; tz = P.z; v = lim((dP - 1.4) * .9, M.vel * .7, M.foge); } else if (Math.abs(voltaA(rumoA(p, P.x, P.z) - b.yaw)) > .9) b.yA = rumoA(p, P.x, P.z); break;
        case 'foge': { const y = P ? rumoA(P, p.x, p.z) : b.yaw; tx = p.x + Math.sin(y + Math.sin(b.n * 3) * .4) * 3; tz = p.z + Math.cos(y + Math.sin(b.n * 3) * .4) * 3; v = M.foge; break; }
      }
    }
    if (g && P && g.vira !== 0 && dP < 4) b.yA = rumoA(p, P.x, P.z);
    if (v && Math.hypot(tx - p.x, tz - p.z) < para) { v = 0; if (b.est === 'anda') this.vai(b, 'come', 4 + Math.random() * 8); }
    if (b.deK > .06 || b.toK > .06) v = 0; b.tD -= dt;
    if (v && b.tD < 0) { // escolhe a direção livre mais próxima da que quer
      b.tD = .16 + Math.random() * .1; const y = rumoA(p, tx, tz), lon = b.raio * .8 + .15 + v * .35; let ok = false; for (const d of [0, .45, -.45, .9, -.9, 1.5, -1.5, 2.3, -2.3]) { const s = d * (b.n % 2 ? 1 : -1), a = y + s; if (this.cabe(b, p.x + Math.sin(a) * lon, p.z + Math.cos(a) * lon)) { b.yA = a; ok = true; break; } } b.preso = ok ? 0 : (b.preso || 0) + 1; if (!ok) { b.vA = v = 0; if (b.est === 'foge') b.yA = y; if (b.preso > 3 && b.est !== 'segue') { this.vai(b, 'para', 1 + Math.random() * 2); b.preso = 0; } }
    } else if (v && b.preso) v = 0;
    const dy = voltaA(b.yA - b.yaw), gm = (M.ave || M.alto < .5 ? 4.5 : 1.5) * (b.est === 'foge' ? 1.8 : 1); b.giro = mix(b.giro, lim(dy * 3, -gm, gm), Math.min(1, dt * 7)); b.yaw += b.giro * dt; v *= Math.abs(dy) > 1.1 ? .12 : 1 - Math.abs(dy) * .45; b.vel += lim(v - b.vel, -dt * (2.2 + M.foge), dt * (1 + M.foge)); if (v === 0 && b.vel < .03) b.vel = 0;
    if (b.vel > 0) { const x = p.x + Math.sin(b.yaw) * b.vel * dt, z = p.z + Math.cos(b.yaw) * b.vel * dt; if (this.cabe(b, x, z)) { p.x = x; p.z = z; } else { b.vel *= .5; b.tD = Math.min(b.tD, .03); } } if (b.ob) { b.ob[0] = p.x; b.ob[1] = p.z; }
    const y = b.chao(p.x, p.z); p.y = Math.abs(y - p.y) > .6 ? y : mix(p.y, y, Math.min(1, dt * 12)); b.dP = dP;
  }

  /* corpo: pernas, cabeça, orelhas, rabo, gestos */
  pose(b, dt, P) {
    const M = b.mod, J = b.J, g = b.gesto, t = b.t, E = b.e, ave = M.ave, W = (k, c, v) => mix(k, c, Math.min(1, dt * v)); b.zera(); if (M.fc === undefined) this.alcance(b);
    const corre = b.vel > M.vel * 1.7, an = corre ? M.corre : M.anda, dP = b.dP ?? 99, comendo = b.est === 'come' && !g && b.vel < .05, deita = b.est === 'deita', tomba = b.est === 'tomba' || g?.n === 'tomba';
    b.deK = W(b.deK, deita ? 1 : 0, deita ? 1.6 : 2.4); b.toK = W(b.toK, tomba ? 1 : 0, tomba ? 2.6 : 2.2); const chao = Math.max(b.deK, b.toK);
    // cabeça: comer, olhar em volta, olhar para o pescador
    if (ave) { b.bica -= dt; if (b.bica < 0) { b.bk = comendo && Math.random() < .75 ? 1 : 0; b.bica = b.bk ? .16 + Math.random() * .12 : .2 + Math.random() * .9; } b.baixa = W(b.baixa, comendo ? b.bk : 0, comendo ? 15 : 6); } else b.baixa = W(b.baixa, comendo && !(dP < 3 && b.calma < 6) ? 1 : 0, 1.9);
    const ve = P && dP < 6 && !comendo && b.vel < M.vel * 1.4 || g && P && dP < 6; let ay = 0, ap = 0; if (ve) { ay = voltaA(rumoA(b.p, P.x, P.z) - b.yaw); if (Math.abs(ay) > 2.2) ay = 0; ap = lim(-(1.15 - M.olho[1] * E) / Math.max(1, dP) * .8, -.7, .4); } else if (!comendo) { const s = ruido(t * .22 + b.n * 9, b.n) - .5; ay = Math.abs(s) > .12 ? s * 2.4 : 0; } const lm = M.olhar; b.oy = W(b.oy, lim(ay, -lm, lm), ave ? 7 : 2.6); b.op_ = W(b.op_, ap, 3); const reto = (1 - b.baixa) * (1 - Math.min(1, b.toK * 1.5)) * (g?.n === 'rola' ? 0 : 1), oy = b.oy * reto, op = b.op_ * reto;
    b.r('pesc', op * .4, oy * .4); b.r('pesc2', op * .3, oy * .3); b.r('cabeca', op * .3, oy * .35, 0); const q = b.baixa, f = M.fc; for (const o in f) b.r(o, f[o] * q); if (M.falta) { b.mv('pesc', 0, -M.falta * .5 * q, 0); b.mv('pesc2', 0, 0, M.falta * .25 * q); b.mv('cabeca', 0, 0, M.falta * .25 * q); } if (!ave && q > .6) { b.r('pesc', .03 * Math.sin(t * 2.1), .13 * Math.sin(t * .5 + b.n)); b.r('cabeca', .05 * Math.sin(t * 5), 0, .03 * Math.sin(t * 2.5)); b.r('boca', .1 + .1 * Math.sin(t * 9)); } else if (!ave && /vaca|cabra|ovelha/.test(b.tipo)) { b.r('boca', .06 + .06 * Math.sin(t * 5), 0, .07 * Math.sin(t * 5 + 1)); }
    if (b.est === 'cheira' && P) { const s = .5 + .5 * Math.sin(t * 2.4); b.r('pesc', .2 + .08 * s); b.r('cabeca', -.18 - .1 * s); b.mv('cabeca', 0, 0, .02 * s * M.alto); }
    // respiração e balanço da passada
    const rs = Math.sin(t * (M.alto > .6 ? 1.7 : 3.4)) * .012; b.tam('tronco', 1 + rs, 1 + rs * .7, 1); const bob = b.vel > .03 ? Math.sin(b.fase * TAU * 2 + .6) * M.alto * (corre ? .028 : .007) : 0; b.mv('raiz', b.vel > .03 ? Math.sin(b.fase * TAU) * M.alto * (ave ? .035 : .006) : 0, -M.alto * (ave ? .012 : .008) + bob, 0); if (corre && !ave) { const s = Math.sin(b.fase * TAU + 1); b.r('tronco', s * .07); b.r('pesc', -s * .1); } if (ave && b.vel > .03) { b.r('tronco', 0, 0, Math.sin(b.fase * TAU) * .09); const h = (b.fase * 2) % 1; b.mv('pesc', 0, 0, (h < .3 ? h / .3 : 1 - (h - .3) / .7) * M.alto * .07 - M.alto * .03); }
    else if (!ave && b.vel > .03) { b.r('tronco', 0, Math.sin(b.fase * TAU) * .025, Math.sin(b.fase * TAU) * .02); b.r('pesc', Math.sin(b.fase * TAU * 2) * .035); }
    // orelhas, rabo, piscada
    if (!ave) { b.tO -= dt; if (b.tO < 0) { b.tO = .8 + Math.random() * 4; b.orelha = Math.random() < .5 ? 1 : -1; b.oT = 0; } b.oT = (b.oT ?? 9) + dt; const w = b.oT < .5 ? Math.sin(b.oT * 26) * (1 - b.oT * 2) * .4 : 0; b.r('orE', 0, b.orelha > 0 ? w : 0, b.orelha > 0 ? w * .6 : 0); b.r('orD', 0, b.orelha < 0 ? -w : 0, b.orelha < 0 ? -w * .6 : 0); if (corre) { b.r('orE', 0, 0, .3); b.r('orD', 0, 0, -.3); } }
    const feliz = b.tipo === 'cachorro' ? (g ? 1 : b.est === 'segue' || dP < 5 ? .75 : deita ? .1 : .3) : b.tipo === 'pato' && g ? 1 : 0; if (feliz) { const s = Math.sin(t * (9 + feliz * 8)); b.r('rabo', 0, s * .75 * feliz, 0); b.tipo === 'cachorro' && b.r('rabo2', 0, s * .4 * feliz, 0); b.r('tronco', 0, s * .05 * feliz, 0); } else if (!ave) { const s = Math.sin(t * 1.7 + b.n) * suave(-.2, .7, Math.sin(t * .37 + b.n * 2)); b.r('rabo', .05 * s, 0, s * (M.alto > 1 ? .28 : .14)); b.r('rabo2', 0, 0, Math.sin(t * 1.7 + b.n - .7) * (M.alto > 1 ? .4 : .12)); if (b.tipo === 'leitao' || b.tipo === 'ovelha' && g) b.r('rabo', 0, Math.sin(t * 22) * (g || b.vel > .1 ? .6 : .15)); }
    b.pisca -= dt; if (b.pisca < 0) b.pisca = 1.6 + Math.random() * 4.5; const fecha = deita && dP > 6 || tomba && b.toK > .8 || g?.n === 'rola' ? .12 : b.pisca < .13 ? .1 : 1; b.tam('olhos', 1, fecha, 1); if (!ave) b.tam('lingua', .001);
    // gestos
    let pulo = 0; if (g) {
      const u = g.t / g.T, i = suave(0, .15, u) * suave(1, .85, u), s = Math.sin(g.t * 5); switch (g.n) {
        case 'lambe': b.r('pesc', .12 * i); b.mv('cabeca', 0, 0, .05 * M.alto * i); b.r('cabeca', (-.25 - .16 * s) * i, 0, .12 * Math.sin(g.t * 2.5) * i); b.r('boca', .22 * i); { const l = i * suave(-.4, .5, s); b.tam('lingua', Math.max(.001, l)); b.r('lingua', -.7 * s * i); } break;
        case 'encosta': b.r('pesc', .15 * i, .18 * s * i); b.r('cabeca', .2 * i, .1 * s * i, .3 * Math.sin(g.t * 3) * i); break;
        case 'pula': pulo = Math.abs(Math.sin(u * Math.PI * 2)) * M.alto * .3; b.r('tronco', Math.sin(u * TAU * 2) * .2, 0, Math.sin(u * TAU) * .16); b.r('cabeca', -.2 * i, 0, .25 * s * i); break;
        case 'gira': g.vira = 0; b.yaw = b.yA = (g.y0 ??= b.yaw) + suave(0, .75, u) * TAU; pulo = Math.abs(Math.sin(u * Math.PI * 3)) * M.alto * .28; break;
        case 'nega': b.r('pesc', (.22 * Math.sin(g.t * 7) - .1) * i); b.r('cabeca', (.2 * Math.sin(g.t * 7 - .6) - .1) * i); b.r('boca', (.12 + .1 * Math.sin(g.t * 20)) * i * (u < .55 ? 1 : 0)); b.r('orE', 0, 0, .2 * i); b.r('orD', 0, 0, -.2 * i); break;
        case 'asas': { const w = Math.sin(g.t * 24); for (const [o, k] of [['asaE', 1], ['asaD', -1]]) b.r(o, (.25 + .6 * w) * i, -k * 1.25 * i, k * .9 * i); pulo = Math.abs(Math.sin(u * Math.PI * 2)) * M.alto * .1 * i; b.r('tronco', -.28 * i); b.r('pesc', -.1 * i); b.r('boca', .3 * i * (s > 0 ? 1 : 0)); break; }
        case 'canta': { const k = suave(.05, .22, u) * suave(1, .8, u); b.r('tronco', -.3 * k); b.r('pesc', .05 * k); b.r('pesc2', .1 * k); b.r('cabeca', -.2 * k); b.mv('pesc2', 0, .035 * k, 0); b.r('boca', .55 * k * (u > .2 && u < .82 ? 1 : 0)); const w = u < .16 ? Math.sin(g.t * 30) : 0; b.r('asaE', 0, 0, (.5 + .5 * w) * suave(.2, .1, u)); b.r('asaD', 0, 0, -(.5 + .5 * w) * suave(.2, .1, u)); break; }
        case 'festa': pulo = Math.abs(Math.sin(g.t * 5.2)) * M.alto * .24 * i; b.r('tronco', -.2 * i * Math.abs(Math.sin(g.t * 5.2))); b.r('pesc', -.2 * i); b.r('boca', .25 * i); b.tam('lingua', Math.max(.001, i)); break;
      }
    } else if (b.tipo === 'cachorro' && (b.est === 'segue' || dP < 5) && !deita) { b.r('boca', .16 + .05 * Math.sin(t * 11)); b.tam('lingua', 1); b.r('lingua', .06 * Math.sin(t * 11)); }
    if (b.tipo === 'ganso' && dP < 3.4 && !g) { b.raiva = W(b.raiva, 1, 3); } else b.raiva = W(b.raiva || 0, 0, 2); if (b.raiva > .02) { b.r('pesc', .35 * b.raiva); b.r('pesc2', .25 * b.raiva); b.r('cabeca', -.45 * b.raiva); b.r('boca', .25 * b.raiva); for (const [o, k] of [['asaE', 1], ['asaD', -1]]) b.r(o, .2 * b.raiva, -k * .7 * b.raiva, k * .5 * b.raiva); }
    b.pisa(dt, an); const L = b.rot, T = b.tr;
    // deitar de barriga no chão, com as pernas dobradas; tombar de lado; rolar
    if (b.deK > .01) { const k = b.deK, y = M.piv[1] - M.barriga; T[1] -= y * k; M.pe.forEach((e, i) => { const fr = e.s > 0 ? 1 : -1, c = Math.acos(lim((e.h[1] - y - M.alto * .045) / e.L1, -.2, 1)) * fr * (fr < 0 && M.alto < .9 ? .62 : 1), r1 = -(c - e.t1), r2 = -(-1.5 * fr - e.t2) - r1; L[e.a * 3] = mix(L[e.a * 3], r1, k); L[e.b * 3] = mix(L[e.b * 3], r2, k); L[e.a * 3 + 2] = mix(L[e.a * 3 + 2], (i % 2 ? -1 : 1) * .18, k); }); if (fecha < 1 && dP > 6 && M.alto < .9) { b.r('pesc', .5 * k); b.r('cabeca', .1 * k, .25 * k); } }
    const rola = g?.n === 'rola'; if (b.toK > .01 || rola) {
      let k = b.toK, a = 1.42 * k; if (rola) { const u = g.t / g.T; k = suave(0, .12, u) * suave(1, .88, u); a = k * (1.45 + .95 * Math.sin((u - .12) * 9) * suave(.1, .25, u) * suave(.95, .8, u) + .55 * suave(.15, .3, u) * suave(.95, .75, u)); } const lado = M.lado, c = Math.abs(Math.sin(a)), d = Math.cos(a); L[2] += a; T[1] -= M.piv[1] - (lado * c + (d < 0 ? M.costas : M.barriga * (1 - c)) * Math.abs(d) + (d > 0 ? M.piv[1] * (1 - k) * d : 0)) - 0; M.pe.forEach((e, i) => { const z = Math.sin(t * (rola ? 6 : 1.3) + i * 1.9) * (rola ? .35 : .08); L[e.a * 3] = mix(L[e.a * 3], (i < 2 ? -.25 : .3) + z, k); L[e.b * 3] = mix(L[e.b * 3], (i < 2 ? .5 : -.4) - z, k); L[e.a * 3 + 2] = mix(L[e.a * 3 + 2], (i % 2 ? .12 : -.12), k); }); b.r('cabeca', 0, 0, rola ? .3 * Math.sin(t * 3) * k : -.12 * k); b.r('pesc', Math.max(0, -d) * .75 * k, (rola ? .1 : .16) * c * k);
    }
    b.arma(); b.aplica(); b.m.position.y += pulo * E; if (!ave || M.alto > .5) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), h = M.pe[0].f[2] * E + .05; if (b.vel > .02 || b.inc === undefined) b.inc = Math.atan2(b.chao(b.p.x + s * h, b.p.z + c * h) - b.chao(b.p.x - s * h, b.p.z - c * h), 2 * h); b.incS = W(b.incS ?? b.inc, lim(b.inc, -.45, .45), 6); b.m.rotation.x = -b.incS; }
  }
  /* mede uma vez por tipo quanto dobrar o pescoço para a boca chegar ao chão */
  alcance(b) {
    const M = b.mod, [y, z] = M.muzzle, [t, r, tot] = M.comer; let m = 9; for (let k = 0; k * (1 + r) < (M.ave ? 2.2 : 1.5); k += .04) { const a = { tronco: t, pesc: k, pesc2: k * r, cabeca: tot - t - k * (1 + r) }; b.zera(); for (const o in a) b.r(o, a[o]); b.arma(); const h = b.onde('cabeca', 0, y, z).y - .012; if (Math.abs(h) < Math.abs(m) - .002) { m = h; M.fc = a; } } M.falta = Math.max(0, m); b.zera();
    M.barriga = M.piv[1] - Math.min(...M.corpo.map(c => c[1] - c[3])); M.costas = Math.max(...M.corpo.map(c => c[1] + c[3])) - M.piv[1]; M.lado = Math.max(...M.corpo.map(c => c[2])) * .97;
  }
  atualiza(t, dt, P) {
    Ser.q++; this.fila++; if (P) { if (this.uP) { const v = Math.hypot(P.x - this.uP.x, P.z - this.uP.z) / Math.max(dt, .004); this.vP += (Math.min(9, v) - this.vP) * Math.min(1, dt * 6); this.uP.copy(P); } else this.uP = P.clone(); } else this.uP = null;
    this.l.forEach((b, i) => {
      const viu = b.olho(P); b.ac += dt; if (!viu && (this.fila + i) % (b.d > 70 ? 20 : 6)) return; const d = Math.min(b.ac, .4); b.ac = 0; for (let r = d; r > 0; r -= .05) this.passo(b, Math.min(r, .05), P); b.t += d; if (viu) this.pose(b, d, P); else b.aplica();
    });
    if (this.o.som && P && (this.tS -= dt) < 0) { this.tS = 5 + Math.random() * 9; const v = this.l.filter(b => b.d < 20 && b.tipo !== 'galo'); if (v.length) { const b = v[Math.random() * v.length | 0]; this.som(b, b.J.som, b.d + 5); } }
    for (const h of this.cor_) { if (h.t > 1.7) continue; h.t += dt; const u = h.t / 1.7; h.s.visible = u > 0 && u < 1; if (!h.s.visible) continue; h.s.position.set(h.x + Math.sin(u * 7 + h.f) * .06, h.y + u * .75, h.z); const e = h.e * suave(0, .18, u); h.s.scale.set(e, e, 1); h.s.material.opacity = 1 - suave(.6, 1, u); }
  }
  perto(P) { let m = null, d = 9; for (const b of this.l) { const q = Math.hypot(b.p.x - P.x, b.p.z - P.z) - Math.min(b.raio, .6) * .6; if (q < d) { d = q; m = b; } } return m && d < 2.3 ? m.info : null; }
  carinho(i) {
    const b = i?.b || this.l.find(q => q.info === i); if (!b) return { som: '', texto: '' }; const J = b.J, [n, T] = J.gesto; i.feito = true; b.gesto = { n, t: 0, T }; b.est = 'gesto'; b.tE = T; b.calma = 20; b.vel = 0; if (this.uP) b.yA = rumoA(b.p, this.uP.x, this.uP.z); b.txt = ((b.txt ?? Math.floor(Math.random() * 3)) + 1) % J.txt.length;
    const h = b.mod.olho[1] * b.e + .12, z = b.mod.olho[2] * b.e; this.cor_.slice(0, 7).forEach((c, k) => { Object.assign(c, { t: -.17 * k - .05, x: b.p.x + Math.sin(b.yaw) * z * .8 + (Math.random() - .5) * .4 * (.4 + b.raio), y: b.p.y + h, z: b.p.z + Math.cos(b.yaw) * z * .8 + (Math.random() - .5) * .4 * (.4 + b.raio), f: k * 2, e: (.1 + Math.random() * .07) * (b.mod.alto < .5 ? .75 : 1.15) }); }); return { som: J.som, texto: J.txt[b.txt] };
  }
  remove() { this.l.forEach(b => { b.remove(); if (b.ob) { const i = this.o.obst.indexOf(b.ob); if (i >= 0) this.o.obst.splice(i, 1); } }); this.cor_.forEach(h => this.o.cena.remove(h.s)); this.l = []; this.cor_ = []; }
}
