# Modelos do Sculta

Roteiros dos objetos rígidos do jogo. O jogo não precisa desta pasta: ele usa só `js/modelos.js`, que é gerado aqui.

Para mudar um modelo (Node 18 ou mais novo, [Sculta](https://github.com/wrong-nebula/sculta) 0.6.0):

```bash
cd modelos
node gera-caiaque.mjs
node gera-passagua.mjs 20 .0025
node gera-vara.mjs "#dcff3c"
for m in caiaque remo aro saco punho punhometal corpo carretel fio passador; do npx -y sculta-3d@0.6.0 eval --scene --out $m.glb $m.sculta; done
node converte.mjs
```

Os `.sculta` e `.glb` são intermediários e ficam fora do git. Depois, aumente o `?v=` no `index.html`.
