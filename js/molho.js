/* Molho: manobras de arremesso com nome, pontos em sequência, corpo solto, duas fisgadas diferentes e o especial de cinema.
   Gesto com a linha atrás muda o plano da vara; gesto com a linha no ar muda o jeito de ela pousar. */
const MANOBRAS = { torre: ['Torre', 1200], lateral: ['Lateral', 1000], curva: ['Curva', 1500], serpente: ['Serpente', 1500], paraquedas: ['Paraquedas', 1800] };
const TEMPERO = [[150000, 'Molho puro'], [60000, 'Com molho'], [20000, 'No ponto'], [5000, 'Temperou'], [0, 'Sem sal']];
const milhar = n => Math.round(n).toLocaleString('pt-BR');

const MOLHO = {
  /* ---------- pontos em sequência: cada manobra diferente soma um no multiplicador; repetir vale menos ---------- */
  novaSeq() { this.sq = { soma: 0, mostra: 0, vez: {}, mult: 0, fila: [], ult: null, ate: 0 }; },
  get totalMolho() { return this.sq ? this.sq.soma * this.sq.mult : 0; },
  tempero(n) { return TEMPERO.find(([k]) => n >= k)[1]; },
  ganha(k, nome, p, sobre = '') {
    if (this.demo) return; if (!this.sq || this.sq.queimou) this.novaSeq(); const s = this.sq, v = s.vez[k] = (s.vez[k] || 0) + 1, g = Math.round(p / Math.min(4, v) / 10) * 10; s.soma += g; s.mult = Object.keys(s.vez).length; if (k === 'fisga') { s.fila = []; s.prox = 0; } s.fila.push({ nome, sobre: v > 1 ? `${v} vezes` : sobre, g });
    this.somx.toca('molho', s.mult); const a = this.gas || 0; this.gas = Math.min(1, a + g / 9000); if (a < 1 && this.gas >= 1 && !CALMO) { this.somx.toca('especial'); s.fila.push({ nome: 'Especial pronto', sobre: 'Gesto no ar', esp: 1 }); }
  },
  queima() { const s = this.sq; if (!s?.soma || s.queimou || this.demo) return; s.queimou = this.T; s.fila = []; this.gas = (this.gas || 0) * .5; },
  fechaSeq() { // guarda a melhor sequência; devolve o total e se foi recorde
    const n = this.sq && !this.sq.queimou ? this.totalMolho : 0, rec = n > (this.salvo.molho || 0) && n > 0, antes = !!this.salvo.molho; if (rec && !this.demo) { this.salvo.molho = n; this.salva(); } this.novaSeq(); return { n, rec: rec && antes };
  },

  /* ---------- gestos: x 1 direita, -1 esquerda; y 1 cima, -1 baixo ---------- */
  gesto(x, y) {
    if (this.demo || this.parado) return false; const e = this.est;
    if (e === 'tras') { if (this.plano?.novo || y < 0) return false; this.plano = { id: y > 0 ? 'torre' : 'lateral', lado: x || 1, novo: 1 }; this.som('vara'); return true; }
    if (/^(frente|rola)$/.test(e)) { this.filaG = [x, y]; return true; } return e === 'pousa' && this.noAr(x, y);
  },
  noAr(x, y) { // a manobra ganha tempo de voo, e o laço muda de forma até pousar
    if (this.mano || this.t > this.Tp * .62) return false; const id = y > 0 ? 'paraquedas' : y < 0 ? 'serpente' : 'curva', esp = this.gas >= 1 && !CALMO, l = this.linha, curto = this.Tp <= .7; let s0 = this.t / this.Tp; if (curto) { this.deL = l.L; s0 = 0; }
    this.Tp = (curto ? .85 : this.Tp) + (id === 'paraquedas' ? .5 : .25) + (esp ? .35 : 0); this.t = s0 * this.Tp; this.mano = { id, lado: x, t: 0, s0, esp, ate: this.alvoL + this.sobra, c: 0 }; if (esp) { this.gas = 0; this.corta = true; this.revoada(); this.somx.toca('especial'); } this.som('laco'); if (!this.demo) navigator.vibrate?.(18); return true;
  },
  poseAr(s) { // chamada em pousaLonge, antes de mexer a vara
    const m = this.mano, ps = this.pescador, l = this.linha, u = this.dir, k = suave(0, .55, (s - m.s0) / (1 - m.s0)), T = this.T, L = l.L, P = ps.p; l.lat.set(-u.z, 0, u.x);
    if (m.id === 'curva') { ps.ladoAlvo = -m.lado * 1.15 * suave(1, .75, s); const A = m.lado * lim(L * .24, 1.2, 4.6); m.c = Math.min(.2, (Math.PI * A / L) ** 2 * .3); l.forma = (q, i) => { q.addScaledVector(l.lat, A * k * Math.sin(Math.PI * Math.pow(i, 1.4))).addScaledVector(u, -i * L * m.c * k); }; }
    else if (m.id === 'serpente') { ps.ladoAlvo = Math.sin(m.t * 19) * .75 * suave(1, .6, s); const A = lim(L * .055, .35, 1); m.c = Math.min(.2, (A * TAU * 2.6 / L) ** 2 * .2); l.forma = (q, i) => { q.addScaledVector(l.lat, A * k * Math.sin(i * TAU * 2.6 - T * 5 * (1 - k)) * Math.sqrt(Math.max(0, Math.sin(Math.PI * i)))).addScaledVector(u, -i * L * m.c * k); }; }
    else { ps.tetaAlvo = mix(ps.tetaAlvo, 1.42, k * suave(1, .8, s)); const A = 1.5 * k * suave(1, .55, s); l.forma = (q, i) => { q.y += A * Math.sin(Math.PI * Math.min(1, i * 1.05)); }; }
    this.alvoL = (m.ate - ((ps.ponta.x - P.x) * u.x + (ps.ponta.z - P.z) * u.z)) / (1 - m.c); // a linha que a forma gasta sai da carretilha: a isca cai no mesmo lugar
  },
  pousouMano(leve, guiado) { // a mosca tocou a água: soma os pontos e diz o efeito
    const m = this.mano, v = this.vento.x * -this.dir.z + this.vento.z * this.dir.x; if (!leve) return this.queima();
    if (m) { const [n, p] = MANOBRAS[m.id]; this.ganha(m.id, n, p * (m.esp ? 4 : 1), m.esp ? 'Especial' : ''); if (m.id === 'serpente') this.arr = -.8; else if (m.id === 'curva') this.arr = m.lado === -Math.sign(v) ? -.8 : -.2; }
    if (guiado) this.ganha('cara', 'Na cara do peixe', 2500);
  },

  /* ---------- corpo: agacha antes, abre os braços na soltura, amortece no fim ---------- */
  corpo(dt) {
    const ps = this.pescador, e = this.est, t = this.t, Tu = this.Tu, b = this.briga, C = this.corpo_ ||= { ag: 0, inc: 0, ab: 0, gi: 0, es: 0, tr: 0, fe: 0 }; let ag = 0, inc = 0, ab = 0, gi = 0, es = 0, tr = 0, fe = 0, v = 11;
    const pl = this.plano, kT = this.kTorre = mix(this.kTorre || 0, pl?.id === 'torre' && /tras|frente/.test(e) ? 1 : 0, 1 - Math.exp(-dt * 11)), kL = this.kLat = mix(this.kLat || 0, pl?.id === 'lateral' && /tras|frente|pousa/.test(e) ? pl.lado : 0, 1 - Math.exp(-dt * 9)); es = kT;
    if (e === 'tras') { ag = .55 * pulso(t, 0, Tu * .8); inc = -.13 * suave(.08, .4, t); gi = -.32 * suave(0, .34, t); }
    else if (e === 'frente') { ag = .3 * pulso(t, 0, .5); inc = .2 * suave(.04, .28, t) * suave(Tu + .3, Tu - .15, t); gi = .28 * suave(.02, .26, t); }
    else if (e === 'pousa') { const s = lim(t / (this.Tp || .62), 0, 1); ab = suave(0, .12, s) * suave(1, .72, s); inc = .16 * (1 - s); gi = .3 * suave(1, .6, s); ag = .45 * pulso(s, .74, 1.2); if (this.mano?.id === 'paraquedas') { es = .8; inc = -.08; } if (this.mano?.id === 'curva') gi -= this.mano.lado * .3; }
    else if (e === 'agua') { ag = .4 * suave(.45, 0, t); if (this.festa > 0) { this.festa -= dt; fe = suave(0, .15, this.festa) * suave(1.15, .95, this.festa); } }
    else if (b) { const f = lim(b.ten, 0, 1) * lim(b.rel, .25, 1); inc = -.3 * f - (b.rec ? .05 * Math.sin(b.t * 5.5) : 0); ag = .75 * f; gi = -.12 * f; v = 6; if (b.modo === 'salto') { inc = .16; ag = .1; es = .6; } }
    const f = this.fis; if (f && b && f.t < .75) { const g = suave(0, .07, f.t) * suave(.75, .35, f.t); v = 26; if (f.modo === 'vara') { inc = mix(inc, -.42, g); es = Math.max(es, g); ag = mix(ag, .1, g); ps.tetaAlvo = 0; } else { inc = mix(inc, .1, g); gi = mix(gi, .62, g); ag = mix(ag, .95, g); tr = g; } }
    const q = 1 - Math.exp(-dt * v); for (const [k, x] of Object.entries({ ag, inc, ab, gi, es, tr, fe })) C[k] = mix(C[k], x, q); if (this.barco?.dentro) C.ag = 0; if (!/rede|foto|solta/.test(e)) ps.agacha = Math.max(ps.agacha, C.ag); ps.inclina += C.inc; ps.abre = C.ab; ps.giraT = C.gi; ps.estica = C.es; ps.tranco = C.tr; ps.festa = C.fe;
    this.linha.lat.set(-this.dir.z, 0, this.dir.x); this.linha.tomba = kL * 1.2; if (Math.abs(kL) > .02) ps.ladoAlvo = -kL * 1.35;
  },

  /* ---------- fisgada: de vara levanta a linha inteira; de linha é um tranco seco com a vara baixa ---------- */
  fisga(modo) {
    const px = this.batida; if (!px) return; const r = this.T - (this.tMord ?? this.T), certo = px.f.fisga === modo, veia = certo && r < .5, vara = modo === 'vara', ps = this.pescador, l = this.linha; this.batida = null; this.semBatida(); ps.puxao = 1;
    if (!certo && Math.random() < .55) { this.fis = null; px.assusta(ps.p); this.queima(); this.som(vara ? 'fisgaV' : 'puxa'); this.fala(px.f.fisga === 'linha' ? `${px.f.nome}: boca dura. A vara cedeu, use a linha` : `${px.f.nome}: boca delicada. O tranco rasgou, use a vara`, 'ruim', 3.2); if (vara) this.vaiTras(); else { l.falta = Math.max(l.falta, Math.min(1.4, l.L - 4)); l.ritmo = 6; this.puxT = .5; } return; }
    const rel = this.relacao(px), pot = lim(Math.pow(rel, .45), .2, 1.7), fr = 1 - suave(.15, .5, rel), garra = veia ? 1 : certo ? lim(1 - (r - .5) * .55, .55, .85) : .3; px.est = 'fisgado'; this.fis = { modo, t: 0, px }; this.baque = CALMO ? 0 : .07;
    // de vara: a cabeça do peixe sobe e ele sacode ou salta na hora. De linha: o anzol crava e ele dispara levando linha
    this.briga = { px, rel, pot, fr, garra, T0: Math.min(75, (4 + 15 * px.f.forca * Math.pow(pot, 1.4)) * (rel > 1.3 ? 1 + (rel - 1.3) * .55 : 1)), sinal: 'para', ten: vara ? .62 : .5, en: vara && certo ? .92 : 1, modo: vara ? 'sacode' : 'corre', tm: vara ? .75 : (1.3 + Math.random() * .8) * (.35 + .65 * Math.min(1, pot)), lado: Math.random() < .5 ? -1 : 1, dano: 0, frouxo: 0, vy: 0, t: 0, giro: 0, saltos: 0, arr: !vara && rel > .35 ? 1 : 0, quer: vara ? px.f.salta > .2 : Math.random() < px.f.salta * .4, finais: 0, folego: 0, teto: px.f.salta ? Math.round(.7 + px.f.salta * 1.8 * Math.min(1.2, pot)) : 0, ultS: -99 };
    if (vara) px.p.y = Math.max(px.p.y, -.12 - px.esc * .05); this.treme = vara ? .3 : .45; this.som(vara ? 'fisgaV' : 'fisgaL'); if (!vara && this.briga.arr) this.som('arranca'); if (!this.demo) navigator.vibrate?.(vara ? [35, 25, 35] : 110); this.rasgaAgua(px, vara); this.estado('briga');
    this.ganha('fisga', vara ? 'Fisgada de vara' : 'Fisgada de linha', veia ? 3000 : certo ? 1500 : 500, veia ? 'Na veia' : certo ? 'Firme' : 'Pegou de leve'); if (rel > 1.6) this.fala(`Gigante para a vara ${this.vara.n}! Paciência`, 'bom', 3); else if (!certo) this.fala('Pegou de leve: não force', 'ruim', 2.6); $('#hud').classList.add('briga'); this.assustaPerto(px.p, 5, px);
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

  /* ---------- especial: a câmera vai para a frente, rente à água, e a linha passa por cima ---------- */
  cameraEspecial(pos, olha, retrato) {
    const P = this.pescador.p, u = this.dir, r = V3(-u.z, 0, u.x), m = this.mano, s = this.t / this.Tp, D = (retrato ? 6.2 : 4.3) - s * .8; pos.copy(P).addScaledVector(u, D).addScaledVector(r, -2.5); pos.y = Math.max(P.y, -.2) + .55; olha.copy(P).addScaledVector(u, .9).addScaledVector(r, .3).add(V3(0, retrato ? 2.5 : 2.2, 0)); return [retrato ? 74 : 68, 6];
  },
  get cine() { return this.est === 'pousa' && !!this.mano?.esp && this.t < this.Tp * .74; },
  revoada() { // pássaros levantam das árvores do outro lado
    const c = this.mundo.cena, P = this.pescador.p, u = this.dir, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); this.aves?.remove(); const mat = new THREE.MeshBasicMaterial({ color: '#23343a', side: THREE.DoubleSide }), A = Array.from({ length: 12 }, () => { const o = new THREE.Mesh(g.clone(), mat), k = Math.random(); o.position.copy(P).addScaledVector(u, -9 - k * 14).add(V3(u.z * (k - .5) * 34 + Math.random() * 5, 3 + Math.random() * 4, -u.x * (k - .5) * 34)); o.frustumCulled = false; o.userData = { v: V3((Math.random() - .5) * 3 + 3, 2.4 + Math.random() * 1.6, (Math.random() - .5) * 3), f: Math.random() * 6, e: .28 + Math.random() * .16 }; c.add(o); return o; });
    this.aves = { t: 0, A, remove: () => { A.forEach(o => { c.remove(o); o.geometry.dispose(); }); mat.dispose(); g.dispose(); this.aves = null; } };
  },
  voa(dt) { const V = this.aves; if (!V) return; V.t += dt; if (V.t > 6) return V.remove(); for (const o of V.A) { const d = o.userData, a = Math.sin(V.t * 17 + d.f) * .75, e = d.e, p = o.geometry.attributes.position; o.position.addScaledVector(d.v, dt); o.rotation.y = Math.atan2(d.v.x, d.v.z); p.array.set([0, 0, e * .5, 0, 0, -e * .5, e * 1.5, a * e, -e * .1, 0, 0, e * .5, 0, 0, -e * .5, -e * 1.5, a * e, -e * .1]); p.needsUpdate = true; } },

  /* ---------- quadro a quadro ---------- */
  passoMolho(dt) { if (this.mano) this.mano.t += dt; if (this.fis) { this.fis.t += dt; if (!this.briga) this.fis = null; } this.voa(dt); if (this.est === 'pousa' && this.filaG) { const g = this.filaG; this.filaG = null; this.noAr(...g); } if (this.mano?.esp && !this.mano.saiu && !this.cine) { this.mano.saiu = 1; this.corta = true; } },
  hudMolho() {
    const el = $('#molho'), s = this.sq, e = this.est, T = performance.now() / 1000, q = el.dataset; if (this.demo || !s) { el.className = ''; return; }
    if (s.queimou) { s.fimQ ||= T + 1.3; if (T > s.fimQ) this.novaSeq(); }
    else if (s.fila.length && T > (s.prox || 0)) { const i = s.fila.shift(); s.prox = T + (s.fila.length > 2 ? .4 : .62); s.ate = T + 1.9; const [a, b, c] = el.children; a.textContent = i.sobre; b.textContent = i.nome; c.textContent = i.g ? '+' + milhar(i.g) : ''; b.className = c.className = ''; void b.offsetWidth; b.className = 'bate' + (i.esp ? ' esp' : ''); }
    s.mostra = s.soma - s.mostra < 5 ? s.soma : mix(s.mostra, s.soma, .16); const nome = !s.queimou && T < s.ate, k = `${s.soma && !/rede|foto|solta/.test(e) ? 'on' : ''}${nome ? ' nome' : ''}${s.queimou ? ' queimou' : ''}${this.gas >= 1 ? ' pronto' : ''}`; if (q.k !== k) { q.k = k; el.className = k; }
    const t = s.queimou ? 'Queimou' : milhar(s.mostra), x = s.queimou ? '' : '×' + s.mult, [i, m] = el.children[3].children; if (i.textContent !== t) i.textContent = t; if (m.textContent !== x) { m.textContent = x; m.className = ''; void m.offsetWidth; m.className = 'pulo'; } const w = Math.round((this.gas || 0) * 100) + '%', b = el.children[4].firstElementChild.style; if (b.width !== w) b.width = w;
    // gestos que valem agora
    const g = $('#gestos'), ar = /^(frente|rola|pousa)$/.test(e) && !this.mano && !this.filaG && !(e === 'pousa' && this.t > this.Tp * .62), n = this.cine ? '' : e === 'tras' && !this.plano?.novo ? 'tras' : ar ? 'ar' : ''; if (g.dataset.n !== n) g.dataset.n = n; g.classList.toggle('esp', ar && this.gas >= 1);
  },
  ligaGestos() {
    const eixo = (x, y, m) => Math.hypot(x, y) < m ? null : Math.abs(x) > Math.abs(y) * 1.1 ? [Math.sign(x), 0] : [0, -Math.sign(y)], b = $('#tArr'), agora = () => performance.now(); let g = null; this.eixoGesto = eixo;
    b.addEventListener('pointerdown', e => { g = { id: e.pointerId, x: e.clientX, y: e.clientY, h: [], feito: 0 }; });
    addEventListener('pointermove', e => { if (g?.id !== e.pointerId) return; const t = agora(); g.h.push([t, e.clientX, e.clientY]); while (g.h.length && t - g.h[0][0] > 150) g.h.shift(); const d = eixo(e.clientX - g.x, e.clientY - g.y, 30); if (d && !g.feito && /tras|pousa/.test(this.est) && this.gesto(...d)) g.feito = t; });
    addEventListener('pointerup', e => { // antes da soltura: se o dedo saiu deslizando, o gesto vale para o ar e não para a vara
      if (g?.id !== e.pointerId) return; const h = g.h[0], t = agora(), d = h && this.est === 'tras' && t - (g.h.at(-1)?.[0] ?? 0) < 90 ? eixo(e.clientX - h[1], e.clientY - h[2], 26) : null; if (d) { if (g.feito && t - g.feito < 150 && this.plano?.novo) this.plano = null; this.filaG = d; } g = null;
    }, true);
    addEventListener('pointercancel', e => { if (g?.id === e.pointerId) g = null; });
  },
};
