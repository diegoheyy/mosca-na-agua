/* Direção de clipe: câmera da briga com cortes no compasso, câmera lenta nos impactos e clima da trilha. */
const TOMADAS = ['costas', 'baixa', 'ombro', 'lado', 'costas', 'alta']; // todas atrás ou ao lado: esquerda e direita nunca se invertem
const CLIPE = {
  clima() { const e = this.est, b = this.briga; if (this.demo) return 0; if (b) return b.arr && b.t > 3 || b.en < .45 || b.modo === 'salto' || b.t > 12 ? 5 : 4; if (e === 'rede') return 6; if (e === 'foto') return 7; if (e === 'agua') return this.batida || this.peixes.some(p => p.est === 'segue') ? 3 : 2; return /tras|frente|rola|pousa/.test(e) ? 2 : 1; },
  tempos() { const t = this.somx.tr; return t && this.somx.liga && this.somx.musica && t.c.state === 'running' ? t.tempos() : this.T * BPM / 60; },
  ritmo() { // velocidade do tempo: acelera e freia nos momentos fortes
    const b = this.briga; if (CALMO) return 1; if (this.est === 'pousa' && this.mano) return this.cine ? .5 : this.mano.t < .3 ? .62 : 1; if (b && this.fis?.t < .26) return .36; if (!this.salvo.clipe) return b?.modo === 'salto' ? .72 : 1; if (b) return b.modo === 'salto' ? (Math.abs(b.vy) < 1.9 ? .32 : .78) : b.t < .32 ? .4 : 1; if (this.est === 'rede') return this.redeT > 1.55 && this.redeT < 1.95 ? .45 : 1; if (this.est === 'solta' && this.cena.ar) return Math.abs(this.cena.v.y) < 1.6 ? .45 : .85; return 1;
  },
  cameraBriga(pos, olha, retrato) {
    const b = this.briga, P = this.pescador.p, q = b.px.p, m = this.mundo, v = V3(q.x - P.x, 0, q.z - P.z), n = Math.max(.5, v.length()); v.multiplyScalar(1 / n); const r = V3(-v.z, 0, v.x), Y = Math.max(P.y, -1), tp = this.tempos(), bar = Math.floor(tp / 4), c = b.dir_ ||= { i: 0, bar, cine: 'rosto', ate: b.t + .75, ult: 0 };
    // roteiro: planos curtos de impacto e, a cada dois compassos, outro ângulo de jogo
    const corta = () => { this.corta = true; }; if (b.camS) { b.camS = 0; corta(); c.bar = bar; }
    if (b.arr && !c.arr && b.t - c.ult > 7 && n > 5) { c.cine = 'carretilha'; c.ate = b.t + .75; c.prox = 'peixe'; c.ult = b.t; corta(); } c.arr = b.arr; if (!c.ini) { c.ini = 1; corta(); }
    if (c.cine && b.t > c.ate) { c.cine = c.prox || null; c.prox = null; c.ate = b.t + .85; c.bar = bar; corta(); }
    if (!c.cine && (bar - c.bar >= 2 || bar < c.bar)) { c.bar = bar; c.i++; corta(); }
    const id = c.cine || TOMADAS[c.i % TOMADAS.length], lado = c.i % 2 ? -1 : 1, z = retrato ? 1.2 : 1, vai = lim((tp / 4 - c.bar) / 2, 0, 1); let fov = 54, k = 5; this.tomada = id;
    if (id === 'costas') { pos.copy(P).addScaledVector(v, -5.4 * z + vai * .9).addScaledVector(r, 1.7 * lado); pos.y = Y + 2.7; olha.copy(P).addScaledVector(v, 4).lerp(q, .4); olha.y = 1.1; }
    else if (id === 'ombro') { pos.copy(P).addScaledVector(v, -2.3 * z).addScaledVector(r, .95 + vai * .3); pos.y = Y + 2.05; olha.copy(P).addScaledVector(v, Math.max(4, n * .75)); olha.y = .7; fov = 58; }
    else if (id === 'baixa') { pos.copy(P).addScaledVector(v, -3.5 * z).addScaledVector(r, -2.3 + vai * .8); pos.y = .55; olha.copy(P).addScaledVector(v, 3); olha.y = Y + 2.15; fov = 66; }
    else if (id === 'lado') { pos.copy(P).addScaledVector(v, -2.8 + n * .12).addScaledVector(r, (4.6 + n * .24) * z); pos.y = 1.5; olha.copy(P).addScaledVector(v, n * (.42 + vai * .1)); olha.y = Y * .5 + 1.2; fov = 58; }
    else if (id === 'alta') { pos.copy(P).addScaledVector(v, -5.2 * z + vai).addScaledVector(r, 1.2 * lado); pos.y = 7.2 - vai; olha.copy(P).addScaledVector(v, Math.max(4, n * .6)); olha.y = 0; fov = 56; }
    else if (id === 'rosto') { pos.copy(P).addScaledVector(v, 1.75 * z).addScaledVector(r, -.75); pos.y = Y + 1.5; olha.copy(P); olha.y = Y + 1.62; fov = 42; k = 9; }
    else if (id === 'carretilha') { const h = this.pescador.mao; pos.copy(h).addScaledVector(r, .75).addScaledVector(v, .55); pos.y = h.y + .1; olha.copy(h); olha.y += .02; fov = 40; k = 12; }
    else if (id === 'peixe') { const e = Math.min(1.5, b.px.esc); pos.copy(q).addScaledVector(v, 1.5 + e).addScaledVector(r, 1.4 * -b.lado); pos.y = .6; olha.copy(q).lerp(P, .22); olha.y = .45; fov = 58; k = 9; }
    const cx = pos.x - P.x, cz = pos.z - P.z, D = Math.hypot(cx, cz); if (!c.cine && D > 2.7) { const D2 = this.folga(P, V3(-cx / D, 0, -cz / D), D); pos.x = P.x + cx / D * D2; pos.z = P.z + cz / D * D2; }
    const f = tp % 1, s = b.ten * .05; pos.x += Math.sin(this.T * 2.3) * s; pos.y += Math.sin(this.T * 3.1 + 1) * s; this.soco = this.clima() === 5 ? .045 * Math.exp(-f * 6) : .02 * Math.exp(-f * 6); if (retrato && !c.cine) fov += 8; return [fov + (b.arr ? 6 : 0), k];
  },

  /* ---------- roll cast: arrasta a linha, forma a barriga atrás e rola para a frente ---------- */
  rolaIni() { if (!/agua|andar/.test(this.est) || this.batida || this.est === 'agua' && this.t < .3 || this.semAgua()) return; this.fechaSeq(); this.plano = this.filaG = this.mano = null; const f = this.linha.p[NL - 1], P = this.pescador.p; this.rolaL = lim(this.linha.L, 8, 13); this.rolaDe = this.linha.L; this.haul = 0; this.falsos = 0; this.solto = false; this.estado('rolaP'); this.rolaX = lim(Math.hypot(f.x - P.x, f.z - P.z), 2, 12); this.som('puxa'); },
  rolaSolta() { if (this.est !== 'rolaP') return; if (this.t < .42) { this.solto = true; return; } this.rolaVai(this.nota(this.t), this.t < this.Tu); },
  rolaVai(q, cedo) { const l = this.linha; if (q === 1) { l.L = Math.min(16, this.rolaL + 2.4); this.ganha('roll', 'Roll perfeito', 2000); l.flash = 1; } else if (q === .7) { l.L = Math.min(14.5, this.rolaL + 1.2); this.ganha('roll', 'Bom roll', 700); } else { l.L = Math.max(7, this.rolaL - 1); this.fala(cedo ? 'Cedo: espere a barriga da linha formar atrás' : 'Tarde: a barriga da linha caiu', 'ruim'); } this.q = Math.max(.35, q); this.xMosca = l.dloop(this.pescador.ponta, this.dir, 1, this.pescador.p, 0); this.estado('rola'); this.som('vara'); },
};
