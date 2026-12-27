/* Som gerado na hora: água, vento, pássaros, linha cortando o ar, carretilha. A música está em trilha.js. */
class Som {
  constructor() { this.liga = true; this.musica = true; this.c = null; }
  inicia() {
    if (this.c) { this.c.state === 'suspended' && this.c.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.m = c.createGain(); this.m.gain.value = this.liga ? .8 : 0; this.m.connect(c.destination);
    const n = c.sampleRate * 3, b = this.br = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.amb = c.createGain(); this.amb.gain.value = 1; this.amb.connect(this.m); this.mu = c.createGain(); this.mu.gain.value = this.musica ? .34 : 0; const e = c.createDelay(1), f = c.createGain(); e.delayTime.value = .38; f.gain.value = .32; this.mu.connect(this.m); this.mu.connect(e); e.connect(f); f.connect(e); f.connect(this.m);
    this.trG = c.createGain(); this.trG.gain.value = this.musica ? .44 : 0; this.trG.connect(this.m); this.tr = new Trilha(c, this.trG); if (this.tipo) this.ambiente(this.tipo);
  }
  ruido(f, q, tipo = 'bandpass') { const c = this.c, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.br; s.loop = true; k.type = tipo; k.frequency.value = f; k.Q.value = q; s.connect(k); k.connect(g); s.start(0, Math.random() * 2); return { s, k, g }; }
  ambiente(tipo) {
    this.tipo = tipo; if (!this.c) return; (this.fx || []).forEach(o => { try { o.s.stop(); } catch { } }); this.fx = []; const mar = tipo === 'mar', rio = tipo === 'rio', c = this.c;
    const lfo = (p, v, k) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = v; g.gain.value = k; o.connect(g); g.connect(p); o.start(); this.fx.push({ s: o }); };
    const a = this.ruido(mar ? 520 : 900, .4); a.g.gain.value = mar ? .16 : rio ? .06 : .022; a.g.connect(this.amb); lfo(a.g.gain, mar ? .11 : .23, mar ? .1 : .008); const v = this.ruido(260, .3, 'lowpass'); v.g.gain.value = .1; v.g.connect(this.amb); lfo(v.g.gain, .07, .05); this.fx.push(a, v); this.bicho = c.currentTime + 2;
  }
  tom(f, d, v = .1, tipo = 'sine', f2 = f, q = 0, dest = this.m) { const c = this.c, t = c.currentTime + q, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05); }
  sopro(f1, f2, d, v, q = 1.2) { const c = this.c, t = c.currentTime, { s, k, g } = this.ruido(f1, q); k.frequency.setValueAtTime(f1, t); k.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.exponentialRampToValueAtTime(.0004, t + d); g.connect(this.m); s.stop(t + d + .05); }
  corda(f, v, q = 0) { const c = this.c, sr = c.sampleRate, N = Math.round(sr / f), n = Math.floor(sr * 1.9), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), l = new Float32Array(N); for (let i = 0; i < N; i++) l[i] = (Math.random() * 2 - 1); for (let i = 0; i < n; i++) { const k = i % N; d[i] = l[k]; l[k] = (l[k] + l[(k + 1) % N]) * .4985; } const s = c.createBufferSource(), g = c.createGain(), F = c.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 1900; s.buffer = b; g.gain.value = v; s.connect(F); F.connect(g); g.connect(this.mu); s.start(c.currentTime + q); }
  /* voz de bicho: f = [[fração do tempo, Hz], ...]; F = formantes [Hz, Q, ganho]; trem = [Hz, fundo] treme o volume; ar = sopro junto da voz */
  voz(f, d, v, { tipo = 'sawtooth', F = [[700, 3, 1]], trem, vib, ar = 0, sobe = .06, q = 0 } = {}) {
    const c = this.c, t = c.currentTime + q, o = c.createOscillator(), g = c.createGain(), j = .96 + Math.random() * .08; o.type = tipo; f.forEach(([a, h], i) => i ? o.frequency.linearRampToValueAtTime(h * j, t + a * d) : o.frequency.setValueAtTime(h * j, t)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(sobe, d * .4)); g.gain.setValueAtTime(v, t + d * .65); g.gain.exponentialRampToValueAtTime(.0004, t + d); g.connect(this.m);
    const lfo = (hz, k, p) => { const l = c.createOscillator(), m = c.createGain(); l.frequency.value = hz; m.gain.value = k; l.connect(m); m.connect(p); l.start(t); l.stop(t + d + .05); }, e = c.createGain(); e.gain.value = trem ? 1 - trem[1] * .5 : 1; e.connect(g); if (trem) lfo(trem[0], trem[1] * .5, e.gain); if (vib) lfo(vib[0], vib[1], o.frequency);
    const fontes = [o]; if (ar) { const s = c.createBufferSource(), a = c.createGain(); s.buffer = this.br; s.loop = true; a.gain.value = ar; s.connect(a); s.start(t, Math.random() * 2); s.stop(t + d + .05); fontes.push(a); } for (const [h, Q, a] of F) { const b = c.createBiquadFilter(), m = c.createGain(); b.type = 'bandpass'; b.frequency.value = h; b.Q.value = Q; m.gain.value = a; fontes.forEach(x => x.connect(b)); b.connect(m); m.connect(e); } o.start(t); o.stop(t + d + .05);
  }
  toca(n, k = 1) {
    if (!this.c || !this.liga) return;
    const S = {
      vara: () => this.sopro(500, 1700, .34, .3 * k), laco: () => this.sopro(1500, 600, .3, .09 * k, 2), estalo: () => { this.sopro(3000, 5200, .07, .7, .7); this.sopro(900, 300, .12, .3); },
      laco1: () => { const f = 587.33 * 2 ** ([0, 3, 5, 7, 10, 12, 15, 17, 19][Math.min(k, 9) - 1 | 0] / 12); this.tom(f, .16, .07, 'triangle'); this.tom(f * 2, .22, .035, 'sine', f * 2, .05); },
      fisgaV: () => { this.sopro(420, 3600, .34, .55, .9); this.tom(300, .34, .17, 'triangle', 940); this.tom(1500, .3, .05, 'sine', 2300, .08); }, fisgaL: () => { this.tom(120, .3, .55, 'sine', 42); this.sopro(2600, 700, .16, .5, .8); for (let i = 0; i < 7; i++) this.tom(1900 - i * 90, .018, .05, 'square', 1200, .05 + i * .016); },
      pousa: () => { this.tom(520, .09, .05 * k, 'sine', 260); this.sopro(1800, 900, .12, .06 * k); }, tapa: () => this.sopro(1300, 260, .4, .45, .6), puxa: () => { this.sopro(700, 420, .12, .1); }, pop: () => { this.tom(180, .13, .4, 'sine', 70); this.sopro(700, 220, .22, .4, .7); },
      sobe: () => { this.tom(320, .11, .07 * k, 'sine', 700); this.sopro(900, 500, .16, .05 * k); }, bate: () => { this.sopro(1100, 260, .4, .5, .6); this.tom(880, .12, .16, 'triangle', 1320); this.tom(1320, .2, .16, 'triangle', 1320, .1); }, fisga: () => { this.sopro(400, 2200, .25, .4); this.tom(330, .3, .16, 'triangle', 660); },
      arranca: () => { this.sopro(2400, 4200, .55, .22, 3); this.tom(300, .3, .1, 'sawtooth', 620); }, alerta: () => { this.tom(70, .16, .4, 'sine', 48); this.tom(1500, .05, .05, 'triangle', 1500); },
      salta: () => { this.sopro(900, 1600, .3, .5, .5); }, cai: () => { this.sopro(700, 180, .65, .75, .5); this.tom(90, .3, .35, 'sine', 45); }, atira: () => { this.sopro(700, 2600, .95, .26 * k, 1.6); for (let i = 0; i < 9; i++) this.tom(1500 + i * 60, .02, .022, 'square', 1100, .04 + i * i * .009); }, rompe: () => { this.sopro(4200, 1200, .09, .8, .8); this.tom(220, .5, .14, 'triangle', 98); }, clique: () => this.tom(2600, .018, .045 * k, 'square', 1700), botao: () => this.tom(660, .07, .06, 'triangle', 880), passo: () => this.sopro(500, 240, .2, .1 * k, .7),
      vitoria: () => [0, 4, 7, 12, 16].forEach((s, i) => this.corda(294 * 2 ** (s / 12), 1.1, i * .1)), bom: () => { this.tom(1046, .2, .06, 'sine', 1046); this.tom(1568, .28, .05, 'sine', 1568, .06); },
      ploc: () => { this.tom(430, .07, .3, 'sine', 95); this.tom(150, .15, .42, 'sine', 62, .015); this.tom(260, .08, .11, 'sine', 620, .09); this.sopro(900, 260, .2, .3, .7); }, glup: () => { this.tom(300, .08, .2, 'sine', 90); this.tom(210, .07, .07, 'sine', 460, .08); },
      // bichos do rancho
      mugido: () => this.voz([[0, 118], [.18, 150], [.6, 142], [1, 98]], 1.7, .3 * k, { F: [[260, 3, 1.3], [620, 4, .7], [1500, 5, .12]], vib: [5, 2], ar: .05, sobe: .22 }), mugidinho: () => this.voz([[0, 215], [.25, 262], [.7, 245], [1, 190]], .95, .22 * k, { F: [[420, 3, 1.2], [950, 4, .6]], vib: [6, 4], ar: .05, sobe: .12 }),
      balido: () => this.voz([[0, 300], [.15, 345], [1, 285]], .85, .24 * k, { F: [[750, 4, 1], [1500, 5, .8], [2600, 6, .25]], trem: [13, .8], vib: [13, 11] }), balidinho: () => this.voz([[0, 420], [.2, 500], [1, 400]], .7, .2 * k, { F: [[950, 4, 1], [1900, 5, .8], [3100, 6, .3]], trem: [15, .85], vib: [15, 18] }),
      ronco: () => [0, .26, .46].forEach((q, i) => this.voz([[0, 92], [.5, 108], [1, 74]], .2 + (i === 2 ? .1 : 0), .26 * k, { F: [[320, 3, 1], [780, 3, .8], [1500, 4, .25]], trem: [38, .9], ar: .5, sobe: .02, q })), ronquinho: () => [0, .16, .3].forEach((q, i) => this.voz([[0, 260], [.4, 340 + i * 60], [1, 230]], .13, .17 * k, { F: [[800, 3, 1], [1900, 4, .7]], trem: [44, .7], ar: .35, sobe: .015, q })),
      cacarejo: () => { [0, .2, .38, .54].forEach((q, i) => this.voz([[0, 470], [.3, 560], [1, 420]], .1, .15 * k, { F: [[1000, 4, 1], [2200, 5, .7]], ar: .15, sobe: .012, q: q + i * .01 })); this.voz([[0, 520], [.35, 860], [.7, 800], [1, 520]], .42, .17 * k, { F: [[1150, 4, 1], [2400, 5, .8]], ar: .12, sobe: .03, q: .74 }); },
      galo: () => { const o = { F: [[1050, 4, 1], [2100, 4, .9], [3300, 6, .3]], ar: .08, sobe: .03 }; this.voz([[0, 520], [1, 640]], .18, .19 * k, o); this.voz([[0, 700], [1, 760]], .16, .2 * k, { ...o, q: .24 }); this.voz([[0, 640], [.4, 900], [1, 860]], .3, .22 * k, { ...o, q: .46 }); this.voz([[0, 860], [.15, 990], [.55, 930], [1, 480]], 1.05, .23 * k, { ...o, vib: [7, 14], q: .8 }); },
      piu: () => [0, .17, .4].forEach(q => this.tom(3100 + Math.random() * 500, .09, .05 * k, 'sine', 4300, q)), relincho: () => { this.voz([[0, 620], [.12, 1050], [.35, 880], [.7, 560], [1, 300]], 1.35, .2 * k, { F: [[900, 3, 1], [1900, 4, .8], [3000, 6, .3]], trem: [11, .75], vib: [11, 60], ar: .12 }); this.voz([[0, 70], [1, 50]], .5, .16 * k, { F: [[400, 2, .7], [1100, 2, .6]], trem: [24, .9], ar: 1.2, q: 1.4 }); },
      latido: () => [0, .27].forEach(q => this.voz([[0, 330], [.25, 480], [1, 210]], .15, .3 * k, { F: [[620, 2.5, 1.2], [1350, 3, .8]], ar: .3, sobe: .01, q })), miado: () => this.voz([[0, 520], [.3, 780], [.6, 720], [1, 430]], .75, .13 * k, { F: [[900, 3, 1], [1700, 5, .8], [2900, 6, .3]], vib: [6, 8], sobe: .12 }),
      grasnado: () => [0, .3].forEach(q => this.voz([[0, 330], [.35, 470], [1, 390]], .23, .22 * k, { tipo: 'square', F: [[850, 5, 1], [1450, 6, .9], [2600, 6, .3]], ar: .15, sobe: .02, q })), quaque: () => [0, .2, .37].forEach((q, i) => this.voz([[0, 300], [.2, 340], [1, 220]], .14, (.2 - i * .03) * k, { F: [[1100, 5, 1], [1850, 6, .9]], trem: [50, .5], ar: .12, sobe: .012, q })),
    }; S[n] && S[n]();
  }
  quadro(giro, clima = 0, abafa = false) { // giro: velocidade da carretilha 0..1
    if (!this.c || !this.liga) return; const t = this.c.currentTime;
    if (giro > .02 && t > (this.cl || 0)) { this.cl = t + mix(.13, .021, Math.min(1, giro)); this.toca('clique', .6 + giro); }
    if (t > this.bicho) {
      const m = this.tipo; if (m === 'mar') { const f = 900 + Math.random() * 300; for (let i = 0; i < 3; i++) this.tom(f * 1.4, .24, .018, 'sawtooth', f, i * .3, this.amb); this.bicho = t + 6 + Math.random() * 11; }
      else { const f = 1900 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 4), v = .012 + Math.random() * .02; for (let i = 0; i < n; i++) this.tom(f * (1 + (i % 2) * .16), .1, v, 'sine', f * (/mata|rio/.test(m) ? .7 : 1.25), i * (.12 + Math.random() * .04), this.amb); this.bicho = t + 1.4 + Math.random() * 5; }
    }
    if (this.musica) this.tr.quadro(clima, abafa);
  }
  ligar(v) { this.liga = v; if (this.c) this.m.gain.value = v ? .8 : 0; }
  ligarMusica(v) { this.musica = v; if (this.c) { this.mu.gain.value = v ? .34 : 0; this.trG.gain.value = v ? .44 : 0; } }
}
