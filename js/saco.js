/* Rede maleável do passaguá: o peixe dobra com o próprio peso e o saco cede até a barriga dele.
   Medidas no sistema do passaguá: y ao longo do aro (cabo em +y), z para cima, centro do aro na origem. */
const SACO = { c: .186, fundo: .22, folga: .009 }, perfilCache = {};
/* contorno do peixe com as nadadeiras: por fatia, [z, embaixo, em cima, meia largura do corpo] */
const perfilPeixe = id => { if (perfilCache[id]) return perfilCache[id]; const P = geoPeixe(id).attributes.position, M = molde(id), N = 40, a = []; let z0 = 9, z1 = -9; for (let i = 0; i < P.count; i++) { z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); } for (let i = 0; i <= N; i++) a.push([mix(z0, z1, i / N), 0, 0, 0]);
  for (let i = 0; i < P.count; i++) { const f = (P.getZ(i) - z0) / (z1 - z0) * N, y = P.getY(i); for (const k of [Math.floor(f), Math.ceil(f)]) { a[k][1] = Math.min(a[k][1], y); a[k][2] = Math.max(a[k][2], y); } } for (const q of a) q[3] = M.W(lim((.5 - q[0]) / CORPO, 0, 1)); return perfilCache[id] = a; };
/* como o peixe de comprimento l assenta num passaguá de escala e. Procura a dobra k e a inclinação f mais suaves que deixam o corpo
   no fundo do saco: a cabeça cabe dentro do aro e a cauda, se sobrar, passa por cima da ponta dele, nunca através. */
