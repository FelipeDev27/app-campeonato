# FutBrasil Várzea Pro

Aplicação de campeonato municipal construída com HTML, CSS e JavaScript nativo. A interface é um PWA instalável e oferece suporte offline para a estrutura e os dados cadastrados.

## Executar localmente

Service workers não funcionam abrindo `index.html` diretamente. Sirva a pasta por HTTP em `localhost` (ou publique em HTTPS). Por exemplo, com Python instalado:

```powershell
py -m http.server 8000
```

Abra `http://localhost:8000`. Não é necessário instalar dependências ou compilar.

## Estrutura

- `index.html`: estrutura semântica, navegação e políticas CSP iniciais.
- `css/styles.css`: layout responsivo, tema escuro no celular, acessibilidade e identidade visual.
- `js/app.js`: renderização segura com APIs DOM, navegação e links de contato.
- `js/data.js`: classificação geral calculada a partir dos grupos A e B (3 pontos por vitória, 1 por empate; jogos = vitórias + empates + derrotas), ordenada por pontos, vitórias, saldo e gols pró; resultados oficiais, craques, patrocinadores e indicadores.
- `assets/players/`: retratos locais dos craques, incluindo a foto do Rogério.
- `assets/highlights/`: vídeos de destaque dos jogadores; o lance do Rogério aparece ao passar o mouse ou tocar no cartão e é carregado pela rede, não pelo cache offline.
- `assets/teams/`: escudos dos times exibidos no menu lateral e nas tabelas.
- `assets/sponsors/`: logos SVG demonstrativos que aparecem no carrossel de patrocinadores.
- `manifest.webmanifest`: metadados para instalação como PWA.
- `sw.js`: cache do app shell e fallback offline.
- `assets/ball.svg`: ícone da aplicação.

## Como o código se organiza

Este projeto não usa classes. Ele usa **módulos, dados e funções**: as funções recebem dados, criam ou atualizam elementos HTML e podem chamar outras funções menores para reaproveitar tarefas.

```text
index.html
  ├─ carrega css/styles.css (aparência)
  └─ carrega js/app.js (comportamento)
       ├─ importa as listas de js/data.js (conteúdo)
       ├─ encontra no HTML os elementos com id e data-*
       ├─ cria e preenche as telas
       └─ registra ações de clique, conexão e temporizador

sw.js + manifest.webmanifest
  └─ permitem instalar o app e abrir os arquivos salvos sem internet
```

### O caminho dos dados até a tela

1. As listas de `js/data.js` são a fonte dos dados. A classificação geral combina os grupos A e B, e a tela Grupos mostra cada um separadamente. Os craques atuais são fictícios e estão identificados como demonstração; substitua-os pelos dados oficiais antes de publicar.
2. `js/app.js` importa essas listas no início do arquivo.
3. As funções `renderStandings`, `renderGroupStandings`, `renderPlayers`, `renderSponsors`, `renderMetrics` e `renderChart` percorrem as listas e constroem a parte correspondente da página.
4. `makeElement` cria cada elemento HTML e coloca textos com `textContent`, sem interpretar os dados como código HTML. `makeStat` e `addPlayerHighlight` são ajudantes reutilizados na tela de craques.
5. Os elementos montados são colocados nos espaços vazios de `index.html`, identificados por `id`, como `standings-body`, `group-standings` e `player-grid`. As classes atribuídas pelo JavaScript são estilizadas em `css/styles.css`.

Por exemplo, o caminho da tabela é:

```text
data.js: teams
  → app.js: renderStandings()
      → makeElement() cria células e textos
      → index.html: #standings-body recebe as linhas
      → styles.css: .standings-table define a aparência
```

Outras chamadas importantes:

- `renderPlayers()` chama `makeStat()` e `makeElement()` para preencher `#player-summary` e `#player-grid`.
- `renderGroupStandings()` mostra as classificações dos grupos A e B na tela Grupos.
- Cada jogador tem um retrato SVG local, texto de trajetória e estatísticas. Só os jogadores com o campo opcional `highlight` recebem o botão de lance; o hover do mouse ou foco mostra a animação, e o botão alterna a prévia pelo teclado ou toque. É uma animação ilustrativa, não uma filmagem de jogo.
- `renderSponsors()` chama `createWhatsAppAction()` para criar o contato. `rotateAd()` também usa essa função no banner.
- A aba Patrocinadores alterna um quadro por empresa a cada sete segundos, com setas e indicadores; pausa ao passar o mouse, focar ou usar o controle de pausa. O link direto ao WhatsApp é montado com o telefone cadastrado no patrocinador.
- `renderMetrics()` e `renderChart()` consomem `metrics` e `weeklyViews`. Os números exibidos na Visão geral são apenas dados fictícios de demonstração, identificados como exemplo; este app estático ainda não coleta visitas reais.
- `renderAdvertiseCallout()` mostra o convite para anunciantes e cria a mensagem pré-preenchida do WhatsApp. Cadastre o número comercial autorizado para direcionar o contato diretamente.
- `renderResults()` lista partidas concluídas desde a 1ª rodada de 2026 e das fases eliminatórias; a página do time filtra os mesmos jogos e cada cartão abre o detalhe da partida.
- Um clique em um botão `data-view` chama `setView()`, que mostra a seção `#view-<nome>` correspondente. Os botões de início `data-home` acionam o botão da Tabela Geral.
- O temporizador chama `rotateAd()` a cada sete segundos. Os eventos `online` e `offline` chamam `updateConnectionStatus()`.

