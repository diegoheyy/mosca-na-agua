/* Cenas do fim da pescaria: a captura com passaguá e as várias formas de soltar o peixe.
   Os métodos de PUCA_E_SOLTURA entram na classe Jogo (ver o fim de jogo.js). */
const PEITO = V3(0, 1.2, .43), DENTES = /traira|piranha|cachorra|anchova|dourad|barracuda/;
const pulso = (t, a, b) => t < a || t > b ? 0 : Math.sin(Math.PI * (t - a) / (b - a));

/* soltura calma, base de várias cenas: abaixa, embala o peixe na água e abre as mãos */
function embala(S, j, ini, fim) {
  const t = S.t, n = ini + 1.1; if (t < fim + .6) S.alvoB = t > ini ? 1 : 0; S.agito = .35;
  if (t > n && t < fim) { S.off.x += Math.sin((t - n) * 3.6) * .09 * suave(n, n + .3, t); S.agito = .6; }
  if (S.passa(n)) { j.mundo.anel(S.px.p.x, S.px.p.z, .9); j.som('pousa'); } if (S.passa(fim)) S.solta();
}

/* cada cena: pode() diz se cabe agora; passo() roda a cada quadro; fim = duração */
const CENAS = {
  mao: { // devolve com calma
    fim: 5.6, passo(S, j) { embala(S, j, .6, 3.5); if (S.passa(1.9)) j.fala('Deixe ele recuperar o fôlego', 'ok', 1.6); if (S.t > 4.2) { S.velA = 2.2; S.alvoB = .25; } if (S.passa(4)) j.fala('Lá vai ele', 'bom', 1.5); }
  },
  salto: { // pula da mão
    fim: 4, passo(S, j) { const t = S.t; S.alvoB = t > .6 && t < 1.6 ? .3 : 0; if (S.preso) { S.agito = 1 + t; S.treme(suave(.5, 1.4, t) * .05); } if (S.passa(1.5)) { S.lanca(2.3, 3.3, -.5); j.fala('Pulou da mão!', 'bom', 1.6); } S.incl = -.28 * pulso(t, 1.5, 2.6); if (t > 1.5 && t < 2.5) S.bracos(.32, 1.38, .42); S.velA = 3; }
  },
  malabar: { // escorrega de uma mão para a outra
    fim: 5, pode: S => S.px.kg < 3.5, passo(S, j) {
      const t = S.t, T = .46, u = (t - .8) / T, i = Math.floor(u), f = u - i; if (u >= 0 && i < 4) {
        const s = i % 2 ? 1 : -1; S.preso = false; S.local = V3(mix(-s, s, f) * .2, 1.2 + (.34 + i * .07) * 4 * f * (1 - f), .46); S.giroZ = (i + f) * 1.7; S.agito = 2; S.mD.set(-.2 + S.local.x * .7, 1.12 - .1 * f * (1 - f), .43); S.mE.set(.2 + S.local.x * .7, 1.12 - .1 * f * (1 - f), .43); S.maosJa = true; if (S.passaU(i)) j.som('puxa'); if (i === 0 && S.passa(.85)) j.fala('Está escorregando!', '', 1.7); S.incl = -.08 * s;
      } if (S.passa(.8 + 4 * T)) { S.local = null; S.lanca(1.7, 2.4, .4); j.fala('Escapou por entre os dedos!', 'bom', 1.7); } if (u > 4) { S.incl = .22 * pulso(t, 2.7, 3.9); S.velA = 2.6; } }
  },
  beijo: { // beijinho antes de devolver
    fim: 6.6, pode: S => S.px.kg < 9 && !DENTES.test(S.px.id), passo(S, j) { const t = S.t, k = suave(.5, 1.1, t) * (1 - suave(1.9, 2.4, t)); embala(S, j, 2.4, 4.7); S.off.y += .43 * k; S.off.z -= .12 * k; S.incl = .1 * k; if (S.passa(1.45)) { j.som('bom'); S.coracao(); j.fala('Beijo de boa sorte', 'bom', 1.6); } if (t > 5.3) S.velA = 2.2; }
  },
  rabada: { // agradece com um banho
    fim: 5.2, passo(S, j) {
      const t = S.t, P = j.pescador.p, p = S.px.p; embala(S, j, .5, 2.4); if (t > 2.4 && t < 3) S.velA = .15; if (t > 3.05) { S.velA = 3.6; S.alvoB = .1; }
      if (S.passa(2.95)) { for (let i = 0; i < 7; i++) j.mundo.respingo(mix(p.x, P.x, i / 8), .08 + i * .06, mix(p.z, P.z, i / 8), 14, 3.1); j.mundo.anel(p.x, p.z, 2.2); j.som('cai'); j.treme = .5; j.fala('Levou um banho!', 'bom', 1.8); } S.incl = -.34 * pulso(t, 2.95, 4.4); if (t > 2.98 && t < 4.1) { S.mE.set(.1, 1.62, .3); S.mD.set(-.3, 1.3, .36); S.maosJa = true; } }
  },
  puca: { // devolve pelo passaguá
    fim: 5.4, passo(S, j) {
      S.olhaY = -.22; S.zoom = 1.1; const t = S.t, ps = j.pescador, rd = ps.rede, sobe = 1 - suave(1.9, 2.7, t) + .5 * suave(3.9, 4.3, t); rd.a = suave(.25, .7, t) * (1 - suave(4.9, 5.3, t)); rd.b = suave(.7, 1.2, t) * (1 - suave(4.4, 4.9, t)); rd.sobe = lim(sobe, 0, 1); rd.e = lim(Math.min(S.px.esc, 1.3) * 1.95, 1.35, 2.5); S.kE = 1 - suave(.15, .45, t); S.noPuca = suave(1.15, 1.6, t); S.agacha = lim(1.25 - rd.agua * 1.1, .15, 1) * (1 - rd.sobe) * rd.b; S.incl = .42 * (1 - rd.sobe) * rd.b; S.agito = .6;
      if (S.passa(1.4)) j.fala('Devolve pelo passaguá', 'ok', 1.6); if (S.passa(2.6)) { j.mundo.anel(ps.boca.x, ps.boca.z, 1.4); j.mundo.respingo(ps.boca.x, .05, ps.boca.z, 16, 1.5); j.som('puxa'); } if (S.passa(3.3)) { S.solta(); j.fala('Saiu nadando sozinho', 'bom', 1.6); } if (t > 3.3) S.velA = 2.2; }
  },
  rodeia: { // dá uma volta nas pernas do pescador
    fim: 8.2, pode(S, j) { const P = j.pescador.p; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; if (j.mundo.alt(P.x + Math.cos(a) * 1.5, P.z + Math.sin(a) * 1.5) > -.34) return false; } return S.px.esc < 1.1; },
    passo(S, j) { const t = S.t, P = j.pescador.p, p = S.px.p; embala(S, j, .5, 2.2); if (t > 2.9) S.alvoB = .12; if (t > 2.4 && t < 6.7) { const a = Math.atan2(p.x - P.x, p.z - P.z), r = Math.hypot(p.x - P.x, p.z - P.z); S.rumoA = a - Math.PI / 2 - lim((r - 1.4) * 1.1, -.9, .9); S.velA = 2; S.giroR = 6; S.prof = -.16; } else if (t > 6.7) { S.rumoA = null; S.velA = 2.8; } if (S.passa(3.5)) j.fala('Deu uma volta para se despedir', 'bom', 2); S.olhar = t > 2.8 ? .4 : 0; }
  },
  grupo: { // o cardume veio buscar
    fim: 6.6, pode: (S, j) => JUNTOS[S.px.id] > 1 && S.px.esc < 1.15 && j.mundo.alt(S.frente(3.6).x, S.frente(3.6).z) < -.5,
    ini(S, j) { S.amigos = [-1, 0, 1].map(k => { const a = new Peixe(j.mundo, S.px.id, j), o = S.frente(3.1 + (k ? 0 : .6), k * .95); a.esc = Math.min(a.esc, 1); a.g.scale.setScalar(a.esc); a.p.set(o.x, -.3, o.z); a.rumo = j.pescador.yaw + Math.PI + k * .3; a.surge = 0; a.vel = .2; return a; }); },
    passo(S, j, dt) { const t = S.t; S.cam = 'longe'; embala(S, j, .5, 3.3); if (S.passa(1.7)) j.fala('O cardume veio buscar o amigo', 'ok', 2); if (t > 3.9) S.velA = 2.1; S.amigos.forEach((a, i) => { a.surge = Math.min(1, a.surge + dt * .8); j.nadaLivre(a, dt, t > 4 ? j.pescador.yaw - .35 + (i - 1) * .12 : a.rumo + Math.sin(t * 1.3 + i * 2) * .5, t > 4 + i * .1 ? 2.1 : .06, -.28); a.agua(); }); }
  },
  despedida: { // salta ao longe
    fim: 6.4, pode: (S, j) => S.px.f.salta >= .3 && j.mundo.alt(S.frente(6).x, S.frente(6).z) < -.6, passo(S, j) { const t = S.t; embala(S, j, .5, 2.1); if (t > 2.6) { S.velA = 3; S.cam = 'longe'; S.alvoB = 0; } if (S.passa(4)) { S.lanca(2.6, 4.7, 0, true); j.fala('Salto de despedida!', 'bom', 2); } if (t > 4.1) S.olhar = -.12; }
  },
  aceno: { // tchauzinho
    fim: 6, passo(S, j) { const t = S.t; S.zoom = 1.2; embala(S, j, .5, 2.4); if (t > 3) { S.velA = 1.7; S.alvoB = 0; } if (t > 3.3 && t < 5.7) { S.mE.set(.4 + Math.sin(t * 9) * .11, 1.86, .18); S.mD.set(-.3, 1.05, .36); S.maosJa = true; } if (S.passa(3.4)) j.fala('Até a próxima!', 'bom', 2); if (S.passa(4.5)) { j.mundo.anel(S.px.p.x, S.px.p.z, 1.6); j.mundo.respingo(S.px.p.x, .05, S.px.p.z, 26, 2.4); j.som('bate'); } }
  },
  tombo: { // o peixe ganha a queda de braço
    fim: 5.6, pode: S => S.px.kg > 1.5, passo(S, j) {
      const t = S.t, P = j.pescador.p, ps = j.pescador; if (S.preso) { S.agito = 2.2; S.treme(.03 + .07 * suave(.4, 1.6, t)); S.incl = Math.sin(t * 9) * .14 * suave(.5, 1.4, t); } if (S.passa(1.7)) S.lanca(1.7, 3.3, -.7); ps.senta = suave(1.8, 2.25, t) * (1 - suave(4.2, 5.1, t));
      if (S.passa(2.15)) { const b = S.frente(-.35); j.mundo.respingo(b.x, .1, b.z, 60, 3.2); j.mundo.anel(b.x, b.z, 2.6); j.som('cai'); j.treme = .7; j.fala('Foi parar dentro da água!', 'bom', 2); } if (t > 1.75 && t < 2.9) S.bracos(.5, 1.75, .28); else if (t >= 2.9 && t < 4.3) S.bracos(.42, Math.max(.75, -P.y + .1), .1); S.velA = 3.4; }
  },
  chapeu: { // rabada no chapéu
    fim: 5, pode: (S, j) => S.px.kg < 12 && j.pescador.c.chapeu.tipo !== 'nenhum', passo(S, j) {
      S.zoom = 1.35; S.olhaY = .22; const t = S.t, c = j.pescador.chapeu, u = lim((t - 1.4) / 1, 0, 1); if (S.preso) { S.agito = 1.6; S.treme(.03); S.off.y += .16 * suave(.8, 1.35, t); S.giroZ = 1.1 * pulso(t, 1.1, 1.8); } if (S.passa(1.4)) { j.som('tapa'); j.fala('Olha o chapéu!', 'bom', 1.7); } if (t > 1.4) { c.position.y = .52 * 4 * u * (1 - u); c.position.z = -.12 * Math.sin(Math.PI * u); c.rotation.set(-TAU * u, 0, .2 * u); } if (S.passa(2.4)) j.som('pousa'); S.olhar = -.35 * pulso(t, 1.4, 2.5); if (S.passa(2.75)) S.lanca(2.1, 2.9, -.3); S.velA = 3; }
  },
  dorme: { // finge que está cansado e dispara
    fim: 6, passo(S, j) {
      const t = S.t, p = S.px.p; embala(S, j, .5, 2.1); if (t > 2.1 && t < 4.1) { S.velA = .03; S.prof = -.06; S.rolo = 1.25 * suave(2.1, 2.7, t); S.alvoB = .85; S.olhar = .25; } if (S.passa(2.7)) j.fala('Ué, será que ele está bem?', '', 1.5); if (t > 3.3 && t < 4.1) { S.cutuca = true; }
      if (S.passa(4.1)) { S.cutuca = false; S.rolo = 0; S.prof = -.45; S.velA = 5; S.px.vel = 5; j.mundo.anel(p.x, p.z, 2); j.mundo.respingo(p.x, .06, p.z, 46, 3); j.som('arranca'); j.som('cai'); j.treme = .45; j.fala('Estava só fingindo!', 'bom', 1.9); } if (t > 4.1) { S.velA = 5; S.alvoB = 0; } S.incl = -.3 * pulso(t, 4.1, 5.2); }
  },
  corda: { // só na ponte: desce o peixe no passaguá de corda e ele sai nadando
    fim: 7, pode: (S, j) => !!j.mundo.ponte?.em, passo(S, j) {
      const t = S.t, pt = j.mundo.ponte, n = S.rn, ps = j.pescador, topo = pt.y(n.z) + .62, e = lim(S.px.esc * 1.05, .75, 1.5), y = t < 3.6 ? mix(topo, -.24, suave(1.15, 2.75, t)) : mix(-.24, n.yR, suave(3.6, 4.9, t)), k = Math.sin(t * 7.5) * (t < 2.75 || t > 3.6 && t < 4.9 ? 1 : 0); S.zoom = 1; S.agito = .5; S.noPuca = suave(.5, 1.05, t);
      if (t > .7 && t < 5) { const m = S.kM = suave(.7, 1.1, t); S.mE.set(.13, 1.12 + .13 * k, .5); S.mD.set(-.07, 1.12 - .13 * k, .47); S.maosJa = t > .95 || S.noPuca > .5; S.incl = .16 * m; S.olhar = .28 * m; } const mao = t > .95 && t < 4.95 ? ps.maoE.clone() : null; pt.usa(n, y, e, mao); S.boca = V3(n.g.position.x, y + .04 + S.px.esc * .03, n.z);
      if (S.passa(1.2)) j.fala('Desce o peixe pela corda', 'ok', 1.7); if (S.passa(2.65)) { j.mundo.anel(n.x, n.z, 1.8); j.mundo.respingo(n.x, .06, n.z, 20, 1.6); j.som('pousa'); } if (S.passa(3.2)) { S.solta(); j.fala('Saiu nadando rio abaixo', 'bom', 1.7); } if (t > 3.2) { S.velA = 2; S.rumoA = 1.45; }
      if (t > 5 && t < 6.7) { S.mE.set(.4 + Math.sin(t * 9) * .11, 1.86, .18); S.mD.set(-.3, 1.05, .36); S.maosJa = true; } if (S.passa(5.1)) j.fala('Até a próxima!', 'bom', 1.6); }
  },
};
const DA_PONTE = /^(corda|salto|malabar|chapeu)$/; // solturas que fazem sentido lá de cima

