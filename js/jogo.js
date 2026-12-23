/* Jogo: controles, arremesso, fisgada, briga, câmera e telas. */
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const br = (n, d = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const peso = kg => kg < 1 ? Math.round(kg * 1000) + ' g' : br(kg, kg < 10 ? 2 : 1) + ' kg';
const TOQUE = matchMedia('(pointer:coarse)').matches || /[?&]toque/.test(location.search); document.documentElement.classList.toggle('tq', TOQUE);
const cheia = async v => { try { if (v && !document.fullscreenElement) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (innerWidth > innerHeight) await screen.orientation?.lock?.('landscape'); } else if (!v && document.fullscreenElement) await document.exitFullscreen(); } catch { /* o navegador não deixou: segue na janela */ } };
const CALMO = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pega = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } };
const TRAJES = {
  ela: { camisa: '#e8644a', colete: '#d3c096', wader: '#6d7a5e', cabelo: '#5a3420', lenco: '#f2c230', chapeu: '#b99c68' },
  ele: { camisa: '#3f86b0', colete: '#a8925f', wader: '#5d5a4c', cabelo: '#2c211a', pele: '#a8683f', lenco: '#ff7a4a', chapeu: '#8a7a55', fita: '#dcff3c', barba: 1 },
};

class Jogo {
  constructor() {
    this.pintor = new Pintor($('#tela')); this.somx = new Som(); this.cam = new THREE.PerspectiveCamera(50, 1, .1, 3000); this.cp = V3(); this.ct = V3();
    this.k = {}; this.ptr = { x: 0, y: .1, gx: 0 }; this.manche = { x: 0, y: 0 }; this.T = 0; this.demo = true; this.parado = false; this.fps = [];
    this.salvo = { album: {}, feitos: {}, total: 0, som: true, musica: true, traje: 'ela', tela: true, caixa: {}, ultimo: 'serra', aula: 0 };
    try { Object.assign(this.salvo, JSON.parse(localStorage.getItem('mosca-na-agua') || '{}')); } catch { }
    if (!TRAJES[this.salvo.traje]) this.salvo.traje = 'ela'; if (!LUGARES.some(l => l.id === this.salvo.ultimo)) this.salvo.ultimo = 'serra';
    this.somx.liga = this.salvo.som; this.somx.musica = this.salvo.musica;
  }
  salva() { try { localStorage.setItem('mosca-na-agua', JSON.stringify(this.salvo)); } catch { } }
  som(n, p) { if (this.demo) return; let k = 1; if (p) { k = lim(1.3 - p.distanceTo(this.pescador.p) / 22, 0, 1); if (!k) return; } this.somx.toca(n, k); }

  abre(id, demo) {
    this.peixes?.forEach(p => p.remove()); this.linha?.remove(); this.pescador?.remove(); this.mundo?.libera();
    const L = this.L = LUGARES.find(l => l.id === id); this.demo = demo; this.mundo = criaMundo(L); this.pescador = null; this.peixes = []; this.pescador = new Pescador(this.mundo, TRAJES[this.salvo.traje]); this.linha = new Linha(this.mundo);
    const a = this.mundo.alt(this.pescador.p.x, this.pescador.p.z); this.pescador.p.y = a; const v = 1.7 + Math.random() * 2.8; this.vento = V3(Math.cos(v) * L.vento * .35, 0, Math.sin(v) * L.vento * .16);
    this.cardumes = []; for (const [e, n] of Object.entries(L.peixes)) for (let i = 0, c; i < n; i++) { if (i % JUNTOS[e] === 0) this.cardumes.push(c = new Cardume(this.mundo, this, e)); const p = new Peixe(this.mundo, e, this); this.peixes.push(p); c.entra(p); }
    this.cardumes.sort(() => Math.random() - .5).forEach((c, i) => { c.poe(i < 2); c.px.forEach(p => { p.surge = 1; }); });
    const alvo = this.alvo = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 44), new THREE.MeshBasicMaterial({ color: COR_LINHA, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); alvo.rotation.x = -Math.PI / 2; alvo.renderOrder = 7; this.mundo.cena.add(alvo);
    this.camY = Math.PI; this.camP = .27; this.giroC = .34; this.visto = null; this.novoPouso = 0; this.guia = null; this.est = 'andar'; this.t = 0; this.batida = null; this.briga = null; this.q = .7; this.haul = 0; this.falsos = 0; this.arr = 0; this.quieta = 0; this.semNada = 0; this.vidaT = 9; this.moscaAgua = null; this.dir = V3(0, 0, -1); this.linha.L = 2.3; this.corta = true;
    if (demo && L.tipo === 'lago') { this.pescador.p.z -= 6; }
    this.poeMosca(this.salvo.caixa[id] || this.melhorMosca()); this.somx.ambiente(L.som); $('#nomeLugar').textContent = L.nome; $('#regiao').textContent = `${L.regiao}, ${L.momento.toLowerCase()}`;
    this.pescador.atualiza(.016, this.cam); this.linha.reta(this.pescador.ponta, V3(0, -1, 0));
  }
  melhorMosca() { let m = MOSCAS[0], b = -1; for (const f of MOSCAS) { const v = Object.keys(this.L.peixes).reduce((s, e) => s + (PEIXES[e].come[f.id] || 0) * this.L.peixes[e], 0); if (v > b) { b = v; m = f; } } return m.id; }
  poeMosca(id) { this.mosca = MOSCA(id); this.linha.troca(this.mosca); this.salvo.caixa[this.L.id] = id; $('#moscaImg').replaceChildren(desenhaMosca(id, 180, 115)); $('#moscaNome').textContent = this.mosca.nome; $('#moscaTipo').textContent = `${this.mosca.tipo} ${this.mosca.anzol}`; }

  /* ---------- arremesso ---------- */
  get sobra() { return 2.65; } // a mosca cai um pouco além do comprimento da linha: a vara avança
  get Tu() { return .44 + this.linha.L * .035; }
  estado(e) { this.est = e; this.t = 0; }
  nota(t) { const d = t - this.Tu; return Math.abs(d) < .13 ? 1 : d > -.27 && d < .33 ? .7 : d < 0 ? .2 : .35; }
  aperta() {
    if (this.est === 'andar') { this.linha.L = 6; this.haul = 0; this.falsos = 0; this.q = .7; this.vaiTras(); }
    else if (this.est === 'agua') { if (this.batida) return this.fisga('vara'); if (this.t < .45) return; this.haul = 0; this.falsos = 0; const f = this.linha.p[NL - 1]; if (this.moscaAgua?.ok) { this.mundo.anel(f.x, f.z, .7); this.mundo.respingo(f.x, .03, f.z, 7, 1.3); } this.linha.L = Math.min(this.linha.L, 15); this.vaiTras(); }
    else if (this.est === 'frente' && !this.roll) { const q = this.nota(this.t); this.julga(q, this.t < this.Tu); this.falsos++; this.vaiTras(); }
  }
  larga() { if (this.est !== 'tras') return; const q = this.nota(this.t); this.julga(q, this.t < this.Tu); this.q = q; this.usouHaul = false; this.roll = false; this.estado('frente'); this.som(q < .3 ? 'estalo' : 'vara'); }
  vaiTras() { this.usouHaul = false; this.estado('tras'); this.som('vara'); this.viuArvore = false; }
  julga(q, cedo) {
    const l = this.linha; if (q === 1) { l.L = Math.min(24, l.L + 2 + this.haul * 1.2); this.som('bom'); this.fala('Laço perfeito', 'bom'); } else if (q === .7) { l.L = Math.min(24, l.L + 1.1 + this.haul * .8); this.fala('Bom laço', 'ok'); }
    else { l.L = Math.max(6, l.L - 1.4); this.fala(cedo ? 'Cedo demais: a linha ainda não tinha esticado' : 'Tarde demais: a linha caiu', 'ruim'); } this.haul *= .5; this.mediaQ = q;
  }
  rolado() { if (this.est !== 'agua' && this.est !== 'andar') return; if (this.batida) return; this.linha.L = lim(this.linha.L, 8, 11.5); this.roll = true; this.q = .85; this.haul = 0; this.falsos = 0; this.estado('rola'); this.som('laco'); }
  arvoreAtras(L) { const p = this.pescador.p, d = this.dir; for (const [x, z, r] of this.mundo.arvores) { const dx = x - p.x, dz = z - p.z, k = -(dx * d.x + dz * d.z); if (k < 2 || k > L + 1) continue; if (Math.abs(dx * d.z - dz * d.x) < r * .85) return true; } return false; }
  puxa() {
    if (this.est === 'tras' || this.est === 'frente') { if (this.t < .42 && !this.usouHaul) { this.usouHaul = true; this.haul = Math.min(2, this.haul + 1); this.pescador.tracao = 1; this.som('puxa'); this.fala('Dupla tração', 'ok'); } return; }
    if (this.est !== 'agua' || this.puxT > 0) return; if (this.batida) return this.fisga('linha');
    const l = this.linha, m = this.mosca; this.puxT = .2; l.L -= m.acao === 'estalo' ? .42 : .6; this.pescador.puxao = 1; this.vidaT = 0; this.quieta = 0; this.arr = Math.max(0, this.arr - .3); this.som('puxa'); const f = l.p[NL - 1];
    if (this.moscaAgua?.ok) { if (m.id === 'popper') { this.som('pop'); this.mundo.anel(f.x, f.z, 1.1); this.mundo.respingo(f.x, .05, f.z, 12, 1.9); } else if (m.flutua) this.mundo.anel(f.x, f.z, .35); l.fundoMosca = Math.min(-.12, l.fundoMosca + .16); }
    if (l.L < 3.4) { this.recolhe(); this.fala('Linha recolhida'); }
  }
  recolhe() { this.linha.L = 2.3; this.batida = null; this.semBatida(); this.moscaAgua = null; this.estado('andar'); }
  corrige(s) { if (this.est !== 'agua') return; const u = V3(-this.dir.z, 0, this.dir.x).multiplyScalar(-s), l = this.linha; for (let i = 3; i < NL - 8; i++) { const k = Math.sin(Math.PI * i / (NL - 8)); l.v[i].addScaledVector(u, k * 5.5); l.v[i].y += k * 4.5; l.p[i].y += .1 * k; } if (this.arr > .6) this.fala('Boa correção: a mosca voltou a derivar solta', 'ok'); this.arr = 0; this.pescador.ladoAlvo = -s * .5; this.som('laco'); }

