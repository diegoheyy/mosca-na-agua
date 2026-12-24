/* Pescador, vara e linha de fly. Local: +z é a frente, -x é a mão direita. */
const COR_LINHA = '#dcff3c';

class Pescador {
  constructor(mundo, traje) {
    this.m = mundo; this.p = V3(mundo.inicio.x, 0, mundo.inicio.z); this.yaw = Math.PI; this.passo = 0; this.vel = 0; this.inclina = 0; this.giroT = 0;
    this.teta = .9; this.tetaV = 0; this.tetaAlvo = .9; this.rigidez = 90; this.lado = 0; this.ladoAlvo = 0; this.flex = V3(); this.flexV = V3(); this.flexAlvo = V3(); this.puxao = 0; this.tracao = 0; this.foto = 0; this.eixo = V3(); this.vao = .25;
    this.lixo = []; this.g = new THREE.Group(); mundo.cena.add(this.g); this.monta(traje); this.montaVara();
  }
  mat(c, r = .8, m = 0) { const k = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); this.lixo.push(k); return k; }
  peca(pai, g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.rotation.set(rx, ry, rz); k.castShadow = true; k.receiveShadow = true; pai.add(k); this.lixo.push(g); return k; }
  monta(id) { // cada osso é uma malha só, com cor por vértice; o desenho das peças está em gente.js
    const g = this.g, c = this.c = GENTE[id] || GENTE.ela, e = this.e = c.e; g.scale.setScalar(e); const pano = this.pano(new THREE.MeshStandardMaterial({ map: tecido(c), vertexColors: true, roughness: .84, side: THREE.DoubleSide })), brilho = this.pano(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .55, side: THREE.DoubleSide }));
    const faz = (pai, fn, extra) => { const m = new Molde(), b = new Molde(); fn(m, b); return [[m, pano], [b, brilho]].map(([k, t]) => { if (!k.P.length) return null; const o = this.peca(pai, k.fim(), t); if (extra) extra(o); return o; }); };
    const T = this.tronco = new THREE.Group(); T.position.y = .94; g.add(T); faz(T, (m, b) => fazTronco(m, b, c));
    // passaguá: origem na ponta do cabo, aro em -y, saco para -z. Vive nas costas e vai para a mão na captura
    const pu = this.pu = new THREE.Group(), mad = this.mat('#b4743c', .45), couro = this.mat('#7a4f30'), metal = this.mat('#c9ced2', .3, .85); g.add(pu); this.peca(pu, new THREE.TorusGeometry(.165, .012, 8, 30), mad, 0, -.36, 0, .86, 1.16, 1); this.peca(pu, new THREE.CylinderGeometry(.015, .013, .2, 9), mad, 0, -.08, 0); this.peca(pu, new THREE.CylinderGeometry(.02, .02, .05, 9), couro, 0, .01, 0); this.peca(pu, new THREE.SphereGeometry(.011, 8, 6), metal, 0, .042, 0);
    { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); for (const k of [-64, 0, 64]) { x.moveTo(k - 8, -8); x.lineTo(k + 72, 72); x.moveTo(k + 72, -8); x.lineTo(k - 8, 72); } x.stroke(); const tx = new THREE.CanvasTexture(k); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(17, 6); tx.anisotropy = 4;
      const m = new THREE.MeshStandardMaterial({ color: '#1d4a40', transparent: true, side: THREE.DoubleSide, roughness: .8, depthWrite: false, forceSinglePass: true, map: tx }); this.lixo.push(m, tx); const n = new THREE.LatheGeometry([[.164, 0], [.16, -.05], [.142, -.12], [.105, -.18], [.05, -.215], [.004, -.22]].map(p => new THREE.Vector2(...p)), 28); n.rotateX(Math.PI / 2); this.saco = this.peca(pu, n, m, 0, -.36, 0, .86, 1.16, .5); this.saco.castShadow = false; }
    const costas = c.sling ? .15 : c.camisa.capuz ? .045 : c.barriga ? .02 : c.costas || 0; this.puQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, 0, .3)); this.puP = V3(0, .38, 0).applyQuaternion(this.puQ).add(V3(.02, .3, -.205 - costas));
    this.rede = { a: 0, b: 0, sobe: 0, e: 1, ag: .5, ps: this, get agua() { return this.ag + (this.ps.bx || 0); }, set agua(v) { this.ag = v / e; } }; this.agacha = 0; this.senta = 0; this.boca = V3(); this.maos = { kD: 0, kE: 0, D: V3(), E: V3() };
    // cabeça: rosto pintado (normal, piscando e sorrindo), cabelo em duas versões (com e sem chapéu)
    const K = this.cabeca = new THREE.Group(); K.position.set(0, .735 + (c.cab - 1.1) * .1, .012); K.scale.setScalar(c.cab); T.add(K); this.rostos = {}; for (const m of ['normal', 'pisca', 'feliz', ...(c.rosto.brava ? ['brava'] : [])]) this.lixo.push(this.rostos[m] = pintaRosto(c, m)); this.pele = this.pano(new THREE.MeshStandardMaterial({ map: this.rostos.normal, vertexColors: true, roughness: .66 })); this.peca(K, fazCabeca(c), this.pele);
    const oc = c.rosto.oculos; this.cabelo = [0, 1].map(s => faz(K, (m, b) => { fazCabelo(m, c, s); if (oc && !s) fazOculos(b, 0, .018, .132, .024, oc); }, o => { if (o.material === pano) o.visible = !s; })[0]);
    this.rabo = new THREE.Group(); this.rabo.position.set(0, -.002, -.138); K.add(this.rabo); if (c.cabelo.tipo === 'rabo') faz(this.rabo, m => fazRabo(m, c)); const C = this.chapeu = new THREE.Group(); K.add(C); faz(C, (m, b) => fazChapeu(m, b, c));
    // membros, mãos e botas
    const membro = (L1, L2, fn, q) => { const m = new Molde(), b = new Molde(); fn(m, b); const k = new Membro(m, L1, L2, pano, q); this.lixo.push(k.g); g.add(k.o); return k; }, mao = (ab, s) => { const o = faz(g, m => fazMao(m, c, ab))[0]; o.scale.x = s < 0 ? -1 : 1; o.matrixAutoUpdate = true; return o; };
    this.br = [-1, 1].map(s => ({ s, m: membro(.29, .29, (m, b) => fazBraco(m, b, c, s), .06), f: mao(false, s), a: s > 0 ? mao(true, s) : null, q: V3() }));
    this.pe = [-1, 1].map(s => ({ s, m: membro(.43 - (c.baixa || 0) / 2, .43 - (c.baixa || 0) / 2, m => fazPerna(m, c, s), .1), f: faz(g, m => fazBota(m, c, s))[0], q: V3() })); this.pisca = 2; this.eQ = new THREE.Quaternion(); this.mx = new THREE.Matrix4();
  }
  /* luz de contorno: a borda da figura pega um pouco da luz do céu e se destaca do mato */
  pano(m) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*(.55*pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),2.6));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'gente'; this.lixo.push(m); if (m.map) this.lixo.push(m.map); return m; }
  /* mão presa ao antebraço. eixo: cabo que ela segura; sem eixo, mão aberta */
  poeMao(o, p, cot, eixo, s) {
    const f = p.clone().sub(cot).normalize(), y = V3(), z = V3(), x = V3(); if (eixo) { y.copy(eixo); z.copy(f).addScaledVector(V3(-s * .55, -.12, .1), 1).addScaledVector(y, -y.dot(z)).normalize(); o.position.copy(p); }
    else { y.copy(f); if (f.y < .3) y.lerp(V3(-s * .55, .12, .75), .7 * suave(.3, 0, f.y)).normalize(); const a = Math.abs(y.y); z.set(-s * .15, 1 - a, .12 + a).addScaledVector(y, -y.dot(z)).normalize(); o.position.copy(p).addScaledVector(f, .012); } x.crossVectors(y, z); o.quaternion.setFromRotationMatrix(this.mx.makeBasis(x, y, z));
  }
  static joelho(a, b, l1, l2, para) { const d = b.clone().sub(a), l = Math.min(d.length(), (l1 + l2) * .999); d.normalize(); const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = para.clone().addScaledVector(d, -para.dot(d)).normalize(); return a.clone().addScaledVector(d, x).addScaledVector(n, h); }
  montaVara() {
    const G = this.vara = new THREE.Group(); this.m.cena.add(G); const cort = this.mat('#c99a66', .9), metal = this.mat('#d5dade', .22, .9), verde = this.mat('#1f6b57', .3, .55);
    this.punho = new THREE.Group(); G.add(this.punho); this.peca(this.punho, new THREE.CylinderGeometry(.013, .016, .3, 10), cort, 0, .02, 0); this.peca(this.punho, new THREE.CylinderGeometry(.013, .013, .1, 10), metal, 0, -.17, 0);
    const ca = this.carretilha = new THREE.Group(); ca.position.set(0, -.17, .062); this.punho.add(ca); this.peca(ca, new THREE.CylinderGeometry(.05, .05, .034, 24), verde, 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2); this.peca(ca, new THREE.CylinderGeometry(.043, .043, .036, 24), this.mat(COR_LINHA, .7), 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2); this.peca(ca, new THREE.TorusGeometry(.05, .004, 6, 26), metal, .018, 0, 0, 1, 1, 1, 0, Math.PI / 2); this.peca(ca, new THREE.CylinderGeometry(.006, .006, .03, 6), metal, -.03, .03, 0, 1, 1, 1, 0, 0, Math.PI / 2); this.peca(ca, new THREE.CylinderGeometry(.007, .007, .04, 5), metal, 0, .04, -.02);
    this.varaM = 2.65; this.varaR = 1; this.nV = 16; const R = 7, g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < this.nV; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; idx.push(a, a + R, b, b, a + R, b + R); } g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((this.nV + 1) * R * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((this.nV + 1) * R * 3), 3)); this.lixo.push(g);
    this.tubo = new THREE.Mesh(g, this.corVara = this.mat('#3d7a52', .28, .4)); this.tubo.castShadow = true; this.tubo.frustumCulled = false; G.add(this.tubo); this.pv = Array.from({ length: this.nV + 1 }, () => V3()); this.ponta = V3(); this.mao = V3(); this.maoE = V3();
  }
  poeVara(v) { this.varaM = v.m; this.varaR = v.r; this.corVara.color.set(v.cor); this.carretilha.scale.setScalar(.8 + v.r * .25); }
  frente() { return V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  atualiza(dt, cam) {
    const m = this.m, g = this.g, bc = this.barco, sb = bc ? bc.senta : 0, chaoM = m.piso || m.alt, piso = this.c.raso ? (x, z) => Math.max(chaoM(x, z), -this.c.raso) : chaoM, chao = bc ? bc.deck : piso(this.p.x, this.p.z); if (bc && m.ponte) m.ponte.em = false; this.p.y = mix(this.p.y, chao, Math.min(1, dt * (m.ponte?.em ? 34 : 12))); g.position.copy(this.p); const bx = this.bx = (this.c.baixa || 0) * (1 - Math.max(sb, this.senta)), Lp = .43 - (this.c.baixa || 0) / 2; g.position.y -= bx * this.e; g.rotation.y = this.yaw; g.updateMatrixWorld();
    const and = bc ? 0 : Math.min(1, this.vel / 1.4), cor = bc ? 0 : suave(2.7, 4.8, this.vel), t = this.passo += dt * (bc ? 0 : this.vel) * mix(2.5, 2.05, cor), resp = Math.sin(performance.now() * .0018) * .006;
    // mola da vara
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.tetaV += ((this.tetaAlvo - this.teta) * this.rigidez - this.tetaV * 2 * Math.sqrt(this.rigidez) * .86) * h; this.teta += this.tetaV * h; const e = this.flexAlvo.clone(); this.flexV.addScaledVector(e.sub(this.flex), 210 * h).multiplyScalar(Math.exp(-11 * h)); this.flex.addScaledVector(this.flexV, h); }
    this.lado = mix(this.lado, this.ladoAlvo, Math.min(1, dt * 6)); this.puxao = Math.max(0, this.puxao - dt * 3.2); this.tracao = Math.max(0, this.tracao - dt * 4);
    const tr = suave(.7, 2.1, this.teta), T = this.tronco; T.position.y = .966 - this.agacha * .27 - and * .02 + Math.abs(Math.sin(t)) * (.025 + .035 * cor) * and + resp; T.rotation.set(mix(.1, -.13, tr) + and * .07 + cor * .17 + this.inclina, mix(.12, -.3, tr) * (1 - and) + Math.sin(t) * .09 * and, -this.lado * .1); T.position.z = 0; if (this.senta > .001) { T.position.y = mix(T.position.y, Math.max(.22, -this.p.y / this.e - .34), this.senta); T.position.z = -.32 * this.senta; T.rotation.x -= .42 * this.senta; } if (sb > .001) { T.position.y = mix(T.position.y, .2 + resp, sb); T.position.z = mix(T.position.z, -.16, sb); T.rotation.x = mix(T.rotation.x, .06 + Math.abs(bc.eixo.y) * .06, sb); T.rotation.y = mix(T.rotation.y, bc.eixo.z * .5, sb); } this.cabeca.rotation.set(-T.rotation.x * .6 + (this.olhar || 0), -T.rotation.y * .8 + this.lado * .2, 0); T.updateMatrix();
    // braço da vara
    const loc = (x, y, z) => V3(x, y, z).applyMatrix4(T.matrix), dir = V3(-.1 + this.lado * .85, Math.sin(this.teta), Math.cos(this.teta)).normalize();
    let mD = V3(mix(-.25, -.3, tr) + this.lado * .12, mix(1.16, 1.6, tr) - and * .03, mix(.42, .1, tr) + .02), mE = V3(.1 - this.lado * .05, 1.12 - this.tracao * .35, .36 - this.puxao * .32);
    if (this.c.altoB) { mE.x += this.puxao * .3 + this.tracao * .1; mE.z += this.tracao * .06; } // barriga grande: a mão que puxa a linha passa pelo lado
    if (this.foto > 0) { mD = mD.lerp(V3(-this.vao * .92, 1.16, .4), this.foto); mE = mE.lerp(V3(this.vao, 1.16, .4), this.foto); } else if (and > .3 && this.solta) mE = V3(.27, .97 + .1 * cor, Math.sin(t) * (.22 + .14 * cor) + .06 + .08 * cor);
    const rd = this.rede, pB = this.puP.clone().applyMatrix4(T.matrix); if (rd.a > 0) mE.lerp(pB, rd.a * (1 - rd.b)).lerp(V3(.17, mix(.72, 1.12, rd.sobe), mix(.66, .46, rd.sobe)), rd.b);
    if (this.maos.kD > .001) mD.lerp(this.maos.D, this.maos.kD); if (this.maos.kE > .001) mE.lerp(this.maos.E, this.maos.kE); let bV = null; if (sb > .001) { bV = mD.clone(); mD.lerp(bc.maoD, sb); mE.lerp(bc.maoE, sb); }
    const om = this.c.omb; for (const b of this.br) { const o = loc(b.s * om, .497, 0), alvo = b.s < 0 ? mD : mE, d = alvo.clone().sub(o); if (d.length() > .56) alvo.copy(o).addScaledVector(d.normalize(), .56); const para = b.s > 0 && rd.a > 0 ? V3(.75, -.8, -.45).lerp(V3(1, .8, .1), rd.a * (1 - rd.b)) : V3(b.s * .75, -.8, -.45), c = Pescador.joelho(o, alvo, .29, .29, para); b.m.dobra(o, c, alvo, para); b.c = c; b.q.copy(alvo); }
    { // passaguá: das costas para a mão, abaixa até a água e levanta com o peixe
      const pu = this.pu, mao = this.br[1].q, e = mix(1, rd.e, rd.b), tau = mix(Math.asin(lim((mao.y - rd.agua + .13) / (.36 * e), .12, .94)), .06, rd.sobe), x = -.22 * (1 - rd.sobe * .5), c = Math.cos(tau), y = V3(-x * c, Math.sin(tau), -c).normalize(), z = V3(0, 1, 0).addScaledVector(y, -y.y).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
      pu.quaternion.copy(T.quaternion).multiply(this.puQ).slerp(q, rd.b); pu.position.copy(pB).lerp(mao, Math.max(rd.b, rd.a >= 1 ? 1 : 0)); pu.scale.setScalar(e); this.saco.scale.z = mix(.5, 1.25, rd.b * mix(.5, 1, rd.sobe)); this.boca.set(0, -.36, -.07 * (.4 + rd.sobe)).multiplyScalar(e).applyQuaternion(pu.quaternion).add(pu.position).applyMatrix4(g.matrixWorld);
      const [D, E] = this.br, ab = Math.max(this.foto, this.maos.kE * (rd.a > .02 ? 0 : 1)) > .5; this.poeMao(D.f, D.q, D.c, sb > .5 ? bc.eixo : dir, -1); E.f.visible = !ab; E.a.visible = ab; if (ab) this.poeMao(E.a, E.q, E.c, null, 1); else this.poeMao(E.f, E.q, E.c, sb > .5 ? bc.eixo : rd.a > .02 ? this.eixo.set(0, 1, 0).applyQuaternion(pu.quaternion) : this.eixo.set(-.5, .55, .55).normalize(), 1);
    }
    { // rosto: pisca, sorri com o peixe na mão; sem o chapéu, aparece o cabelo solto
      const s = this.foto > .5 || this.maos.kD > .5, q = performance.now() * .001 % 4.3; const J = this.rostos.brava && window.JOGO?.pescador === this && JOGO; if (J) { if (this.estA === 'briga' && J.est === 'andar') this.zanga = 6; this.estA = J.est; this.zanga = Math.max(0, (this.zanga || 0) - dt); } // perdeu o peixe: cara de brava por um tempo
      const z = J && (J.est === 'foto' ? !J.foto : J.est === 'briga' || J.est === 'andar' && this.zanga > 0 || J.est === 'agua' && J.t > 9 && J.t % 11 < 5), r = this.rostos[z ? 'brava' : q < .13 ? 'pisca' : s ? 'feliz' : 'normal']; if (this.pele.map !== r) this.pele.map = r; const so = this.chapeu.position.lengthSq() > .0009 || Math.abs(this.chapeu.rotation.x) > .15; this.cabelo[0].visible = !so; this.cabelo[1].visible = so; this.rabo.rotation.set(-.12 - and * .3 + Math.sin(t * 2) * .12 * and + lim(this.tetaV * .05, -.5, .3) + T.rotation.x * .5, 0, Math.sin(t) * .22 * and + Math.sin(performance.now() * .0013) * .03);
    }
    // pernas
    for (const b of this.pe) {
      const f = t + (b.s > 0 ? Math.PI : 0), x = b.s * mix(.13, .1, and), z = Math.sin(f) * (.3 + .17 * cor) * (Lp / .43) * and + (b.s > 0 ? .1 : -.08) * (1 - and) + (.5 - 1.8 * (this.c.baixa || 0)) * this.senta, up = Math.max(0, Math.cos(f)) * (.13 + .15 * cor) * and, w = V3(x, 0, z).applyMatrix4(g.matrixWorld), y = (bc ? 0 : (piso(w.x, w.z) - this.p.y) / this.e) + bx + up + .055, q = loc(b.s * .088, -.03, 0), pe = V3(x, y + .06, z - .02), para = V3(b.s * .12, sb, 1 - sb * .7); if (sb) pe.lerp(V3(b.s * .16, .16, Lp * 1.4), sb); const k = Pescador.joelho(q, pe, Lp, Lp, para); b.m.dobra(q, k, pe, para); if (sb) b.f.position.set(pe.x, pe.y - .06, pe.z + .02); else b.f.position.set(x, y, z - .012); b.f.rotation.set(up * 1.6 - .9 * sb, b.s * .16, 0);
    }
    // vara no mundo
    const sob = bc && m.ponte ? m.ponte.sob(this.p) : 0; // remando por baixo da ponte ele deita a vara
    if (bV) { bV.lerp(V3(-.3, .34, -.46), sb); dir.lerp(V3(-.14, mix(.9, .1, sob), -.42 - .55 * sob), sb).normalize(); } const R = g.matrixWorld, dW = dir.clone().transformDirection(R), base = (bV || mD).clone().applyMatrix4(R); this.mao.copy(base); this.maoE.copy(mE).applyMatrix4(R); const L = this.varaM; let a = base.clone().addScaledVector(dW, .13), d = dW.clone(); const passo = L / this.nV, fl = this.flex.clone().addScaledVector(dW, -this.flex.dot(dW));
    this.pv[0].copy(a); for (let i = 1; i <= this.nV; i++) { const s = i / this.nV; d.copy(dW).addScaledVector(fl, s * s * 1.25).normalize(); a = a.clone().addScaledVector(d, passo); this.pv[i].copy(a); } this.ponta.copy(a);
    this.punho.position.copy(base); { const y = dW, f = V3(0, -1, 0).addScaledVector(y, y.y); if (f.lengthSq() < .01) f.copy(this.frente()); f.normalize(); const x = y.clone().cross(f); this.punho.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, f)); }
    const P = this.tubo.geometry.attributes.position, N = this.tubo.geometry.attributes.normal, u = V3(), w = V3(), q = V3(); for (let i = 0; i <= this.nV; i++) { const s = i / this.nV; q.copy(this.pv[Math.min(this.nV, i + 1)]).sub(this.pv[Math.max(0, i - 1)]).normalize(); u.set(.3, .2, 1).cross(q).normalize(); w.copy(q).cross(u); const r = Math.max(mix(.0095, .0028, s) * this.varaR, cam ? this.pv[i].distanceTo(cam.position) * .0011 : 0); for (let j = 0; j < 7; j++) { const k = j / 7 * TAU, c = Math.cos(k), e = Math.sin(k), l = i * 7 + j; N.setXYZ(l, u.x * c + w.x * e, u.y * c + w.y * e, u.z * c + w.z * e); P.setXYZ(l, this.pv[i].x + N.getX(l) * r, this.pv[i].y + N.getY(l) * r, this.pv[i].z + N.getZ(l) * r); } } P.needsUpdate = N.needsUpdate = true;
  }
  remove() { this.m.cena.remove(this.g, this.vara); this.lixo.forEach(o => o.dispose()); }
}