const PUCA_E_SOLTURA = {
  /* nado simples de um peixe em cena: vira para o rumo pedido e desvia do raso */
  nadaLivre(px, dt, rumo, vel, prof = -.45, giro = 3, rolo = 0) {
    const m = this.mundo, R = Math.max(.8, px.esc); let r = rumo, d = -9; if (vel > .3) for (const g of [0, .45, -.45, .9, -.9, 1.5, -1.5, 2.2, -2.2, 3.1]) { const a = -m.alt(px.p.x + Math.sin(rumo + g) * R * 1.3, px.p.z + Math.cos(rumo + g) * R * 1.3), n = Math.min(a, .5) - Math.abs(g) * .03; if (n > d + .02) { d = n; r = rumo + g; } if (a > .5) break; }
    const dif = volta(r - px.rumo), gv = lim(dif * 2.2, -1, 1) * giro; px.rumo += gv * dt; px.curva = mix(px.curva, lim(-gv * .25, -.55, .55), Math.min(1, dt * 6)); px.vel = mix(px.vel, vel, Math.min(1, dt * 3)); px.p.x += Math.sin(px.rumo) * px.vel * dt; px.p.z += Math.cos(px.rumo) * px.vel * dt;
    px.p.y = mix(px.p.y, Math.min(-.05, Math.max(prof, m.alt(px.p.x, px.p.z) + px.esc * .13 + .03)), Math.min(1, dt * 3)); px.g.rotation.set(0, px.rumo, lim(-gv * .14, -.4, .4) + rolo, 'YXZ'); px.pose(dt, 1); px.g.position.copy(px.p);
  },
  caiNaAgua(px, forca = 1) { const m = this.mundo; m.anel(px.p.x, px.p.z, 1.9 * forca); m.respingo(px.p.x, .08, px.p.z, 40, 2.3 * forca + Math.min(1, px.esc)); this.som('cai'); },
  /* volta suave à postura normal depois de uma cena */
  relaxa(dt) {
    const ps = this.pescador, rd = ps.rede, q = Math.exp(-dt * 5), mo = ps.maos; ps.agacha *= q; ps.senta *= q; ps.foto *= q; mo.kD *= q; if (this.jogaT > 0) this.atiraRacao(dt); else mo.kE *= q; ps.olhar = (ps.olhar || 0) * q; if (rd.b > 0) rd.b = Math.max(0, rd.b - dt * 2.6); else rd.a = Math.max(0, rd.a - dt * 2.6); ps.chapeu.position.multiplyScalar(q); const c = ps.chapeu.rotation; c.set(volta(c.x) * q, 0, c.z * q);
  },

  /* ---------- captura com passaguá ---------- */
  pousaPeixe() { // cansou: agora é com o passaguá que está nas costas
    const b = this.ultB = this.briga, px = b.px, r = Math.random(), forte = b.rel > .4 && !b.finais; this.fimBriga(); this.estado('rede'); px.est = 'foto'; px.vel = .6; px.curva = 0; this.foto = px; this.redeT = 0; this.falhaT = 0; this.pulo = null;
    this.redeV = this.forcaRede ?? (forte && !b.fugiu && r < .08 ? 'desvia' : b.rel > .15 && r < .22 ? 'segunda' : r > .94 && this.salvo.total > 1 ? 'pula' : ''); $('#hud').classList.add('foto'); this.fala(this.mundo.ponte?.em ? 'Cansou! Desça o passaguá na corda' : 'Cansou! Pegue o passaguá', 'bom', 1.6); this.rn = null;
  },
  voltaBriga() { // viu o passaguá e disparou: a briga continua
    const b = this.ultB, px = this.foto, d = this.dir; this.foto = null; px.g.scale.setScalar(px.esc); px.est = 'fisgado'; px.p.addScaledVector(d, .9); px.p.y = -.25; Object.assign(b, { en: .38, dano: 0, frouxo: 0, fugiu: 1, finais: 9, quer: false, ten: .5 }); this.briga = b; $('#hud').classList.remove('foto'); $('#hud').classList.add('briga'); this.estado('briga'); this.caiNaAgua(px); this.arranca('Viu o passaguá e disparou!');
  },
  /* captura de cima da ponte: vai até o corrimão, desce o passaguá de corda, o peixe entra e ele iça */
  enredaPonte(dt) {
    const pt = this.mundo.ponte, ps = this.pescador, P = ps.p, px = this.foto, m = this.mundo, rd = ps.rede, l = this.linha; if (!this.rn) { this.rn = pt.rede(P, px.p.x < pt.x ? -1 : 1); this.andaP = 0; }
    const n = this.rn, alvo = pt.posto(n), dx = alvo.x - P.x, dz = alvo.z - P.z, D = Math.hypot(dx, dz), chegou = D < .06 || this.andaP > 3, e = lim(px.esc * 1.05, .75, 1.5), topo = pt.y(n.z) + .62; rd.a = rd.b = 0; ps.agacha = 0;
    if (!chegou) { this.andaP += dt; const v = Math.min(D, dt * 2.9); P.x += dx / D * v; P.z += dz / D * v; ps.vel = 2.4; } else ps.vel = mix(ps.vel, 0, dt * 9); this.dir.set(n.s, 0, 0); ps.yaw = this.gira(ps.yaw, chegou || D < .8 ? n.s * Math.PI / 2 : Math.atan2(dx, dz), dt * 9);
    let q = 0; const t0 = this.redeT; if (chegou) { if (this.redeV === 'segunda' && t0 >= 1.75) { if (!this.falhaT) { this.som('bate'); this.fala('Passou do lado! Tente de novo', 'ruim', 1.5); m.respingo(n.x, .06, n.z, 24, 2); } this.falhaT += dt; q = this.falhaT / 1.7; if (q >= 1) { this.redeV = ''; q = 0; } } else this.redeT += dt; }
    const t = this.redeT, passa = k => t0 < k && t >= k, no = suave(1.3, 1.75, t), sobe = lim((t - 1.85) / 1.5, 0, 1) * 4, puxada = Math.floor(Math.min(3.999, sobe)), icado = (puxada + suave(0, .75, Math.min(4, sobe) - puxada)) / 4; if (this.redeV === 'desvia' && passa(1.6)) { this.rn = null; return this.voltaBriga(); }
    const y = t < 1.85 ? mix(mix(n.yR, topo, suave(0, .3, t)), -.3, suave(.35, 1.3, t)) + .75 * pulso(q, 0, .8) : mix(-.3, topo, icado), ritmo = t < 1.3 ? Math.sin(t * 8) : t > 1.85 && t < 3.35 ? Math.cos((sobe - puxada) * TAU) : 0, mo = ps.maos; mo.kE = suave(0, .3, t) * suave(3.75, 3.4, t); mo.E.set(.13, 1.12 + .16 * ritmo, .5); ps.inclina = .2 * suave(.3, .8, t) * suave(3.7, 3.2, t) - .06 * (ritmo + 1) * icado; ps.olhar = .3 * suave(.3, .8, t) * (1 - icado);
    ps.tetaAlvo = 1.5; ps.ladoAlvo = -.45; ps.flexAlvo.copy(px.p).sub(ps.ponta).normalize().multiplyScalar(this.pulo ? 0 : mix(.7, .12, icado)); ps.atualiza(dt, this.cam); pt.usa(n, y, mix(.72, e, suave(0, .5, t)), mo.kE > .5 ? ps.maoE.clone() : null); const c = V3(n.g.position.x, y + .05 + px.esc * .03, n.z);
    if (passa(1.05)) { m.anel(n.x, n.z, 1.3); m.respingo(n.x, .05, n.z, 14, 1.5); this.som('puxa'); } if (passa(1.75)) { m.anel(n.x, n.z, 2); m.respingo(n.x, .1, n.z, 46, 2.4 + Math.min(1, px.esc)); this.som('cai'); this.treme = .4; if (!this.demo) navigator.vibrate?.([50, 40, 90]); this.fala('No passaguá! Agora é içar', 'bom', 1.5); } for (const k of [1.95, 2.33, 2.7, 3.08]) if (passa(k)) this.som('puxa');
    if (this.redeV === 'pula' && t > 3.25) { // salta lá do alto e volta para o rio
      if (!this.pulo) { this.pulo = { v: V3(n.s * 1.5, 3.1, .9), ar: true }; this.som('salta'); this.fala('Pulou da ponte!', 'ruim', 2); m.respingo(px.p.x, px.p.y, px.p.z, 20, 1.6); if (!this.demo) navigator.vibrate?.([30, 30, 60]); }
      const u = this.pulo; if (u.ar) { u.v.y -= 9.4 * dt; px.p.addScaledVector(u.v, dt); px.vel = 2.4; px.rumo = Math.atan2(u.v.x, u.v.z); px.g.rotation.set(-u.v.y * .24, px.rumo, Math.sin(this.T * 11) * .5, 'YXZ'); px.pose(dt, 1.3); px.g.position.copy(px.p); if (px.p.y < 0 && u.v.y < 0) { u.ar = false; this.caiNaAgua(px, 1.2); } } else this.nadaLivre(px, dt, 1.45, 3.2);
      l.L = 2.3; l.solta(ps.ponta, dt, this.vento, null); if (t > 5.4) { this.vaiEmbora(px); this.mostraPeixe(px, true); } return;
    }
    const lado = pulso(q, 0, 1), foraR = V3(n.x + n.s * .75, -.1 - px.esc * .05, n.z), g = foraR.lerp(c, no * (1 - Math.min(1, lado * 1.6))).add(V3(n.s * lado * .5, 0, lado * .95)); if (lado || t < 1.85) g.y = Math.min(g.y, -.1); const dg = px.p.distanceTo(g); px.p.lerp(g, t > 1.85 ? 1 : no > 0 ? Math.min(1, dt * (q ? 7 : 14)) : Math.min(1, dt * (chegou && t > .7 ? 5 : 2.8) / Math.max(.01, dg)));
    px.vel = t > 1.85 ? 1.2 : q ? 2 : .8; px.curva = Math.sin(this.T * (t > 1.85 ? 12 : 4)) * (t > 1.85 ? .13 + .13 * suave(3.4, 2, t) : .1); px.rumo = this.gira(px.rumo, t > 1.3 || dg < .5 ? -n.s * .25 + (n.s > 0 ? Math.PI : 0) + lado : Math.atan2(g.x - px.p.x, g.z - px.p.z), dt * 5); const sb = suave(1.85, 2.4, t); px.g.scale.setScalar(mix(px.esc, Math.min(px.esc, 1.3), icado)); px.g.rotation.set(.12 * sb, px.rumo, -.4 * sb + Math.sin(this.T * 13) * .09 * sb, 'YXZ'); px.pose(dt, 1); px.g.position.copy(px.p);
    if (t > 1.9 && t < 3.6 && Math.random() < dt * 34) m.respingo(c.x + (Math.random() - .5) * .5, y - .3, c.z + (Math.random() - .5) * .5, 1, .3);
    const b = px.boca(.02); l.L = ps.ponta.distanceTo(b) * 1.02; l.tensa(ps.ponta, b, mix(.7, .3, icado), this.T); if (t > 3.8) this.mostraPeixe(px);
  },
  cameraPonte(pos, olha, retrato, alto = suave(1.9, 3.2, this.redeT)) { // de fora da ponte: aberta enquanto a rede está na água, fecha no pescador quando ela sobe
    const pt = this.mundo.ponte, P = this.pescador.p, s = this.rn?.s || Math.sign(this.dir.x) || 1, x = pt.x + s * 1.9, H = P.y; pos.set(x + s * (retrato ? 4 : mix(3.3, 2.9, alto)), H * mix(.75, .95, alto) + 1, P.z + (retrato ? 2.8 : mix(3.1, 2.5, alto))); olha.set(x - s * .45, mix(H * .5 + .75, H + .75, alto), P.z - .15); return [retrato ? 68 : mix(59, 47, alto), 3];
  },
  enreda(dt) {
    if (this.mundo.ponte?.em) return this.enredaPonte(dt);
    const ps = this.pescador, P = ps.p, px = this.foto, m = this.mundo, rd = ps.rede, d = V3(px.p.x - P.x, 0, px.p.z - P.z), D = d.length(), t0 = this.redeT; if (D > .3 && t0 < 1.15) this.dir.copy(d.multiplyScalar(1 / D)); const f = this.dir, y = ps.yaw = this.gira(ps.yaw, Math.atan2(f.x, f.z), dt * 7);
    let u = 0; if (this.redeV === 'segunda' && t0 >= 1.55) { if (!this.falhaT) { this.som('bate'); this.fala('Passou do lado! Tente de novo', 'ruim', 1.5); m.respingo(ps.boca.x, .06, ps.boca.z, 24, 2); } this.falhaT += dt; u = this.falhaT / 1.7; if (u >= 1) { this.redeV = ''; u = 0; } } else if (!(t0 > .5 && t0 < .6 && D > 1.8)) this.redeT += dt * .8;
    const t = this.redeT, h = m.alt(P.x, P.z), passa = k => t0 < k && t >= k; ps.vel = mix(ps.vel, 0, dt * 8); if (this.redeV === 'desvia' && passa(1.55)) return this.voltaBriga();
    if (t < .9 && h > -.32 && D > 1.3 && !m.foz?.naPedra(P)) { const x = P.x + f.x * dt * 1.5, z = P.z + f.z * dt * 1.5; if (m.alt(x, z) < h + .05) { P.x = x; P.z = z; ps.vel = 1.4; } }
    rd.a = suave(0, .5, t); rd.b = suave(.55, 1.1, t); rd.sobe = Math.max(suave(1.62, 2.3, t), .42 * pulso(u, .02, .7)); rd.e = lim(Math.min(px.esc, 1.3) * 1.95, 1.35, 2.5); rd.agua = this.barco?.dentro ? -P.y : Math.max(0, -P.y); ps.agacha = lim(1.25 - rd.agua * 1.1, .15, 1) * suave(.6, 1.1, t) * (1 - rd.sobe); ps.inclina = .42 * suave(.6, 1.1, t) * (1 - rd.sobe * .9) - .16 * pulso(t, 2.7, 3.6) * (this.pulo ? 1 : 0); ps.olhar = 0; ps.tetaAlvo = 1.62; ps.ladoAlvo = -.35; ps.flexAlvo.copy(px.p).sub(ps.ponta).normalize().multiplyScalar(this.pulo ? 0 : mix(.7, .15, rd.sobe)); ps.atualiza(dt, this.cam);
    const e = mix(px.esc, Math.min(px.esc, 1.3), rd.sobe), l = this.linha;
    if (this.redeV === 'pula' && t > 2.75) { // salta de dentro do passaguá e vai embora
      if (!this.pulo) { this.pulo = { v: V3(f.x * 1.9 - f.z * .7, 3.3, f.z * 1.9 + f.x * .7), ar: true }; this.som('salta'); this.fala('Pulou para fora do passaguá!', 'ruim', 2); m.respingo(px.p.x, px.p.y, px.p.z, 20, 1.6); if (!this.demo) navigator.vibrate?.([30, 30, 60]); }
      const q = this.pulo; if (q.ar) { q.v.y -= 9.4 * dt; px.p.addScaledVector(q.v, dt); px.vel = 2.4; px.rumo = Math.atan2(q.v.x, q.v.z); px.g.rotation.set(-q.v.y * .24, px.rumo, Math.sin(this.T * 11) * .5, 'YXZ'); px.pose(dt, 1.3); px.g.position.copy(px.p); if (px.p.y < 0 && q.v.y < 0) { q.ar = false; this.caiNaAgua(px); } } else this.nadaLivre(px, dt, y - .4, 3.2);
      l.L = 2.3; l.solta(ps.ponta, dt, this.vento, null); if (t > 4.3) { this.vaiEmbora(px); this.mostraPeixe(px, true); } return;
    }
    const no = suave(1.1, 1.6, t), lado = pulso(u, 0, 1), alvo = V3(P.x + f.x * 1.75, -.1 - px.esc * .05, P.z + f.z * 1.75).lerp(ps.boca, no * (1 - Math.min(1, lado * 1.6))).add(V3(f.z * lado * .95, 0, -f.x * lado * .95)); if (lado) alvo.y = -.14; const v = no > 0 ? 1 : Math.min(1, dt * 2.4 / Math.max(.01, px.p.distanceTo(alvo))); px.p.lerp(alvo, t > 1.62 ? 1 : no > 0 ? Math.min(1, dt * (u ? 7 : 14)) : v); px.vel = t > 1.7 ? 1.2 : u ? 2 : .7; px.curva = Math.sin(this.T * (t > 1.7 ? 12 : 4)) * (t > 1.7 ? .13 + .13 * suave(3.1, 1.8, t) : .1);
    px.rumo = this.gira(px.rumo, y + Math.PI + lado * 1.3, dt * 6); px.g.scale.setScalar(e); const sb = suave(1.62, 2.3, t); px.g.rotation.set(mix(0, -.3, no) * (1 - sb), px.rumo, -.4 * sb + Math.sin(this.T * 13) * .09 * sb, 'YXZ'); { const dentro = no * (1 - lado); if (dentro > 0) { acomoda(ps, px, e, dentro, .1 + Math.sin(this.T * 11) * .06 * sb); px.curva *= .45; } } px.pose(dt, 1); px.g.position.copy(px.p);
    if (passa(.3)) this.som('vara'); if (passa(1)) { m.anel(ps.boca.x, ps.boca.z, 1); m.respingo(ps.boca.x, .04, ps.boca.z, 12, 1.4); this.som('puxa'); } if (passa(1.62)) { m.anel(ps.boca.x, ps.boca.z, 2); m.respingo(ps.boca.x, .1, ps.boca.z, 46, 2.4 + Math.min(1, px.esc)); this.som('cai'); this.treme = .4; if (!this.demo) navigator.vibrate?.([50, 40, 90]); this.fala('No passaguá!', 'bom', 1.4); }
    if (t > 1.65 && t < 3 && Math.random() < dt * 22) m.respingo(ps.boca.x + (Math.random() - .5) * .3, ps.boca.y - .16, ps.boca.z + (Math.random() - .5) * .3, 1, .3);
    const b = px.boca(.02); l.L = ps.ponta.distanceTo(b) * 1.02; l.tensa(ps.ponta, b, mix(.7, .3, rd.sobe), this.T); if (t > 3.5) this.mostraPeixe(px);
  },
  /* o peixe solto nada para longe, some no fundo e dá lugar a outro */
  vaiEmbora(px) { const P = this.pescador.p, a = Math.atan2(px.p.x - P.x, px.p.z - P.z); this.foto = null; px.g.scale.setScalar(px.esc); px.est = 'foge'; px.t = 2.4; px.recusa = 99; px.sai = true; px.vel = Math.max(px.vel, 2); px.gv = 0; px.alvo.set(px.p.x + Math.sin(a) * 16, 0, px.p.z + Math.cos(a) * 16); },
  renova(px) { const c = px.car; px.remove(); this.peixes = this.peixes.filter(p => p !== px); const n = new Peixe(this.mundo, px.id, this, px.faixa); this.peixes.push(n); c.entra(n); if (c.px.length === 1) c.poe(false); },

  /* ---------- soltura ---------- */
  soltaPeixe() { if (this.est !== 'foto') return; $('#foto').hidden = true; if (!this.foto) { $('#hud').classList.remove('foto'); this.camY = Math.atan2(this.dir.x, this.dir.z); return this.recolhe(); } this.iniciaSolta(); },
  iniciaSolta(id) {
    const px = this.foto, m = this.mundo, ps = this.pescador, P = ps.p, a0 = Math.atan2(this.dir.x, this.dir.z); let a = a0, b = -9; for (let i = 0; i < 24; i++) { const g = i / 24 * TAU, x = Math.sin(a0 + g), z = Math.cos(a0 + g); let f = 0; for (const q of [1.5, 3, 5]) f += Math.min(.7, -m.alt(P.x + x * q, P.z + z * q)); f -= Math.abs(volta(g)) * .22; if (f > b) { b = f; a = a0 + g; } }
    const pt = m.ponte?.em ? m.ponte : null, rn = pt?.rede(P, Math.sign(Math.sin(a0)) || 1); if (pt) { P.copy(pt.posto(rn)); a = rn.s * Math.PI / 2; }
    const d = this.dir.set(Math.sin(a), 0, Math.cos(a)); if (!this.barco?.dentro && !pt && !m.foz?.naPedra(P)) { for (let i = 0; i < 22 && m.alt(P.x, P.z) > -.36; i++) { P.x += d.x * .1; P.z += d.z * .1; } P.y = m.alt(P.x, P.z); } ps.yaw = a; ps.vel = 0; ps.rede.agua = Math.max(0, -P.y);
    const J = this, S = this.cena = {
      px, t: 0, t0: 0, b: 0, alvoB: 0, preso: true, ar: false, nada: false, off: V3(), local: null, giroZ: 0, incl: 0, olhar: 0, agito: .4, velA: .8, rumoA: null, prof: -.45, giroR: 3, rolo: 0, kE: 1, noPuca: 0, agacha: null, mD: V3(-.23, 1.16, .4), mE: V3(.23, 1.16, .4), D: V3(-.23, 1.16, .4), E: V3(.23, 1.16, .4), maosJa: false, cam: 'frente', amigos: [], extra: [], zoom: 1, olhaY: 0, ui: -1, e: Math.min(px.esc, 1.15), v: V3(),
      passa: k => S.t0 < k && S.t >= k, passaU(i) { if (i === this.ui) return false; this.ui = i; return true; }, frente: (q, l = 0) => V3(P.x + d.x * q + d.z * l, 0, P.z + d.z * q - d.x * l),
      treme(k) { S.off.x += Math.sin(S.t * 31) * k; S.off.y += Math.sin(S.t * 43 + 1) * k; }, bracos(x, y, z) { S.mD.set(-x, y, z); S.mE.set(x, y, z); S.maosJa = true; },
      solta() { S.preso = false; S.nada = true; S.noPuca = 0; S.rumoIni = px.rumo; J.mundo.anel(px.p.x, px.p.z, 1.1); J.som('pousa'); },
      lanca(fr, cima, lat = 0, daAgua) { const k = daAgua ? px.rumo : ps.yaw; S.v.set(Math.sin(k) * fr + Math.cos(k) * lat, cima, Math.cos(k) * fr - Math.sin(k) * lat); if (daAgua) { px.p.y = .02; J.mundo.respingo(px.p.x, .1, px.p.z, 40, 3); J.mundo.anel(px.p.x, px.p.z, 1.8); } S.preso = S.nada = false; S.ar = true; J.som('salta'); if (!J.demo) navigator.vibrate?.(30); },
      coracao() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#ff4a5e'; x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(-8, 28, 10, 2, 32, 18); x.bezierCurveTo(54, 2, 72, 28, 32, 56); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.position.copy(px.p).add(V3(0, .3, 0)); s.scale.setScalar(.01); s.renderOrder = 8; J.mundo.cena.add(s); S.extra.push({ o: s, t: 0 }); },
    };
    S.rn = rn; S.id = id || this.escolheCena(S); const c = CENAS[S.id]; S.fim = c.fim; this.estado('solta'); this.corta = true; this.treme = 0; ps.maos.D.copy(S.D); ps.maos.E.copy(S.E); c.ini?.(S, this);
  },
  escolheCena(S) { // sempre a menos vista entre as que cabem agora
    const v = this.salvo.cenas = this.salvo.cenas || {}, l = Object.keys(CENAS).filter(k => !(this.barco?.dentro && /rodeia|tombo/.test(k)) && (!this.mundo.ponte?.em || DA_PONTE.test(k))).filter(k => !CENAS[k].pode || CENAS[k].pode(S, this)), n = Math.min(...l.map(k => v[k] || 0)), c = l.filter(k => (v[k] || 0) === n), k = Object.keys(v).length || this.mundo.ponte?.em ? c[Math.floor(Math.random() * c.length)] : 'mao'; v[k] = (v[k] || 0) + 1; this.salva(); return k;
  },
  soltaCena(dt) {
    const S = this.cena, px = S.px, ps = this.pescador, m = this.mundo, l = this.linha, rd = ps.rede, y = ps.yaw; S.t0 = S.t; S.t += dt; const t = S.t; rd.agua = Math.max(0, -ps.p.y); if (S.id !== 'puca') rd.a = rd.b = 0; S.off.set(0, 0, 0); S.incl = S.olhar = S.giroZ = 0; S.maosJa = S.cutuca = false; CENAS[S.id].passo(S, this, dt); if (S.passa(.45)) this.som('puxa');
    S.b = mix(S.b, S.alvoB, 1 - Math.exp(-dt * 4.5)); ps.agacha = S.agacha ?? S.b * lim((.9 - rd.agua) / .27, 0, 2); ps.inclina = S.b * mix(.5, .2, suave(.5, 1, rd.agua)) + S.incl; ps.olhar = S.olhar; ps.foto = 0; ps.tetaAlvo = 1.9; ps.ladoAlvo = -.7; ps.flexAlvo.set(0, 0, 0);
    const H = PEITO.clone().lerp(V3(0, Math.max(rd.agua - .03, .14), .68), S.b).add(S.off); if (S.preso) { S.mD.set(-ps.vao * .92 + H.x, H.y - .04, H.z - .03); S.mE.set(ps.vao * .92 + H.x, H.y - .04, H.z - .03); } else if (!S.maosJa) { S.mD.set(-.31, H.y - .02, H.z - .1); S.mE.set(.31, H.y - .02, H.z - .1); } if (S.cutuca) { const q = ps.g.worldToLocal(px.p.clone()); S.mE.copy(q).add(V3(.05, .06 + .05 * Math.sin(t * 16), -.05)); }
    const k = S.preso && !S.off.lengthSq() || t < .1 ? 1 : 1 - Math.exp(-dt * 16), mo = ps.maos; mo.D.lerp(S.mD, k); mo.E.lerp(S.mE, k); mo.kD = 1; mo.kE = S.kE; ps.atualiza(dt, this.cam);
    if (S.preso || S.local) { // nas mãos (ou no ar, entre elas)
      const a = ps.br[0].q, b = ps.br[1].q, c = S.local ? S.local.clone() : (S.kE < .5 ? a.clone().add(V3(ps.vao * .92, 0, 0)) : a.clone().add(b).multiplyScalar(.5)).add(V3(0, .04, .03)); c.applyMatrix4(ps.g.matrixWorld); if (S.noPuca) c.lerp(S.boca || ps.boca, S.noPuca); px.p.copy(c); px.rumo = y - Math.PI / 2; px.vel = S.agito; px.curva = Math.sin(t * 13) * .22 * Math.min(1.6, S.agito); px.g.scale.setScalar(S.e); px.g.rotation.set(0, px.rumo, S.giroZ + .05 * Math.sin(t * 2) + (S.agito > 1 ? Math.sin(t * 27) * .16 : 0), 'YXZ'); if (S.id === 'puca' && S.noPuca > 0) acomoda(ps, px, S.e, S.noPuca, .1 + .05 * Math.sin(t * 9)); px.pose(dt, .5 + S.agito * .5); px.g.position.copy(px.p);
    } else {
      S.e = mix(S.e, px.esc, Math.min(1, dt * 1.6)); px.g.scale.setScalar(S.e);
      if (S.ar) { S.v.y -= 9.4 * dt; px.p.addScaledVector(S.v, dt); px.rumo = this.gira(px.rumo, Math.atan2(S.v.x, S.v.z), dt * 5); px.vel = 2.2; px.curva = Math.sin(t * 15) * .4; px.g.rotation.set(-S.v.y * .24, px.rumo, Math.sin(t * 9) * .8, 'YXZ'); px.pose(dt, 1.3); px.g.position.copy(px.p); if (px.p.y < Math.max(0, m.alt(px.p.x, px.p.z)) && S.v.y < 0) { S.ar = false; S.nada = true; this.caiNaAgua(px); } }
      else if (S.nada) this.nadaLivre(px, dt, S.rumoA ?? y - .45, S.velA, S.prof, S.giroR, S.rolo);
    }
    if (t < .45) { const h = px.boca(.02); l.L = 3; l.tensa(ps.ponta, h, .4, this.T); } else { l.L = 2.3; l.solta(ps.ponta, dt, this.vento, null); }
    for (const x of S.extra) { x.t += dt; x.o.position.y += dt * .35; x.o.scale.setScalar(.2 * suave(0, .25, x.t)); x.o.material.opacity = 1 - suave(1, 1.7, x.t); } if (t > S.fim) this.fimSolta();
  },
  limpaCena() { const S = this.cena; if (!S) return; S.amigos.forEach(a => a.remove()); S.extra.forEach(x => { this.mundo.cena.remove(x.o); x.o.material.map.dispose(); x.o.material.dispose(); }); this.cena = null; },
  fimSolta() {
    const S = this.cena, px = S.px; if (!S.nada) { const q = S.frente(1.8); px.p.set(q.x, -.3, q.z); this.caiNaAgua(px, .8); } this.limpaCena(); this.vaiEmbora(px); $('#hud').classList.remove('foto'); this.camY = Math.atan2(this.dir.x, this.dir.z); this.recolhe();
  },
  pulaCena() { if (this.est === 'solta' && this.cena.t > .8) this.fimSolta(); },
  cameraSolta(pos, olha, retrato) {
    if (this.mundo.ponte?.em) { const S = this.cena, r = this.cameraPonte(pos, olha, retrato, S.id === 'corda' ? 1 - suave(1, 2, S.t) * suave(5.4, 4.6, S.t) : 1 - .8 * suave(1.2, 2, S.t)); S.kc = mix(S.kc || 0, S.preso || S.local || S.id === 'corda' && S.t > 4.3 ? 0 : .3, .04); olha.lerp(V3(S.px.p.x, Math.max(0, S.px.p.y), S.px.p.z), S.kc); return r[0]; }
    const S = this.cena, P = this.pescador.p, d = this.dir, r = V3(d.z, 0, -d.x), h = P.y * .45, z = (retrato ? 1.25 : 1) * S.zoom; if (S.cam === 'longe') { pos.copy(P).addScaledVector(d, -2.6 * z).addScaledVector(r, 1.9); pos.y = h + 2.1; olha.copy(P).addScaledVector(d, 3.4); olha.y = .8; } else { pos.copy(P).addScaledVector(d, 2.1 * z).addScaledVector(r, 1.75 * z); pos.y = h + 1.4; olha.copy(P).addScaledVector(d, .6); olha.y = S.olhaY + P.y + mix(1.03, .8, S.b) + .2 * S.b * Math.max(0, -P.y); }
    S.kc = mix(S.kc || 0, S.preso || S.local ? 0 : S.cam === 'longe' ? .75 : .2, .04); olha.lerp(V3(S.px.p.x, Math.max(0, S.px.p.y), S.px.p.z), S.kc); return retrato ? 60 : S.cam === 'longe' ? 44 : 47;
  },
};

/* roll cast de cima da ponte: a linha encosta na água depois do guarda-corpo, e não debaixo das tábuas */
const dloopSolo = Linha.prototype.dloop;
Linha.prototype.dloop = function (ponta, u, k, pe, dt) { const f = this.m.ponte?.em ? 1.7 : 0; return f + dloopSolo.call(this, ponta, u, k, f ? pe.clone().addScaledVector(u, f) : pe, dt); };
