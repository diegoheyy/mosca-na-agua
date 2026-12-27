/* Fim do mapa: cada lugar acaba em alguma coisa que se vê e que faz sentido ali. Nada de parede invisível.
   Lago: mata fechada em volta. Rio: corredeira com pedras nas duas pontas. Praia: costão de pedra fecha a areia e, onde há
   caiaque, um recife com onda quebrando fecha a baía. Foz: barra de areia no mar, restinga na areia e rua sem saída. */
class Borda {
  constructor(L, S, o) { // o: { costa } na praia, { foz } na foz
    this.L = L; this.S = S; this.o = o; this.tipo = L.tipo; this.recife = L.tipo === 'praia' && !!L.caiaque; this.T = -99;
  }
  ond(x, z) { return (fbm(x * .035 + 40, z * .035, 2) - .5) * 9; }
  /* distância real até a água (a da praia é medida só em z, e a baía é bem curva) */
  dist(x, z) { const s = this.S(x, z); if (this.tipo !== 'praia') return s; const c = this.o.costa; return s / Math.hypot(1, c(x + .5) - c(x - .5)); }
  /* travessia: linha que corta a água de margem a margem. Positiva do lado de dentro */
  corta(x, z) {
    if (this.tipo === 'praia') return z + 112 + 3.5 * Math.sin(x * .09 + 1);
    if (this.tipo === 'rio') return 103 + 3 * Math.sin(z * .13 + (x > 0 ? 2 : 0)) - Math.abs(x);
    if (this.tipo === 'foz') return x < -58 ? 99 : z + 97 + 7 * Math.sin(x * .06);
    return 99;
  }
  /* quanto falta para o fim: positivo dentro, 0 onde o caminho acaba */
  fim(x, z) {
    const t = this.tipo, q = 137 - Math.max(Math.abs(x), Math.abs(z)); if (t === 'rancho') return Math.min(this.o.foz.limite(x, z), q); if (t === 'foz') return Math.min(this.corta(x, z), 113 - Math.abs(x) + this.ond(x, z) * .3, q);
    const d = this.dist(x, z), c = this.corta(x, z); if (t === 'praia' && !this.recife && d < -5) return Math.max(6, q); // costão: mar aberto, quem anda para na fundura
    return Math.min((this.L.fim || (t === 'praia' ? 32 : t === 'rio' ? 38 : 44)) + this.ond(x, z) - d, c, q);
  }
  rumo(x, z) { const e = 1.5, u = V3(this.fim(x + e, z) - this.fim(x - e, z), 0, this.fim(x, z + e) - this.fim(x, z - e)); return u.lengthSq() < 1e-6 ? u.set(-x, 0, -z).normalize() : u.normalize(); } // para dentro
  temBarra(x, z) { return this.recife || this.tipo === 'rio' || this.tipo === 'foz'; }
  /* relevo: raso na travessia, e a ponta de pedra sobe do lado da terra */
  relevo(x, z, h) {
    const c = this.corta(x, z); if (c > 12) return h;
    if (this.temBarra() && h < 0) { const crista = (this.tipo === 'foz' && x > 60 ? .3 : -.15) + (fbm(x * .3 + 7, z * .3, 2) - .5) * .22; /* no braço de trás da foz a areia fecha o canal */ if (h < crista) h = mix(h, crista, this.tipo === 'foz' ? suave(3, -2, c) * suave(-16, -9, c) : suave(1.5, -2.5, c) * suave(-10, -5.5, c)); }
    if (this.tipo === 'praia') { const d = this.dist(x, z); h += suave(2, -9, c) * suave(-3, 9, d) * (1.6 + fbm(x * .12, z * .12, 2) * 3.4); }
    return h;
  }
  espuma(x, z, s) { return this.recife && s < 0 ? Math.max(s, -Math.abs(this.corta(x, z) + 4) * .95 + .1) : s; } // o mar quebra no recife como quebra na praia