  /* ---------- batida e fisgada ---------- */
  mordeu(px) { this.batida = px; const p = px.p, forte = this.mosca.flutua || px.f.forca > .7; this.mundo.anel(p.x, p.z, 1.4); if (forte) this.mundo.respingo(p.x, .05, p.z, 22, 2 + px.esc); this.som('bate'); this.linha.fundoMosca -= .25; if (!this.demo) { navigator.vibrate?.(60); $('#batida').classList.add('on'); const v = px.f.fisga === 'vara'; $('#hud').classList.add(v ? 'bate-vara' : 'bate-linha'); $('#batidaTxt').textContent = v ? 'Levante a vara!' : 'Puxe a linha!'; $('#batidaTecla').textContent = TOQUE ? (v ? 'Arremessar' : 'Puxar') : (v ? 'Clique' : 'Espaço'); } }
  semBatida() { $('#batida').classList.remove('on'); $('#hud').classList.remove('bate-vara', 'bate-linha'); }
  escapouNaBatida() { this.batida = null; this.semBatida(); this.fala('Cuspiu a mosca. Fisgue mais rápido', 'ruim'); }
  fisga(modo) {
    const px = this.batida; this.batida = null; this.semBatida(); const certo = px.f.fisga === modo; this.pescador.puxao = 1;
    if (!certo && Math.random() < .55) { px.assusta(this.pescador.p); this.som('puxa'); this.fala(px.f.fisga === 'linha' ? `${px.f.nome}: boca dura. Fisgue puxando a linha, não a vara` : `${px.f.nome}: boca delicada. Fisgue levantando a vara`, 'ruim'); if (modo === 'vara') this.vaiTras(); return; }
    this.som('fisga'); px.est = 'fisgado'; this.briga = { px, ten: .5, en: 1, modo: 'corre', tm: 1.3 + Math.random() * .8, lado: Math.random() < .5 ? -1 : 1, dano: 0, frouxo: 0, vy: 0, t: 0, giro: 0, saltos: 0, arr: px.f.forca > .3 ? 1 : 0, quer: Math.random() < px.f.salta, finais: 0, folego: 0 }; this.treme = .5; this.estado('briga'); this.fala(certo ? 'Fisgado!' : 'Fisgado, por pouco!', 'bom'); $('#hud').classList.add('briga'); this.assustaPerto(px.p, 5, px);
  }
  assustaPerto(p, r, menos) { for (const q of this.peixes) if (q !== menos && q.p.distanceTo(p) < r) q.assusta(p); }
  aviso(tipo, px) {
    if (this.demo) return; const n = px.f.nome.replace(/ \(.*/, '').split('-').slice(0, 2).join('-');
    if (tipo === 'viu') { if (px.p.distanceTo(this.pescador.p) < 28) { this.som('bom'); this.viu = px; } return; }
    if (tipo === 'espantou') { if (this.pescador.vel > .5 && this.T - (this.ultEsp || -99) > 9) { this.ultEsp = this.T; this.fala('Chegou perto demais e espantou o cardume. Ande devagar', 'ruim', 3); } return; }
    const d = px.p.distanceTo(this.pescador.p); if (d < 26 && this.T - (this.ultRec || -9) > 5) { this.ultRec = this.T; this.fala(px.gosto(this.mosca) < .3 ? `${px.f.nome} olhou e recusou: essa mosca não é com ele` : `${px.f.nome} seguiu e desistiu. ${this.mosca.acao === 'deriva' ? 'Deixe a mosca quieta' : 'Mantenha o ritmo das puxadas'}`); } }

  /* ---------- pesca no visual ---------- */
  olha() { // peixe à vista mais perto da direção do arremesso
    const P = this.pescador.p, a0 = Math.atan2(this.dir.x, this.dir.z); let m = null, b = 9; if (!this.demo) for (const p of this.peixes) { if (p.est !== 'nada' || p.surge < .8 || p.car.susto) continue; const d = Math.hypot(p.p.x - P.x, p.p.z - P.z); if (d < 6.5 || d > 25) continue; const g = Math.abs(volta(Math.atan2(p.p.x - P.x, p.p.z - P.z) - a0)); if (g > .55) continue; const s = g * 4 + d * .05 + (p.gosto(this.mosca) < .3 ? .5 : 0) - (p === this.visto ? .35 : 0); if (s < b) { b = s; m = p; } } this.visto = m;
  }
  previsao() { // onde a mosca cai agora; com peixe na mira, cai à frente dele
    const P = this.pescador.p, l = this.linha, cast = /tras|frente/.test(this.est), d = (this.est === 'andar' ? 8 : Math.max(l.L, 6)) + this.sobra + (cast ? this.q * 2.2 + this.haul * 2.6 * this.q : 0), v = this.visto, o = this.pv_ ||= V3(); this.trava = false;
    if (v && v.est === 'nada' && !this.demo) { const s = 1.5 + v.esc * .6 + v.car.vel * 1.1, x = v.p.x + Math.sin(v.rumo) * s, z = v.p.z + Math.cos(v.rumo) * s, D = Math.hypot(x - P.x, z - P.z), g = Math.abs(volta(Math.atan2(x - P.x, z - P.z) - Math.atan2(this.dir.x, this.dir.z))); if (g < (TOQUE ? .24 : .12) && D > 7.5 && D < d + 1.6 && this.mundo.alt(x, z) < -.15) { this.trava = true; return o.set(x, 0, z); } }
    return o.set(P.x + this.dir.x * d, 0, P.z + this.dir.z * d);
  }
  pousou(p, leve) { // como a mosca chega decide a reação
    let m = null, b = 9; for (const x of this.peixes) { if (x.est !== 'nada' || x.car.susto) continue; const d = Math.hypot(x.p.x - p.x, x.p.z - p.z); if (d < .45 + x.esc * .35) { x.assusta(p); this.fala('Caiu em cima do peixe. Pouse um pouco à frente dele', 'ruim', 3); return; } const g = x.gosto(this.mosca), fr = Math.cos(volta(Math.atan2(p.x - x.p.x, p.z - x.p.z) - x.rumo)); if (leve && d < 4.6 && fr > .1 && g > .3 && d < b && Math.random() < .2 + g * .75) { b = d; m = x; } } if (m) m.segue(true);
  }
  etiqueta() { // nome e distância flutuando sobre o peixe
    const e = $('#mira'), P = this.pescador.p, s = this.peixes.find(p => p.est === 'segue'), v = /andar|tras|frente|agua/.test(this.est) && !this.batida ? s || (this.est !== 'agua' ? this.visto : null) : null; if (!v || this.demo) { e.className = ''; return; }
    const q = V3(v.p.x, .55 + v.esc * .2, v.p.z).project(this.cam); if (q.z > 1 || Math.abs(q.x) > .96 || q.y < -.9 || q.y > .9) { e.className = ''; return; } e.style.transform = `translate(${((q.x + 1) * innerWidth / 2).toFixed(1)}px,${((1 - q.y) * innerHeight / 2).toFixed(1)}px) translate(-50%,-100%)`;
    const t = v.f.nome.replace(/ \(.*/, ''), n = v === s ? 'viu a mosca!' : v.gosto(this.mosca) < .3 ? 'não quer esta mosca' : `${Math.round(Math.hypot(v.p.x - P.x, v.p.z - P.z))} m`, k = 'on' + (v === s ? ' viu' : this.trava ? ' ja' : ''); if (e.className !== k) e.className = k; if (e.dataset.t !== t + n) { e.dataset.t = t + n; e.firstElementChild.textContent = t; e.lastElementChild.textContent = n; }
  }

  arranca(txt) { // corrida longa: a carretilha canta e recolher agora arrebenta
    const b = this.briga; b.modo = 'corre'; b.arr = 1; b.tm = 1.4 + Math.random() * 1.2; if (Math.random() < .5) b.lado *= -1; this.treme = Math.max(this.treme || 0, .55); this.som('arranca'); if (!this.demo) navigator.vibrate?.([40, 30, 70]); this.fala(txt || 'Arrancada! Deixe correr', '', 1.5);
  }
  perde(txt) { const px = this.briga.px; px.est = 'nada'; px.p.y = -.5; px.g.rotation.z = 0; px.assusta(this.pescador.p); this.fimBriga(); this.fala(txt, 'ruim', 4.2); this.som('rompe'); this.recolhe(); }
  fimBriga() { this.briga = null; $('#hud').classList.remove('briga'); this.pescador.flexAlvo.set(0, 0, 0); }
  lutar(dt) {
    const b = this.briga, px = b.px, f = px.f, P = this.pescador.p, m = this.mundo, pot = lim(Math.cbrt(px.kg / 3), .35, 1.6), d = V3(px.p.x - P.x, 0, px.p.z - P.z), D = d.length(); d.multiplyScalar(1 / Math.max(.01, D)); const lat = V3(-d.z, 0, d.x);
    const rec = this.k.Space || this.ptr.baixo || this.k.puxar, in_ = lim((this.k.KeyD ? 1 : 0) - (this.k.KeyA ? 1 : 0) + this.manche.x, -1, 1), bow = this.k.KeyW || this.manche.y < -.45, alto = this.k.KeyS || this.manche.y > .45; b.t += dt; b.tm -= dt; b.rec = rec;
    if (b.modo !== 'salto' && !b.folego && b.en < .42 && f.forca > .5) { b.folego = 1; b.en += .14 + .12 * f.forca; this.arranca('Tomou fôlego e disparou de novo!'); }
    if (b.modo !== 'salto' && b.tm <= 0) {
      const r = Math.random(), corria = b.modo === 'corre'; b.arr = 0;
      if (m.alt(px.p.x, px.p.z) < -.7 && b.en > .1 && b.saltos < 11 && (b.quer || corria && r < lim(f.salta * (.45 + .6 * b.en), 0, .8))) {
        b.modo = 'salto'; b.quer = false; b.vy = 3.7 + 1.5 * Math.random() + 1.3 * f.salta; px.p.y = .02; b.saltos++; b.gx = (Math.random() - .5) * 5; b.pior = 0; m.anel(px.p.x, px.p.z, 1.8); m.respingo(px.p.x, .1, px.p.z, 40, 3 + px.esc); this.som('salta'); if (!bow && b.saltos < 4) this.fala(TOQUE ? 'Saltou! Manche para cima: abaixe a vara' : 'Saltou! W: abaixe a vara', '', 1.4);
      } else if (b.en < .1 || corria && r < .78) { if (b.en > .3 && f.forca > .4 && Math.random() < .34) { b.modo = 'sacode'; b.tm = .7 + Math.random() * .7; } else { b.modo = 'pausa'; b.tm = 1 + Math.random() * 1.5 * (1.35 - b.en); } }
      else if (b.en > .2 && Math.random() < .2 + .5 * f.forca * b.en) this.arranca(); else { b.modo = 'corre'; b.tm = .8 + Math.random() * 1.8 * (.4 + b.en); if (Math.random() < .6) b.lado *= -1; }
    }
    // rotação do lado: câmera olha do pescador para o peixe, direita = -lat
    const contra = in_ * -b.lado < -.3 ? 1 : in_ * -b.lado > .3 ? -1 : 0; b.contra = contra; b.dirTela = -b.lado; let alvoT, vel = 0;
    if (b.modo === 'corre') { vel = (1.1 + 2.7 * f.forca * pot) * (.3 + .7 * b.en) * lim(1.35 - D / 60, .3, 1); alvoT = .34 + .36 * f.forca * Math.min(1.15, pot) * (.45 + .55 * b.en) + (rec ? .3 : 0) + (contra > 0 ? .07 : contra < 0 ? -.1 : 0) + (alto ? .12 : 0) - (bow ? .3 : 0); if (b.arr) { vel *= 1.75; alvoT += .1; } if (rec) vel *= .5; if (contra > 0) vel *= .72; }
    else if (b.modo === 'sacode') { vel = .5; alvoT = .42 + .2 * f.forca * Math.min(1.1, pot) + Math.sin(b.t * 24) * .15 + (rec ? .26 : 0) - (bow ? .24 : 0); }
    else if (b.modo === 'pausa') { vel = .25; alvoT = .2 + .12 * pot + (rec ? .24 + .12 * f.forca * pot * b.en : 0) + (alto ? .1 : 0) - (bow ? .22 : 0); } else alvoT = (bow ? .12 : .8) + (rec ? .3 : 0);
    b.ten = mix(b.ten, Math.max(0, alvoT + Math.sin(b.t * 9) * .03), Math.min(1, dt * 5)); const sai = V3().copy(d).multiplyScalar(vel * .72).addScaledVector(lat, b.lado * vel * .75);
    if (b.modo !== 'salto') { if (rec) { const v = b.modo === 'pausa' ? (2.4 + lim((D - 12) * .12, 0, 2.2)) * (1 - .4 * b.en * Math.min(1, pot)) : .5 * (1 - b.en); sai.addScaledVector(d, -v); } } else { sai.set(0, 0, 0).addScaledVector(lat, b.lado * 1.7); }
    if (b.modo === 'salto') { b.vy -= 9.4 * dt; px.p.y += b.vy * dt; if (b.vy < .6) b.pior = Math.max(b.pior, b.ten); if (px.p.y < 0 && b.vy < 0) { b.modo = 'pausa'; b.tm = .7; b.gx = 0; if (b.en > .22 && Math.random() < f.salta * .5) { b.quer = true; b.tm = .24; } this.treme = Math.max(this.treme || 0, .35 + .4 * Math.min(1, px.esc)); m.anel(px.p.x, px.p.z, 2); m.respingo(px.p.x, .1, px.p.z, 40, 2.8 + px.esc); this.som('cai'); if (b.pior > .62) { b.dano += .16; if (Math.random() < (b.saltos < 3 ? .05 : .1)) return this.perde('Cuspiu o anzol no salto. Abaixe a vara quando ele voar'); } else { b.en -= .05; this.fala(px.id === 'tarpon' ? 'Reverência perfeita ao rei' : 'Bem absorvido', 'bom'); } } }
    else px.p.y = mix(px.p.y, D < 5 ? -.12 - px.esc * .05 : -.35 - .5 * b.en, dt * 2);
    const nx = px.p.x + sai.x * dt, nz = px.p.z + sai.z * dt; if (m.alt(nx, nz) < -.22 - px.esc * .08 || D < 4 || (b.en < .4 && m.alt(nx, nz) < .12)) { px.p.x = nx; px.p.z = nz; } else { b.lado *= -1; const c = m.praia ? V3(0, 0, -1) : V3(-px.p.x, 0, -px.p.z).normalize(); px.p.addScaledVector(c, dt * 2); }
    const vr = Math.hypot(sai.x, sai.z), alvoR = rec && b.modo === 'pausa' ? Math.atan2(-d.x, -d.z) : Math.atan2(sai.x, sai.z), dif = ((alvoR - px.rumo + Math.PI * 3) % TAU) - Math.PI; px.rumo += lim(dif, -1, 1) * dt * 6; px.vel = vr + 1.6 * b.en; px.curva = b.modo === 'sacode' ? Math.sin(b.t * 24) * .6 : Math.sin(b.t * (b.arr ? 13 : 7)) * .35 * b.en; px.g.rotation.set(b.modo === 'salto' ? -b.vy * .22 : 0, px.rumo, b.modo === 'salto' ? Math.sin(b.t * 9) * .9 : (1 - b.en) * .5 * Math.sin(b.t * 2), 'YXZ'); px.pose(dt, 1.3); px.g.position.copy(px.p);
    if ((b.modo === 'corre' || b.modo === 'sacode') && Math.random() < dt * (b.arr || b.modo === 'sacode' ? 9 : 3) && px.p.y > -.95) { m.anel(px.p.x, px.p.z, b.arr ? 1 : .7); m.respingo(px.p.x, .03, px.p.z, b.arr ? 9 : 5, b.arr ? 2.1 : 1.4); }
    b.en -= dt * (.03 + b.ten * .15 * (contra > 0 ? 1.65 : contra < 0 ? .6 : 1)) / ((.3 + pot * 1.3 * f.forca) * (1 + 2.6 * Math.min(1, f.forca / .5))) * (b.arr ? 1.5 : 1); b.en = Math.max(0, b.en); const nD = Math.hypot(px.p.x - P.x, px.p.z - P.z); b.giro = lim((nD - D) / Math.max(dt, .001) / 4, 0, 1); if (rec && nD < D) b.giro = .22;
    b.dano += b.ten > .93 ? (b.t < 1.5 ? 0 : dt * (.5 + Math.min(.15, b.ten - .93) * 4)) : -dt * .3; if (b.ten > .9 && b.t - (b.av || 0) > .42) { b.av = b.t; this.som('alerta'); navigator.vibrate?.(25); } b.dano = Math.max(0, b.dano); b.frouxo = b.ten < .1 && b.modo !== 'salto' ? b.frouxo + dt : 0; b.D = nD;
    if (b.dano > 1) return this.perde('O tippet arrebentou. Solte quando ele correr'); if (b.frouxo > 2.6) return this.perde('Linha frouxa: o anzol soltou'); if (nD > 40 && !b.backing) { b.backing = 1; this.fala('Está no backing! Segure esse peixe', '', 2); } if (nD > 70) return this.perde('Levou toda a linha da carretilha');
    if (nD < 2.7 + px.esc * .4) { if (b.modo !== 'salto') { if (b.finais < (f.forca > .7 ? 2 : f.forca > .3 ? 1 : 0) && Math.random() < .85) { b.finais++; b.en = Math.max(b.en, .3); this.arranca(b.finais > 1 ? 'Ainda não! Mais uma corrida' : 'Viu você e disparou!'); } else { b.finais = 9; if (b.en < .3) return this.pousaPeixe(); b.modo = 'corre'; b.arr = 0; b.tm = 1.4; } px.p.addScaledVector(d, dt * 3); } }
    // vara e linha
    const ps = this.pescador; ps.yaw = this.gira(ps.yaw, Math.atan2(d.x, d.z), dt * 5); ps.tetaAlvo = bow ? .35 : alto ? 1.5 : 1.12; ps.ladoAlvo = -in_ * .8 * -1; ps.rigidez = 60; const pf = px.p.clone().sub(ps.ponta).normalize(); ps.flexAlvo.copy(pf).multiplyScalar(.25 + b.ten * 1.25); ps.puxao = rec ? .5 + .5 * Math.sin(b.t * 11) : ps.puxao;
    this.dir.copy(d);
  }
  pousaPeixe() { // cansou: agora é com o puçá que está nas costas
    const px = this.briga.px; this.fimBriga(); this.estado('rede'); px.est = 'foto'; px.vel = .6; px.curva = 0; this.foto = px; this.redeT = 0; this.redeS = 0; $('#hud').classList.add('foto'); this.fala('Cansou! Pegue o puçá', 'bom', 1.6);
  }
  enreda(dt) {
    const ps = this.pescador, P = ps.p, px = this.foto, m = this.mundo, rd = ps.rede, d = V3(px.p.x - P.x, 0, px.p.z - P.z), D = d.length(), t0 = this.redeT; if (D > .3 && this.redeT < 1.15) this.dir.copy(d.multiplyScalar(1 / D)); const f = this.dir, y = ps.yaw = this.gira(ps.yaw, Math.atan2(f.x, f.z), dt * 7);
    if (!(this.redeT > .5 && this.redeT < .6 && D > 1.8)) this.redeT += dt; const t = this.redeT, h = m.alt(P.x, P.z); ps.vel = mix(ps.vel, 0, dt * 8);
    if (t < .9 && h > -.32 && D > 1.3) { const x = P.x + f.x * dt * 1.5, z = P.z + f.z * dt * 1.5; if (m.alt(x, z) < h + .05) { P.x = x; P.z = z; ps.vel = 1.4; } }
    rd.a = suave(0, .5, t); rd.b = suave(.55, 1.1, t); rd.sobe = suave(1.62, 2.3, t); rd.e = lim(Math.min(px.esc, 1.3) * 1.75, 1.35, 2.3); rd.agua = Math.max(0, -P.y); ps.agacha = lim(1.25 - rd.agua * 1.1, .15, 1) * suave(.6, 1.1, t) * (1 - rd.sobe); ps.inclina = .42 * suave(.6, 1.1, t) * (1 - rd.sobe * .9); ps.tetaAlvo = 1.62; ps.ladoAlvo = -.35; ps.flexAlvo.copy(px.p).sub(ps.ponta).normalize().multiplyScalar(mix(.7, .15, rd.sobe)); ps.atualiza(dt, this.cam);
    const no = suave(1.1, 1.6, t), alvo = V3(P.x + f.x * 1.75, -.1 - px.esc * .05, P.z + f.z * 1.75).lerp(ps.boca, no), v = no > 0 ? 1 : Math.min(1, dt * 2.4 / Math.max(.01, px.p.distanceTo(alvo))); px.p.lerp(alvo, t > 1.62 ? 1 : no > 0 ? Math.min(1, dt * 14) : v); px.vel = t > 1.7 ? 1.2 : .7; px.curva = Math.sin(this.T * (t > 1.7 ? 15 : 7)) * (t > 1.7 ? .16 + .14 * suave(3.1, 1.8, t) : .16);
    px.rumo = this.gira(px.rumo, y + Math.PI, dt * 6); const e = mix(px.esc, Math.min(px.esc, 1.3), rd.sobe); px.g.scale.setScalar(e); px.g.rotation.set(mix(0, -.3, no) * (1 - rd.sobe), px.rumo, .9 * rd.sobe + Math.sin(this.T * 13) * .09 * rd.sobe, 'YXZ'); px.pose(dt, 1); px.g.position.copy(px.p);
    const passa = k => t0 < k && t >= k; if (passa(.3)) this.som('vara'); if (passa(1)) { m.anel(ps.boca.x, ps.boca.z, 1); m.respingo(ps.boca.x, .04, ps.boca.z, 12, 1.4); this.som('puxa'); } if (passa(1.62)) { m.anel(ps.boca.x, ps.boca.z, 2); m.respingo(ps.boca.x, .1, ps.boca.z, 46, 2.4 + Math.min(1, px.esc)); this.som('cai'); this.treme = .4; if (!this.demo) navigator.vibrate?.([50, 40, 90]); this.fala('No puçá!', 'bom', 1.4); }
    if (t > 1.65 && t < 3 && Math.random() < dt * 22) m.respingo(ps.boca.x + (Math.random() - .5) * .3, ps.boca.y - .16, ps.boca.z + (Math.random() - .5) * .3, 1, .3);
    const b = V3(0, 0, .46 * e).applyQuaternion(px.g.quaternion).add(px.p), l = this.linha; l.L = ps.ponta.distanceTo(b) * 1.02; l.tensa(ps.ponta, b, mix(.7, .3, rd.sobe), this.T); if (t > 2.95) this.mostraPeixe();
  }
  mostraPeixe() {
    const px = this.foto, L = this.L, a = this.salvo.album, r = a[px.id], c = { esp: px.id, kg: px.kg, cm: px.cm, mosca: this.mosca.id, lugar: L.id }; this.som('vitoria'); this.pescador.foto = 0; this.estado('foto'); this.fotoDe = [px.p.clone(), px.g.quaternion.clone(), px.g.scale.x];
    const recorde = !r || px.kg > r.kg; a[px.id] = { n: (r?.n || 0) + 1, kg: recorde ? px.kg : r.kg, cm: recorde ? px.cm : r.cm, mosca: recorde ? this.mosca.id : r.mosca, lugar: recorde ? L.id : r.lugar }; this.salvo.total++; const fe = this.salvo.feitos[L.id] = this.salvo.feitos[L.id] || [], novos = []; L.desafios.forEach(([t, fn], i) => { if (!fe[i] && fn(c)) { fe[i] = 1; novos.push(t); } }); this.salva();
    const s = V3(this.mundo.sol.x, 0, this.mundo.sol.z).normalize(), op = [1, -1].map(k => s.clone().applyAxisAngle(V3(0, 1, 0), k * 1.05)), P = this.pescador.p, agua = v => { let n = 0; for (const q of [6, 14, 24]) n += this.mundo.S(P.x - v.x * q, P.z - v.z * q) < 0 ? 1 : 0; for (const [x, z] of this.mundo.arvores) if (Math.hypot(P.x + v.x * 3 - x, P.z + v.z * 3 - z) < 2.5) n -= 5; return n; }; this.dirFoto = agua(op[0]) >= agua(op[1]) ? op[0] : op[1];
    $('#fNome').textContent = px.f.nome; $('#fCient').textContent = px.f.cient; $('#fPeso').textContent = peso(px.kg); $('#fCm').textContent = Math.round(px.cm) + ' cm'; $('#fMosca').textContent = this.mosca.nome; $('#fNota').textContent = px.f.nota; $('#fSelo').textContent = !r ? 'Primeira captura' : recorde ? 'Novo recorde' : ''; $('#fSelo').hidden = !(!r || recorde); $('#fDes').innerHTML = novos.map(t => `<li>${esc(t)}</li>`).join(''); setTimeout(() => { if (this.est === 'foto') { $('#foto').hidden = false; $('#soltar').focus({ preventScroll: true }); } }, 900);
  }
  soltaPeixe() {
    if (this.est !== 'foto') return; $('#foto').hidden = true; $('#hud').classList.remove('foto'); const px = this.foto, P = this.pescador.p, f = this.dir; this.mundo.anel(P.x + f.x * 1.6, P.z + f.z * 1.6, 1.6); this.mundo.respingo(P.x + f.x * 1.6, .1, P.z + f.z * 1.6, 26, 2); this.som('cai'); px.remove(); this.peixes = this.peixes.filter(p => p !== px); { const n = new Peixe(this.mundo, px.id, this), c = px.car; this.peixes.push(n); c.entra(n); if (c.px.length === 1) c.poe(false); } this.foto = null; this.pescador.foto = 0; Object.assign(this.pescador.rede, { a: 0, b: 0, sobe: 0 }); this.pescador.agacha = 0; this.camY = Math.atan2(f.x, f.z); this.recolhe(); this.fala('Pesque e solte: lá vai ele', 'ok');
  }

  /* ---------- quadro ---------- */
  gira(a, b, k) { const d = ((b - a + Math.PI * 3) % TAU) - Math.PI; return a + d * Math.min(1, k); }
  mira() {
    if (this.demo) return this.dir; const q = V3(); if (TOQUE) { q.set(Math.sin(this.camY), 0, Math.cos(this.camY)); return q; }
    const r = V3(this.ptr.x, this.ptr.y, .5).unproject(this.cam).sub(this.cam.position).normalize(), P = this.pescador.p; if (r.y < -.02) { const t = -this.cam.position.y / r.y; q.copy(this.cam.position).addScaledVector(r, Math.min(t, 80)).sub(P); } else q.copy(r); q.y = 0; if (q.lengthSq() < 1) return this.dir; q.normalize(); const a = Math.atan2(q.x, q.z), d = ((a - this.camY + Math.PI * 3) % TAU) - Math.PI, c = this.camY + lim(d, -1, 1); return q.set(Math.sin(c), 0, Math.cos(c));
  }
  robo() { // demonstração do menu
    const t = this.t; if (this.est === 'andar' && t > 1) this.aperta(); else if (this.est === 'tras' && t > this.Tu - .02) this.larga(); else if (this.est === 'frente' && t > this.Tu - .02 && this.falsos < 4 && this.linha.L < 15) this.aperta(); else if (this.est === 'agua' && t > 5) this.aperta(); const a = Math.PI + Math.sin(this.T * .06) * .16 + (this.menuGiro || 0); this.dir.set(Math.sin(a), 0, Math.cos(a));
  }
  passo(dt) {
    const m = this.mundo, ps = this.pescador, l = this.linha, k = this.k; this.T += dt; this.t += dt; this.puxT = Math.max(0, (this.puxT || 0) - dt); if (this.demo) this.robo();
    // câmera e movimento
    const gx = (k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0), gy = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0), borda = !TOQUE && this.ptr.dentro && !this.demo && /tras|frente|agua/.test(this.est) && Math.abs(this.ptr.x) > .82 ? -Math.sign(this.ptr.x) * .55 : 0; this.camY += (gx * 1.6 + borda - (/tras|frente|rola/.test(this.est) ? this.manche.x * 1.1 : 0)) * dt; this.camP = lim(this.camP - gy * dt * .8, .04, .85);
    let mx = 0, mz = 0; const livre = !this.demo && /andar|agua/.test(this.est); if (livre) { mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + this.manche.x; mz = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) - this.manche.y; } const f = Math.min(1, Math.hypot(mx, mz)); let vel = 0; const prof = Math.max(0, -m.alt(ps.p.x, ps.p.z));
    if (f > .15) {
      const a = Math.atan2(mx, mz), Y = this.camY + this.giroC - a, dx = Math.sin(Y), dz = Math.cos(Y); vel = f * (this.est === 'agua' ? 1 : k.ShiftLeft || k.ShiftRight ? 4.3 : 2.5) * (1 - lim(prof * .52, 0, .6)); const ok = (x, z) => { const h = m.alt(x, z); if (h < -1.18 && h < m.alt(ps.p.x, ps.p.z) || Math.abs(x) > 128 || Math.abs(z) > 128 || h > 9) return false; for (const [ox, oz, r] of m.obst) if ((x - ox) ** 2 + (z - oz) ** 2 < (r + .28) ** 2 && (x - ox) ** 2 + (z - oz) ** 2 < (ps.p.x - ox) ** 2 + (ps.p.z - oz) ** 2) return false; return true; };
      const x = ps.p.x + dx * vel * dt, z = ps.p.z + dz * vel * dt; if (ok(x, z)) { ps.p.x = x; ps.p.z = z; } else if (ok(x, ps.p.z)) ps.p.x = x; else if (ok(ps.p.x, z)) ps.p.z = z; else vel = 0;
      if (this.est === 'andar') { ps.yaw = this.gira(ps.yaw, Y, dt * 8); this.camY += -mx * dt * .75 * (mz < -.3 ? -.4 : 1); }
      if (prof > .06) { this.oT = (this.oT || 0) + dt * vel; if (this.oT > .75) { this.oT = 0; m.anel(ps.p.x, ps.p.z, .55); this.som('passo'); if (vel > 2) { m.respingo(ps.p.x, .1, ps.p.z, 7, 1.3); this.assustaPerto(ps.p, 7); } } }
    }
    ps.vel = mix(ps.vel, vel, dt * 9); ps.solta = this.est === 'andar'; ps.inclina = 0; ps.rigidez = 95; const mir = this.est === 'pousa' && this.guia || this.mira(); if (/andar|agua|tras|frente|rola|pousa/.test(this.est) && !this.demo) { const a0 = Math.atan2(this.dir.x, this.dir.z), a = this.gira(a0, Math.atan2(mir.x, mir.z), dt * (this.est === 'agua' ? 1.5 : this.est === 'pousa' ? this.guia ? 9 : 0 : 5)); this.dir.set(Math.sin(a), 0, Math.cos(a)); }
    if (this.est !== 'briga') { ps.ladoAlvo *= Math.exp(-dt * 3); if (this.est !== 'andar' && this.est !== 'foto') ps.yaw = this.gira(ps.yaw, Math.atan2(this.dir.x, this.dir.z), dt * 7); }
    // vara: curva pela aceleração
    const acel = u => { ps.flexAlvo.copy(this.dir).multiplyScalar(ps.tetaV * .075 * u); };
    const u = this.dir, nu = u.clone().negate(), Tu = this.Tu, ease = p => { p = lim(p, 0, 1); return -1 + 2 * (p * p * (3 - 2 * p) * .5 + p * .5); };
    switch (this.est) {
      case 'andar': ps.tetaAlvo = .95; ps.flexAlvo.set(0, 0, 0); ps.atualiza(dt, this.cam); l.solta(ps.ponta, dt, this.vento, null); break;
      case 'tras': {
        ps.tetaAlvo = 2.02; acel(1); ps.atualiza(dt, this.cam); const q = this.falsos || this.q >= .7 ? this.q : .5; l.laco(ps.ponta, nu, ease((this.t - .1) / (Tu - .1)), mix(2.1, .75, q), .13, Math.max(0, this.t - Tu - .16) * .8, dt); if (this.t > .16 && this.t - dt <= .16) this.som('laco');
        if (this.t > Tu * .75 && !this.viuArvore) { this.viuArvore = true; if (!this.demo && this.arvoreAtras(l.L)) { this.estado('enrosco'); this.fala('Enroscou na árvore de trás. Entre na água, mude o ângulo ou use o roll cast', 'ruim', 4); this.som('rompe'); } } break;
      }
      case 'frente': {
        ps.tetaAlvo = this.t < .55 * Tu ? .82 : .95; acel(1); ps.atualiza(dt, this.cam); l.laco(ps.ponta, u, ease((this.t - .1) / (Tu - .1)), mix(2.4, .7, this.q), (1.5 - ps.ponta.y) / l.L, Math.max(0, this.t - Tu) * .35, dt); if (this.t > .16 && this.t - dt <= .16) this.som('laco');
        if (this.t > Tu + .24) { const v = this.previsao(); this.guia = null; this.alvoL = Math.min(28, l.L + this.q * 2.2 + this.haul * 2.6 * this.q); if (this.trava && this.q > .3) { this.guia = V3(v.x - ps.p.x, 0, v.z - ps.p.z); this.alvoL = this.guia.length() - this.sobra; this.guia.normalize(); } this.haul = 0; this.estado('pousa'); } break;
      }
      case 'rola': { const a = .75, t = this.t; ps.tetaAlvo = t < a ? 1.95 : .7; acel(1); ps.atualiza(dt, this.cam); l.laco(ps.ponta, u, t < a ? mix(.95, -.15, suave(0, a, t)) : mix(-.15, 1, suave(a, a + .62, t)), t < a ? .6 : 2.3, (.6 - ps.ponta.y) / l.L, 0, dt, t < a ? 12 : 26); if (t > a && t - dt <= a) this.som('vara'); if (t > a + .66) { this.guia = null; this.alvoL = l.L + .6; this.estado('pousa'); } break; }
      case 'pousa': {
        ps.tetaAlvo = mix(.8, .32, suave(0, .6, this.t)); ps.rigidez = 45; acel(.6); ps.atualiza(dt, this.cam); l.L = mix(l.L, this.alvoL, Math.min(1, dt * 7)); const s = this.t / .62; l.laco(ps.ponta, u, 1, .1, (.5 - ps.ponta.y) / l.L * Math.min(1, s + .4), s * s * 1.1, dt, 20);
        if (this.t > .62) { const p = l.p[NL - 1], ag = m.alt(p.x, p.z) < -.08; for (const v of l.v) v.multiplyScalar(.15); l.L = Math.min(l.L, ps.ponta.distanceTo(p) * 1.015); this.estado('agua'); l.fundoMosca = 0; this.arr = 0; this.quieta = 0; this.vidaT = 9; this.semNada = 0; if (ag) { const leve = this.q >= .7; this.novoPouso = leve ? 1 : 2; m.anel(p.x, p.z, leve ? .4 : 1.3); this.som(leve ? 'pousa' : 'tapa'); if (!leve) { m.respingo(p.x, .05, p.z, 14, 1.7); this.assustaPerto(p, 5); this.fala('Pouso pesado: assustou os peixes de perto', 'ruim'); } if (this.salvo.aula < 1 && !this.demo) { this.salvo.aula = 1; this.salva(); } } else if (!this.demo) this.fala('A mosca caiu em terra', 'ruim'); } break;
      }
      case 'agua': {
        ps.tetaAlvo = .3; ps.flexAlvo.set(0, 0, 0); ps.atualiza(dt, this.cam); const mo = this.mosca, p = l.p[NL - 1], ok = m.alt(p.x, p.z) < -.08; if (!mo.flutua && !this.batida) l.fundoMosca = Math.max(-mo.prof, l.fundoMosca - dt * (mo.id === 'clouser' || mo.id === 'merkin' ? .42 : .24)); l.solta(ps.ponta, dt, this.vento, mo); if ((k.Space || k.puxar) && this.puxT <= 0 && !this.batida && !this.k.novo) { this.repT = (this.repT || 0) + dt; if (this.repT > .24) { this.repT = 0; this.puxa(); if (this.est !== 'agua') break; } }
        this.vidaT += dt; this.quieta += dt; let v; if (mo.acao === 'deriva') { this.arr += dt * this.L.vento * .062; v = this.quieta > .7 && this.arr < 1 && ps.vel < .3 ? 1 : .14; if (this.arr > 1 && !this.avArr) { this.avArr = 1; this.fala(TOQUE ? 'O vento arrasta a mosca: toque em Corrigir' : 'O vento arrasta a mosca: corrija com Q ou E'); } if (this.arr < .5) this.avArr = 0; } else if (mo.acao === 'estalo') v = this.vidaT < 2.6 ? 1 : Math.max(.1, 1 - (this.vidaT - 2.6) * .5); else v = Math.max(.1, Math.exp(-Math.max(0, this.vidaT - .5) * .75));
        this.moscaAgua = { ok, p, m: mo, vida: v }; if (this.novoPouso) { if (!this.demo) this.pousou(p, this.novoPouso === 1); this.novoPouso = 0; } if (ok && !this.demo) { this.semNada += dt * v; if (this.semNada > 6.5) { this.semNada = 0; const c = this.peixes.filter(x => x.est === 'nada' && !x.car.susto && x.gosto(mo) > .3).sort((a, b) => a.p.distanceTo(p) - b.p.distanceTo(p))[0]; if (c) { if (c.p.distanceTo(p) > 20) c.car.poe(true, p); c.recusa = 0; if (c.p.distanceTo(p) < 4) c.segue(true); else c.car.chama(p); } else this.fala('Nenhum peixe daqui se interessa por essa mosca. Troque na caixa', '', 4); } } break;
      }
      case 'enrosco': ps.tetaAlvo = 1.8; ps.flexAlvo.copy(nu).multiplyScalar(.9 + Math.sin(this.t * 14) * .2); ps.atualiza(dt, this.cam); l.tensa(ps.ponta, V3().copy(ps.p).addScaledVector(nu, Math.min(l.L, 8)).setY(ps.p.y + 4.2), .9, this.T); if (this.t > 1.7) this.recolhe(); break;
      case 'briga': this.lutar(dt); ps.atualiza(dt, this.cam); if (this.briga) { const b = this.briga, px = b.px, h = V3(0, 0, .46 * px.esc).applyQuaternion(px.g.quaternion).add(px.p); l.L = ps.ponta.distanceTo(h) * 1.004; l.tensa(ps.ponta, h, b.ten * 1.5, this.T); } break;
      case 'rede': this.enreda(dt); break;
      case 'foto': { const d = this.dirFoto, px = this.foto, kf = suave(0, .7, this.t), rd = ps.rede; rd.b = 1 - suave(.1, .6, this.t); rd.a = Math.min(rd.a, 1 - suave(.35, .75, this.t)); rd.sobe = 1; ps.agacha = 0; ps.yaw = this.gira(ps.yaw, Math.atan2(d.x, d.z), dt * 5); ps.foto = Math.min(1, ps.foto + dt * 2.4); ps.tetaAlvo = 1.9; ps.ladoAlvo = -.7; ps.flexAlvo.set(0, 0, 0); ps.atualiza(dt, this.cam); const e = Math.min(px.esc, 1.15); px.g.scale.setScalar(mix(this.fotoDe[2], e, kf)); const c = V3(0, 1.2 + .02 * Math.sin(this.T * 2), .43).applyMatrix4(ps.g.matrixWorld); c.lerpVectors(this.fotoDe[0], c, kf); px.p.copy(c); px.g.position.copy(c); px.g.rotation.set(0, ps.yaw - Math.PI / 2, .06 * Math.sin(this.T * 1.7), 'YXZ'); if (kf < 1) px.g.quaternion.slerpQuaternions(this.fotoDe[1], px.g.quaternion.clone(), kf); px.pose(dt, .35); const h = V3(0, 0, .46 * e).applyQuaternion(px.g.quaternion).add(c); l.L = 3; l.tensa(ps.ponta, h, .4, this.T); break; }
    }
    if (this.est !== 'agua') this.moscaAgua = null; for (const c of this.cardumes) c.atualiza(dt); for (const p of this.peixes) if (p !== this.briga?.px && p !== this.foto) p.atualiza(dt, this.T); else p.agua(p === this.foto ? 1 : undefined);
    this.somx.quadro(this.briga ? this.briga.giro : 0); m.uA.pol.value = mix(m.uA.pol.value, this.oculos ? 1 : 0, dt * 6);
    this.camera(dt); m.atualiza(this.T, dt, ps.p); l.fita.min = mix(l.fita.min, /tras|frente|rola|pousa/.test(this.est) ? .0040 : .0026, Math.min(1, dt * 6)); l.desenha(this.cam, ps, this.T, this.est === 'agua' && !this.demo);
    const al = this.alvo; al.visible = !this.demo && /andar|tras|frente|agua/.test(this.est) && !(this.est === 'agua' && this.t < 1.2); if ((this.olhaT = (this.olhaT || 0) - 1) < 0) { this.olhaT = 5; this.olha(); } if (al.visible) { const v = this.previsao(), tr = this.trava; if (this.est === 'agua') { const f = l.p[NL - 1]; al.position.set(f.x, 0, f.z); } else if (al.position.distanceTo(v) > 12) al.position.copy(v); else al.position.lerp(v, Math.min(1, dt * 10)); al.position.y = Math.max(.07, m.alt(al.position.x, al.position.z) + .1); al.material.color.set(tr ? '#ffffff' : COR_LINHA); al.scale.setScalar(tr ? 1.15 + Math.sin(this.T * 7) * .12 : 1); al.material.opacity = this.est === 'agua' ? 0 : .85; }
  }
  folga(P, d, D) { // encurta a câmera se houver planta entre ela e o pescador
    const M = this.mundo.tapa; for (const [x, z, r, h] of M) { const dx = x - P.x, dz = z - P.z, k = -(dx * d.x + dz * d.z); if (k < 1 || k > D + r) continue; if (Math.abs(dx * d.z - dz * d.x) < r && h > .9) D = Math.max(2.6, Math.min(D, k - r)); } return D;
  }
  camera(dt) {
    const P = this.pescador.p, m = this.mundo, c = this.cp, t = this.ct; let pos = V3(), olha = V3(), fov = 50, k = 5; const retrato = this.cam.aspect < .8;
    if (this.demo) { const g = this.T * .03, lado = retrato ? 0 : 1; const a = Math.PI + .62 + Math.sin(g) * .12; pos.set(P.x + Math.sin(a) * -7.2, P.y + 2.1, P.z - Math.cos(a) * 7.2); olha.set(P.x, P.y + (retrato ? .6 : 1.75), P.z); const r = V3(-Math.cos(a), 0, Math.sin(a)); olha.addScaledVector(r, -2.3 * lado); pos.addScaledVector(r, -1.2 * lado); fov = retrato ? 62 : 46; k = 2; }
    else if (this.est === 'foto') { const d = this.dirFoto, r = V3(d.z, 0, -d.x), s = retrato ? 0 : .55; pos.copy(P).addScaledVector(d, retrato ? 3.7 : 2.75).add(V3(0, 1.5, 0)).addScaledVector(r, .35); olha.copy(P).add(V3(0, retrato ? .85 : 1.2, 0)).addScaledVector(r, s); fov = 42; k = 3.4; }
    else if (this.est === 'rede') { const d = this.dir, r = V3(d.z, 0, -d.x), t = this.redeT, q = suave(1.4, 2.6, t); pos.copy(P).addScaledVector(d, retrato ? 2.6 : 2.3).addScaledVector(r, mix(2.5, 1.7, q)); pos.y = Math.max(P.y, -.4) + 1.35; olha.copy(P).addScaledVector(d, .75).add(V3(0, Math.max(0, -P.y) + mix(.35, .55, q), 0)); fov = retrato ? 62 : 48; k = 3.2; }
    else {
      // a câmera fica do lado da vara: no arremesso ela abre e recua para o laço aparecer inteiro
      if (this.briga) this.camY = this.gira(this.camY, Math.atan2(this.dir.x, this.dir.z), dt * 2); const e = this.est, arr = /tras|frente|rola|pousa/.test(e), ag = e === 'agua', lin = lim((this.linha.L - 6) / 16, 0, 1), G = (arr ? 1.2 : ag ? .52 : this.briga ? .4 : .34) * (retrato ? .4 : 1); this.giroC = mix(this.giroC, G, 1 - Math.exp(-dt * (arr ? 2.6 : 1.5)));
      let D = this.briga ? 5.8 : arr ? 8.6 + lin * 3.4 : ag ? 7.4 : 5.8; const a = this.camY + this.giroC, d = V3(Math.sin(a), 0, Math.cos(a)), r = V3(-d.z, 0, d.x), u = V3(Math.sin(this.camY), 0, Math.cos(this.camY)), s = arr ? 0 : .45, cp = arr ? Math.min(this.camP, .24) : this.camP;
      D = this.folga(P, d, D); const H = Math.sin(cp) * D, B = Math.cos(cp) * D; this.panC = mix(this.panC || 0, arr ? (e === 'tras' ? -1.6 - lin * 2 : 1.6 + lin * 2.6) : ag ? 3.2 : 1.6, 1 - Math.exp(-dt * 2));
      pos.copy(P).addScaledVector(d, -B).addScaledVector(r, s).add(V3(0, 1.75 + H, 0)); olha.copy(P).addScaledVector(d, 4).addScaledVector(u, this.panC * (retrato ? .4 : 1)).addScaledVector(r, s * .8).add(V3(0, (arr ? 1.95 : 1.55) - cp * 1.2, 0)); if (this.briga) { const q = this.briga.px.p; const ar = this.briga.modo === 'salto'; olha.lerp(V3(q.x, Math.max(0, q.y), q.z), ar ? .7 : .42); fov = (retrato ? 66 : 54) - Math.min(14, this.briga.D * .7 || 0) - (ar ? 14 : 0) + (this.briga.arr ? 7 : 0); k = ar ? 6 : 4; if (ar) { // salto: a câmera passa o pescador e fecha no peixe
          const e = Math.min(1.6, this.briga.px.esc), v = V3(q.x - P.x, 0, q.z - P.z), n = v.length(); v.multiplyScalar(1 / Math.max(.1, n)); if (n > 7) { pos.copy(P).addScaledVector(v, 1.2 + (n - 7) * .35).add(V3(-v.z * 1.3, 0, v.x * 1.3)); pos.y = Math.max(P.y, 0) + 1.5; } olha.set(q.x, Math.max(.35, q.y * .8), q.z); fov = lim(2 * Math.atan((.85 + e * 1.25) / pos.distanceTo(olha)) * 57.3, 9, 40); k = 7; } } else fov = retrato ? 66 : arr ? 52 : this.cam.aspect > 1.9 ? 48 : 54;
    }
    pos.y = Math.max(pos.y, Math.max(m.alt(pos.x, pos.z), 0) + .55); if (this.corta) { c.copy(pos); t.copy(olha); this.cam.fov = fov; this.corta = false; } const e = 1 - Math.exp(-dt * k); c.lerp(pos, e); t.lerp(olha, e); this.cam.position.copy(c); this.treme = Math.max(0, (this.treme || 0) - dt * 1.1); if (this.treme && !CALMO) { const q = this.treme * this.treme * .22; this.cam.position.x += Math.sin(this.T * 61) * q; this.cam.position.y += Math.sin(this.T * 47 + 1) * q; } this.cam.lookAt(t); const nf = mix(this.cam.fov, fov, e); if (Math.abs(nf - this.cam.fov) > .001) this.cam.fov = nf; this.cam.updateProjectionMatrix();
  }

