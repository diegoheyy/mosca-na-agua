/* Ponte de madeira sobre o rio. O chão da ponte é separado do fundo da água: os peixes nadam por baixo e o pescador anda por cima.
   No guarda-corpo ficam pendurados os passaguás de corda, usados para tirar e devolver o peixe lá de cima. */
class Ponte {
  constructor(cena, mat, x, zm, meia, alt, obst, guarda) {
    this.cena = cena; this.alt = alt; this.x = x; this.zm = zm; this.meia = meia; this.H = 2.62; this.em = false;
    this.z0 = zm - meia; this.z1 = zm + meia; this.e0 = alt(x, this.z0) + .07; this.e1 = alt(x, this.z1) + .07; // altura do barranco em cada ponta
    this.monta(mat, obst, guarda); this.redes = []; this.uso = null; this.montaRedes(mat, guarda);
  }
  y(z) { const t = Math.min(1, Math.abs(z - this.zm) / this.meia), e = z > this.zm ? this.e1 : this.e0; return e + (this.H - e) * (1 - Math.pow(t, 2.2)); }
  meiaL(z) { return .98 + .78 * suave(3.6, 2.6, Math.abs(z - this.zm)); } // alarga no meio: um mirante para pescar
  piso(z) { return this.y(lim(z, this.z0, this.z1)); }
  dentro(x, z, f = 0) { return z >= this.z0 && z <= this.z1 && Math.abs(x - this.x) <= this.meiaL(z) + f; }
  sob(p) { return this.dentro(this.x, p.z) ? suave(5.6, 3.4, Math.abs(p.x - this.x)) : 0; } // o caiaque está passando por baixo?

  /* passo do pescador. undefined: a ponte não interfere; 'lado': barrado; {x, z}: posição nova em cima dela */
  passo(p, x, z) {
    if (this.em) {
      if (z > this.z1 || z < this.z0) { this.em = false; return { x: lim(x, this.x - .7, this.x + .7), z }; }
      const h = this.meiaL(z) - .3; return { x: lim(x, this.x - h, this.x + h), z };
    }
    if (!this.dentro(x, z, .22)) return undefined; const y = this.y(z);
    if (Math.abs(y - p.y) < .36) { this.em = true; const h = this.meiaL(z) - .3; return { x: lim(x, this.x - h, this.x + h), z }; }
    return y - this.alt(x, z) > 2.05 ? undefined : 'lado';
  }

