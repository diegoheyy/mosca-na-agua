// passaguá: medidas no sistema do jogo (origem na mão, aro em -y, saco para -z); p() passa para o Z-up do Sculta
import fs from 'fs';
const f=n=>+n.toFixed(4)+0,p=(x,y,z)=>`(${f(x)},${f(-z)},${f(y)})`,c=h=>`(${[1,3,5].map(i=>f(parseInt(h.slice(i,i+2),16)/255))})`,TAU=Math.PI*2;
const gota=(a,k=1)=>[.142*Math.sin(a)*(1-.2*Math.cos(a))*k,.191*Math.cos(a)*k]; // contorno do aro, centro em 0
const volta=(k,n=40,z=0)=>[...Array(n)].map((_,i)=>{const[x,y]=gota(i/n*TAU,k);return p(x,y-.36,z)}).join(',');
fs.writeFileSync('aro.sculta',`aro = sweep(rect2d(0.011,0.019) | fillet2d(0.004,segs=2), [${volta(1.03)}], closed=true, up=(0,1,0)) | mat("aro", color=${c('#c08447')}) | smooth(50)
filete = sweep(rect2d(0.006,0.0215), [${volta(.985)}], closed=true, up=(0,1,0)) | mat("filete", color=${c('#5f3820')}) | smooth(50)
garganta = extrude2d([(-0.052,-0.176),(-0.03,-0.158),(-0.013,-0.115),(0.013,-0.115),(0.03,-0.158),(0.052,-0.176),(0.02,-0.166),(-0.02,-0.166)],-0.0075,0.0075,plane="xz") | mat("garganta", color=${c('#5f3820')}) | smooth(30)
cabo = revolve([(0,-0.165),(0.0115,-0.165),(0.0125,-0.13),(0.0135,-0.09),(0.0165,-0.05),(0.0185,-0.01),(0.0185,0.015),(0.0155,0.035),(0.0185,0.048),(0.015,0.058),(0,0.06)],segs=14) | mat("cabo", color=${c('#b4743c')}) | smooth(50)
aneis = [cyl(0.0155,0.007,segs=14,at=(0,0,h)) for h in [-0.112,-0.088]] | mat("aneis", color=${c('#d8b25a')}) | smooth(40)
argola = torus(0.009,0.0022,segs=14,rings=6) | rot(90,0,0) | move(0,0,0.067) | mat("argola", color=${c('#c9ced2')}) | smooth(60)
`);
const perfil=[[1,0],[.985,.05],[.88,.12],[.66,.18],[.4,.21],[.2,.219]],pt=(a,t)=>{const q=t*(perfil.length-1),i=Math.min(perfil.length-2,Math.floor(q)),u=q-i,k=perfil[i][0]+(perfil[i+1][0]-perfil[i][0])*u,z=perfil[i][1]+(perfil[i+1][1]-perfil[i][1])*u,[x,y]=gota(a,k);return p(x,y,-z)};
const NF=+process.argv[2]||20,R=+process.argv[3]||.0024,fios=[];for(const s of[-1,1])for(let i=0;i<NF;i++)fios.push(`sweep(regpoly2d(3,${R}), [${[...Array(11)].map((_,j)=>pt((i+.5)/NF*TAU+s*j/10*1.15,j/10)).join(',')}])`);
const fundo=[...Array(4)].map((_,i)=>{const a=i/4*Math.PI,[x,y]=gota(a,.2),[u,v]=gota(a+Math.PI,.2);return`sweep(regpoly2d(3,${R}), [${p(x,y,-.219)},${p(0,0,-.223)},${p(u,v,-.219)}])`});
const cor=` | mat("fios", color=${c('#dcc79d')}) | smooth(130)`;
fs.writeFileSync('saco.sculta',[...fios,...fundo].map((x,i)=>`f${i} = ${x}${cor}`).join('\n')+`
beira = sweep(rect2d(0.005,0.005), [${[...Array(12)].map((_,i)=>{const[x,y]=gota(i/12*TAU,.2);return p(x,y,-.219)}).join(',')}], closed=true, up=(0,1,0))${cor}
`);
