/* Computador: painel com as teclas que servem agora. Uma linha por comando; a que importa neste instante fica acesa. */
const TECLAS = {
  /* [teclas, o que faz, acesa] */
  comandos() {
    const e = this.est, b = this.briga, bc = this.barco, mo = this.mosca, bat = this.batida, z = this.nota(this.t) === 1, ceva = this.ceva && !this.recarga ? [['G'], 'Jogar ração'] : null, seg = '<small>segure</small>';
    if (bat) return [bat.f.fisga === 'vara' ? [['Clique'], 'Fisgar: levante a vara!', 1] : [['Espaço'], 'Fisgar: puxe a linha!', 1]];
    if (e === 'andar') return [[['Clique'], `Arremessar ${seg}`, 1], [['R'], `Roll cast ${seg}`, !$('#arvore').hidden], bc?.dentro ? [['W', 'A', 'S', 'D'], 'Remar'] : [['W', 'A', 'S', 'D'], 'Andar'], !bc?.dentro && [['Shift'], `Correr ${seg}`], [['Mouse'], 'Mirar'], [['Botão direito'], 'Girar a câmera <small>arraste</small>'], ceva, bc && (bc.dentro ? bc.encosta : bc.perto) && [['B'], bc.dentro ? 'Sair do caiaque' : 'Entrar no caiaque', 1], [['V'], this.oculos ? 'Tirar os óculos' : 'Óculos: ver os peixes']];
    if (e === 'tras') return [[['Clique'], z ? 'Solte agora!' : 'Continue segurando', z]];
    if (e === 'frente') return [[['Clique'], z ? 'Segure agora: vai mais longe' : 'Espere para segurar de novo', z], [[], 'Não aperte nada: a isca pousa']];
    if (e === 'rolaP') return [[['R'], z ? 'Solte agora!' : 'Continue segurando', z]];
    if (e === 'agua') return [mo.acao === 'deriva' ? null : [['Espaço'], 'Trabalhar a isca <small>toque</small>', 1], [['Espaço'], `Recolher a linha ${seg}`], [['C'], 'Recolher tudo'], [['Clique'], `Arremessar de novo ${seg}`], [['R'], `Roll cast ${seg}`], mo.acao === 'deriva' && [['Q', 'E'], 'Corrigir a linha <small>esquerda, direita</small>', this.arr > .55 && !this.emenda], ceva];
    if (e === 'briga') { const v = b.sinal === 'vai'; return [[['Espaço'], v ? `Recolher ${seg}` : 'Solte: deixe o peixe correr', v], [b.dirTela > 0 ? ['D'] : ['A'], `Inclinar a vara para a ${b.dirTela > 0 ? 'direita' : 'esquerda'}`, b.modo === 'corre' && b.fr < .5 && b.contra <= 0], [['W'], 'Ceder linha'], [['S'], 'Levantar a vara']]; }
    if (e === 'solta') return [[['Clique'], 'Pular a cena']];
    return [];
  },
  teclas() {
    if (TOQUE) return; const el = $('#teclas'), on = this.salvo.teclas, l = this.demo || this.est === 'foto' ? [] : (on ? this.comandos().filter(Boolean) : []), pe = !this.demo && !/foto|solta|rede/.test(this.est) ? `<p><kbd>Esc</kbd>Pausa<kbd>H</kbd>${on ? 'Esconder' : 'Mostrar'} teclas</p>` : '';
    const h = (l.length ? `<ul>${l.map(([k, t, a]) => `<li${a ? ' class="ja"' : ''}><span>${k.map(x => `<kbd>${x}</kbd>`).join('')}</span><b>${t}</b></li>`).join('')}</ul>` : '') + pe; if (h !== this.tecH) { this.tecH = h; el.innerHTML = h; }
  },
};