  monta(mat, obst, guarda) {
    const G = new Geo(), r = sorteio(77), { x, zm, meia } = this, tab = COR('#b0936c'), viga = COR('#7a6147'), poste = COR('#8f7454'), limo = COR('#6f8248'), escuro = COR('#4a3b2c'), v3 = (dx, dy, z) => V3(x + dx, this.y(z) + dy, z);
    const velha = (c, k = .5) => (v, n) => c.clone().multiplyScalar(.74 + .42 * fbm(v.x * 5, v.z * 5 + v.y * 3, 2)).lerp(limo, suave(.55, 1, n.y) * k * suave(.45, .75, fbm(v.x * .9 + 5, v.z * .5, 2)));
    const passo = .235, N = Math.floor(meia * 2 / passo); for (let i = 0; i <= N; i++) { // tábuas atravessadas, uma por uma
      const z = this.z0 + i * passo, L = this.meiaL(z) + .06 + r() * .05, sobe = Math.atan2(this.y(Math.min(this.z1, z + .2)) - this.y(Math.max(this.z0, z - .2)), .4), c = tab.clone().multiplyScalar(.78 + r() * .36); G.add(new THREE.BoxGeometry(L * 2, .055, passo - .018), M4(x + (r() - .5) * .04, this.y(z) - .03, z, -sobe, (r() - .5) * .012), velha(c, .55));
    }
    const M = 26, zs = Array.from({ length: M + 1 }, (_, i) => mix(this.z0 + .1, this.z1 - .1, i / M)); for (const s of [-1, 1]) for (let i = 0; i < M; i++) G.add(...entre(v3(s * .62, -.17, zs[i]), v3(s * .62, -.17, zs[i + 1]), .1, .1, 6), velha(viga, .2)); // longarinas
    // pilares em pares, com travessa e escora em X
    for (const o of [-14, -8.6, -3.2, 3.2, 8.6, 14]) {
      const z = zm + o; if (Math.abs(o) > meia - 2) continue; const h = this.meiaL(z) - .12, topo = this.y(z) - .2, a = Math.min(this.alt(x - h, z), this.alt(x + h, z)) - .8; for (const s of [-1, 1]) { G.add(...entre(V3(x + s * (h + .16), a, z), V3(x + s * h, topo + .1, z), .17, .14, 9), v => (v.y < .22 ? escuro : v.y < .55 ? limo.clone().lerp(viga, .4) : viga).clone().multiplyScalar(.78 + .4 * fbm(v.x * 7 + v.z * 7, v.y * 2.2, 2))); obst.push([x + s * (h + .1), z, .2]); }
      G.add(...entre(V3(x - h - .25, topo, z), V3(x + h + .25, topo, z), .1, .1, 7), velha(viga, .3)); if (topo > 1.5) for (const s of [-1, 1]) G.add(...entre(V3(x - s * h, .35, z + s * .07), V3(x + s * h, topo - .12, z + s * .07), .045, .045, 5), viga);
    }
    // guarda-corpo dos dois lados
    const ps = []; { const n = Math.round((meia * 2 - 2.6) / 1.42); for (let i = 0; i <= n; i++) ps.push(mix(this.z0 + 1.3, this.z1 - 1.3, i / n)); }
    for (const s of [-1, 1]) ps.forEach((z, i) => {
      const L = this.meiaL(z), fim = i === 0 || i === ps.length - 1, h = fim ? 1.16 : 1; G.add(...entre(v3(s * L, -.24, z), v3(s * L, h, z), fim ? .085 : .058, fim ? .075 : .05, 7), velha(poste, .5)); if (fim) G.add(new THREE.SphereGeometry(.1, 9, 7), M4(x + s * L, this.y(z) + h, z), poste);
      if (fim && i) return; const w = ps[i + 1]; if (w === undefined) return; const K = this.meiaL(w); G.add(...entre(v3(s * L, .95, z), v3(s * K, .95, w), .046, .046, 7), velha(poste, .6)); for (const y of [.62, .3]) G.add(...entre(v3(s * L, y, z), v3(s * K, y, w), .024, .024, 5), velha(viga, .2));
    });
    for (const [z, k] of [[this.z0, -1], [this.z1, 1]]) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.add(amassa(icoN(1, 1), .35, 1.1, i * 7 + s + k), M4(x + s * (1.32 + i * .16), this.alt(x + s * 1.4, z - k * i * .7) + .03, z - k * i * .75, 0, i * 2, 0, .3 - i * .04, .22, .28), COR('#8d877c'), { chato: 1 });
    const o = new THREE.Mesh(guarda(G.fim()), mat); o.castShadow = o.receiveShadow = true; this.cena.add(o); this.o = o;
  }

