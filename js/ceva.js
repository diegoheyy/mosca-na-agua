/* Ceva do pesqueiro: punhado de ração que boia, junta os cardumes e vai sendo comido. */
class Ceva {
  constructor(jogo) {
    this.j = jogo; this.m = jogo.mundo; this.n = 46; this.c = V3(); this.T = 99; this.vida = 0; this.gr = [];
    this.geo = new THREE.SphereGeometry(.05, 7, 5); this.mat = new THREE.MeshLambertMaterial({ color: '#b9793a', emissive: '#5a3414', emissiveIntensity: .5 }); this.o = new THREE.InstancedMesh(this.geo, this.mat, this.n); this.o.frustumCulled = false; this.o.layers.set(SEM_REFLEXO); this.o.renderOrder = 4; this.o.count = 0; this.m.cena.add(this.o); this.M = new THREE.Matrix4();
  }
  get ativa() { return this.T > .9 && this.vida > 0; }
  perto(p, r = 3.2) { return this.ativa && Math.hypot(p.x - this.c.x, p.z - this.c.z) < r; }
  joga(mao, alvo) { this.c.set(alvo.x, 0, alvo.z); this.T = 0; this.vida = 70; this.gr = Array.from({ length: this.n }, () => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 1.7; return { de: mao.clone(), x: alvo.x + Math.sin(a) * r, z: alvo.z + Math.cos(a) * r, v: .7 + Math.random() * .35, h: 1.1 + Math.random() * .9, p: mao.clone(), ok: true, caiu: false }; }); }
  come(p) { let m = null, b = 1.1; for (const g of this.gr) { if (!g.ok || !g.caiu) continue; const d = Math.hypot(g.p.x - p.x, g.p.z - p.z); if (d < b) { b = d; m = g; } } if (m) { m.ok = false; if (!this.gr.some(g => g.ok)) this.vida = Math.min(this.vida, 8); } return !!m; }
  atualiza(dt) {
    if (this.vida <= 0) { this.o.count = 0; return; } this.T += dt; this.vida -= dt; const v = this.j.vento, cam = this.j.cam.position; let n = 0;
    for (const g of this.gr) {
      if (!g.ok) continue; if (!g.caiu) { const u = this.T / g.v; if (u >= 1) { g.caiu = true; g.p.set(g.x, 0, g.z); if (Math.random() < .2) this.m.anel(g.x, g.z, .35); if (Math.random() < .5) this.m.respingo(g.x, .02, g.z, 2, .8); } else g.p.set(mix(g.de.x, g.x, u), mix(g.de.y, 0, u) + g.h * 4 * u * (1 - u), mix(g.de.z, g.z, u)); }
      if (g.caiu) { g.p.x += v.x * dt * .02; g.p.z += v.z * dt * .02; g.p.y = this.m.ondaY(g.p.x, g.p.z) + .012; } const e = Math.max(1, cam.distanceTo(g.p) * .11 * (this.j.lupa || 1)) * Math.min(1, this.vida / 3); this.o.setMatrixAt(n++, this.M.makeScale(e, e * .75, e).setPosition(g.p));
    } this.o.count = n; this.o.instanceMatrix.needsUpdate = true;
  }
  remove() { this.m.cena.remove(this.o); this.o.dispose(); this.geo.dispose(); this.mat.dispose(); }
}

/* métodos que entram na classe Jogo */
const CEVAR = {
  cevar() {
    if (!this.ceva || this.demo || !/andar|agua/.test(this.est) || this.batida || this.jogaT > 0) return; if (this.recarga > 0) return this.fala('Calma: espere os peixes chegarem', '', 1.6);
    const P = this.pescador.p, f = this.linha.p[NL - 1], base = this.est === 'agua' ? lim(Math.hypot(f.x - P.x, f.z - P.z), 9, 16) : 11.5; let a = null; for (const k of [0, 1.5, -1.5, 3, 5, 7]) { const D = Math.max(8.8, base + k), x = P.x + this.dir.x * D, z = P.z + this.dir.z * D; if (this.mundo.alt(x, z) < -.75) { a = V3(x, 0, z); break; } }
    if (!a) return this.fala('Mire na água para cevar', 'ruim'); this.alvoCeva = a; this.jogaT = .75; this.recarga = 7; this.som('vara');
  },
  atiraRacao(dt) { // braço esquerdo leva atrás e joga o punhado
    const a = this.jogaT, mo = this.pescador.maos; this.jogaT = Math.max(0, a - dt); const u = 1 - this.jogaT / .75; mo.kE = suave(0, .25, u); mo.E.copy(V3(.42, 1.05, -.3)).lerp(V3(.28, 1.62, .5), suave(.35, .65, u));
    if (a > .32 && this.jogaT <= .32) { this.ceva.joga(this.pescador.maoE, this.alvoCeva); this.fala('Ração na água. Espere os peixes encostarem', 'ok', 2.6); setTimeout(() => this.som('pousa'), 650); let i = 0; for (const c of this.cardumes) { if (c.tq !== undefined && c.tq !== this.mundo.foz.tanque(this.alvoCeva.x, this.alvoCeva.z)) continue; if (c.susto) c.susto = 0; if (c.c.distanceTo(this.alvoCeva) > 24) c.poe(true, this.alvoCeva); c.t = .8 + i++ * 1.3; } }
  },
};
