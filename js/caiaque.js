/* Caiaque de pesca: senta para remar, fica de pé para arremessar. O peixe forte reboca o caiaque. */
class Caiaque {
  constructor(jogo) {
    this.j = jogo; const m = this.m = jogo.mundo, i = m.inicio; this.p = V3(); this.a = Math.PI; this.v = this.gv = 0; this.dentro = false; this.senta = 0; this.f = 0; this.parado = 9; this.deck = .17; this.eixo = V3(1, 0, 0); this.maoD = V3(); this.maoE = V3(); this.lixo = [];
    let b = 1e9; for (let x = -3.2; x > -9; x -= .4) for (let z = -9; z < 4; z += .4) { const a = m.alt(i.x + x, i.z + z), d = Math.hypot(x + 4.5, z) + Math.abs(a + .26) * 14; if (a < -.12 && d < b && !m.obst.some(([ox, oz, r]) => Math.hypot(i.x + x - ox, i.z + z - oz) < r + 1.6)) { b = d; this.p.set(i.x + x, 0, i.z + z); } } if (b === 1e9) this.p.set(i.x - 4, 0, i.z - 5); const fz = m.foz; if (fz) this.p.set(fz.barco.x, 0, fz.barco.z);
    this.a = fz ? fz.barco.a : Math.PI - .35; const mat = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }), g = this.g = new THREE.Group();
    { const poe = (d, pai) => { const o = new THREE.Mesh(abreModelo(d), mat); o.castShadow = o.receiveShadow = true; this.lixo.push(o.geometry); pai.add(o); return o; }; poe(MODELO_CAIAQUE.casco, g); this.remo = poe(MODELO_CAIAQUE.remo, g); }
    m.cena.add(g); this.atualiza(0);
  }
  folga(x, z, a) { // distância do casco inteiro (proa, meio e popa) até a pedra ou o tronco mais próximo
    let f = 9; const s = Math.sin(a), c = Math.cos(a); for (const [ox, oz, r] of this.m.foz?.obstB || this.m.obst) { if (Math.abs(x - ox) > 6 || Math.abs(z - oz) > 6) continue; for (const k of [-1.7, -1.1, -.4, .4, 1.1, 1.7]) f = Math.min(f, Math.hypot(x + s * k - ox, z + c * k - oz) - r - .34); } return f;
  }
  livre(x, z, a = this.a) { const m = this.m; if (m.borda.fim(x, z) < -1.5 || m.alt(x, z) > -.3) return false; const f = this.folga(x, z, a); return f > 0 || f > this.folga(this.p.x, this.p.z, this.a) + 1e-4; }
  get perto() { const P = this.j.pescador.p; return !this.dentro && Math.hypot(P.x - this.p.x, P.z - this.p.z) < 3.4; }
  /* ponto de desembarque mais próximo, ou null */
  margem() { const m = this.m; for (let r = 1; r < 5.2; r += .5) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = this.p.x + Math.sin(a) * r, z = this.p.z + Math.cos(a) * r, h = m.alt(x, z); if (h > -.5 && h < .5 && !m.obst.some(([ox, oz, q]) => Math.hypot(x - ox, z - oz) < q + .35)) return V3(x, h, z); } return null; }
  entra() {
    const j = this.j, ps = j.pescador; this.dentro = true; this.v = this.gv = 0; for (let k = .5; k < 14 && !this.livre(this.p.x, this.p.z); k += .5) for (let i = 0; i < 16; i++) { const a = this.a + i / 16 * TAU, x = this.p.x + Math.sin(a) * k, z = this.p.z + Math.cos(a) * k; if (this.livre(x, z)) { this.p.x = x; this.p.z = z; break; } }
    ps.barco = this; ps.p.set(this.p.x, this.deck, this.p.z); ps.vel = 0; this.parado = 9; j.camY = this.a; j.corta = true; j.som('pousa'); this.m.anel(this.p.x, this.p.z, 2); this.reforco(); j.fala('No caiaque: reme com o ' + (TOQUE ? 'manche' : 'W A S D') + ' e pare para arremessar', 'ok', 3.4);
  }
  reforco() { // o lago tem mais peixe para quem rema: um cardume a mais de cada espécie comum, até 7 peixes
    if (this.cheio) return; this.cheio = true; const j = this.j, m = this.m; let n = 0; for (const [e, q] of Object.entries(j.L.tanques ? j.L.tanques[0].peixes : j.L.peixes).sort((a, b) => b[1] - a[1])) { const k = Math.min(q > 2 ? JUNTOS[e] : 1, 3); if (n + k > 7) break; n += k; const T = j.L.tanques?.[0], c = new Cardume(m, j, e, T && { tq: 0, brejo: T.brejo?.includes(e) }); j.cardumes.push(c); for (let i = 0; i < k; i++) { const p = new Peixe(m, e, j, T?.kg?.[e]); j.peixes.push(p); c.entra(p); } c.reaparece(this, this.p); }
  }
  sai() { const j = this.j, ps = j.pescador, q = this.margem(); if (!q) return j.fala('Encoste na margem para descer', 'ruim'); this.dentro = false; ps.barco = null; ps.ruido = undefined; ps.p.copy(q); this.senta = 0; this.v = 0; j.som('passo'); this.m.respingo(q.x, .05, q.z, 14, 1.4); j.fala('Em terra firme', 'ok', 1.6); }
  anda(dt, mx, mz) { // mz: remar para a frente; mx: virar
    const j = this.j, m = this.m, quer = j.est === 'andar' && Math.hypot(mx, mz) > .15; this.parado = quer ? 0 : this.parado + dt; const rema = quer ? 1 : 0; this.gv = mix(this.gv, quer ? -mx * 1.05 : 0, Math.min(1, dt * 2.4)); this.v = mix(this.v, quer ? (mz > 0 ? mz * 3.3 : mz * 1.3) + Math.abs(mx) * .5 : 0, Math.min(1, dt * (quer ? 1.1 : j.est === 'andar' ? .6 : 1.6)));
    this.senta = mix(this.senta, j.est === 'andar' && (quer || this.parado < 1.1) ? 1 : 0, Math.min(1, dt * 5)); if (this.senta < .004) this.senta = 0; { const na = this.a + this.gv * dt; if (this.livre(this.p.x, this.p.z, na) || this.folga(this.p.x, this.p.z, na) > 0) this.a = na; else this.gv *= -.2; } const s = Math.sin(this.a), c = Math.cos(this.a), x = this.p.x + s * this.v * dt, z = this.p.z + c * this.v * dt;
    if (this.livre(x, z)) { this.p.x = x; this.p.z = z; } else { if (Math.abs(this.v) > .6 && m.borda.fim(x, z) < 5) m.borda.avisa(j, true); this.v *= -.25; if (this.livre(x, this.p.z)) this.p.x = x; else if (this.livre(this.p.x, z)) this.p.z = z; }
    if (rema) j.camY = j.gira(j.camY, this.a, dt * 1.7); this.f += dt * rema * (2.2 + Math.abs(this.v) * .9); const q = Math.sin(this.f); if (rema && Math.sign(q) !== this.sq && Math.abs(q) > .5) { this.sq = Math.sign(q); const l = -this.sq; this.m.anel(this.p.x + (c * l) * 1.0 + s * .3, this.p.z + (-s * l) * 1.0 + c * .3, .6); this.m.respingo(this.p.x + c * l, .03, this.p.z - s * l, 5, 1); j.som('passo'); }
  }
  briga(dt, d, forca) { // vira de lado para o peixe e é rebocado
    const yaw = Math.atan2(d.x, d.z), alvo = Math.abs(volta(yaw + Math.PI / 2 - this.a)) < Math.PI / 2 ? yaw + Math.PI / 2 : yaw - Math.PI / 2; const na = this.j.gira(this.a, alvo, dt * .9); if (this.folga(this.p.x, this.p.z, na) > 0) this.a = na; const x = this.p.x + d.x * forca * dt, z = this.p.z + d.z * forca * dt; if (this.livre(x, z)) { this.p.x = x; this.p.z = z; }
  }
  atualiza(dt) {
    const j = this.j, m = this.m, ps = j.pescador, T = j.T || 0, h = m.alt(this.p.x, this.p.z), y = Math.max(h + .1, m.ondaY(this.p.x, this.p.z)); this.p.y = y; this.deck = y + .16; this.g.position.set(this.p.x, y, this.p.z); this.g.rotation.set(Math.sin(T * .9) * .012, this.a, Math.sin(T * 1.3) * .02 + this.gv * .05 + (this.senta > .5 ? -Math.sin(this.f) * .02 : 0), 'YXZ');
    const A = Math.sin(this.f), B = Math.cos(this.f), r = this.senta > .5 ? .7 * A : 0; this.eixo.set(Math.cos(r), Math.sin(r), -.42 * B).normalize(); const c = V3(-A * .05, .6, .34); this.maoE.copy(c).addScaledVector(this.eixo, .33); this.maoD.copy(c).addScaledVector(this.eixo, -.33);
    const k = this.dentro ? this.senta : 0, q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), q1 = new THREE.Quaternion().setFromUnitVectors(V3(1, 0, 0), this.eixo); this.remo.position.set(.36, .3, .35).lerp(c.multiplyScalar(ps?.e || 1).add(V3(0, .16, 0)), k); this.remo.quaternion.copy(q0).slerp(q1, k);
    if ((this.cm = (this.cm || 0) - 1) < 0) { this.cm = 14; this.encosta = this.dentro && !!this.margem(); }
    if (this.dentro) { ps.p.x = this.p.x; ps.p.z = this.p.z; ps.vel = 0; ps.ruido = Math.abs(this.v) * .3; if (this.senta > .3) ps.yaw = j.gira(ps.yaw, this.a, dt * 9); }
  }
  remove() { this.m.cena.remove(this.g); this.lixo.forEach(o => o.dispose()); this.mat.dispose(); }
}
const REMAR = { caiaque() { const b = this.barco; if (!b || this.demo || this.est !== 'andar') return; if (b.dentro) b.sai(); else if (b.perto) b.entra(); else this.fala('Chegue perto do caiaque para subir', 'ruim'); } };