### Como adicionar uma funcionalidade

Primeiro decida se ela é **um componente dentro de uma tela existente** ou **uma tela nova**.

Para acrescentar conteúdo a uma tela existente:

1. Se precisar de novos dados, crie uma lista em `js/data.js`, seguindo o formato dos dados existentes.
2. Adicione no local certo de `index.html` um elemento com um `id` exclusivo para receber o conteúdo.
3. Em `js/app.js`, crie uma função `render...()` que leia os dados e preencha esse elemento. Reaproveite `makeElement()` para criar elementos e textos.
4. Chame essa função junto das outras funções de renderização na seção `INICIALIZAÇÃO` no final de `js/app.js`.
5. Em `css/styles.css`, estilize as classes usadas pelo novo conteúdo e confira também o layout para celular.

Para criar uma tela nova, além dos passos acima:

1. Acrescente o nome da tela em `viewNames`, no início de `js/app.js`.
2. Crie em `index.html` uma seção com `id="view-nome"` e o atributo `hidden`, substituindo `nome` pelo nome escolhido.
3. Acrescente um botão com `data-view="nome"` nas navegações para computador e celular. O JavaScript já conecta automaticamente esses botões a `setView()`.
4. Chame a função de renderização da tela na inicialização.

Assim, uma futura função chamada `renderXpto()` entraria no lugar apropriado: dentro da tela existente que ela complementa ou, se for uma área própria, junto de uma nova seção. Se ela precisar de dados, esses dados ficam em `data.js`; a função os transforma em elementos na seção do HTML; e as regras visuais ficam no CSS. O nome XPTO, por si só, não define o que a função deve fazer.

### Onde alterar cada tipo de coisa

- **Classificação geral, dados dos grupos A/B, jogadores, patrocinadores e métricas:** `js/data.js`.
- **Resultados oficiais:** adicione itens a `matches` em `js/data.js` com `phase`, `phaseOrder` (1ª rodada `0`, 2ª `1`, 3ª `2`, 4ª `3`, 5ª `4`, 6ª `5`, quartas `6`, semifinais `7`, final `8`), `status: "completed"`, `date` (`AAAA-MM-DD`), `homeTeam`, `awayTeam`, `homeScore` e `awayScore`. `time` e `venue` são opcionais; `homeScorers` e `awayScorers` são listas de objetos `{ name, goals }`. A lista começa na 1ª rodada e segue pelas fases eliminatórias. Use os nomes de times exatamente como aparecem na lista `teams`; não cadastre resultados estimados.
- **Fotos dos jogadores:** `assets/players/`; defina `photo` em `js/data.js` para o caminho de cada imagem autorizada.
- **Vídeos de destaque:** `assets/highlights/`; o service worker deixa a reprodução e os pedidos de faixa do MP4 seguirem pela rede.
- **Estrutura das telas, títulos, campos e navegação:** `index.html`.
- **Como os dados viram elementos e como os cliques funcionam:** `js/app.js`.
- **Cores, tamanhos, espaçamento e versão para celular:** `css/styles.css`.
- **Nome, ícone e modo de instalação:** `manifest.webmanifest`.
- **Arquivos disponíveis offline e estratégia de cache:** `sw.js`.

`manifest.webmanifest` é JSON e não aceita comentários; use esta seção do README para entender seus campos. Em `sw.js`, `APP_SHELL` lista os arquivos essenciais guardados no primeiro acesso. Ao publicar alterações, atualize `CACHE_NAME` e mantenha em `APP_SHELL` os caminhos corretos; se mudar os sufixos `?v=` de JavaScript, CSS ou dados, atualize os caminhos correspondentes no HTML, nos imports e no service worker.

## Antes de publicar

- A tabela geral combina os dados fornecidos dos grupos A e B, ordenando por pontos, vitórias, saldo de gols e gols pró. A página Grupos mostra cada classificação separadamente a partir de `groupStandings`. Jogadores, trajetórias e lances continuam fictícios; confirme-os antes de publicar como conteúdo real. Use somente fotos autorizadas.
- Configure telefones reais em formato internacional, somente com dígitos (10 a 15 caracteres), para direcionar o link diretamente à empresa. Sem telefone, o link abre o WhatsApp com a mensagem pronta para o visitante escolher um contato.
- Para começar a coletar métricas reais de audiência, conecte um serviço de analytics e configure consentimento e aviso de privacidade apropriados. Até lá, os contadores permanecem zerados e sem coleta.
- Use HTTPS em produção. Sirva o PWA pelo domínio próprio e configure cabeçalhos HTTP no servidor: `Content-Security-Policy` (incluindo `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restritiva e `Strict-Transport-Security` após validar HTTPS.
- A CSP declarada no HTML é uma proteção inicial para execução local; o cabeçalho HTTP é necessário para diretivas como `frame-ancestors` e é o local recomendado para a política de produção.
- O service worker armazena somente os arquivos GET do próprio domínio. Ao alterar os arquivos estáticos, atualize `CACHE_NAME` em `sw.js` para invalidar o cache durante a implantação.
- Esta versão não contém servidor, autenticação, painel administrativo ou persistência remota. Não coloque dados pessoais, credenciais ou segredos no JavaScript entregue ao navegador.
