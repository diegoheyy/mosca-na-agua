/* Corpo e fisgada: o pescador agacha antes, abre os braços na soltura e amortece no fim; as duas fisgadas são diferentes de verdade.
   Tudo acontece sozinho, sem comando novo. */
const GINGADO = {
  /* ---------- corpo: agacha antes, abre os braços na soltura, amortece no fim ---------- */
  corpo(dt) {
    const ps = this.pescador, e = this.est, t = this.t, Tu = this.Tu, b = this.briga, C = this.corpo_ ||= { ag: 0, inc: 0, ab: 0, gi: 0, es: 0, tr: 0, fe: 0 }; let ag = 0, inc = 0, ab = 0, gi = 0, es = 0, tr = 0, fe = 0, v = 11;
    if (e === 'tras') { ag = .55 * pulso(t, 0, Tu * .8); inc = -.13 * suave(.08, .4, t); gi = -.32 * suave(0, .34, t); }
    else if (e === 'frente') { ag = .3 * pulso(t, 0, .5); inc = .2 * suave(.04, .28, t) * suave(Tu + .3, Tu - .15, t); gi = .28 * suave(.02, .26, t); }
    else if (e === 'pousa') { const s = lim(t / (this.Tp || .62), 0, 1); ab = suave(0, .12, s) * suave(1, .72, s); inc = .16 * (1 - s); gi = .3 * suave(1, .6, s); ag = .45 * pulso(s, .74, 1.2); }
    else if (e === 'agua') { ag = .4 * suave(.45, 0, t); if (this.festa > 0) { this.festa -= dt; fe = suave(0, .15, this.festa) * suave(1.15, .95, this.festa); } }
    else if (b) { const f = lim(b.ten, 0, 1) * lim(b.rel, .25, 1); inc = -.3 * f - (b.rec ? .05 * Math.sin(b.t * 5.5) : 0); ag = .75 * f; gi = -.12 * f; v = 6; if (b.modo === 'salto') { inc = .16; ag = .1; es = .6; } }
    const f = this.fis; if (f && b && f.t < .75) { const g = suave(0, .07, f.t) * suave(.75, .35, f.t); v = 26; if (f.modo === 'vara') { inc = mix(inc, -.42, g); es = Math.max(es, g); ag = mix(ag, .1, g); ps.tetaAlvo = 0; } else { inc = mix(inc, .1, g); gi = mix(gi, .62, g); ag = mix(ag, .95, g); tr = g; } }
    const q = 1 - Math.exp(-dt * v); for (const [k, x] of Object.entries({ ag, inc, ab, gi, es, tr, fe })) C[k] = mix(C[k], x, q); if (this.barco?.dentro) C.ag = 0; if (!/rede|foto|solta/.test(e)) ps.agacha = Math.max(ps.agacha, C.ag); ps.inclina += C.inc; ps.abre = C.ab; ps.giraT = C.gi; ps.estica = C.es; ps.tranco = C.tr; ps.festa = C.fe;
  },

  /* ---------- fisgada: de vara levanta a linha inteira; de linha é um tranco seco com a vara baixa ---------- */
  fisga(modo) {
    const px = this.batida; if (!px) return; const r = this.T - (this.tMord ?? this.T), certo = px.f.fisga === modo, veia = certo && r < .5, vara = modo === 'vara', ps = this.pescador, l = this.linha; this.batida = null; this.semBatida(); ps.puxao = 1;
    if (!certo && Math.random() < .55) { this.fis = null; px.assusta(ps.p); this.som(vara ? 'fisgaV' : 'puxa'); this.fala(px.f.fisga === 'linha' ? `${px.f.nome}: boca dura. A vara cedeu, use a linha` : `${px.f.nome}: boca delicada. O tranco rasgou, use a vara`, 'ruim', 3.2); if (vara) this.vaiTras(); else { l.falta = Math.max(l.falta, Math.min(1.4, l.L - 4)); l.ritmo = 6; this.puxT = .5; } return; }
    const rel = this.relacao(px), pot = lim(Math.pow(rel, .45), .2, 1.7), fr = 1 - suave(.15, .5, rel), garra = veia ? 1 : certo ? lim(1 - (r - .5) * .55, .55, .85) : .3; px.est = 'fisgado'; this.fis = { modo, t: 0, px }; this.baque = CALMO ? 0 : .07;
    // de vara: a cabeça do peixe sobe e ele sacode ou salta na hora. De linha: o anzol crava e ele dispara levando linha
    this.briga = { px, rel, pot, fr, garra, T0: Math.min(75, (4 + 15 * px.f.forca * Math.pow(pot, 1.4)) * (rel > 1.3 ? 1 + (rel - 1.3) * .55 : 1)), sinal: 'para', ten: vara ? .62 : .5, en: vara && certo ? .92 : 1, modo: vara ? 'sacode' : 'corre', tm: vara ? .75 : (1.3 + Math.random() * .8) * (.35 + .65 * Math.min(1, pot)), lado: Math.random() < .5 ? -1 : 1, dano: 0, frouxo: 0, vy: 0, t: 0, giro: 0, saltos: 0, arr: !vara && rel > .35 ? 1 : 0, quer: vara ? px.f.salta > .2 : Math.random() < px.f.salta * .4, finais: 0, folego: 0, teto: px.f.salta ? Math.round(.7 + px.f.salta * 1.8 * Math.min(1.2, pot)) : 0, ultS: -99 };
    if (vara) px.p.y = Math.max(px.p.y, -.12 - px.esc * .05); this.treme = vara ? .3 : .45; this.som(vara ? 'fisgaV' : 'fisgaL'); if (!vara && this.briga.arr) this.som('arranca'); if (!this.demo) navigator.vibrate?.(vara ? [35, 25, 35] : 110); this.rasgaAgua(px, vara); this.estado('briga');
    if (rel > 1.6) this.fala(`Gigante para a vara ${this.vara.n}! Paciência`, 'bom', 3); else if (!certo) this.fala('Pegou de leve: não force', 'ruim', 2.6); $('#hud').classList.add('briga'); this.assustaPerto(px.p, 5, px);
  },
  rasgaAgua(px, vara) { // a linha sai da água: cortina de gotas na de vara, risco reto e explosão no peixe na de linha
    const P = this.pescador.ponta, m = this.mundo, n = 14; for (let i = 2; i < n; i++) { const s = i / n, x = mix(P.x, px.p.x, s), z = mix(P.z, px.p.z, s); if (m.alt(x, z) > -.05) continue; if (vara) m.respingo(x, .05 + .5 * (1 - s), z, 5, 1.7 - s * .5); else { m.respingo(x, .03, z, 2, .7); if (i % 3 === 0) m.anel(x, z, .45); } }
    m.anel(px.p.x, px.p.z, 1.6); m.respingo(px.p.x, .08, px.p.z, vara ? 20 : 34, (vara ? 2 : 2.8) + px.esc);
  },
  poseFisga() { // manda na vara no primeiro instante da briga
    const f = this.fis, ps = this.pescador; if (!f || f.t > .5) return; if (f.modo === 'vara') { ps.tetaAlvo = 1.82; ps.rigidez = 240; ps.flexAlvo.multiplyScalar(1.5); } else { ps.tetaAlvo = .2; ps.rigidez = 170; ps.ladoAlvo = 0; }
  },
  /* um único empurrão de câmera na fisgada: sobe com a vara, ou desce e avança com a linha */
  socoFisga(dt) { const f = this.fis; if (!f || CALMO) return 0; return f.t < .6 ? Math.sin(Math.PI * Math.pow(f.t / .6, .55)) : 0; },

  /* ---------- pássaros que levantam das árvores do outro lado, no recorde ---------- */
  revoada() {
    const c = this.mundo.cena, P = this.pescador.p, u = this.dir, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); this.aves?.remove(); const mat = new THREE.MeshBasicMaterial({ color: '#23343a', side: THREE.DoubleSide }), A = Array.from({ length: 12 }, () => { const o = new THREE.Mesh(g.clone(), mat), k = Math.random(); o.position.copy(P).addScaledVector(u, -9 - k * 14).add(V3(u.z * (k - .5) * 34 + Math.random() * 5, 3 + Math.random() * 4, -u.x * (k - .5) * 34)); o.frustumCulled = false; o.userData = { v: V3((Math.random() - .5) * 3 + 3, 2.4 + Math.random() * 1.6, (Math.random() - .5) * 3), f: Math.random() * 6, e: .28 + Math.random() * .16 }; c.add(o); return o; });
    this.aves = { t: 0, A, remove: () => { A.forEach(o => { c.remove(o); o.geometry.dispose(); }); mat.dispose(); g.dispose(); this.aves = null; } };
  },
  voa(dt) { const V = this.aves; if (!V) return; V.t += dt; if (V.t > 6) return V.remove(); for (const o of V.A) { const d = o.userData, a = Math.sin(V.t * 17 + d.f) * .75, e = d.e, p = o.geometry.attributes.position; o.position.addScaledVector(d.v, dt); o.rotation.y = Math.atan2(d.v.x, d.v.z); p.array.set([0, 0, e * .5, 0, 0, -e * .5, e * 1.5, a * e, -e * .1, 0, 0, e * .5, 0, 0, -e * .5, -e * 1.5, a * e, -e * .1]); p.needsUpdate = true; } },

  passoCorpo(dt) { if (this.fis) { this.fis.t += dt; if (!this.briga) this.fis = null; } this.voa(dt); },
};
