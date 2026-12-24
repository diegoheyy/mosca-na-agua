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
  toca(n, k = 1) {
    if (!this.c || !this.liga) return;
    const S = {
      vara: () => this.sopro(500, 1700, .34, .3 * k), laco: () => this.sopro(1500, 600, .3, .09 * k, 2), estalo: () => { this.sopro(3000, 5200, .07, .7, .7); this.sopro(900, 300, .12, .3); },
      pousa: () => { this.tom(520, .09, .05 * k, 'sine', 260); this.sopro(1800, 900, .12, .06 * k); }, tapa: () => this.sopro(1300, 260, .4, .45, .6), puxa: () => { this.sopro(700, 420, .12, .1); }, pop: () => { this.tom(180, .13, .4, 'sine', 70); this.sopro(700, 220, .22, .4, .7); },
      sobe: () => { this.tom(320, .11, .07 * k, 'sine', 700); this.sopro(900, 500, .16, .05 * k); }, bate: () => { this.sopro(1100, 260, .4, .5, .6); this.tom(880, .12, .16, 'triangle', 1320); this.tom(1320, .2, .16, 'triangle', 1320, .1); }, fisga: () => { this.sopro(400, 2200, .25, .4); this.tom(330, .3, .16, 'triangle', 660); },
      arranca: () => { this.sopro(2400, 4200, .55, .22, 3); this.tom(300, .3, .1, 'sawtooth', 620); }, alerta: () => { this.tom(70, .16, .4, 'sine', 48); this.tom(1500, .05, .05, 'triangle', 1500); },
      salta: () => { this.sopro(900, 1600, .3, .5, .5); }, cai: () => { this.sopro(700, 180, .65, .75, .5); this.tom(90, .3, .35, 'sine', 45); }, atira: () => { this.sopro(700, 2600, .95, .26 * k, 1.6); for (let i = 0; i < 9; i++) this.tom(1500 + i * 60, .02, .022, 'square', 1100, .04 + i * i * .009); }, rompe: () => { this.sopro(4200, 1200, .09, .8, .8); this.tom(220, .5, .14, 'triangle', 98); }, clique: () => this.tom(2600, .018, .045 * k, 'square', 1700), botao: () => this.tom(660, .07, .06, 'triangle', 880), passo: () => this.sopro(500, 240, .2, .1 * k, .7),
      vitoria: () => [0, 4, 7, 12, 16].forEach((s, i) => this.corda(294 * 2 ** (s / 12), 1.1, i * .1)), bom: () => { this.tom(1046, .2, .06, 'sine', 1046); this.tom(1568, .28, .05, 'sine', 1568, .06); },
      ploc: () => { this.tom(430, .07, .3, 'sine', 95); this.tom(150, .15, .42, 'sine', 62, .015); this.tom(260, .08, .11, 'sine', 620, .09); this.sopro(900, 260, .2, .3, .7); }, glup: () => { this.tom(300, .08, .2, 'sine', 90); this.tom(210, .07, .07, 'sine', 460, .08); },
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
