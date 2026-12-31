// punho: y ao longo da vara, mão na origem. Carretilha: eixo em x, pé em -z. Passador: eixo da vara na origem (raio .0095)
import fs from 'fs';
const f=n=>+n.toFixed(5)+0,p=(x,y,z)=>`(${f(x)},${f(-z)},${f(y)})`,TAU=Math.PI*2,c=h=>`(${[1,3,5].map(i=>f(parseInt(h.slice(i,i+2),16)/255))})`,m=(n,h,a=40)=>` | mat("${n}", color=${c(h)}) | smooth(${a})`;
const rev=(P,s=16)=>`revolve([${P.map(([r,y])=>`(${r},${y})`).join(',')}],segs=${s})`, anel=(r,y0,y1,s=16)=>`cyl(${r},${f(y1-y0)},segs=${s},at=(0,0,${f((y0+y1)/2)}))`;
fs.writeFileSync('punho.sculta',`cortica = ${rev([[0,-.118],[.0145,-.118],[.017,-.1],[.0168,-.075],[.0152,-.035],[.0148,.005],[.0156,.05],[.0172,.095],[.0168,.125],[.0156,.15],[.0152,.166],[0,.166]],18)}${m('cortica','#d3a873',50)}
escura = [${anel(.0174,-.112,-.107,18)}, ${anel(.0176,.098,.103,18)}, ${anel(.0158,.158,.164,18)}]${m('escura','#6b4326')}
madeira = ${anel(.0118,-.226,-.118)}${m('madeira','#7a3f22',50)}
`);
fs.writeFileSync('punhometal.sculta',`porca = ${anel(.0155,-.134,-.122,20)} | cut([box(0.003,0.003,0.02,at=(0.0162*cos(a*0.62832),0.0162*sin(a*0.62832),-0.128)) for a in range(10)])${m('porca','#c4cace')}
capuz = [${anel(.0148,-.149,-.137,20)}, ${rev([[0,-.236],[.0125,-.236],[.0152,-.231],[.0152,-.214],[.0138,-.208],[0,-.208]],20)}]${m('capuz','#c4cace')}
bico = ${anel(.0163,.166,.1695,18)}${m('bico','#c4cace')}
`);
const furos=(n,R,r,x,fase=0)=>`[cyl(${r},0.02,segs=10,axis=x,at=(${x},${R}*cos(i*${f(TAU/n)}+${fase}),${R}*sin(i*${f(TAU/n)}+${fase}))) for i in range(${n})]`, disco=(r,h,x,s=32)=>`cyl(${r},${h},segs=${s},axis=x,at=(${x},0,0))`, tubo=(a,b,h,x)=>`pipe(${a},${b},${h},segs=32) | rot(0,90,0) | align(x,center,${x})`;
fs.writeFileSync('corpo.sculta',`fundo = ${disco(.046,.003,.0175)} | cut(${furos(8,.031,.0065,.0175)})${m('fundo','#28836b')}
gaiola = [${tubo(.0475,.0438,.006,.0165)}, ${tubo(.0475,.0438,.005,-.0165)}]${m('gaiola','#28836b')}
pilares = [cyl(0.0024,0.033,segs=8,axis=x,at=(0,0.0457*cos(k),0.0457*sin(k))) for k in [0.7854,2.3562,3.927,5.4978]]${m('pilares','#d5dade',60)}
pe = [box(0.012,0.0045,0.066,at=${p(0,0,-.0505)}) | bevel(vertical,0.0015), box(0.012,0.008,0.024,at=${p(0,0,-.0465)})]${m('pe','#d5dade')}
freio = ${disco(.0145,.007,.0222,24)} | cut([cyl(0.0022,0.02,segs=8,axis=x,at=(0.0222,0.0152*cos(i*0.62832),0.0152*sin(i*0.62832))) for i in range(10)])${m('freio','#d5dade')}
`);
fs.writeFileSync('carretel.sculta',`frente = ${disco(.0428,.0026,-.0148)} | cut(${furos(12,.0355,.0042,-.0148)}) | cut(${furos(6,.021,.0062,-.0148,.26)})${m('frente','#35a184')}
tras = ${tubo(.0428,.0365,.002,.0135)}${m('tras','#35a184')}
cubo = [${disco(.011,.004,-.0178,20)}, ${disco(.018,.028,0,20)}]${m('cubo','#d5dade')}
manivela = [cyl(0.0032,0.004,segs=10,axis=x,at=(-0.0178,0,0.0355)), revolve([(0,0),(0.0042,0),(0.0036,0.005),(0.005,0.014),(0.0042,0.018),(0,0.0185)],segs=12) | rot(0,-90,0) | move(-0.0185,0,0.0355)]${m('manivela','#23282b',50)}
peso = cyl(0.0052,0.004,segs=12,axis=x,at=(-0.0178,0,-0.0355))${m('peso','#d5dade')}
`);
const ond=[[0,-.0125],...[...Array(11)].map((_,i)=>[f(.0372+(i%2?.0009:0)),f(-.0125+i*.0025)]),[0,.0125]];
fs.writeFileSync('fio.sculta',`fio = ${rev(ond,28)} | rot(0,90,0)${m('fio',process.argv[2],30)}
`);
fs.writeFileSync('passador.sculta',`argola = torus(0.0082,0.0012,segs=16,rings=6) | move${p(0,0,.0215)}${m('argola','#dfe4e6',60)}
pernas = [tube([${p(0,.024,.0108)},${p(0,.013,.0112)},${p(0,0,.0136)},${p(0,-.013,.0112)},${p(0,-.024,.0108)}],r=0.001,segs=6)]${m('pernas','#dfe4e6',60)}
linha = [${anel(.0112,.011,.027,10)}, ${anel(.0112,-.027,-.011,10)}]${m('linha','#a83a2c',50)}
`);
