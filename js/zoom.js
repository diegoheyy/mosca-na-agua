/* Zoom na isca: com a mosca na água, a câmera chega perto devagar quando vale a pena olhar para ela:
   um peixe grande vindo, ou a isca (ração, pão, mosca seca) parada. Sai sozinho quando o jogador anda, mira para longe ou recolhe. */
const ZOOM = {
  /* quem merece ser visto agora: { p: peixe grande ou null } ou null */
  motivoZoom(Z) {
    const mk = this.moscaAgua, m = this.mosca; if (!mk?.ok) return null;
    let g = null, b = Z.peixe ? 9 : 7; for (const p of this.peixes) { if (p.r < .5) continue; const vem = p.est === 'segue' || p.est === 'nada' && p.car.pressa && this.ceva?.ativa !== true && p.gosto(m) > .3; if (!vem || p.surge < .7) continue; const d = Math.hypot(p.p.x - mk.p.x, p.p.z - mk.p.z) - (p === Z.peixe ? 1.5 : 0); if (d < b) { b = d; g = p; } }
    if (g) return { p: g }; return this.quieta > (m.acao === 'puxar' ? 2.4 : 1.2) ? { p: null } : null;
  },
  /* chamado no fim de camera(): puxa pos e olha para a isca e devolve a abertura. Z.u vai de 0 a 1 */
  zoomIsca(pos, olha, fov, dt) {
    const Z = this.zm ||= { u: 0, f: V3(), H: 4, espera: 0, forca: 1, peixe: null, on: false }, P = this.pescador.p, e = this.est;
    if (this.demo || CALMO || this.corta || !this.salvo.zoom) { Z.u = 0; Z.on = false; Z.peixe = null; this.lupa = 1; return fov; }
    const f = this.linha.p[NL - 1], d = Math.hypot(f.x - P.x, f.z - P.z); let sair = 2.3; // segundos para voltar
    if (e === 'agua' && this.batida) { Z.espera = .5; Z.peixe = this.batida; } // na batida não mexe
    else if (e === 'agua') {
      const anda = Math.hypot(this.manche.x, this.manche.y) > .25 || this.k.KeyW || this.k.KeyA || this.k.KeyS || this.k.KeyD, desvio = Math.abs(volta(Math.atan2(f.x - P.x, f.z - P.z) - this.camY)), mo = this.t > 1.3 && this.motivoZoom(Z);
      if (anda || desvio > (Z.on ? .62 : .4) || d < (Z.on ? 5 : 6.8) || !this.moscaAgua?.ok) { Z.on = false; Z.peixe = null; }
      else if (mo) { Z.on = true; Z.espera = 2.6; Z.peixe = mo.p; } else if ((Z.espera -= dt) <= 0) { Z.on = false; Z.peixe = null; }
    } else { Z.espera -= dt; if (e !== 'briga' || Z.espera <= 0) { Z.on = false; Z.peixe = null; } if (e !== 'briga') sair = 1.7; }
    if (!(e === 'agua' && this.batida)) Z.u = lim(Z.u + (Z.on ? dt / 2.6 : -dt / sair), 0, 1); if (!Z.u) { this.lupa = 1; Z.novo = true; return fov; }
    // foco e tamanho do quadro andam macio, para a puxada da linha não sacudir a imagem
    const q = Z.peixe, a = this.cam.aspect, alvo = V3(f.x, 0, f.z); let H = 3.2; if (q) { const s = Math.hypot(q.p.x - f.x, q.p.z - f.z); alvo.lerp(V3(q.p.x, 0, q.p.z), .5); H = Math.max(2.5 + q.esc * 1.3, (s + q.esc) * 1.55 / Math.min(a, 1.9)); } if (a < .8) H *= 1.5;
    if (e === 'briga') { const p = this.briga.px; alvo.set(p.p.x, 0, p.p.z); H = 4 + p.esc * 1.6; } // fisgado: o quadro acompanha o peixe enquanto abre
    if (e === 'agua' || e === 'briga' || Z.novo) { if (Z.novo) { Z.f.copy(alvo); Z.H = H; Z.novo = false; } Z.f.lerp(alvo, 1 - Math.exp(-dt * 1.7)); Z.H = mix(Z.H, H, 1 - Math.exp(-dt * 1.1)); }
    const D = Math.hypot(Z.f.x - P.x, Z.f.z - P.z), u = V3(Z.f.x - P.x, 0, Z.f.z - P.z).multiplyScalar(1 / Math.max(.1, D)), k = suave(0, 1, Z.u);
    const perto = V3().copy(P).addScaledVector(u, D * .16 - .6).add(V3(-u.z * .55, 0, u.x * .55)); perto.y = Math.max(P.y, 0) + 2.7 + D * .075; const fz = lim(2 * Math.atan(Z.H / 2 / perto.distanceTo(Z.f)) * 57.3, 7, 40);
    pos.lerp(perto, k); olha.lerp(V3(Z.f.x, .05, Z.f.z), k); const r = lerpAbertura(fov, Math.min(fov, fz), k); this.lupa = Math.tan(this.cam.fov / 114.6) / Math.tan(fov / 114.6); return r;
  },
};
/* a abertura muda por proporção, e não por soma: o aumento parece constante aos olhos */
const lerpAbertura = (a, b, k) => 2 * Math.atan(Math.tan(a / 114.6) * Math.pow(Math.tan(b / 114.6) / Math.tan(a / 114.6), k)) * 57.3;

/* linha, mosca e anel engrossam com a distância para aparecerem de longe; com zoom, isso é descontado */
const desenhaLinha = Linha.prototype.desenha;
Linha.prototype.desenha = function (cam, ...resto) {
  const s = lim(window.JOGO?.lupa ?? 1, .05, 1), F = [this.fita, this.lider, this.fio], m = F.map(x => x.min); if (s < 1) F.forEach(x => { x.min *= s; }); desenhaLinha.call(this, cam, ...resto); F.forEach((x, i) => { x.min = m[i]; }); if (s === 1) return;
  const d = cam.position.distanceTo(this.p[NL - 1]) * .075; this.mosca.scale.multiplyScalar(lim(d * s, 1, 1.5) / lim(d, .55, 1.5)); this.anel.scale.multiplyScalar(lim(d * s, .6, 2.4) / lim(d, 1, 2.4));
};