  /* ---------- telas ---------- */
  fala(t, tipo = '', s = 2.3) { if (this.demo) return; const e = $('#fala'); e.textContent = t; e.className = 'on ' + tipo; clearTimeout(this.fT); this.fT = setTimeout(() => e.className = tipo, s * 1000); }
  hud() {
    this.etiqueta(); if (this.demo) return; const e = this.est, r = $('#relogio'), cast = /tras|frente/.test(e); if (TOQUE) this.hudToque(e, cast); r.classList.toggle('on', cast || (e === 'andar' && this.salvo.aula < 1)); const a = this.pescador.teta; $('#agulha').setAttribute('transform', `rotate(${(a * 180 / Math.PI - 90).toFixed(1)} 100 104)`);
    if (cast) { const p = this.t / this.Tu, tr = e === 'tras', q = lim(p, 0, 1.25), A = (tr ? mix(-50, 50, q) : mix(50, -50, q)) * Math.PI / 180, b = $('#bolinha'); b.setAttribute('cx', 100 + Math.sin(A) * 84); b.setAttribute('cy', 104 - Math.cos(A) * 84); const n = this.nota(this.t), z = n === 1 ? 'ja' : n === .7 ? 'quase' : this.t > this.Tu ? 'tarde' : ''; r.dataset.z = z; r.dataset.l = tr ? 'tras' : 'frente'; $('#relTxt').textContent = tr ? (z === 'ja' ? 'Solte!' : z === 'tarde' ? 'Solte logo' : TOQUE ? 'Espere' : 'Espere a linha abrir atrás') : (z === 'ja' ? (TOQUE ? 'Segure!' : 'Segure de novo ou deixe pousar') : TOQUE ? 'Espere' : 'Linha abrindo à frente'); } else { r.dataset.z = ''; if (!TOQUE) $('#relTxt').textContent = 'Entre 10 e 2 horas'; }
    $('#hud').classList.toggle('risco', !!this.briga && this.briga.ten > .9); $('#metros').textContent = e === 'andar' ? '' : this.briga && TOQUE ? Math.round(this.briga.D) + ' m' : `${Math.round(this.briga ? this.briga.D : this.linha.L)} m de linha`; const b = this.briga;
    if (b) { $('#tenB').style.width = lim(b.ten, 0, 1) * 100 + '%'; $('#tensao').dataset.n = b.ten > .9 ? 'alto' : b.ten < .13 ? 'baixo' : b.ten > .7 ? 'medio' : 'bom'; $('#enB').style.width = b.en * 100 + '%'; $('#bNome').textContent = b.px.f.nome; $('#bSeta').style.transform = b.modo === 'salto' ? 'rotate(-90deg)' : b.dirTela > 0 ? '' : 'rotate(180deg)'; $('#bAcao').textContent = b.modo === 'salto' ? (TOQUE ? 'Saltou: manche para cima' : 'Saltou: segure W') : b.arr ? 'Arrancada: não recolha' : b.modo === 'sacode' ? 'Cabeçadas: segure firme' : b.modo === 'corre' ? `Corre para a ${b.dirTela > 0 ? 'direita' : 'esquerda'}: ${b.contra > 0 ? 'boa pressão' : 'incline ao contrário'}` : 'Descansando: recolha'; }
    this.arvT = (this.arvT || 0) - 1; if (this.arvT < 0) { this.arvT = 12; $('#arvore').hidden = !(/andar|agua|tras|frente/.test(e) && this.arvoreAtras(Math.max(9, e === 'andar' ? 9 : this.linha.L))); } const d = this.dica(); if (d !== this.dT) { this.dT = d; $('#dica').innerHTML = d; }
  }
  hudToque(e, cast) {
    const h = $('#hud'), b = $('#tArr'), t = (q, v) => { const x = $(q); if (x.textContent !== v) x.textContent = v; }; if (h.dataset.e !== e) h.dataset.e = e; if (h.dataset.a !== this.mosca.acao) h.dataset.a = this.mosca.acao; let z = '';
    if (cast) { const n = this.nota(this.t); z = n === 1 ? 'ja' : this.t > this.Tu ? 'tarde' : ''; b.style.setProperty('--p', lim(this.t / this.Tu, 0, 1).toFixed(3)); } if (b.dataset.z !== z) b.dataset.z = z;
    t('#tArrT', this.batida && this.batida.f.fisga === 'vara' ? 'Fisgue!' : e === 'tras' ? (z ? 'Solte!' : 'Espere') : e === 'frente' ? (z === 'ja' ? 'Segure!' : 'Espere') : 'Arremessar'); t('#tPuxT', this.briga ? (this.briga.arr || this.briga.modo === 'salto' ? 'Espere' : 'Recolher') : this.batida && this.batida.f.fisga === 'linha' ? 'Fisgue!' : cast ? 'Tração' : 'Puxar'); $('#tPux').classList.toggle('vai', this.briga?.modo === 'pausa'); $('#tRol').classList.toggle('arv', !$('#arvore').hidden);
  }
  dica() {
    if (TOQUE) { // no celular a dica é curta, some sozinha e para depois das primeiras capturas
      if (this.salvo.total > 3 || this.t > 6 || this.batida) return ''; if (this.est === 'andar') return 'Esquerda anda <i></i> direita mira'; if (this.est === 'agua') return this.mosca.acao === 'deriva' ? 'Deixe a mosca derivar quieta' : this.mosca.acao === 'estalo' ? 'Puxe uma vez, espere dois segundos, repita' : 'Toques curtos e ritmados em Puxar'; return '';
    }
    const K = t => `<kbd>${t}</kbd>`, P = TOQUE ? K('Puxar') : K('Espaço'), A = TOQUE ? K('Arremessar') : K('Clique'); const e = this.est, m = this.mosca;
    if (e === 'andar') return `${TOQUE ? 'Manche para andar' : K('W A S D') + ' andar'} <i></i> ${TOQUE ? 'arraste para mirar' : 'mouse mira'} <i></i> segure ${A} para levar a linha atrás`;
    if (e === 'tras' || e === 'frente') return `Solte quando a linha abrir atrás <i></i> segure de novo à frente para ganhar distância <i></i> ${P} no meio do movimento: dupla tração`;
    if (e === 'agua') return (m.acao === 'deriva' ? `Deixe a mosca derivar quieta <i></i> ${TOQUE ? K('Corrigir') : K('Q') + K('E')} corrige a linha` : m.acao === 'estalo' ? `${P} um estalo, espere dois segundos, repita` : `${P} puxadas curtas e ritmadas`) + ` <i></i> segure ${A} para rearremessar`;
    if (e === 'briga') return `${P} recolhe quando ele descansa <i></i> ${TOQUE ? 'manche' : K('A') + K('D')} inclina a vara <i></i> ${TOQUE ? 'para a frente' : K('W')} abaixa no salto`; return '';
  }
  tela(n) { for (const e of $$('.painel')) e.hidden = e.id !== n; this.parado = !!n && !this.demo; $('#veu').hidden = !n; if (n) { const b = $(`#${n} button, #${n} [tabindex]`); b?.focus({ preventScroll: true }); } this.k = {}; this.ptr.baixo = false; this.soltaManche?.(); }
  caixa() {
    const L = this.L, atrai = m => Object.keys(L.peixes).filter(e => (PEIXES[e].come[m.id] || 0) >= .65); $('#moscas').innerHTML = [...MOSCAS].sort((a, b) => atrai(b).length - atrai(a).length).map(m => { const bons = atrai(m).map(e => PEIXES[e].nome); return `<button data-m="${m.id}" aria-pressed="${m.id === this.mosca.id}"><span class="im"></span><b>${esc(m.nome)}</b><small>${esc(m.tipo)} ${esc(m.anzol)}, ${{ deriva: 'à deriva', puxar: 'em puxadas', estalo: 'em estalos' }[m.acao]}</small><span class="t">${esc(m.txt)}</span><span class="b">${bons.length ? 'Aqui atrai: ' + esc(bons.join(', ')) : 'Pouco interesse neste lugar'}</span></button>`; }).join('');
    $$('#moscas button').forEach(b => { b.querySelector('.im').append(desenhaMosca(b.dataset.m)); b.onclick = () => { this.poeMosca(b.dataset.m); this.salva(); if (this.est !== 'andar' && this.est !== 'briga') this.recolhe(); this.som('botao'); this.tela(null); this.fala(`${this.mosca.nome} no líder`, 'ok'); }; }); this.tela('pCaixa');
  }
  album() {
    const a = this.salvo.album, ids = Object.keys(PEIXES).sort((x, y) => !!a[y] - !!a[x]), n = ids.filter(i => a[i]).length; $('#albRes').textContent = `${n} de ${ids.length} espécies, ${this.salvo.total} ${this.salvo.total === 1 ? 'peixe solto' : 'peixes soltos'}`;
    $('#peixes').innerHTML = ids.map(i => { const f = PEIXES[i], r = a[i], on = LUGARES.filter(l => l.peixes[i]).map(l => l.nome).join(' e '), mo = MOSCAS.filter(m => (f.come[m.id] || 0) >= .8).map(m => m.nome).join(', '); return `<li class="${r ? '' : 'falta'}"><span class="im" data-i="${i}"></span><b>${esc(f.nome)}</b><em>${esc(f.cient)}</em>${r ? `<strong>${peso(r.kg)}, ${Math.round(r.cm)} cm</strong><small>${r.n} ${r.n === 1 ? 'captura' : 'capturas'}, recorde com ${esc(MOSCA(r.mosca)?.nome || '')}</small>` : `<small>${esc(on)}. Tente ${esc(mo)}</small>`}</li>`; }).join('');
    this.tela('pAlbum'); this.fotos = this.fotos || {}; const fila = $$('#peixes .im'), vai = () => { const e = fila.shift(); if (!e || $('#pAlbum').hidden) return; const i = e.dataset.i; this.fotos[i] = this.fotos[i] || fotoPeixe(this.pintor.r, i); e.append(this.fotos[i]); requestAnimationFrame(vai); }; vai();
  }
  cartazes() { $('#lugares').innerHTML = LUGARES.map(l => { const f = this.salvo.feitos[l.id] || []; return `<button data-l="${l.id}"><img src="img/${l.id}.jpg" alt="" width="480" height="640" draggable="false"><span><b>${esc(l.nome)}</b><small>${esc(l.regiao)}</small><small class="px">${Object.keys(l.peixes).map(e => esc(PEIXES[e].nome.replace(/ \(.*/, ''))).join(', ')}</small><span class="est" aria-label="${f.filter(Boolean).length} de 3 desafios">${[0, 1, 2].map(i => `<i class="${f[i] ? 'ok' : ''}"></i>`).join('')}</span></span></button>`; }).join(''); $$('#lugares button').forEach(b => b.onclick = () => this.comeca(b.dataset.l)); }
  desafios() { const f = this.salvo.feitos[this.L.id] || []; $('#listaDes').innerHTML = this.L.desafios.map(([t], i) => `<li class="${f[i] ? 'ok' : ''}">${esc(t)}</li>`).join(''); }
  comeca(id) { this.somx.inicia(); if (TOQUE && this.salvo.tela) cheia(true); $('#carrega').hidden = false; $('#carregaTxt').textContent = 'Montando ' + LUGARES.find(l => l.id === id).nome; this.salvo.ultimo = id; this.salva(); setTimeout(() => { this.abre(id, false); $('#menu').hidden = true; $('#hud').hidden = false; $('#hud').className = TOQUE ? 'toque' : ''; const lg = $('#lugar'); lg.classList.add('nova'); lg.onanimationend = () => lg.classList.remove('nova'); this.tela(null); this.passo(.016); this.pintor.pinta(this.mundo, this.cam); $('#carrega').hidden = true; if (!this.salvo.total && this.salvo.aula < 1) this.tela('pAjuda'); }, 60); }
  menu() { $('#carrega').hidden = false; $('#carregaTxt').textContent = 'Voltando à margem'; setTimeout(() => { this.fimBriga(); this.abre(this.salvo.ultimo, true); $('#hud').hidden = true; $('#foto').hidden = true; this.semBatida(); this.cartazes(); $('#menu').hidden = false; this.tela(null); $('#carrega').hidden = true; }, 60); }

