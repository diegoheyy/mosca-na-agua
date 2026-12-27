/* Momentos fortes: clima da trilha, câmera lenta na fisgada e o close de alguns saltos. Fora isso a câmera não corta. */
const CLIPE = {
  clima() { const e = this.est, b = this.briga; if (this.demo) return 0; if (b) return b.arr && b.t > 3 || b.en < .45 || b.modo === 'salto' || b.t > 12 ? 5 : 4; if (e === 'rede') return 6; if (e === 'foto') return 7; if (e === 'agua') return this.batida || this.peixes.some(p => p.est === 'segue') ? 3 : 2; return /tras|frente|rola|pousa/.test(e) ? 2 : 1; },
  tempos() { const t = this.somx.tr; return t && this.somx.liga && this.somx.musica && t.c.state === 'running' ? t.tempos() : this.T * BPM / 60; },
  ritmo() { // velocidade do tempo: freia na fisgada e no salto
    const b = this.briga; if (CALMO || !b) return 1; if (this.fis?.t < .26) return .36; return b.modo !== 'salto' ? 1 : !b.show ? .72 : Math.abs(b.vy) < 1.9 ? .34 : .78;
  },
  /* close do salto: no máximo um por briga, com descanso entre um e outro, para continuar sendo especial */
  saltoEspecial(b) {
    const g = b.px.r >= .7; if (CALMO || this.demo || b.fezShow || (b.D || 0) < 5 || !g && this.T - (this.ultShow ?? -99) < 40 || Math.random() > (g ? .75 : .45)) return false; b.fezShow = true; b.showT = 0; this.ultShow = this.T; return true;
  },
  /* chamado no fim de camera(): do mesmo lado em que já estava, chega perto do peixe e volta. Sem corte. Devolve [abertura, quanto está perto] */
  closeSalto(pos, olha, fov, dt) {
    const b = this.briga, on = b?.show && (b.modo === 'salto' || (b.showT += dt) < .4); this.su = b ? lim((this.su || 0) + (on ? dt / .26 : -dt / .9), 0, 1) : 0; if (!this.su) return [fov, 0];
    const P = this.pescador.p, q = b.px.p, u = suave(0, 1, this.su), v = V3(q.x - P.x, 0, q.z - P.z), n = Math.max(.5, v.length()), H = (.75 + Math.min(1.6, b.px.esc) * 1.2) * (this.cam.aspect < .8 ? 1.7 : 1); v.multiplyScalar(1 / n);
    const perto = V3().copy(P).addScaledVector(v, n * .25 - 2).add(V3(-v.z * 1.9, 0, v.x * 1.9)); perto.y = Math.max(P.y, 0) + 1.75; const alvo = V3(q.x, Math.max(.35, q.y * .75), q.z), fz = lim(2 * Math.atan(H / 2 / perto.distanceTo(alvo)) * 57.3, 5, 40);
    pos.lerp(perto, u); olha.lerp(alvo, u); this.lupa = Math.min(this.lupa ?? 1, Math.tan(this.cam.fov / 114.6) / Math.tan(fov / 114.6)); return [lerpAbertura(fov, Math.min(fov, fz), u), u];
  },

  /* ---------- roll cast: arrasta a linha, forma a barriga atrás e rola para a frente ---------- */
  rolaIni() { if (!/agua|andar/.test(this.est) || this.batida || this.est === 'agua' && this.t < .3 || this.semAgua()) return; const f = this.linha.p[NL - 1], P = this.pescador.p; this.rolaL = lim(this.linha.L, 8, 13); this.rolaDe = this.linha.L; this.haul = 0; this.falsos = 0; this.solto = false; this.estado('rolaP'); this.rolaX = lim(Math.hypot(f.x - P.x, f.z - P.z), 2, 12); this.som('puxa'); },
  rolaSolta() { if (this.est !== 'rolaP') return; if (this.t < .42) { this.solto = true; return; } this.rolaVai(this.nota(this.t), this.t < this.Tu); },
  rolaVai(q, cedo) { const l = this.linha; if (q === 1) { l.L = Math.min(16, this.rolaL + 2.4); l.flash = 1; if (!this.demo) this.somx.toca('laco1', 3); } else if (q === .7) { l.L = Math.min(14.5, this.rolaL + 1.2); } else { l.L = Math.max(7, this.rolaL - 1); this.fala(cedo ? 'Cedo: espere a barriga da linha formar atrás' : 'Tarde: a barriga da linha caiu', 'ruim'); } this.q = Math.max(.35, q); this.xMosca = l.dloop(this.pescador.ponta, this.dir, 1, this.pescador.p, 0); this.estado('rola'); this.som('vara'); },
};