  monta(o) {
    const r = sorteio(311), L = this.L, t = this.tipo, claro = (a = .8, b = .35) => { const v = a + r() * b; return new THREE.Color(v * (1 + (r() - .5) * .12), v, v * (1 - r() * .1)); };
    const corDe = (k, p) => { const m = (L.mata || []).find(q => q[0] === k); return [].concat(m?.[6] || p); }, livre = (l, x, z, d) => !l.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < d * d), poe = (geos, l, sombra, f) => geos.forEach((g, k) => { const q = l.filter((_, i) => i % geos.length === k); if (q.length) o.inst(g, q.map(f), q.map(() => claro()), sombra, 60); });
    // mata fechada: brenha baixa na frente, árvores atrás
    const A = [], B = [], D = []; for (let x = -143; x <= 143; x += 1.9) for (let z = -143; z <= 143; z += 1.9) {
      const px = x + (r() - .5) * 1.7, pz = z + (r() - .5) * 1.7, f = this.fim(px, pz); const alem = t === 'rio' && this.corta(px, pz) < -7; if (f > -2.7 || f < (alem ? -48 : -11.5)) continue; const h = o.alt(px, pz); if (h < .3 || this.dist(px, pz) < 2.4 || t === 'foz' && Math.abs(this.o.foz.forada(px, pz)) < 6.6 && Math.abs(px) < 115 || t === 'rancho' && this.o.foz.caminho(px, pz) < 1.6 && Math.abs(px) < 134) continue;
      const areia = t === 'foz' && this.o.foz.areia(px, pz) > this.o.foz.margem(px, pz); if (areia) { if (f > -8 && livre(D, px, pz, 2.5)) D.push([px, pz, .5 + r() * .28]); continue; }
      if (f > -6) { if (livre(A, px, pz, 2.45)) A.push([px, pz, .86 + r() * .36]); } else if (f < -6.4 && livre(B, px, pz, f < -12 ? 6.4 : 3.9)) B.push([px, pz, .85 + r() * .5]);
    }
    const planta = ([x, z, e]) => M4(x, o.alt(x, z) - .12, z, 0, r() * TAU, 0, e, e * (.9 + r() * .25), e), foz = t === 'foz';
    poe(corDe('moita', foz ? ['#3f6234', '#4f6e3c'] : ['#4f7a38', '#6a8b40']).map(c => FLORA.brenha(r, c)), A, true, planta); poe(corDe('bosque', foz ? ['#3b5a32', '#4c6a38'] : ['#476f38', '#5c7f3c']).map(c => FLORA.bosque(r, c)), B, true, planta); poe([FLORA.brenha(r, '#6f8a4a')], D, false, planta);
    A.forEach(([x, z, e]) => o.tapa.push([x, z, 2.1 * e, 3.4 * e])); B.forEach(([x, z, e]) => o.tapa.push([x, z, 1.7 * e, 8]));
    // pedras: na travessia da água e na ponta que fecha a praia
    const P = [], G = []; if (t === 'rio' || t === 'praia') for (let x = -128; x <= 128; x += 1.15) for (let z = -128; z <= 60; z += 1.15) {
      const px = x + (r() - .5), pz = z + (r() - .5), c = this.corta(px, pz); if (c > .2 || c < -10) continue; const d = this.dist(px, pz);
      if (t === 'praia' && d > -15 && d < 27) { const e = (1.3 + r() * 1.9) * (d > 14 ? .75 : 1); if (c < -1.4 && r() < .5 && livre(G, px, pz, 1.7 * e)) G.push([px, pz, e, .3]); }
      else if (t === 'rio' && d < 2.5) { const e = .65 + r() * r() * 1.25; if (c < -.6 && r() < .6 && livre(G, px, pz, 1.5 * e + .35)) G.push([px, pz, e, .3]); }
      else if (this.recife && d <= -15 && c < -1.6 && c > -7.4 && r() < .62) { const e = .6 + r() * .85; if (livre(P, px, pz, 1.05 * e + .55)) P.push([px, pz, e, .1]); }
    }
    const pedra = ([x, z, e, k]) => M4(x, o.alt(x, z) - k * e, z, (r() - .5) * .2, r() * TAU, (r() - .5) * .2, e * (.9 + r() * .4), e * (.8 + r() * .35), e); poe([FLORA.matacao(r), FLORA.matacao(r)], G, true, pedra); poe([FLORA.recife(r), FLORA.recife(r), FLORA.recife(r)], P, false, pedra);
    G.forEach(([x, z, e]) => { o.obst.push([x, z, 1.25 * e]); if (e > 1.2) o.tapa.push([x, z, 1.2 * e, 1.25 * e]); }); P.forEach(([x, z, e]) => o.obst.push([x, z, .95 * e]));
    if (t === 'rio') { const T = []; for (const s of [-1, 1]) for (let i = 0; i < 400 && T.length < (s < 0 ? 3 : 6); i++) { const x = s * (102 + r() * 7), z = (r() - .5) * 240, d = this.S(x, z); if (d < -1 && d > -9 && livre(T, x, z, 5)) T.push([x, z, 1.1 + r() * .5]); } o.inst(FLORA.tronco(r), T.map(([x, z, e]) => M4(x, .02, z, 0, r() * TAU, (r() - .5) * .16, e)), T.map(() => claro()), true, 60); } // troncos que a cheia trouxe
    if (foz) this.ruaSemSaida(o, r);
  }
  ruaSemSaida(o, r) { // defensa listrada nas duas pontas da rua
    const f = this.o.foz, G = new Geo(), br = COR('#e9e7e1'), vm = COR('#b8392f'), aco = COR('#8b9094'); for (const s of [-1, 1]) {
      const x = s * 111.2, k = (f.rua(x + 1) - f.rua(x - 1)) / 2, n = Math.hypot(1, k), p = d => { const X = x - d * k / n, Z = f.rua(x) + d / n; return V3(X, o.alt(X, Z), Z); }; for (let i = 0; i < 13; i++) { const a = p(-6.4 + i), b = p(-5.4 + i); for (const y of [.5, .86]) G.add(...entre(a.clone().setY(a.y + y), b.clone().setY(b.y + y), .1, .1, 6), i % 2 ? vm : br); if (i % 2 === 0) { G.add(...entre(a.clone().setY(a.y - .2), a.clone().setY(a.y + 1), .07, .07, 6), aco); } o.obst.push([(a.x + b.x) / 2, (a.z + b.z) / 2, .55]); }
    } const m = new THREE.Mesh(o.g_(G.fim()), o.mV); m.castShadow = true; o.cena.add(m);
  }

  /* aviso curto quando alguém insiste em seguir adiante */
  avisa(j, remando) {
    if (j.demo || j.T - this.T < 7) return; this.T = j.T; const P = j.pescador.p, c = this.corta(P.x, P.z), t = this.tipo, areia = t === 'foz' && this.o.foz.areia(P.x, P.z) > this.o.foz.margem(P.x, P.z);
    j.fala(remando ? t === 'rio' ? 'Corredeira: só pedra daqui para a frente' : t === 'foz' ? P.x > 60 ? 'A areia fecha o canal aqui' : 'A barra está quebrando. Melhor ficar na foz' : 'O mar quebra no recife. Fique na baía' : t === 'praia' && c < 4 ? 'Costão de pedra: a praia acaba aqui' : t === 'rio' && c < 4 ? 'Pedra e mato fechado. O peixe está rio adentro' : areia ? 'Restinga fechada: a areia acaba aqui' : t === 'foz' ? 'Fim da rua' : t === 'rancho' && P.z > 118 ? 'Porteira fechada: o rancho é para dentro' : 'Mata fechada. O peixe está na água', '', 2.4);
  }
}
Object.assign(FLORA, {
  brenha(r, cor = '#4f7a38') { // mato alto e emaranhado, da cintura até acima da cabeça
    const G = new Geo(), c2 = COR(cor).lerp(COR('#c9cf6a'), .2), c3 = COR(cor).multiplyScalar(.7); [[-1.55, .95, .1, 1.55], [1.5, 1.05, -.25, 1.6], [0, .8, .75, 1.45], [.1, 2.15, -.15, 1.7]].forEach(([x, y, z, s], i) => tufo(G, x + (r() - .5) * .4, y, z + (r() - .5) * .4, s * (.95 + r() * .2), s * .92, s * .95, i === 1 ? c2 : i === 2 ? c3 : cor, i * 5 + r() * 9, { det: 1, sway: .4, am: .4 })); return G.fim();
  },
  recife(r) { const G = new Geo(), a = COR('#7d6f5c'), e = COR('#3f3a34'), v = COR('#6d7a48'); G.add(amassa(icoN(1, 1), .5, 1.2, r() * 60), M4(0, .12, 0, 0, r() * 6, 0, 1.3, .5, 1.05), (p, n) => a.clone().multiplyScalar(.7 + .45 * suave(-.4, 1, n.y)).lerp(v, suave(.7, 1, n.y) * .4).lerp(e, 1 - suave(.02, .3, p.y)), { chato: 1, folha: .1 }); return G.fim(); },
});
FLORA.brenha = comLonge(FLORA.brenha);
