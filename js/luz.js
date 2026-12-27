/* Luz e matéria: texturas de detalhe feitas uma vez só. Entra antes de mundo.js. */

/* ---------- texturas de detalhe: calculadas ao abrir o jogo e depois só lidas ---------- */
const DETALHE = {
  N: 256,
  /* ruído que emenda nas bordas: p células por lado */
  grade(p, s) { const r = sorteio(s), g = Float32Array.from({ length: p * p }, r); return (x, y) => { const a = x * p, b = y * p, i = Math.floor(a), j = Math.floor(b), f = a - i, h = b - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), I = i % p, K = (i + 1) % p, J = j % p * p, M = (j + 1) % p * p; return (g[J + I] * (1 - u) + g[J + K] * u) * (1 - v) + (g[M + I] * (1 - u) + g[M + K] * u) * v; }; },
  tex(d) { const N = this.N, t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; },
  /* tom: r mancha larga, g grão fino, b altura do chão, a altura da rocha. rel: relevo do chão (rg) e da rocha (ba) */
  get tom() { this.faz(); return this.tom_; }, get rel() { this.faz(); return this.rel_; },
  faz() {
    if (this.tom_) return; const N = this.N, a = this.grade(8, 3), b = this.grade(32, 4), c = this.grade(14, 5), d = this.grade(40, 6), e = this.grade(90, 7), f = this.grade(5, 8), T = new Uint8Array(N * N * 4), R = new Uint8Array(N * N * 4), hc = new Float32Array(N * N), hr = new Float32Array(N * N);
    const r = sorteio(9), Q = 6, pt = Array.from({ length: Q * Q }, () => [r(), r()]); // fendas da rocha: distância entre as duas células mais próximas
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N, k = j * N + i, A = a(x, y), B = b(x, y), D = d(x, y), G = e(x, y); hc[k] = c(x, y) * .42 + D * .33 + G * .25;
      const w = (A - .5) * .9, X = x * Q + w, Y = y * Q + (B - .5) * .3 - w, ci = Math.floor(X), cj = Math.floor(Y); let m = 9, n = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const p = pt[((cj + v) % Q + Q) % Q * Q + ((ci + u) % Q + Q) % Q], q = Math.hypot(ci + u + p[0] - X, cj + v + p[1] - Y); if (q < m) { n = m; m = q; } else if (q < n) n = q; }
      hr[k] = suave(0, .16, n - m) * .42 + f(x, y) * .22 + B * .2 + G * .16; T[k * 4] = A * 255; T[k * 4 + 1] = B * 255; T[k * 4 + 2] = hc[k] * 255; T[k * 4 + 3] = hr[k] * 255;
    }
    const g = (h, i, j) => h[((j + N) % N) * N + (i + N) % N], q = v => lim(128 + v * 420, 0, 255); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4; R[k] = q(g(hc, i - 1, j) - g(hc, i + 1, j)); R[k + 1] = q(g(hc, i, j - 1) - g(hc, i, j + 1)); R[k + 2] = q(g(hr, i - 1, j) - g(hr, i + 1, j)); R[k + 3] = q(g(hr, i, j - 1) - g(hr, i, j + 1)); }
    this.tom_ = this.tex(T); this.rel_ = this.tex(R);
  },
};

/* ---------- plantas ao longe ---------- */
/* A mesma planta com menos triângulos, para quando está distante e no reflexo. Os sorteios da primeira são repetidos na segunda, então a forma é a mesma. */
let SIMPLES = false;
const comLonge = f => (r, ...a) => {
  if (SIMPLES) return f(r, ...a); const t = [], g = f(() => { const v = r(); t.push(v); return v; }, ...a); let i = 0;
  SIMPLES = true; try { g.longe = f(() => t[i++ % t.length] ?? .5, ...a); } finally { SIMPLES = false; } copa(g); copa(g.longe); return g;
};

/* ---------- névoa: baixa sobre a água, mais clara para o lado do sol ---------- */
/* d: da câmera ao ponto; y: altura da câmera (negativa no reflexo). A mesma conta serve para chão, mato, montanha, água e céu. */
const GLSL_NEVOA = `
float nevoaF(float dens,vec3 d,float y){float h=max(0.,abs(y)+d.y*.5),k=dens*length(d)*(.64+.7*exp(-h*.2));return 1.-exp(-k*k);}
vec3 nevoaC(vec3 c,float m,vec3 sol){m=max(m,0.);float q=m*m;return c+(sol*1.3-c*.6)*(.3*q*q*q+.35*pow(m,48.));}`;
Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\nvarying vec3 vNev;\n#endif',
  fog_vertex: '#ifdef USE_FOG\nvNev=mvPosition.xyz*mat3(viewMatrix);\n#endif',
  fog_pars_fragment: `#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vNev;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear,fogFar;\n#endif\n${GLSL_NEVOA}\n#endif`,
  fog_fragment: `#ifdef USE_FOG
{vec3 nc_=fogColor;
#if defined(RE_Direct)&&NUM_DIR_LIGHTS>0
{vec3 ls=directionalLights[0].color;nc_=nevoaC(nc_,dot(normalize(-vViewPosition),directionalLights[0].direction),ls/max(.01,max(ls.r,max(ls.g,ls.b))));}
#endif
#ifdef FOG_EXP2
gl_FragColor.rgb=mix(gl_FragColor.rgb,nc_,nevoaF(fogDensity,vNev,cameraPosition.y));
#else
gl_FragColor.rgb=mix(gl_FragColor.rgb,nc_,smoothstep(fogNear,fogFar,length(vNev)));
#endif
}
#endif`,
});