  /* passaguás de corda: aro deitado, saco de rede e três cordéis. Um a cada 5 m, dos dois lados */
  montaRedes(mat, guarda) {
    const R = .42, k = document.createElement('canvas'); k.width = k.height = 64; const c = k.getContext('2d'); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); for (const q of [-64, 0, 64]) { c.moveTo(q - 8, -8); c.lineTo(q + 72, 72); c.moveTo(q + 72, -8); c.lineTo(q - 8, 72); } c.stroke();
    const tx = guarda(new THREE.CanvasTexture(k)); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(20, 7); tx.anisotropy = 4; const mS = guarda(new THREE.MeshStandardMaterial({ color: '#23594c', transparent: true, side: THREE.DoubleSide, roughness: .8, depthWrite: false, forceSinglePass: true, map: tx }));
    const gS = guarda(new THREE.LatheGeometry([[R, 0], [R * .97, -.12], [R * .82, -.27], [R * .5, -.38], [.02, -.42]].map(p => new THREE.Vector2(...p)), 26)), G = new Geo(), cor = COR('#e7d9b4'); G.add(new THREE.TorusGeometry(R, .017, 7, 30), M4(0, 0, 0, Math.PI / 2), COR('#c07a3a')); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; G.add(...entre(V3(Math.cos(a) * R, 0, Math.sin(a) * R), V3(0, .6, 0), .009, .009, 4), cor); } G.add(new THREE.SphereGeometry(.032, 7, 6), M4(0, .6, 0), cor);
    const gA = guarda(G.fim()), C = new Geo(); for (let i = 0; i < 5; i++) C.add(new THREE.TorusGeometry(.12 + i * .006, .012, 5, 18), M4((i - 2) * .02, -.13, 0, 0, Math.PI / 2), cor); const gC = guarda(C.fim()), gR = guarda(new THREE.CylinderGeometry(.011, .011, 1, 5)), mR = guarda(new THREE.MeshLambertMaterial({ color: '#e7d9b4' }));
    for (const o of [0, 5, -5, 10, -10]) for (const s of [-1, 1]) {
      const z = this.zm + o, h = this.meiaL(z), g = new THREE.Group(), a = new THREE.Mesh(gA, mat), b = new THREE.Mesh(gS, mS), rolo = new THREE.Mesh(gC, mat), fios = [0, 1].map(() => { const f = new THREE.Mesh(gR, mR); this.cena.add(f); return f; }); a.castShadow = rolo.castShadow = true; b.renderOrder = 3; g.add(a, b); this.cena.add(g, rolo); rolo.position.set(this.x + s * h, this.y(z) + .95, z + .42);
      const n = { s, z, x0: this.x + s * h, x: this.x + s * (h + .56), g, fios, y: 0, yR: this.y(z) + .3, e: .72, mao: null }; n.y = n.yR; this.redes.push(n); this.poeRede(n);
    }
  }
  poeRede(n) { // aro na altura n.y, corda por cima do corrimão até a mão (ou amarrada nele)
    n.g.position.set(n.x + n.s * (n.e - .72) * .42, n.y, n.z); n.g.scale.setScalar(n.e); const no = V3(n.g.position.x, n.y + .6 * n.e, n.z), cr = V3(n.x0 + n.s * .05, this.y(n.z) + 1, n.z), liga = (f, a, b) => { const d = b.clone().sub(a), l = d.length(); f.visible = l > .02; if (!f.visible) return; f.position.copy(a).add(b).multiplyScalar(.5); f.scale.set(1, l, 1); f.quaternion.setFromUnitVectors(V3(0, 1, 0), d.multiplyScalar(1 / l)); }; liga(n.fios[0], no, cr); liga(n.fios[1], cr, n.mao || cr);
  }
  /* a rede mais perto, do lado para onde o pescador olha */
  rede(p, s) { return this.redes.filter(n => n.s === s && this.alt(n.x, n.z) < -.45).reduce((a, b) => Math.abs(b.z - p.z) < Math.abs(a.z - p.z) ? b : a); }
  posto(n) { return V3(this.x + n.s * (this.meiaL(n.z) - .47), this.y(n.z), n.z); } // onde ele fica para usar a corda
  usa(n, y, e, mao) { n.y = y; n.e = e; n.mao = mao; n.uso = 3; this.poeRede(n); }
  quadro(dt) { for (const n of this.redes) { if (n.uso > 0) { n.uso--; continue; } if (!n.mao && Math.abs(n.y - n.yR) < .002 && n.e === .72) continue; n.mao = null; n.y = mix(n.y, n.yR, Math.min(1, dt * 3)); n.e = Math.abs(n.e - .72) < .01 ? .72 : mix(n.e, .72, Math.min(1, dt * 3)); if (Math.abs(n.y - n.yR) < .002) n.y = n.yR; this.poeRede(n); } }
}
