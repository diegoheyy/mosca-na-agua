// escreve o roteiro do caiaque. Medidas em metros, no sistema do jogo (x lado, y altura, z proa); gira no fim para o Z-up do Sculta
import fs from 'fs';
const f=n=>+n.toFixed(4), lin=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return f(c)}), c=h=>`(${lin(h).join(',')})`;
const L=3.9,W=.43, sheer=u=>.235+.15*u**4, keel=u=>-.10+.35*Math.abs(u)**5, w=u=>Math.max(.012,W*Math.max(0,1-Math.abs(u)**2.5)**.62);
const sec=u=>{const P=[],a=w(u),t=sheer(u),k=keel(u);for(let i=0;i<=14;i++){const q=i/14*Math.PI,C=Math.cos(q);P.push([-Math.sign(C)*Math.abs(C)**.8*a,t-(t-k)*Math.sin(q)**.75])}for(let i=1;i<8;i++){const s=1-i/4;P.push([s*a,t+.045*(1-s*s)*Math.min(1,a/.2)])}return P.map(p=>`(${f(p[0])},${f(p[1])})`).join(',')};
const N=26,secs=[];for(let i=0;i<=N;i++){const u=Math.sin((i/N*2-1)*Math.PI/2)*.992;secs.push(`(${f(u*L/2)},[${sec(u)}])`)}
const oval=(rx,z0,z1,e)=>{const P=[],n=28,m=(z0+z1)/2,r=(z1-z0)/2;for(let i=0;i<n;i++){const a=i/n*2*Math.PI,C=Math.cos(a),S=Math.sin(a);P.push(`(${f(Math.sign(C)*Math.abs(C)**e*rx)},${f(-m+Math.sign(S)*Math.abs(S)**e*r)})`)}return P.join(',')};
const p=(x,y,z)=>`(${f(x)},${f(-z)},${f(y)})`;
const rail=s=>{const P=[];for(let i=0;i<=16;i++){const u=-.86+i/16*1.72;P.push(p(s*(w(u)-.004),sheer(u)+.006,u*L/2))}return P.join(',')};
const S=`_casco = loft([${secs.join(',\n')}]) | rot(90,0,0)
_poco = loft([(0.15,[${oval(.27,-.60,1.12,.6)}]),(0.40,[${oval(.335,-.68,1.22,.6)}])])
_mala = loft([(0.17,[${oval(.235,-1.38,-.80,.5)}]),(0.45,[${oval(.27,-1.44,-.76,.5)}])])
casco = _casco | cut(_poco) | cut(_mala) | mat("casco", color=(1,1,1), roughness=0.45) | vcolor(ramp=[(-0.1,${c('#ffb12a')}),(0.03,${c('#ffa024')}),(0.13,${c('#f2701d')}),(0.4,${c('#ee6418')})], axis=z) | smooth(42)
piso = loft([(0.148,[${oval(.25,-.56,1.06,.6)}]),(0.158,[${oval(.245,-.55,1.05,.6)}])]) | mat("piso", color=${c('#2b3a3f')}) | smooth(30)
friso = [tube([${rail(-1)}], r=0.013, segs=6), tube([${rail(1)}], r=0.013, segs=6)] | mat("friso", color=${c('#20282b')}) | smooth(60)
tampa = cyl(0.13,0.035,segs=24,at=${p(0,.335,1.42)}) | bevel(top_rim,0.012) | mat("tampa", color=${c('#20282b')}) | smooth(40)
assento = box(0.42,0.38,0.05,at=${p(0,.212,-.2)}) | bevel(all,0.016,segs=2) | mat("assento", color=${c('#2c363a')}) | smooth(50)
encosto = box(0.42,0.05,0.36,at=(0,0,0.2)) | bevel(all,0.018,segs=2) | rot(-11,0,0) | move(0,0.41,0.225) | mat("encosto", color=${c('#2c363a')}) | smooth(50)
armacao = [tube([${p(-.225,.17,.0)},${p(-.225,.21,-.2)},${p(-.225,.23,-.41)},${p(-.225,.62,-.50)},${p(.225,.62,-.50)},${p(.225,.23,-.41)},${p(.225,.21,-.2)},${p(.225,.17,.0)}], r=0.012, segs=8)] | mat("armacao", color=${c('#c9d2d4')}) | smooth(60)
_c = box(0.36,0.34,0.24) | shell(0.014,open_top=true) | cut([box(0.24,0.5,0.028,at=(0,0,z)) for z in [-0.05,0.0,0.05]]) | cut([box(0.5,0.22,0.028,at=(0,0,z)) for z in [-0.05,0.0,0.05]])
caixa = _c | move(0,1.08,0.295) | mat("caixa", color=${c('#1f7f86')}) | flat()
varas = [pipe(0.026,0.019,0.26,segs=12) | rot(-20,0,0) | move(x,1.29,0.40) for x in [-0.12,0.12]] | mat("varas", color=${c('#e8ecea')}) | smooth(50)
alcas = [tube([${p(-.055,.355,1.70)},${p(-.045,.405,1.72)},${p(.045,.405,1.72)},${p(.055,.355,1.70)}], r=0.011, segs=7), tube([${p(-.055,.355,-1.70)},${p(-.045,.405,-1.72)},${p(.045,.405,-1.72)},${p(.055,.355,-1.70)}], r=0.011, segs=7)] | mat("alcas", color=${c('#20282b')}) | smooth(60)
pes = [box(0.045,0.13,0.10,at=(x,-0.72,0.205)) | bevel(all,0.01) for x in [-0.2,0.2]] | mat("pes", color=${c('#c9d2d4')}) | smooth(40)
`;
fs.writeFileSync('caiaque.sculta',S);
const pa=s=>`loft([${[[0,.018,.016],[.05,.035,.012],[.14,.078,.008],[.26,.092,.007],[.37,.082,.006],[.43,.052,.005],[.455,.012,.004]].map(([d,a,b])=>`(${d},[${[...Array(12)].map((_,i)=>{const q=i/12*2*Math.PI;return`(${f(Math.cos(q)*b+d*d*.12)},${f(Math.sin(q)*a)})`}).join(',')}])`).join(',')}]) | rot(0,90,0) | move(0.93,0,0)${s<0?' | rot(0,0,180)':''}`;
fs.writeFileSync('remo.sculta',`cabo = cyl(0.016,1.92,segs=10,axis=x) | mat("cabo", color=${c('#22292c')}) | smooth(60)
pas = [${pa(1)}, ${pa(-1)}] | mat("pas", color=${c('#ffd23a')}) | smooth(50)
aneis = [cyl(0.027,0.018,segs=12,axis=x,at=(k,0,0)) for k in [-0.72,0.72]] | mat("aneis", color=${c('#c9d2d4')}) | smooth(40)
`);