function assenta(id, l, e) {
  const c = SACO.c * e, P = perfilPeixe(id), beira = .02 * e + .012, alvo = SACO.fundo * 1.2 * e; let C = null;
  for (let k = .8; k <= 2.61; k += .15) for (let f = 0; f <= .92; f += .07) {
    const K = k / l, cf = Math.cos(f), sf = Math.sin(f), pts = P.map(([z, b, t, w]) => { const a = k * z, s = Math.sin(a), o = Math.cos(a), h = s / K - b * l * s, v = (1 - o) / K + b * l * o; return [h * cf + v * sf, v * cf - h * sf, w * l, (t - b) * l * .5]; });
    let h0 = 9, h1 = -9, baixo = 9; for (const p of pts) { h0 = Math.min(h0, p[0]); h1 = Math.max(h1, p[0]); baixo = Math.min(baixo, p[1]); } const sobra = c - .045 * e - .015, oy = h1 - h0 < 2 * sobra ? -(h0 + h1) / 2 : sobra - h1;
    let aro = 9; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j <= 6; j++) if (mix(pts[i][0], pts[i + 1][0], j / 6) + oy < -c + .02 * e) aro = Math.min(aro, mix(pts[i][1], pts[i + 1][1], j / 6)); // a parte que passa da ponta
    const D = Math.min(aro - beira, alvo + baixo - SACO.folga), fundo = D - baixo + SACO.folga, nota = Math.min(fundo / alvo, .85) - .07 * k - .32 * f * f - .1 * f; if (!C || nota > C.nota) C = { id, l, e, k, f, D, oy, h0: h0 + oy - .01, h1: h1 + oy + .01, fundo, nota, pts };
  }
  const n = 56, T = C.T = Array.from({ length: n + 1 }, () => [9, 0, 0]), { pts } = C; C.n = n;
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j <= 10; j++) { const q = [0, 1, 2, 3].map(m => mix(pts[i][m], pts[i + 1][m], j / 10)), t = T[Math.round((q[0] + C.oy - C.h0) / (C.h1 - C.h0) * n)]; if (t && q[1] < t[0]) { t[0] = q[1]; t[1] = q[2]; t[2] = q[3]; } }
  for (let i = 1; i <= n; i++) if (T[i][0] === 9) T[i] = T[i - 1]; for (let i = n - 1; i >= 0; i--) if (T[i][0] === 9) T[i] = T[i + 1]; return C;
}
/* chamado a cada quadro com o peixe no passaguá; q: quanto ele já está dentro (0 a 1) */
function acomoda(ps, px, l, q, balanco = 0) {
  const e = ps.rede.e, A = px.assento; if (!A || A.id !== px.id || Math.abs(A.l - l) > .01 || Math.abs(A.e - e) > .02) px.assento = assenta(px.id, l, e); const C = px.assento; ps.carga = { C, q };
  const Q = ps.pu.getWorldQuaternion(new THREE.Quaternion()), X = V3(-1, 0, 0).applyQuaternion(Q), Y = V3(0, 0, 1).applyQuaternion(Q), Z = V3(0, 1, 0).applyQuaternion(Q), alvo = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(C.f, 0, balanco)));
  px.g.quaternion.slerp(alvo, q); px.dv = mix(px.dv || 0, C.k, q); px.noSaco = true; ps.pu.updateWorldMatrix(true, false); px.p.lerp(V3(0, -.36 + C.oy / e, -C.D / e).applyMatrix4(ps.pu.matrixWorld), q);
}
function deformaSaco(ps, dt, s0) {
  const o = ps.saco, G = o.geometry.attributes.position, g0 = ps.saco0 ||= G.array.slice(), st = ps.sacoE ||= { w: 0, x: 0, y: 0, vx: 0, vy: 0, p: null, s: 0 }, g = ps.carga, e = ps.pu.scale.x; ps.carga = null; o.scale.z = 1;
  st.w = mix(st.w, g ? g.q : 0, Math.min(1, dt * (g ? 30 : 9))); if (g) st.C = g.C; const C = st.w > .01 && st.C; if (!C && ps.rede.a <= 0 && Math.abs(st.x) + Math.abs(st.y) < 1e-4 && st.s === s0) return;
  const w = ps.pu.getWorldPosition(V3()), Q = ps.pu.getWorldQuaternion(new THREE.Quaternion()).invert(), d = st.p ? w.clone().sub(st.p).clampLength(0, .06).applyQuaternion(Q) : V3(); st.p = w; const h = Math.min(dt, .033); st.vx += (-st.x * 70 - st.vx * 5) * h - d.x * 5; st.vy += (-st.y * 70 - st.vy * 5) * h - d.y * 5; st.x = lim(st.x + st.vx * h, -.05, .05); st.y = lim(st.y + st.vy * h, -.05, .05);
  const s = st.s = C ? mix(s0, C.fundo / e / SACO.fundo, st.w) : s0, a = G.array; for (let i = 0; i < a.length; i += 3) {
    const t = -g0[i + 2] / SACO.fundo, sol = Math.max(0, t) * (C ? 1 - .75 * st.w : 1); let x = g0[i] + st.x * sol, y = g0[i + 1] + st.y * sol, z = g0[i + 2] * s;
    if (C && y > 0 && t > .01) { const r = Math.hypot(x / .142, y / .191), n = 1 - Math.max(0, 1 - r) ** 2.1; y *= mix(1, n / r, st.w); } // o focinho empurra a malha do lado do cabo
    if (C) { const f = (y * e - C.h0) / (C.h1 - C.h0) * C.n, j = Math.floor(f); if (j >= 0 && j < C.n) { const u = f - j, A = C.T[j], B = C.T[j + 1], b = mix(A[0], B[0], u), W = mix(A[1], B[1], u) * 1.12 + .012, H = mix(A[2], B[2], u), r = Math.abs(x) * e / W, q = suave(2.5, 1.15, r) * suave(0, .07, t); if (q > 0) { const m = (b - C.D + H * (1 - Math.sqrt(Math.max(0, 1 - r * r))) * .8 - SACO.folga) / e; if (z > m) z = mix(z, m, st.w * q); } } }
    a[i] = x; a[i + 1] = y; a[i + 2] = z; }
  G.needsUpdate = true;
}
