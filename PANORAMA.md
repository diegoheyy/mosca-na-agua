# Panorama do jogo

Retrato do que existe hoje em Mosca n'Água, para não precisar reler o código a cada conversa.
**Atualizado em:** 31/12/2026, versão `v=18`.

Regra: toda mudança no jogo atualiza a seção correspondente aqui, no mesmo commit, e ganha uma linha no
[histórico](#histórico). Se o texto daqui divergir do código, vale o código, e o texto deve ser corrigido.

## Resumo

- Jogo 3D de pesca com mosca (fly fishing), em português, no navegador. Computador e celular deitado.
- Three.js puro, sem etapa de build. Quase tudo é gerado por código: cenário, peixes, pessoas, sons e música.
- Passaguá, punho da vara, carretilha, passadores e caiaque são modelos feitos no Sculta, já convertidos em `js/modelos.js`.
- Publicado em https://diegoheyy.github.io/mosca-na-agua/ (GitHub Pages, branch `main`).
- 13 lugares, 11 personagens, 34 peixes, 24 iscas (3 tamanhos, 3 cores), 4 varas, 39 desafios.
- Tom: brasileiro, caloroso, bem-humorado. Pesque e solte: todo peixe volta para a água.

## O que não existe

- História, capítulos, missões encadeadas, diálogo.
- Progressão: tudo nasce liberado. Não há nível, dinheiro, loja nem desbloqueio.
- Diferença de jogo entre personagens. É só visual; a Princesa apenas não entra no fundo.
- Os outros personagens dentro do cenário: só aparece o escolhido.
- Noite, mudança de clima ou de estação: cada lugar tem hora e clima fixos.
- Conta, salvamento na nuvem, ranking, jogo entre pessoas.

## Ciclo da pescaria

1. Andar, entrar no raso ou remar. Os peixes ficam à vista, em cardume; passo rápido espanta.
2. Escolher vara, isca, tamanho e cor. Nos pesqueiros, jogar ração (ceva).
3. Arremessar pelo relógio da vara (10h e 2h). Com árvore atrás, roll cast. Na hora certa a dupla tração é automática.
4. Trabalhar a isca, deixar derivar ou corrigir a linha contra o vento.
5. Fisgar: de vara ou de linha, conforme a espécie.
6. Brigar: anel verde recolhe, vermelho solta. O peixe corre, salta, toma fôlego e dispara de novo.
7. Passaguá: pode errar, e o peixe pode pular fora (a captura vale, sem foto). A rede bege cede com o peso; o corpo
   afunda nela e a cauda do peixe comprido sai por cima do aro.
8. Foto com espécie, peso, comprimento e recorde. Depois, uma das 14 cenas de soltura.

Perdas possíveis: líder arrebentado, linha frouxa, anzol cuspido no salto, fisgada atrasada.

Cenas de soltura (`js/cenas.js`): `mao`, `salto`, `malabar`, `beijo`, `rabada`, `puca`, `rodeia`, `grupo`,
`despedida`, `aceno`, `tombo`, `chapeu`, `dorme` e `corda` (só na ponte). O jogo escolhe a menos vista entre as que cabem.

## Personagens (`js/gente.js`)

| Id | Nome | Frase |
|---|---|---|
| ela | Lia | Guia de pesca |
| ele | Caio | Caçador de dourado |
| tonico | Seu Tonico | 50 anos de rio |
| celeste | Dona Celeste | Rainha do pesqueiro |
| kenji | Kenji | Fã do mar |
| nina | Nina | Aprendiz sem medo |
| carlinhos | Carlinhos | Calma de mestre |
| princesa | Princesa | Princesa Pescadora (criança de 5 anos) |
| chefe | O Chefe | Manda na pescaria |
| xalasca | Xalasca | O churrasqueiro (único sem chapéu) |
| claudete | Claudete | Robô que aprendeu a pescar |

O retrato de cada um fica em `img/gente-<id>.webp`.

## Lugares (`js/dados.js`, `LUGARES`)

| Id | Nome | Região | Momento | Tipo | Extras |
|---|---|---|---|---|---|
| rancho | Rancho | São José dos Pinhais, PR | Sábado de sol | rancho | ceva, caiaque, 4 águas |
| pesqueiro | Pesqueiro da Figueira | Interior de São Paulo | Manhã de domingo | lago | ceva |
| pinheiral | Pesqueiro Pinheiral | Campos Gerais, PR | Manhã fria de geada | lago | ceva |
| terraroxa | Pesqueiro Terra Roxa | Norte do Paraná | Fim de tarde | lago | ceva |
| iguacu | Pesqueiro Lago Azul | Oeste do Paraná | Meio-dia de verão | lago | ceva, caiaque |
| serra | Lago das Araucárias | Serra Catarinense | Amanhecer com neblina | lago | |
| patagonia | Lago Espelho | Patagônia andina | Tarde de outono | lago | caiaque |
| amazonia | Lago do Paliteiro | Amazônia | Pôr do sol | lago | caiaque |
| pantanal | Baía dos Ipês | Pantanal | Manhã de seca | lago | caiaque, 7 capivaras |
| bananeiras | Rio das Bananeiras | Vale do Ribeira | Manhã depois da chuva | rio | ponte, caiaque, 3 capivaras |
| saochico | Barra de São Chico | São Francisco do Sul, SC | Nascer do sol na foz | foz | caiaque, 7 pessoas, 1 cachorro |
| nordeste | Praia dos Coqueiros | Litoral do Nordeste | Maré baixa, sol alto | praia | caiaque |
| costao | Costão do Sul | Litoral de Santa Catarina | Nascer do sol | praia | |

O cartaz de cada um fica em `img/<id>.jpg`. Peixes e desafios de cada lugar estão no próprio `LUGARES`.

**Rancho:** Lago do Rancho, Tanque das tilápias, Laguinho do bass (filhotes) e Tanque das carpas (estátua branca no
meio). Tem galpão da costela, restaurante, celeiro, galinheiro, chiqueiro, estrebaria, parquinho, deck, 46 animais e 15
pessoas. Os bichos reagem sozinhos: seguem, cheiram ou fogem. As pessoas olham e acenam.

**Fim de cada mapa** (`js/borda.js`): sempre algo que se vê (mata, porteira, corredeira, costão, recife, rua sem saída).

## Peixes (`js/dados.js`, `PEIXES`)

34 espécies: lambari, truta-arco-íris, truta-marrom, truta-de-ribeiro, salmão encerrado, perca-crioula, black bass,
traíra, tucunaré-açu, tucunaré-borboleta, aruanã, cachorra, pirarucu, dourado, douradão, piraputanga, pacu, tambacu,
piranha-vermelha, pintado, tilápia, carpa, carpa-capim, bagre-americano, ubarana, camurupim, sernambiguara,
robalo-flecha, robalo-peva, anchova, xaréu, olhete, barracuda e peixe-galo.

Cada uma tem peso mínimo e máximo, força, chance de salto, tipo de fisgada, iscas de que gosta (`come`), nota curta e
aparência própria. Altura na água e comportamento: `NIVEL` e `JUNTOS`, em `js/peixes.js`.

## O que fica salvo

`localStorage`, chave `mosca-na-agua`, objeto `salvo` (`js/jogo.js`): `album` (por espécie: quantidade, recorde, isca,
lugar), `feitos` (desafios por lugar), `total` de peixes, `longe` (arremesso recorde), `cenas` (solturas vistas),
`eq` e `caixa` (equipamento por lugar), `traje` (personagem), `ultimo` (lugar), e os ajustes de som, música, zoom, teclas
e tela. O progresso é do jogador, não do personagem.

**Desafio:** par `[texto, função]`. A função recebe a captura: `esp`, `kg`, `cm`, `mosca`, `lugar`, `vara`, `tam`,
`caiaque`, `ponte`. É o gancho pronto para missões.

## Som

Tudo gerado na hora. Trilha em `js/trilha.js`, com rock na margem e metal na briga, em oito climas (menu, margem,
arremesso, peixe seguindo, briga, auge, passaguá, captura). Ambientes: campo, mata, rio e mar.

## Mapa do código

| Arquivo | O que faz |
|---|---|
| `index.html`, `estilo.css` | Telas, menus e textos de ajuda |
| `js/dados.js` | Conteúdo: iscas, varas, peixes, lugares e desafios |
| `js/jogo.js` | Classe `Jogo`: controles, arremesso, fisgada, briga, câmera, telas, salvamento |
| `js/mundo.js`, `js/luz.js` | Cenário, água, céu, vegetação, texturas e pintura final |
| `js/borda.js`, `js/ponte.js`, `js/foz.js`, `js/rancho.js` | Fim dos mapas e os cenários especiais |
| `js/bichos.js`, `js/figurantes.js` | Animais do Rancho e pessoas de fundo |
| `js/peixes.js` | Corpo, pintura, cardume e comportamento dos peixes |
| `js/gente.js`, `js/pescador.js`, `js/corpo.js` | Personagens, movimento, vara e linha |
| `js/saco.js` | Rede maleável do passaguá e encaixe do peixe nela |
| `js/modelos.js`, `modelos/` | Modelos do Sculta em base64 (gerado) e os roteiros que os geram |
| `js/equipo.js`, `js/ceva.js`, `js/caiaque.js` | Vara e iscas, ração, caiaque |
| `js/cenas.js`, `js/clipe.js`, `js/zoom.js` | Passaguá e solturas, câmera lenta, zoom na isca |
| `js/arte.js`, `js/som.js`, `js/trilha.js` | Desenho das iscas, sons, música |
| `js/teclas.js` | Painel de teclas no computador |

Estados do jogo (`this.est`): `andar`, `tras`, `frente`, `rolaP`, `rola`, `pousa`, `enrosco`, `agua`, `junta`,
`briga`, `rede`, `foto`, `solta`.

## Modelos do Sculta

Serve para objeto rígido visto de perto; peixe, gente e cenário continuam em código. Para mudar um modelo, ver
`modelos/LEIA.md`. A haste da vara não é modelo, porque verga. O passaguá de corda da ponte ainda é o antigo.

## Próximo passo

Transformar em jogo evolutivo, com história. O roteiro vai ser criado com especialistas. Nada decidido ainda.

## A fazer

- Clima com vento que influencia a isca: a rajada muda a derivada e a direção da isca, e o arremesso sofre o efeito do vento. Hoje o vento não existe no jogo; a correção contra o vento é só do jogador.

## Histórico

| Data | Mudança |
|---|---|
| 31/12/2026 | Passaguá com rede bege maleável e peixe acomodado dentro; vara, carretilha que gira e caiaque novos |
| 31/12/2026 | Primeira versão deste panorama; seção A fazer com clima e vento na isca |
| 27/12/2026 | Água, nado e isca mais naturais; up visual; painel de teclas; Xalasca; câmera sem cortes; saem as manobras |
| 26/12/2026 | Menu novo; duas fisgadas distintas |
| 24/12/2026 | Rancho com bichos e gente; São Chico; O Chefe, Claudete, Carlinhos e Princesa; peixes refeitos |
