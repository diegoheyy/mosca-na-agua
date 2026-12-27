/* Equipamento: vara, tamanho e cor da isca. Aqui se decide que porte de peixe se interessa e quanto a briga dura. */
const EQUIPO = {
  get maxL() { return Math.max(11, this.vara.lanca - Math.max(0, this.pesoIsca() - this.vara.peso) * 6); }, // isca pesada demais encurta o arremesso
  pesoIsca(m = this.mosca, t = this.eq.t) { return m.peso + (t - 1) * .5; },
  melhorVara(L) { // a menor vara que dá conta dos peixes comuns do lugar
    const k = Math.max(...Object.entries(L.peixes).filter(([e, n]) => n > 2 && !PEIXES[e].raro).map(([e]) => mix(...PEIXES[e].kg, .4))); const p = MOSCA(this.melhorMosca(L)).peso; return Math.max(0, VARAS.findIndex(v => v.kg >= k && v.peso >= p));
  },
  /* 0 a 1,3: multiplica o gosto do peixe pela isca */
  fator(px) {
    const { t, c } = this.eq, r = px.r, tam = t === 0 ? mix(1.1, .22, suave(.18, .6, r)) : t === 1 ? mix(.97, .72, suave(.55, 1, r)) : mix(.12, 1.25, suave(.08, .42, r)), cor = c === this.L.isca ? 1.15 : c === 0 ? 1 : .82, k = px.kg / this.vara.kg, grosso = k < .03 ? .6 : k < .09 ? .82 : 1; // líder grosso desconfia peixe miúdo
    return tam * cor * grosso;
  },
  /* por que este peixe não quer: usado na etiqueta e nos avisos */
  porque(px) { if ((px.f.come[this.mosca.id] || 0) < .3) return 'isca'; if (this.eq.t === 2 && px.r < .3) return 'grande'; if (this.eq.t === 0 && px.r > .35) return 'pequena'; return 'isca'; },
  relacao(px) { return px.kg * (.5 + .6 * px.f.forca) / this.vara.kg; }, // 1 = no limite da vara
  porte(px) { return px.filhote ? 'filhote' : px.r < .22 ? 'pequeno' : px.r < .5 ? 'médio' : px.r < .8 ? 'grande' : 'gigante'; },

  poeEquipo(muda) { // aplica vara, tamanho e cor
    Object.assign(this.eq, muda); this.vara = VARAS[this.eq.v]; this.pescador.poeVara(this.vara); if (this.mosca) this.poeMosca(this.mosca.id); if (muda && !this.demo) this.salva();
  },
  caixa() {
    const L = this.L, E = this.eq, aqui = this.daqui(), atrai = m => Object.keys(aqui).filter(e => (PEIXES[e].come[m.id] || 0) >= .6), seg = (id, tit, itens, at) => `<div class="seg" role="group" aria-label="${tit}"><h3>${tit}</h3><div>${itens.map(([a, b], i) => `<button data-${id}="${i}" aria-pressed="${i === at}"><b>${a}</b>${b ? `<small>${b}</small>` : ''}</button>`).join('')}</div></div>`;
    $('#equipo').innerHTML = seg('v', 'Vara', VARAS.map(v => [`${v.n}`, v.nome]), E.v) + seg('t', 'Tamanho da isca', TAMANHOS.map(t => [t]), E.t) + seg('c', 'Cor', CORES.map(t => [t]), E.c) + `<p id="resumo"></p>`;
    const V = VARAS[E.v], pesa = this.pesoIsca() > V.peso, alvo = ['os menores do cardume', 'peixes de todo porte', 'só os maiores'][E.t]; $('#resumo').innerHTML = `Vara ${V.n}, ${br(V.m)} m: tira rápido peixe de até <b>${br(V.kg, V.kg < 2 ? 1 : 0)} kg</b>. Maior que isso, a briga é longa. Isca ${TAMANHOS[E.t].toLowerCase()} chama <b>${alvo}</b>. ${AGUA_COR[L.isca]}.${pesa ? ' <b class="al">Esta isca é pesada para a vara: o arremesso encurta.</b>' : ''}`;
    $$('#equipo button').forEach(b => b.onclick = () => { const d = b.dataset, m = 'v' in d ? { v: +d.v } : 't' in d ? { t: +d.t } : { c: +d.c }; this.somx.toca('botao'); this.guardaLinha(); this.poeEquipo(m); const k = Object.keys(m)[0], y = $('#pCaixa').scrollTop; this.caixa(); $('#pCaixa').scrollTop = y; $(`#equipo [data-${k}="${m[k]}"]`).focus({ preventScroll: true }); });
    $('#moscas').dataset.t = E.t; $('#moscas').innerHTML = [...MOSCAS].sort((a, b) => atrai(b).length - atrai(a).length).map(m => { const bons = atrai(m).map(e => PEIXES[e].nome.replace(/ \(.*/, '')); return `<button data-m="${m.id}" aria-pressed="${m.id === this.mosca.id}"><span class="im"></span><b>${esc(m.nome)}</b><small>${esc(m.tipo)} ${esc(m.tam[E.t])}, ${{ deriva: 'à deriva', puxar: 'em puxadas', estalo: 'em estalos' }[m.acao]}, ${m.flutua ? 'boia' : m.af >= .6 ? 'afunda rápido' : m.af > .33 ? 'afunda' : 'afunda devagar'}</small><span class="t">${esc(m.txt)}</span><span class="b">${bons.length ? 'Aqui atrai: ' + esc(bons.join(', ')) : 'Pouco interesse neste lugar'}</span></button>`; }).join('');
    $$('#moscas button').forEach(b => { b.querySelector('.im').append(desenhaMosca(b.dataset.m, 360, 230, E.c)); b.onclick = () => { this.poeMosca(b.dataset.m); this.salva(); this.guardaLinha(); this.som('botao'); this.tela(null); this.fala(`${this.mosca.nome} ${this.mosca.tam[E.t]} na vara ${this.vara.n}`, 'ok'); }; }); if ($('#pCaixa').hidden) this.tela('pCaixa');
  },
  guardaLinha() { if (this.est !== 'andar' && this.est !== 'briga') this.recolhe(); },
};

/* Foco: um anel só, em cima do que importa agora. No roll cast ele fecha até a hora de soltar; na briga segue o peixe e mostra a tensão. */
const FOCO = {
  foco() {
    const el = $('#foco'), e = this.est, b = this.briga, F = this.foco_ ||= { x: 0, y: 0, on: false }; let p = null, tipo = '', k = '', t = '', v = 0;
    if (this.demo) { el.className = ''; F.on = false; return; }
    if (b) { const q = b.px.p; p = V3(q.x, Math.max(0, q.y) + .08, q.z); tipo = 'b'; v = lim(b.ten, 0, 1); k = b.sinal; t = b.modo === 'salto' ? 'Saltou: solte' : k === 'vai' ? 'Recolha' : b.arr ? 'Deixe correr' : 'Solte'; }
    else if (e === 'rolaP') { p = this.alvo.position.clone(); tipo = 'c'; const n = this.nota(this.t); v = lim(this.t / this.Tu, 0, 1); k = n === 1 ? 'vai' : this.t > this.Tu ? 'para' : ''; t = k ? 'Solte!' : 'Espere'; }
    if (!p) { if (F.on) { el.className = ''; F.on = false; } return; }
    p.project(this.cam); const s = p.z > 1 ? -1 : 1, W = innerWidth, H = innerHeight, x = lim((p.x * s + 1) * W / 2, 90, W - (TOQUE ? 210 : 330)), y = lim((1 - p.y * s) * H / 2, H * .24, H - 78), z = F.on && F.tipo === tipo ? .35 : 1; F.x = mix(F.x, x, z); F.y = mix(F.y, y, z); F.on = true; F.tipo = tipo;
    el.style.transform = `translate(${F.x.toFixed(1)}px,${F.y.toFixed(1)}px)`; el.style.setProperty('--v', v.toFixed(3)); const c = `on ${tipo} ${k}`; if (el.className !== c) el.className = c; const l = el.lastElementChild; if (l.textContent !== t) l.textContent = t;
  },
  /* câmera calma: sempre atrás do pescador, sem cortes. O peixe fica no centro e o pescador no canto */
  cameraCalma(pos, olha, retrato, dt) {
    const b = this.briga, P = this.pescador.p, q = b.px.p, n = Math.hypot(q.x - P.x, q.z - P.z); this.camY = this.gira(this.camY, Math.atan2(this.dir.x, this.dir.z), dt * 1.5); const u = V3(Math.sin(this.camY), 0, Math.cos(this.camY)), r = V3(-u.z, 0, u.x), Y = Math.max(P.y, -.7), D = this.folga(P, u, retrato ? 6.6 : 5.6);
    pos.copy(P).addScaledVector(u, -D).addScaledVector(r, retrato ? .7 : 1.75); pos.y = Y + 2.75; olha.copy(P).lerp(V3(q.x, 0, q.z), lim(4.5 / Math.max(1, n) + .32, .4, .8)); olha.y = Y * .4 + 1.1 + (b.modo === 'salto' ? .35 : 0); return [(retrato ? 64 : 53) - Math.min(9, n * .3) - lim((n - 32) * .14, 0, 13), 2.6]; // longe, no backing, a lente fecha aos poucos
  },
};