/* ---------- linha: fita sempre virada para a câmera ---------- */
class Fita {
  constructor(cena, n, cor, larg, min, op = 1) {
    this.n = n; this.larg = larg; this.min = min; const g = this.geo = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    this.o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: false })); this.o.frustumCulled = false; this.o.renderOrder = 3; cena.add(this.o); this.t = V3(); this.v = V3();
  }
  desenha(p, cam, k0 = 0, k1 = p.length) { const P = this.geo.attributes.position, n = k1 - k0; for (let i = 0; i < this.n; i++) { const k = k0 + Math.min(i, n - 1), a = p[k], t = this.t.copy(p[Math.min(k1 - 1, k + 1)]).sub(p[Math.max(k0, k - 1)]), v = this.v.copy(cam.position).sub(a), d = v.length(); t.cross(v).normalize().multiplyScalar(Math.max(this.larg, d * this.min) * .5); P.setXYZ(i * 2, a.x + t.x, a.y + t.y, a.z + t.z); P.setXYZ(i * 2 + 1, a.x - t.x, a.y - t.y, a.z - t.z); } P.needsUpdate = true; }
  remove(c) { c.remove(this.o); this.geo.dispose(); this.o.material.dispose(); }
}

const NL = 56; // pontos da linha
class Linha {
  constructor(mundo) {
    this.m = mundo; this.p = Array.from({ length: NL }, () => V3()); this.v = Array.from({ length: NL }, () => V3()); this.L = 3; this.fita = new Fita(mundo.cena, NL, COR_LINHA, .013, .0024); this.lider = new Fita(mundo.cena, 14, '#ffffff', .004, .0011, .75); this.fio = new Fita(mundo.cena, 8, COR_LINHA, .008, .0014);
    this.arrasto = 0; this.falta = 0; this.vP = 0; this.ritmo = 1.5; this.fundoMosca = 0; // falta: linha que a mão ainda vai puxar; vP: velocidade da puxada
    this.brilho = 0; this.flash = 0; this.hT = 0; this.hist = [0, 1, 2].map(() => Array.from({ length: NL }, () => V3())); this.rastro = [0, 1, 2].map(() => { const f = new Fita(mundo.cena, NL, COR_LINHA, .012, .003, 0); f.o.layers.set(SEM_REFLEXO); return f; }); this.cor0 = COR(COR_LINHA); this.cor1 = COR('#ffffff');
    const G = this.mosca = new THREE.Group(); mundo.cena.add(G); this.anel = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })); this.anel.rotation.x = -Math.PI / 2; this.anel.renderOrder = 6; mundo.cena.add(this.anel);
  }
  troca(m, tam = 1, cor = 0) { this.mosca.clear(); this.tamM = [.72, 1, 1.45][tam]; const a = MODELO_MOSCA[m.id]; const M = (g, c, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, op = 1) => { c = tingeCor(c, cor); const k = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, transparent: op < 1, opacity: op, side: THREE.DoubleSide, emissive: c, emissiveIntensity: .25 })); k.position.set(x, y, z); k.scale.set(sx, sy, sz); this.mosca.add(k); return k; }; a(M); }
  reta(ponta, dir) { for (let i = 0; i < NL; i++) { this.p[i].copy(ponta).addScaledVector(dir, this.L * i / (NL - 1)); this.v[i].set(0, 0, 0); } }
  /* laço do arremesso. u: sentido (unitário, horizontal); e: -1 toda atrás, +1 toda esticada; alt: altura do laço; decl: inclinação */
  laco(ponta, u, e, altura, decl, queda, dt, k = 26) {
    const L = this.L, fx = L * e, n = (L + fx) / 2, r = altura * .5 * Math.min(1, (L - n) * .9 + .02) , q = V3(); const cheio = Math.PI * r;
    for (let i = 1; i < NL; i++) {
      const s = L * i / (NL - 1); let x, y; const n0 = Math.max(0, n - cheio * .5);
      if (s <= n0) { x = s; y = -Math.sin(Math.PI * Math.min(1, s / Math.max(n0, .1))) * r * .35; } else if (s <= n0 + cheio) { const a = (s - n0) / Math.max(cheio, .001) * Math.PI; x = n0 + Math.sin(a) * r * 1.35; y = r * (1 - Math.cos(a)); } else { const w = s - n0 - cheio; x = n0 - w; y = 2 * r + Math.sin(Math.min(1, w / Math.max(1, L - n)) * Math.PI) * r * .3; }
      const g = queda * (s / L) ** 1.6 * 3.4; q.copy(ponta).addScaledVector(u, x); q.y += y + x * decl - g; const c = Math.max(this.m.alt(q.x, q.z), 0) + .03; if (q.y < c) q.y = c;
      const f = 1 - Math.exp(-dt * k * mix(2.2, .8, s / L)); this.v[i].copy(this.p[i]); this.p[i].lerp(q, f); this.v[i].sub(this.p[i]).multiplyScalar(-1 / Math.max(dt, .001));
    }
    this.p[0].copy(ponta); this.v[0].set(0, 0, 0); this.limita(2);
  }
  /* roll cast, preparo: a linha sai da ponta, faz a barriga atrás e volta deitada na água. Devolve a distância da mosca */
  dloop(ponta, u, k, pe, dt) {
    const L = this.L, W = V3(pe.x + u.x * .9 + u.z * -.55, .03, pe.z + u.z * .9 + u.x * .55), C = V3().copy(ponta).lerp(W, .55).addScaledVector(u, -4.2 * k), T = 26, B = [], c = [0]; for (let i = 0; i <= T; i++) { const t = i / T, a = (1 - t) ** 2, b = 2 * t * (1 - t), d = t * t; B.push(V3(ponta.x * a + C.x * b + W.x * d, ponta.y * a + C.y * b + W.y * d, ponta.z * a + C.z * b + W.z * d)); if (i) c.push(c[i - 1] + B[i].distanceTo(B[i - 1])); } const A = Math.min(c[T], L * .8);
    if (dt) { const q = V3(); let j = 1; for (let i = 1; i < NL; i++) { const s = L * i / (NL - 1); if (s < A) { const w = s / A * c[T]; while (j < T && c[j] < w) j++; q.copy(B[j - 1]).lerp(B[j], (w - c[j - 1]) / Math.max(.001, c[j] - c[j - 1])); } else { q.copy(W).addScaledVector(u, s - A); q.y = Math.max(this.m.alt(q.x, q.z), 0) + .025; } this.v[i].copy(this.p[i]); this.p[i].lerp(q, 1 - Math.exp(-dt * mix(18, 6, i / NL))); this.v[i].sub(this.p[i]).multiplyScalar(-1 / dt); } this.p[0].copy(ponta); this.v[0].set(0, 0, 0); this.limita(3); } return .9 + L - A;
  }
  /* roll cast, saída: o laço rola como uma roda rente à água e vai levantando a linha até virar a mosca. xf: onde a mosca está ancorada */
  roda(ponta, u, e, xf, dt) {
    const L = this.L, r = mix(1.05, .42, e), X = mix(.6, L - .2, e), arco = Math.PI * r, volta = Math.max(0, L - X - arco), dob = Math.max(0, (volta - (X - xf)) / 2), xb = X - (volta - dob), q = V3();
    for (let i = 1; i < NL; i++) { const s = L * i / (NL - 1); let x, y; const topo = 2 * r + .12; if (s <= X) { const t = s / Math.max(.1, X); x = s; y = mix(ponta.y, topo, suave(0, 1, t)) + Math.sin(Math.PI * t) * .12; } else if (s <= X + arco) { const a = (s - X) / arco * Math.PI; x = X + Math.sin(a) * r * 1.25; y = .12 + r * (1 + Math.cos(a)); } else { const w = s - X - arco; x = w < volta - dob ? X - w : xb + (w - (volta - dob)); y = .05 + Math.sin(Math.PI * lim(w / Math.max(.4, volta), 0, 1)) * .12 * e; } q.copy(ponta).addScaledVector(u, x); q.y = Math.max(y, Math.max(this.m.alt(q.x, q.z), 0) + .03); this.v[i].copy(this.p[i]); this.p[i].lerp(q, 1 - Math.exp(-dt * mix(34, 15, i / NL))); this.v[i].sub(this.p[i]).multiplyScalar(-1 / Math.max(dt, .001)); } this.p[0].copy(ponta); this.v[0].set(0, 0, 0); this.limita(2); return xb;
  }
  limita(n) { const d = this.L / (NL - 1), t = V3(); for (let k = 0; k < n; k++) for (let i = 1; i < NL; i++) { t.copy(this.p[i]).sub(this.p[i - 1]); const l = t.length(); if (l > d) this.p[i].copy(this.p[i - 1]).addScaledVector(t, d / l); } }
  /* linha solta: cai, boia, deriva com o vento e é arrastada pela ponta da vara */
  solta(ponta, dt, vento, mosca) {
    const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, m = this.m;
    for (let k = 0; k < n; k++) {
      if (this.falta > 0) { const q = Math.min(this.falta, this.vP * h); this.falta -= q; this.L -= q; if (this.falta < 1e-4) this.falta = 0; }
      this.p[0].copy(ponta); const ant = this.ant ||= this.p.map(() => V3()), cor = this.cor ||= this.p.map(() => V3());
      for (let i = 1; i < NL; i++) {
        ant[i].copy(this.p[i]); cor[i].set(0, 0, 0);
        const p = this.p[i], v = this.v[i], s = i / (NL - 1), a = m.alt(p.x, p.z), ag = a < 0 ? m.ondaY(p.x, p.z) + .015 : a + .02, seco = a >= 0; let nivel = ag;
        if (mosca && !mosca.flutua && !seco) { const q = suave(.8, 1, s); nivel = mix(ag, Math.max(a + .06, this.fundoMosca), q); }
        v.y -= 9 * h; const boia = p.y <= nivel + .02;
        if (boia) { const at = Math.exp(-h * (seco ? 14 : 7)); v.x *= at; v.z *= at; if (!seco) { const w = .25 + .75 * Math.sin(Math.PI * s); v.x += vento.x * w * h * 7 * .3; v.z += vento.z * w * h * 7 * .3; } p.y = mix(p.y, nivel, Math.min(1, h * 9)); v.y = 0; } else v.multiplyScalar(Math.exp(-h * (this.L < 3 ? 6 : 2.6)));
        const vm = v.length(); if (vm > 14) v.multiplyScalar(14 / vm); this.v[i].copy(v); p.addScaledVector(v, h); if (p.y < nivel - .02) p.y = nivel - .02;
      }
      const d = this.L / (NL - 1), t = V3(); for (let q = 0; q < 2; q++) for (let i = 1; i < NL; i++) { t.copy(this.p[i]).sub(this.p[i - 1]); const l = t.length(); if (l > d) { const c = (l - d) / l; this.p[i].addScaledVector(t, -c); cor[i].addScaledVector(t, -c); } }
      for (let i = 1; i < NL; i++) { this.v[i].copy(this.p[i]).sub(ant[i]); if (i < NL - 1) this.v[i].addScaledVector(cor[i + 1], -.92); this.v[i].multiplyScalar(1 / h); }
    }
  }
  tensa(ponta, fim, tensao, t) { for (let i = 0; i < NL; i++) { const s = i / (NL - 1); this.p[i].copy(ponta).lerp(fim, s); this.p[i].y -= Math.sin(Math.PI * s) * (1 - lim(tensao, 0, 1)) * Math.min(1.6, this.L * .1); this.p[i].x += Math.sin(t * 60 + s * 9) * .012 * tensao * Math.sin(Math.PI * s); if (s < .97 && this.p[i].y < .02) this.p[i].y = .02; this.v[i].set(0, 0, 0); } }
  desenha(cam, pes, T, naAgua) {
    this.flash *= .95; this.fita.o.material.color.copy(this.cor0).lerp(this.cor1, Math.min(1, this.flash)); if (T - this.hT > .042 || T < this.hT) { this.hT = T; const u = this.hist.pop(); this.hist.unshift(u); u.forEach((v, i) => v.copy(this.p[i])); } this.rastro.forEach((f, i) => { const o = this.brilho * [.34, .2, .1][i]; f.o.visible = o > .01; f.o.material.opacity = o; if (f.o.visible) f.desenha(this.hist[i], cam); }); const c = NL - 14; this.fita.desenha(this.p, cam, 0, c + 1); this.lider.desenha(this.p, cam, c, NL); const f = this.p[NL - 1], a = this.p[NL - 3]; this.mosca.position.copy(f); const d = V3().copy(a).sub(f); if (d.lengthSq() > 1e-5) { d.y *= .3; this.mosca.rotation.y = Math.atan2(d.x, d.z); } const e = lim(cam.position.distanceTo(f) * .075, .55, 1.5); this.mosca.scale.setScalar(e * (this.tamM || 1));
    this.anel.visible = naAgua; if (naAgua) { const q = (T * .7) % 1; this.anel.position.set(f.x, Math.max(.05, f.y + .05), f.z); this.anel.scale.setScalar((.18 + q * .5) * lim(cam.position.distanceTo(f) * .075, 1, 2.4)); this.anel.material.opacity = (1 - q) * .75; }
    const g = pes.pv[0], pts = []; for (let i = 0; i < 8; i++) { const s = i / 7; pts.push(V3().copy(pes.maoE).lerp(g, s).add(V3(0, -Math.sin(Math.PI * s) * .06, 0))); } this.fio.desenha(pts, cam);
  }
  remove() { const c = this.m.cena;[this.fita, this.lider, this.fio, ...this.rastro].forEach(f => f.remove(c)); c.remove(this.mosca, this.anel); }
}