  liga() {
    const cv = $('#tela'), tam = () => { const w = innerWidth, h = innerHeight; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.pintor.tamanho(w, h); }; addEventListener('resize', tam); addEventListener('orientationchange', () => { setTimeout(tam, 120); setTimeout(tam, 500); }); this.tam = tam; this.pintor.qualidade(this.salvo.leve ? 3 : TOQUE ? 1 : 0); tam();
    const jogando = () => !this.demo && !this.parado;
    addEventListener('keydown', e => {
      if (e.code === 'Escape') { if (this.demo) return this.tela(null); if (!$('#foto').hidden) return; const ab = $$('.painel').some(p => !p.hidden); this.desafios(); return this.tela(ab ? null : 'pPausa'); } if (!jogando() || !$('#foto').hidden) return; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code !== 'Space') document.activeElement?.blur?.(); this.k[e.code] = true;
      if (e.code === 'Space') { document.activeElement?.blur?.(); this.repT = -.2; this.puxa(); } if (e.code === 'KeyR') this.rolado(); if (e.code === 'KeyQ') this.corrige(-1); if (e.code === 'KeyE') this.corrige(1); if (e.code === 'KeyF' && this.est !== 'briga') this.caixa(); if (e.code === 'KeyV') { this.oculos = !this.oculos; this.fala(this.oculos ? 'Óculos polarizados: menos reflexo, mais peixe' : 'Sem óculos polarizados'); } if (e.code === 'KeyC' && this.est === 'agua') this.recolhe();
    });
    addEventListener('keyup', e => { this.k[e.code] = false; }); addEventListener('blur', () => { this.k = {}; this.ptr.baixo = false; if (this.est === 'tras' && !this.demo) this.larga(); });
    const pos = e => { this.ptr.x = e.clientX / innerWidth * 2 - 1; this.ptr.y = 1 - e.clientY / innerHeight * 2; this.ptr.dentro = true; }; let arrasta = null;
    cv.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('mouseleave', () => this.ptr.dentro = false);
    cv.addEventListener('pointerdown', e => { if (!jogando()) return; pega(cv, e); pos(e); if (e.pointerType === 'touch' && e.clientX < innerWidth * .42 && this.pegaManche(e, true)) return; if (e.pointerType === 'touch' || e.button === 2) arrasta = { id: e.pointerId, x: e.clientX, y: e.clientY }; else if (e.button === 0) { this.ptr.baixo = true; this.aperta(); } });
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') pos(e); if (arrasta && arrasta.id === e.pointerId) { this.camY -= (e.clientX - arrasta.x) * .005; this.camP = lim(this.camP + (e.clientY - arrasta.y) * .003, .04, .85); arrasta.x = e.clientX; arrasta.y = e.clientY; } });
    const fim = e => { if (arrasta?.id === e.pointerId) arrasta = null; else if (e.pointerType !== 'touch' && e.button === 0 && this.ptr.baixo) { this.ptr.baixo = false; if (!this.demo) this.larga(); } }; addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
    // toque
    const ma = $('#manche'), pi = ma.firstElementChild; let mi = null, mc = null;
    const mv = e => { if (e.pointerId !== mi) return; const x = (e.clientX - mc.x) / 56, y = (e.clientY - mc.y) / 56, l = Math.max(1, Math.hypot(x, y)); this.manche = { x: x / l, y: y / l }; pi.style.transform = `translate(${x / l * 34}px,${y / l * 34}px)`; };
    const ms = e => { if (e && e.pointerId !== mi) return; mi = null; this.manche = { x: 0, y: 0 }; pi.style.transform = ma.style.transform = ''; ma.classList.remove('on'); };
    this.pegaManche = (e, solto) => { if (mi !== null) return false; mi = e.pointerId; const r = ma.getBoundingClientRect(), c = { x: r.x + r.width / 2, y: r.y + r.height / 2 }; mc = c; if (solto) { mc = { x: Math.max(66, e.clientX), y: lim(e.clientY, 66, innerHeight - 66) }; ma.style.transform = `translate(${mc.x - c.x}px,${mc.y - c.y}px)`; } ma.classList.add('on'); mv(e); return true; };
    ma.addEventListener('pointerdown', e => { e.preventDefault(); if (jogando()) { pega(ma, e); this.pegaManche(e, false); } }); addEventListener('pointermove', mv); addEventListener('pointerup', ms); addEventListener('pointercancel', ms); this.soltaManche = () => ms();
    const seg = (q, d, u) => { const b = $(q); let id = null; const fim = e => { if (e.pointerId !== id) return; id = null; u(); }; b.addEventListener('pointerdown', e => { e.preventDefault(); if (!jogando() || id !== null && e.isPrimary === false) return; id = e.pointerId; pega(b, e); d(); }); addEventListener('pointerup', fim); addEventListener('pointercancel', fim); b.addEventListener('contextmenu', e => e.preventDefault()); }; seg('#tArr', () => { this.aperta(); }, () => this.larga()); seg('#tPux', () => { this.k.puxar = true; this.repT = -.2; this.puxa(); }, () => { this.k.puxar = false; }); seg('#tRol', () => this.rolado(), () => { }); seg('#tCor', () => this.corrige(1), () => { });
    if (document.fullscreenEnabled) { const b = $('#cTela'), v = () => b.setAttribute('aria-pressed', !!document.fullscreenElement); b.hidden = false; v(); b.addEventListener('click', () => { const q = !document.fullscreenElement; this.salvo.tela = q; this.salva(); cheia(q); }); document.addEventListener('fullscreenchange', () => { v(); setTimeout(tam, 80); }); }
    // botões
    const cl = (q, f) => $(q).addEventListener('click', () => { this.somx.inicia(); this.somx.toca('botao'); f(); }); cl('#bMosca', () => this.est !== 'briga' && this.est !== 'foto' && this.caixa()); cl('#bPausa', () => { this.desafios(); this.tela('pPausa'); }); cl('#soltar', () => this.soltaPeixe()); cl('#bAlbum', () => this.album()); cl('#bAlbum2', () => this.album()); cl('#bAjuda', () => this.tela('pAjuda')); cl('#bAjuda2', () => this.tela('pAjuda')); cl('#bMenu', () => this.menu()); cl('#bCont', () => this.tela(null)); $$('.fecha').forEach(b => b.addEventListener('click', () => { this.somx.toca('botao'); this.tela(null); }));
    const lig = (q, c, f) => { const b = $(q), v = () => { b.setAttribute('aria-pressed', !!this.salvo[c]); }; v(); b.addEventListener('click', () => { this.somx.inicia(); this.salvo[c] = !this.salvo[c]; f(this.salvo[c]); v(); this.salva(); }); }; lig('#cLev', 'leve', v => { this.pintor.qualidade(v ? 3 : TOQUE ? 1 : 0); this.fps = []; tam(); }); lig('#cSom', 'som', v => this.somx.ligar(v)); lig('#cMus', 'musica', v => this.somx.ligarMusica(v)); $$('[data-traje]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.traje === this.salvo.traje); b.onclick = () => { this.salvo.traje = b.dataset.traje; this.salva(); $$('[data-traje]').forEach(x => x.setAttribute('aria-pressed', x === b)); const o = this.pescador, n = new Pescador(this.mundo, TRAJES[this.salvo.traje]); n.p.copy(o.p); n.yaw = o.yaw; o.remove(); this.pescador = n; }; });
    let ant = performance.now(); const quadro = agora => { requestAnimationFrame(quadro); const bruto = agora - ant; ant = agora; const dt = Math.min(.04, bruto / 1000); if (!this.mundo || this.manual || !$('#pAlbum').hidden) return; this.lento = mix(this.lento || 1, this.briga?.modo === 'salto' ? .52 : 1, Math.min(1, dt * 9)); if (!this.parado) this.passo(dt * this.lento); this.hud(); this.pintor.pinta(this.mundo, this.cam); if (bruto < 200) this.fps.push(bruto); if (this.fps.length > 110) { const m = this.fps.sort((a, b) => a - b)[60]; this.fps = []; this.ms = m; if (m > 24 && this.pintor.nivel < 3 && document.visibilityState === 'visible' && !this.parado) { this.pintor.qualidade(this.pintor.nivel + 1); tam(); } } }; requestAnimationFrame(quadro);
  }
}

const jogo = window.JOGO = new Jogo();
setTimeout(() => { try { jogo.liga(); jogo.abre(jogo.salvo.ultimo, true); jogo.cartazes(); $('#menu').hidden = false; $('#carrega').hidden = true; } catch (e) { console.error(e); $('#carregaTxt').textContent = 'Este navegador não conseguiu abrir o 3D (WebGL 2). Tente no Chrome, Edge ou Firefox atualizados.'; $('#carrega').classList.add('erro'); } }, 30);