/* ---------- contraluz: entra antes de <opaque_fragment>, com a luz do sol já descontada da sombra ---------- */
/* passa: quanto o sol atravessa (folha, capim, nadadeira). borda: fio de luz no contorno, mais forte de frente para o sol */
const contraluz = (passa, borda) => `
#if NUM_DIR_LIGHTS>0
{vec3 vv=normalize(vViewPosition),ls=directionalLights[0].direction;float ct=max(dot(-vv,ls),0.),fr=1.-saturate(abs(dot(vv,normal)));
outgoingLight+=diffuseColor.rgb*directLight.color*((${passa})*(ct*ct*ct*.32+.08*max(0.,-dot(normal,ls)))*vec3(1.,1.06,.6)+(${borda})*fr*fr*fr*(.1+.6*ct*ct));}
#endif
#include <opaque_fragment>`;
const GLSL_CAUSTICA = 'float caustica(sampler2D n,vec2 p,float t){vec2 q=p*.085;float a=texture2D(n,q+vec2(t*.012,t*.009)).z,b=texture2D(n,q*1.31+vec2(-t*.011,t*.013)+.4).z;return pow(max(0.,1.-abs(a-b)*5.),5.);}';
/* face mais virada para o ponto: escolhe em que plano ler a textura */
const GLSL_PLANO = 'vec2 plano(vec3 p,vec3 n){n=abs(n);return n.y>max(n.x,n.z)?p.xz:n.x>n.z?p.zy:p.xy;}';

/* copa: a luz passa a rodear a árvore inteira, e não cada bola de folha */
const copa = g => {
  const P = g.attributes.position, N = g.attributes.normal, F = g.attributes.folha, c = V3(), v = V3(), n = V3(), t = V3(); let k = 0; for (let i = 0; i < P.count; i++) if (F.getX(i) === 1) { c.add(v.fromBufferAttribute(P, i)); k++; } const A = new Float32Array(P.count * 3); if (k) c.multiplyScalar(1 / k);
  let ry = .1, rx = .1; if (k) for (let i = 0; i < P.count; i++) if (F.getX(i) === 1) { v.fromBufferAttribute(P, i).sub(c); ry = Math.max(ry, Math.abs(v.y)); rx = Math.max(rx, Math.hypot(v.x, v.z)); }
  for (let i = 0; i < P.count; i++) { n.fromBufferAttribute(N, i); if (F.getX(i) === 1) { v.fromBufferAttribute(P, i).sub(c); t.set(v.x / rx, v.y / ry + .15, v.z / rx).normalize(); n.lerp(t, .62).normalize(); } n.toArray(A, i * 3); }
  g.setAttribute('nc', new THREE.BufferAttribute(A, 3)); return g;
};

/* ---------- o que está debaixo da água mas é desenhado depois dela (isca, líder, peixe na linha) ---------- */
/* Refaz por cima da peça o que a água faria: a cor dela conforme a distância percorrida lá dentro, e o mesmo reflexo com as mesmas ondas. */
/* c: cor; s: onde o olhar cruza a superfície; V: do ponto para a câmera; pr: profundidade; teto: até quanto a água encobre */
const GLSL_SUBMERSO = `uniform sampler2D uSN,uSR;uniform mat4 uSM;uniform float uST,uSTem,uSP,uSco;uniform vec4 uSK;uniform vec3 uSra,uSfu,uSsc,uSce;
vec3 submerso(vec3 c,vec3 s,vec3 V,float pr,float teto){if(pr<=0.||cameraPosition.y<=0.)return c;vec2 p=s.xz-vec2(uST*uSco,0.);float t=uST;
vec3 a=texture2D(uSN,p*.045+vec2(t*.011,t*.017)).xyz,b=texture2D(uSN,p*.13-vec2(t*.02,-t*.012)).xyz,d=texture2D(uSN,p*.41+vec2(-t*.03,t*.035)).xyz;
vec2 n=((a.xy-.5)*1.1+(b.xy-.5)*.8+(d.xy-.5)*.5)*(.16+uSK.w*1.8);float nv=clamp(dot(normalize(vec3(n.x,1.,n.y)),V),0.,1.),fre=(.03+.97*pow(1.-nv,5.))*mix(1.,.22,uSP);
float lz=max(0.,1.-abs(a.z-b.z)*5.);lz*=lz;c*=1.+.7*lz*lz*exp(-pr);
vec3 ag=mix(uSra,uSfu,1.-exp(-pr*uSK.x*1.5))*(uSsc*.475+.5);c=mix(c,ag,min(teto,1.-exp(-pr/max(V.y,.24)*(.22+uSK.x*.34))));
vec4 r=uSM*vec4(s.x,0.,s.z,1.);vec3 R=mix(uSce,texture2D(uSR,clamp(r.xy/r.w+n*vec2(.1,.16),.002,.998)).rgb,uSTem);return mix(c,R,fre);}
`;
const uSubmerso = A => ({ uSN: A.uN, uSR: A.uR, uSM: A.uM, uST: A.uT, uSTem: A.uTem, uSP: A.pol, uSco: A.cor, uSK: A.k, uSra: A.rasa, uSfu: A.funda, uSsc: A.sc, uSce: A.ceuC });
