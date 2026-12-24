/* Trilha original gerada por código: rock na margem, metal na briga. Acompanha a pesca pelo "clima":
   0 menu | 1 margem | 2 arremesso e deriva | 3 peixe seguindo | 4 briga | 5 briga no auge | 6 passaguá | 7 captura */
const BPM = 140, SEMI = 60 / BPM / 4; // duração de uma semicolcheia
const RAIZ = [0, -4, 3, -2]; // ré, si bemol, fá, dó: um compasso cada
const SOLO = [[[0, 12, 6], [6, 10, 2], [8, 7, 4], [12, 5, 4]], [[0, 8, 6], [6, 7, 2], [8, 5, 4], [12, 3, 4]], [[0, 7, 4], [4, 5, 2], [6, 3, 2], [8, 7, 4], [12, 10, 4]], [[0, 10, 6], [6, 7, 2], [8, 5, 3], [11, 2, 3], [14, 3, 2]]];
const RIFF = [[0, 3, 6, 8, 10, 11, 14], [0, 3, 6, 8, 11, 14], [0, 3, 6, 8, 10, 11, 14], [0, 2, 3, 6, 8, 9, 10, 12, 14]];
const ARP = [0, 7, 12, 15, 12, 7, 14, 12];

class Trilha {
  constructor(c, dest) {
    this.c = c; this.saida = c.createGain(); this.filtro = c.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.frequency.value = 18000; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .004; k.release.value = .16; this.saida.connect(this.filtro); this.filtro.connect(k); k.connect(dest);
    this.i = 0; this.prox = c.currentTime + .15; this.t0 = this.prox; this.nivel = 0; this.S = { ab: {}, mu: {}, bx: {} }; this.fila = []; this.abafado = false; this.sons(); const vai = () => { this.fila.shift()?.(); if (this.fila.length) setTimeout(vai, 12); }; vai(); // um som por vez, para não travar o celular
  }
  /* ---------- instrumentos: cada som é calculado uma vez e vira amostra ---------- */
  buf(dur, f, canais = 1) { const sr = this.c.sampleRate, n = Math.floor(sr * dur), b = this.c.createBuffer(canais, n, sr); for (let k = 0; k < canais; k++) f(b.getChannelData(k), sr, k); return b; }
  static fio(d, sr, f, amort, vol) { // corda pinçada (Karplus-Strong), somada em d
    const N = Math.max(2, Math.round(sr / f)), l = new Float32Array(N); let a = 0; for (let i = 0; i < N; i++) { a = a * .45 + (Math.random() * 2 - 1) * .55; l[i] = a; } for (let i = 0, k = 0; i < d.length; i++) { d[i] += l[k] * vol; const q = k + 1 === N ? 0 : k + 1; l[k] = (l[k] + l[q]) * .5 * amort; k = q; }
  }
  static caixa(d, sr, drive, grave, agudo) { // distorção e caixa de amplificador
    const a = 1 - Math.exp(-TAU * agudo / sr), h = Math.exp(-TAU * grave / sr); let x1 = 0, y1 = 0, p = 0, q = 0, r = 0, m = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; y1 = h * (y1 + x - x1); x1 = x; const s = Math.tanh(y1 * drive) * .8 + Math.tanh(y1 * drive * .35 + .15) * .2; p += (s - p) * a; q += (p - q) * a; r += (q - r) * a; d[i] = r; m = Math.max(m, Math.abs(r)); } for (let i = 0; i < d.length; i++) d[i] /= m || 1;
  }
  static fecha(d, sr, tau, fim = .02) { const n = Math.floor(sr * fim); for (let i = 0; i < d.length; i++) d[i] *= (tau ? Math.exp(-i / sr / tau) : 1) * Math.min(1, (d.length - i) / n) * Math.min(1, i / 40); }
  sons() {
    const R = 73.42, nota = s => R * 2 ** (s / 12), ru = () => Math.random() * 2 - 1, S = this.S, F = this.fila;
    for (const s of RAIZ) {
      const f = nota(s); F.push(() => S.ab[s] = this.buf(1.8, (d, sr, k) => { const u = k ? 1.0018 : .9985; Trilha.fio(d, sr, f * u, .9985, .5); Trilha.fio(d, sr, f * 1.4983 / u, .998, .42); Trilha.fio(d, sr, f * 2 * u, .9975, .34); Trilha.caixa(d, sr, 13, 85, 4300); Trilha.fecha(d, sr, 1.5, .1); }, 2));
      F.push(() => S.mu[s] = this.buf(.2, (d, sr, k) => { const u = k ? 1.002 : .998; Trilha.fio(d, sr, f * u, .95, .7); Trilha.fio(d, sr, f * 1.4983 * u, .93, .45); Trilha.caixa(d, sr, 11, 70, 3300); Trilha.fecha(d, sr, .06, .02); }, 2));
      F.push(() => S.bx[s] = this.buf(.5, (d, sr) => { const w = f / 2; for (let i = 0; i < d.length; i++) { const t = i / sr, p = (t * w) % 1; d[i] = Math.sin(TAU * w * t) * .7 + (p * 2 - 1) * .4 + Math.sin(TAU * f * t) * .25; } Trilha.caixa(d, sr, 1.8, 28, 900); Trilha.fecha(d, sr, .32, .03); }));
    }
    F.push(() => S.bumbo = this.buf(.32, (d, sr) => { let f = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; f += TAU * (46 + 130 * Math.exp(-t * 38)) / sr; d[i] = Math.tanh(Math.sin(f) * 1.7) * Math.exp(-t * 11) + ru() * .35 * Math.exp(-t * 320); } Trilha.fecha(d, sr, 0); }));
    F.push(() => S.caixa = this.buf(.3, (d, sr) => { let a = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = ru(); a += (n - a) * .22; d[i] = Math.tanh((n - a) * 1.1 * Math.exp(-t * 15) + Math.sin(TAU * 196 * t + 2 * Math.exp(-t * 60)) * .75 * Math.exp(-t * 22)); } Trilha.fecha(d, sr, 0); }));
    const prato = (dur, q, v) => this.buf(dur, (d, sr) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = ru() * .7 + Math.sign(Math.sin(TAU * 5210 * t) * Math.sin(TAU * 7430 * t)) * .3; a += (n - a) * .55; const h = n - a; b += (h - b) * .8; d[i] = b * v * Math.exp(-t * q); } Trilha.fecha(d, sr, 0); });
    F.push(() => S.chim = prato(.06, 60, 1), () => S.aberto = prato(.32, 11, .9), () => S.ataque = prato(1.7, 2.4, 1));
    F.push(() => S.tom = this.buf(.34, (d, sr) => { let f = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; f += TAU * (92 + 70 * Math.exp(-t * 20)) / sr; d[i] = Math.sin(f) * Math.exp(-t * 9) + ru() * .15 * Math.exp(-t * 90); } Trilha.fecha(d, sr, 0); }));
    F.push(() => S.solo = this.buf(1.1, (d, sr) => { const w = 293.66; let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, v = 1 + .005 * Math.sin(TAU * 5.6 * t) * Math.min(1, t * 4); a = (a + w * v / sr) % 1; b = (b + w * v * 1.006 / sr) % 1; c = (c + w * v * .5 / sr) % 1; d[i] = a + b - 1 + (c - .5) * .5; } Trilha.caixa(d, sr, 3.2, 200, 3600); Trilha.fecha(d, sr, 2.4, .08); }));
    F.push(() => S.tecla = this.buf(.6, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr, w = 293.66 * TAU * t; d[i] = (Math.sin(w) + .5 * Math.sin(w * 2) * Math.exp(-t * 6) + .28 * Math.sin(w * 3) * Math.exp(-t * 12)) * .55; } Trilha.fecha(d, sr, .2); }));
    F.push(() => S.limpo = this.buf(1.3, (d, sr) => { Trilha.fio(d, sr, 146.83, .9965, 1); Trilha.caixa(d, sr, 1.1, 90, 3800); Trilha.fecha(d, sr, .8); }));
    F.push(() => S.sobe = this.buf(SEMI * 16, (d, sr) => { let a = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length, n = ru(); a += (n - a) * (.03 + .5 * u * u); d[i] = a * u * u; } Trilha.fecha(d, sr, 0); }));
  }
  toca(b, t, v, taxa = 1, dur = 0) { if (!b) return null; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = taxa; g.gain.setValueAtTime(v, t); s.connect(g); g.connect(this.saida); s.start(t); if (dur) { g.gain.setTargetAtTime(0, t + dur, .02); s.stop(t + dur + .15); } return g; }
  guita(b, t, v) { this.gAnt?.gain.setTargetAtTime(0, Math.max(t - .004, this.c.currentTime), .006); this.gAnt = this.toca(b, t, v); }
  /* ---------- uma semicolcheia ---------- */
  semi(i, t) {
    const S = this.S, n = this.nivel, p = i % 16, bar = Math.floor(i / 16), r = RAIZ[bar % 4], T = s => 2 ** (s / 12), hum = .9 + Math.random() * .2, ult = bar % 4 === 3, virada = ult && p >= 12;
    const B = v => this.toca(S.bumbo, t, v), C = v => this.toca(S.caixa, t, v), H = v => this.toca(S.chim, t, v * hum), arpejo = (b, v, base) => { if (p % 2 === 0) this.toca(b, t, v * hum, T(r + ARP[(p / 2 + (bar % 2) * 3) % 8] + base)); };
    if (n === 0) { arpejo(S.limpo, .3, 0); if (p % 4 === 0) H(.05); if (p === 0) this.toca(S.bx[r], t, .28); }
    else if (n === 1 || n === 7 && bar % 2) { arpejo(S.limpo, .3, 0); if (p % 2 === 0) H(p % 4 ? .07 : .13); if (p === 0 || p === 10) B(.5); if (p === 8) C(.32); if (p === 0 || p === 6 || p === 10) this.toca(S.bx[r], t, .38); if (p === 0 && bar % 2 === 0) this.guita(S.ab[r], t, .1); }
    else if (n === 2) { arpejo(S.limpo, .22, 0); if (p % 2 === 0) H(p % 4 ? .1 : .18); if (p === 0 || p === 6 || p === 10) B(.62); if (p === 4 || p === 12) C(.44); if (virada && p !== 12) C(.2 + (p - 12) * .06); if (p % 2 === 0) this.toca(S.bx[r], t, .4 * hum); if (p === 0 || p === 6) this.guita(S.ab[r], t, .19); if (p === 0 && bar % 4 === 0) this.toca(S.ataque, t, .16); }
    else if (n === 3) { if (p % 4 === 0) B(.7); if (p % 2 === 0 || p > 7) C(.1 + p * .02); if (p % 2 === 0) { this.guita(S.mu[r], t, .26 + p * .008); this.toca(S.bx[r], t, .4); } arpejo(S.tecla, .15, 0); if (p === 0) this.toca(S.sobe, t, .3); }
    else if (n === 4) { if (p % 2 === 0) H(p % 4 ? .14 : .24); if ([0, 3, 6, 10, 11].includes(p)) B(.85); if (p === 4 || p === 12) C(.68); if (virada && p > 12) this.toca(S.tom, t, .5, 1.5 - (p - 12) * .17); if (RIFF[bar % 4].includes(p)) { this.guita(S.mu[r], t, .5 * hum); this.toca(S.bx[r], t, .5); } if (p === 12 && bar % 2) this.guita(S.ab[r], t, .4); arpejo(S.tecla, .17, 0); if (p === 0 && bar % 4 === 0) this.toca(S.ataque, t, .32); }
    else if (n === 5) { // bumbo duplo, acorde aberto e solo
      B(p % 4 === 0 ? .92 : p % 2 ? .5 : .62); if (p === 4 || p === 12) C(.8); if (virada && p !== 12) C(.4 + (p - 12) * .08); if (p % 4 === 0) this.toca(S.aberto, t, .24); if (p === 0 || p === 8) this.guita(S.ab[r], t, .5); else if (p === 6 || p === 14 || p === 15) this.guita(S.mu[r], t, .5); if (p % 2 === 0) this.toca(S.bx[r], t, .52); if (p === 0 && bar % 2 === 0) this.toca(S.ataque, t, .36);
      for (const [q, s, d] of SOLO[bar % 4]) if (q === p) this.toca(S.solo, t, .24, T(s), d * SEMI * .94);
    } else if (n === 6) { const k = [0, 3, 6, 11, 14].includes(p); if (k) { B(.95); this.guita(S.mu[r], t, .58); this.toca(S.bx[r], t, .55); } if (p === 8) C(.9); if (p % 4 === 0) this.toca(S.aberto, t, .22); if (p === 12) this.guita(S.ab[r], t, .42); }
    else if (n === 7) { if (p === 0) { this.toca(S.ataque, t, .4); B(.8); this.guita(S.ab[r], t, .42); this.toca(S.bx[r], t, .5); this.toca(S.solo, t, .2, T(12), SEMI * 12); } if (p === 8) C(.4); arpejo(S.limpo, .24, 0); }
  }
  /* chamado a cada quadro: agenda um pouco à frente do relógio do áudio */
  quadro(clima, abafa) {
    const c = this.c, agora = c.currentTime; if (abafa !== this.abafado) { this.abafado = abafa; this.filtro.frequency.setTargetAtTime(abafa ? 380 : 18000, agora, abafa ? .05 : .02); if (!abafa) { this.toca(this.S.ataque, agora + .01, .42); this.toca(this.S.bumbo, agora + .01, 1); } }
    if (this.prox < agora) { const d = agora + .04 - this.prox; this.prox += d; this.t0 += d; }
    while (this.prox < agora + .2) {
      if (clima !== this.nivel) { // a briga entra no próximo tempo; o resto espera meio compasso
        const forte = clima >= 3 && clima !== 7 || this.nivel >= 6; if (this.i % (forte ? 4 : 8) === 0) { const ant = this.nivel; this.nivel = clima; if (clima === 4 && ant < 4 || clima === 6 || clima === 7) { this.i = 0; this.t0 = this.prox; } if (clima === 4 && ant < 4 || clima === 5) this.toca(this.S.ataque, this.prox, .4); if (clima < 3) this.gAnt?.gain.setTargetAtTime(0, this.prox, .15); }
      }
      this.semi(this.i++, this.prox); this.prox += SEMI;
    }
  }
  tempos() { return Math.max(0, (this.c.currentTime - this.t0) / (SEMI * 4)); } // tempos desde o último "um"
}
