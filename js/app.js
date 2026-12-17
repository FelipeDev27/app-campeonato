// CAMADA DE DADOS: estes valores vêm de data.js e alimentam as telas.
import { ads, matches, metrics, players, sponsors, teams, weeklyViews } from "./data.js?v=54";

// CAMADA DE INTERFACE: estes seletores conectam o JavaScript aos elementos do HTML.
const viewNames = ["tabela", "grupos", "resultados", "craques", "patrocinadores", "visao-geral", "time", "jogo"];
const standingsBody = document.querySelector("#standings-body");
const navButtons = document.querySelectorAll("[data-view]");
const homeButtons = document.querySelectorAll("[data-home]");
const tableButton = document.querySelector('.nav-link[data-view="tabela"]');
let currentAd = 0;
let currentSponsor = 0;
let sponsorRotationPaused = false;
let previousTeamView = "tabela";
let previousMatchView = "resultados";
let pendingHomeReset = false;
let pendingTeamSelection = null;

// Cria elementos HTML de forma segura: o texto vai para textContent, não para HTML interpretado.
// As funções de renderização usam este ajudante para montar a interface.
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderTeamDetail(teamName) {
  const team = teams.find((item) => item.name === teamName);
  if (!team) return;

  document.querySelector("#team-detail-title").textContent = team.name;
  document.querySelector("#team-detail-series").textContent = "TIME DO CAMPEONATO";

  const crest = document.querySelector("#team-detail-crest");
  crest.style.setProperty("--team-color", team.color);
  crest.replaceChildren();
  if (team.crest) {
    const image = document.createElement("img");
    image.src = team.crest;
    image.alt = team.name;
    image.title = team.name;
    crest.append(image);
  } else {
    crest.textContent = team.short;
  }

  renderTeamMatches(teamName);
}

function completedMatches() {
  return matches
    .filter((match) => match.phaseOrder >= 0 && match.status === "completed")
    .sort((a, b) => (
      a.phaseOrder - b.phaseOrder
      || String(a.date || "").localeCompare(String(b.date || ""))
      || String(a.time || "").localeCompare(String(b.time || ""))
    ));
}

function formatMatchDate(match) {
  if (!match.date) return "Data não informada";
  const date = new Date(`${match.date}T${match.time || "12:00"}`);
  if (Number.isNaN(date.getTime())) return match.date;
  const options = match.time
    ? { dateStyle: "long", timeStyle: "short" }
    : { dateStyle: "long" };
  return new Intl.DateTimeFormat("pt-BR", options).format(date);
}

function createMatchTeam(teamName) {
  const team = teams.find((item) => item.name === teamName);
  const element = makeElement("div", "match-card-team");
  if (team && team.crest) {
    const crest = document.createElement("img");
    crest.src = team.crest;
    crest.alt = "";
    crest.title = team.name;
    crest.loading = "lazy";
    element.append(crest);
  }
  element.append(makeElement("span", "", teamName));
  return element;
}

function createMatchCard(match, sourceView) {
  const button = makeElement("button", "match-card");
  button.type = "button";
  button.setAttribute("aria-label", `Ver detalhes: ${match.homeTeam} ${match.homeScore} a ${match.awayScore} ${match.awayTeam}`);

  const teamsLine = makeElement("div", "match-card-teams");
  teamsLine.append(
    createMatchTeam(match.homeTeam),
    makeElement("strong", "match-card-score", `${match.homeScore} × ${match.awayScore}`),
    createMatchTeam(match.awayTeam)
  );
  const metadata = [formatMatchDate(match), match.venue].filter(Boolean).join(" · ");
  button.append(
    makeElement("span", "match-card-round", `${match.phase.toUpperCase()} · FINALIZADO`),
    teamsLine,
    makeElement("span", "match-card-meta", metadata)
  );
  button.addEventListener("click", () => openMatch(match, sourceView));
  return button;
}

function renderMatchList(container, list, sourceView, emptyMessage, emptyTitle = "Nenhum resultado cadastrado") {
  if (list.length === 0) {
    const empty = makeElement("div", "match-empty-state");
    empty.append(
      makeElement("strong", "", emptyTitle),
      makeElement("p", "", emptyMessage)
    );
    container.replaceChildren(empty);
    return;
  }

  const matchesByPhase = new Map();
  list.forEach((match) => {
    if (!matchesByPhase.has(match.phase)) matchesByPhase.set(match.phase, []);
    matchesByPhase.get(match.phase).push(match);
  });

  const fragment = document.createDocumentFragment();
  [...matchesByPhase.keys()]
    .sort((a, b) => matchesByPhase.get(a)[0].phaseOrder - matchesByPhase.get(b)[0].phaseOrder)
    .forEach((phase) => {
    const section = makeElement("section", "match-round");
    section.append(makeElement("h2", "match-round-title", phase));
    const cards = makeElement("div", "match-card-grid");
    matchesByPhase.get(phase).forEach((match) => cards.append(createMatchCard(match, sourceView)));
    section.append(cards);
    fragment.append(section);
  });
  container.replaceChildren(fragment);
}

function setAppRoute(view, details = {}) {
  if (view === "tabela") {
    const currentDepth = history.state?.soloSagrado ? history.state.routeDepth || 0 : 0;
    if (currentDepth > 0) {
      pendingHomeReset = true;
      history.go(-currentDepth);
      return;
    }
    const homeState = { soloSagrado: true, view: "tabela", routeDepth: 0 };
    history.replaceState(homeState, "", "#tabela");
    setView("tabela");
    return;
  }

  const currentDepth = history.state?.soloSagrado ? history.state.routeDepth || 0 : 0;
  const state = { soloSagrado: true, view, routeDepth: currentDepth + 1, ...details };
  history.pushState(state, "", `#${view}`);
  restoreAppRoute(state);
}

function restoreAppRoute(state) {
  if (state?.view === "time" && teams.some((team) => team.name === state.teamName)) {
    previousTeamView = state.sourceView || "tabela";
    renderTeamDetail(state.teamName);
    setView("time");
    return;
  }

  if (state?.view === "jogo" && Number.isInteger(state.matchIndex) && matches[state.matchIndex]) {
    openMatch(matches[state.matchIndex], state.sourceView || "resultados", false);
    return;
  }

  setView(viewNames.includes(state?.view) && !["time", "jogo"].includes(state.view) ? state.view : "tabela");
}

function renderResults() {
  renderMatchList(
    document.querySelector("#results-list"),
    completedMatches(),
    "resultados",
    "Os resultados da 1ª rodada de 2026 em diante aparecerão aqui quando forem cadastrados."
  );
}

function renderTeamMatches(teamName) {
  const teamMatches = completedMatches().filter(
    (match) => match.homeTeam === teamName || match.awayTeam === teamName
  );
  renderMatchList(
    document.querySelector("#team-match-list"),
    teamMatches,
    "time",
    "Este time não possui partidas cadastradas desde a 1ª rodada de 2026.",
    "Nenhuma partida encontrada"
  );
}

function openMatch(match, sourceView, addHistory = true) {
  previousMatchView = sourceView;
  document.querySelector("#match-detail-back").textContent =
    sourceView === "time" ? "← Voltar aos jogos do time" : "← Voltar a resultados";

  const content = document.querySelector("#match-detail-content");
  const article = makeElement("article", "match-detail-card");
  article.append(
    makeElement("p", "eyebrow", `${match.phase.toUpperCase()} · PARTIDA FINALIZADA`),
    makeElement("h1", "match-detail-title", `${match.homeTeam} × ${match.awayTeam}`)
  );

  const scoreLine = makeElement("div", "match-detail-scoreline");
  const home = createMatchTeam(match.homeTeam);
  home.classList.add("match-detail-team");
  const away = createMatchTeam(match.awayTeam);
  away.classList.add("match-detail-team");
  scoreLine.append(
    home,
    makeElement("strong", "match-detail-score", `${match.homeScore} × ${match.awayScore}`),
    away
  );

  const details = makeElement("div", "match-detail-meta");
  details.append(makeElement("span", "", formatMatchDate(match)));
  if (match.venue) details.append(makeElement("span", "", match.venue));

  const scorers = makeElement("section", "match-scorers");
  scorers.append(makeElement("h2", "", "Gols da partida"));
  const scorerGrid = makeElement("div", "match-scorer-grid");
  [
    [match.homeTeam, match.homeScorers || [], match.homeScore],
    [match.awayTeam, match.awayScorers || [], match.awayScore]
  ].forEach(([teamName, scorersForTeam, score]) => {
    const teamScorers = makeElement("div", "match-scorer-team");
    teamScorers.append(makeElement("h3", "", teamName));
    if (scorersForTeam.length > 0) {
      const list = makeElement("ul", "");
      scorersForTeam.forEach((scorer) => {
        const goalsLabel = scorer.goals === 1 ? "gol" : "gols";
        list.append(makeElement("li", "", `${scorer.name} · ${scorer.goals} ${goalsLabel}`));
      });
      teamScorers.append(list);
    } else {
      teamScorers.append(makeElement("p", "", score === 0 ? "Sem gols." : "Gols não informados."));
    }
    scorerGrid.append(teamScorers);
  });
  scorers.append(scorerGrid);
  article.append(scoreLine, details, scorers);
  content.replaceChildren(article);
  if (addHistory) {
    setAppRoute("jogo", { matchIndex: matches.indexOf(match), sourceView });
  } else {
    setView("jogo");
  }
}

// Monta uma lista única de times no painel lateral.
function renderTeamMenu() {
  const container = document.querySelector("#team-series");
  const block = makeElement("section", "team-series-block");
  block.append(makeElement("h3", "team-series-title", "Times do campeonato"));

  const grid = makeElement("div", "team-series-grid");
  teams.forEach((team) => {
    const button = makeElement("button", "team-menu-button");
    button.type = "button";
    button.dataset.team = team.name;
    button.setAttribute("title", team.name);
    button.setAttribute("aria-label", `Ver jogos de ${team.name}`);

    const crest = makeElement("span", "team-menu-crest", team.crest ? "" : team.short);
    crest.style.setProperty("--team-color", team.color);
    if (team.crest) {
      const image = document.createElement("img");
      image.src = team.crest;
      image.alt = team.name;
      image.title = team.name;
      image.loading = "lazy";
      crest.replaceChildren(image);
    }

    button.append(crest, makeElement("span", "team-menu-name", team.name));
    button.addEventListener("click", () => highlightTeam(team.name));
    grid.append(button);
  });

  block.append(grid);
  container.replaceChildren(block);
}

function highlightTeam(teamName) {
  document.querySelectorAll("[data-team]").forEach((element) => {
    if (element.matches("tr")) element.classList.toggle("is-team-highlighted", element.dataset.team === teamName);
  });
  document.querySelectorAll(".team-menu-button").forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.team === teamName);
  });
  pendingTeamSelection = teamName;
  closeTeamMenu();
}

function showTeamMenu() {
  const menu = document.querySelector("#team-menu");
  const backdrop = document.querySelector("#team-menu-backdrop");
  const trigger = document.querySelector("#team-menu-trigger");
  backdrop.hidden = false;
  menu.classList.add("is-open");
  menu.setAttribute("aria-hidden", "false");
  trigger.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
  document.querySelector("#team-menu-close").focus();
}

function openTeamMenu() {
  if (document.querySelector("#team-menu").classList.contains("is-open")) return;
  history.pushState(
    { ...history.state, teamMenuOpen: true },
    "",
    `${window.location.pathname}${window.location.search}#menu-times`
  );
  showTeamMenu();
}

function hideTeamMenu() {
  const menu = document.querySelector("#team-menu");
  const backdrop = document.querySelector("#team-menu-backdrop");
  const trigger = document.querySelector("#team-menu-trigger");
  menu.classList.remove("is-open");
  menu.setAttribute("aria-hidden", "true");
  trigger.setAttribute("aria-expanded", "false");
  backdrop.hidden = true;
  document.body.style.overflow = "";
  trigger.focus();
}

function closeTeamMenu() {
  if (history.state?.teamMenuOpen) {
    history.back();
    return;
  }
  hideTeamMenu();
}

// Lê a classificação ordenada e monta uma linha por time na tabela central.
function renderStandings() {
  const fragment = document.createDocumentFragment();
  teams.forEach((team, index) => {
    const row = document.createElement("tr");
    row.dataset.team = team.name;
    row.style.animationDelay = `${index * 60}ms`;
    row.classList.add("standings-row-enter");
    if (index < 4) row.classList.add("is-qualified");
    if (index >= teams.length - 2) row.classList.add("is-relegation");

    const position = makeElement("td", "position-cell", String(index + 1).padStart(2, "0"));
    const teamCell = makeElement("td", "team-cell");
    const crest = makeElement("span", "team-crest");
    crest.style.setProperty("--team-color", team.color);
    if (team.crest) {
      const image = document.createElement("img");
      image.src = team.crest;
      image.alt = team.name;
      image.title = team.name;
      image.loading = "lazy";
      crest.append(image);
    } else {
      crest.textContent = team.short;
    }
    const name = makeElement("span", "team-name", team.name);
    teamCell.append(crest, name);
    row.append(position, teamCell);

    [
      team.points,
      team.played,
      team.wins,
      team.draws,
      team.losses,
      team.goalsFor,
      team.goalsAgainst,
      team.goalsFor - team.goalsAgainst
    ].forEach((value, valueIndex) => {
      row.append(makeElement("td", valueIndex === 0 ? "points-cell" : "", String(value)));
    });
    fragment.append(row);
  });
  standingsBody.replaceChildren(fragment);
}

function renderGroupStandings() {
  const container = document.querySelector("#group-standings");
  const fragment = document.createDocumentFragment();
  ["A", "B"].forEach((group) => {
    const card = makeElement("section", "group-standings-card");
    const heading = makeElement("h2", "group-standings-title", `Grupo ${group}`);
    heading.id = `group-${group}-title`;
    card.setAttribute("aria-labelledby", heading.id);

    const scroll = makeElement("div", "group-table-scroll");
    const table = makeElement("table", "standings-table group-standings-table");
    const caption = makeElement("caption", "sr-only", `Classificação do Grupo ${group}`);
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    ["#", "EQUIPE", "PTS", "J", "V", "E", "D", "GP", "GC", "SG"].forEach((label) => {
      const header = makeElement("th", "", label);
      header.scope = "col";
      headerRow.append(header);
    });
    head.append(headerRow);

    const body = document.createElement("tbody");
    teams.filter((team) => team.group === group).forEach((team, index) => {
      const row = document.createElement("tr");
      row.dataset.team = team.name;
      row.classList.add("standings-row-enter");
      row.style.animationDelay = `${index * 60}ms`;

      const teamCell = makeElement("td", "team-cell");
      const crest = makeElement("span", "team-crest");
      crest.style.setProperty("--team-color", team.color);
      if (team.crest) {
        const image = document.createElement("img");
        image.src = team.crest;
        image.alt = team.name;
        image.title = team.name;
        image.loading = "lazy";
        crest.append(image);
      } else {
        crest.textContent = team.short;
      }
      teamCell.append(
        crest,
        makeElement("span", "team-name", team.name)
      );
      row.append(makeElement("td", "position-cell", String(index + 1)), teamCell);
      [
        team.points,
        team.played,
        team.wins,
        team.draws,
        team.losses,
        team.goalsFor,
        team.goalsAgainst,
        team.goalsFor - team.goalsAgainst
      ].forEach((value, valueIndex) => {
        row.append(makeElement("td", valueIndex === 0 ? "points-cell" : "", String(value)));
      });
      body.append(row);
    });

    table.append(caption, head, body);
    scroll.append(table);
    card.append(heading, scroll);
    fragment.append(card);
  });
  container.replaceChildren(fragment);
}

// Preenche o resumo e os cartões dos jogadores usando players, em data.js.
// makeStat e makeElement são ajudantes reutilizados para criar os elementos visuais.
function renderPlayers() {
  const summary = document.querySelector("#player-summary");
  summary.hidden = players.length === 0;
  if (players.length > 0) {
    summary.replaceChildren(
      makeStat("GOLS MARCADOS", String(players.reduce((total, player) => total + (Number.isFinite(player.goals) ? player.goals : 0), 0))),
      makeStat("ASSISTÊNCIAS", String(players.reduce((total, player) => total + (!player.assistsAreFictional && Number.isFinite(player.assists) ? player.assists : 0), 0))),
      makeStat("CRAQUES EM DESTAQUE", String(players.length))
    );
  } else {
    summary.replaceChildren();
  }

  const grid = document.querySelector("#player-grid");
  const fragment = document.createDocumentFragment();
  players.forEach((player) => {
    const card = makeElement("article", "player-card");
    const media = makeElement("div", "player-media");
    if (player.photo) {
      const portrait = document.createElement("img");
      portrait.className = "player-photo";
      portrait.src = player.photo;
      portrait.alt = `Retrato de ${player.name}`;
      portrait.title = player.journey;
      portrait.loading = "lazy";
      media.append(portrait);
    } else {
      const placeholder = makeElement("div", "player-photo-placeholder", "Foto em breve");
      placeholder.setAttribute("role", "img");
      placeholder.setAttribute("aria-label", `Foto de ${player.name} ainda não enviada`);
      media.append(placeholder);
    }
    if (Number.isInteger(player.number)) {
      media.append(makeElement("span", "player-rank", `#${String(player.number).padStart(2, "0")}`));
    }
    if (player.highlight) addPlayerHighlight(media, player, card);
    const position = player.position ? makeElement("p", "eyebrow player-position", player.position) : null;
    const name = makeElement("h3", "", player.name);
    const team = makeElement("p", "player-team", player.team);
    const journey = makeElement("p", "player-journey", player.journey);
    const stats = makeElement("div", "player-stats");
    const statsNote = player.assistsAreFictional
      ? makeElement("p", "player-stats-note", "Gols conforme os resultados cadastrados; assistências fictícias para demonstração.")
      : null;
    if (Number.isFinite(player.goals)) stats.append(makeStat("GOLS", String(player.goals)));
    if (Number.isFinite(player.assists)) stats.append(makeStat("ASSISTÊNCIAS", String(player.assists)));
    if (Number.isFinite(player.saves)) stats.append(makeStat("DEFESAS", String(player.saves)));
    card.append(media);
    if (position) card.append(position);
    card.append(name, team, journey);
    if (stats.children.length > 0) {
      card.append(stats);
      if (statsNote) card.append(statsNote);
    } else {
      card.append(makeElement("p", "player-stats-pending", "Estatísticas ainda não informadas."));
    }
    fragment.append(card);
  });
  grid.replaceChildren(fragment);
}

// Monta um bloco pequeno de estatística; jogadores e o resumo geral reutilizam esta função.
function makeStat(label, value) {
  const item = makeElement("div", "stat-item");
  item.append(makeElement("span", "stat-label", label), makeElement("strong", "stat-value", value));
  return item;
}

// Mostra animações ilustrativas ou reproduz lances reais no hover e no toque.
function addPlayerHighlight(media, player, playerCard) {
  const isVideoHighlight = Boolean(player.highlight.video);
  const button = makeElement("button", "player-highlight-button", "▶ LANCE");
  button.type = "button";
  button.setAttribute("aria-label", `${isVideoHighlight ? "Assistir lance" : "Exibir lance fictício"} de ${player.name}`);
  button.setAttribute("aria-expanded", "false");

  const preview = makeElement("div", "player-highlight-preview");
  const playerIdentifier = Number.isInteger(player.number)
    ? player.number
    : player.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  preview.id = `player-highlight-${playerIdentifier}`;
  preview.hidden = true;
  let video = null;
  let playbackStatus = null;
  if (isVideoHighlight) {
    media.classList.add("has-video-highlight");
    preview.classList.add("player-highlight-video-preview");
    video = document.createElement("video");
    video.className = "player-highlight-video";
    video.controls = true;
    video.playsInline = true;
    video.setAttribute("webkit-playsinline", "");
    video.preload = "none";
    video.setAttribute("aria-label", `Lance em vídeo de ${player.name}`);
    const source = document.createElement("source");
    source.src = player.highlight.video;
    source.type = "video/mp4";
    video.append(source);
    const caption = makeElement("div", "player-highlight-video-caption");
    caption.append(makeElement("strong", "highlight-title", player.highlight.title));
    playbackStatus = makeElement("p", "highlight-video-status", "Não foi possível iniciar automaticamente. Use os controles do vídeo.");
    playbackStatus.hidden = true;
    caption.append(playbackStatus);
    const fullscreenButton = makeElement("button", "player-highlight-fullscreen-button", "⛶");
    fullscreenButton.type = "button";
    fullscreenButton.setAttribute("aria-label", `Assistir lance de ${player.name} em tela cheia`);
    fullscreenButton.addEventListener("click", () => {
      if (typeof video.webkitEnterFullscreen === "function") {
        video.webkitEnterFullscreen();
      } else if (typeof video.requestFullscreen === "function") {
        Promise.resolve(video.requestFullscreen()).catch(() => {
          playbackStatus.textContent = "Use o controle de tela cheia para expandir o video.";
          playbackStatus.hidden = false;
        });
      }
    });
    preview.append(video, caption, fullscreenButton);
  } else {
    const scene = makeElement("div", "highlight-scene");
    scene.dataset.play = player.highlight.animation;
    scene.setAttribute("aria-hidden", "true");
    scene.append(
      makeElement("span", "highlight-goal"),
      makeElement("span", "highlight-runner"),
      makeElement("span", "highlight-ball", "⚽")
    );
    preview.append(
      scene,
      makeElement("span", "highlight-demo-label", "LANCE FICTÍCIO · ANIMAÇÃO"),
      makeElement("strong", "highlight-title", player.highlight.title),
      makeElement("p", "highlight-description", player.highlight.description)
    );
  }
  media.append(button, preview);

  let lastPointerType = "keyboard";
  const setPlaying = (isPlaying, startVideo = false, mutedPlayback = false) => {
    preview.hidden = !isPlaying;
    media.classList.toggle("is-highlight-playing", isPlaying);
    if (isVideoHighlight && playerCard) playerCard.classList.toggle("is-video-highlight-active", isPlaying);
    button.setAttribute("aria-expanded", String(isPlaying));
    button.setAttribute("aria-label", `${isVideoHighlight ? (isPlaying ? "Parar" : "Assistir") : (isPlaying ? "Ocultar" : "Exibir")} ${isVideoHighlight ? "lance" : "lance fictício"} de ${player.name}`);
    button.textContent = isPlaying ? "■ PARAR" : "▶ LANCE";
    if (video) {
      if (!isPlaying) {
        video.pause();
        if (video.readyState > 0) video.currentTime = 0;
        playbackStatus.hidden = true;
      } else if (startVideo) {
        playbackStatus.hidden = true;
        video.muted = mutedPlayback;
        video.play().catch(() => {
          playbackStatus.hidden = false;
        });
      }
    }
  };
  button.setAttribute("aria-controls", preview.id);

  media.addEventListener("click", (event) => {
    if (event.target.closest("button, video")) return;
    setPlaying(true, isVideoHighlight);
  });
  media.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") setPlaying(true, isVideoHighlight, isVideoHighlight);
  });
  media.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") setPlaying(false);
  });
  button.addEventListener("pointerdown", (event) => {
    lastPointerType = event.pointerType;
  });
  button.addEventListener("focus", () => {
    if (lastPointerType !== "touch") setPlaying(true);
  });
  button.addEventListener("blur", () => {
    if (lastPointerType !== "touch" && (!video || !preview.contains(document.activeElement))) setPlaying(false);
  });
  button.addEventListener("click", () => {
    if (video) {
      if (!video.paused) setPlaying(false);
      else setPlaying(true, true);
    } else if (lastPointerType !== "mouse") {
      setPlaying(preview.hidden);
    } else {
      setPlaying(true);
    }
  });
}

// Prepara os controles do carrossel e o quadro inicial dos patrocinadores.
function renderSponsors() {
  const carousel = document.querySelector("#sponsor-carousel");
  const mobileAd = document.querySelector("#mobile-sponsor-ad");
  carousel.hidden = sponsors.length === 0;
  mobileAd.hidden = sponsors.length === 0;
  if (sponsors.length === 0) return;

  const indicators = document.querySelector("#sponsor-indicators");
  const fragment = document.createDocumentFragment();
  sponsors.forEach((sponsor, index) => {
    const indicator = makeElement("button", "sponsor-indicator", String(index + 1).padStart(2, "0"));
    indicator.type = "button";
    indicator.setAttribute("aria-label", `Mostrar ${sponsor.name}`);
    indicator.setAttribute("aria-pressed", "false");
    indicator.addEventListener("click", () => showSponsor(index));
    fragment.append(indicator);
  });
  indicators.replaceChildren(fragment);

  document.querySelector("#sponsor-previous").addEventListener("click", () => showSponsor(currentSponsor - 1));
  document.querySelector("#sponsor-next").addEventListener("click", () => showSponsor(currentSponsor + 1));
  document.querySelector("#sponsor-rotation-toggle").addEventListener("click", (event) => {
    sponsorRotationPaused = !sponsorRotationPaused;
    event.currentTarget.setAttribute("aria-pressed", String(sponsorRotationPaused));
    event.currentTarget.textContent = sponsorRotationPaused ? "Continuar rotação" : "Pausar rotação";
  });
  showSponsor(0);
}

// Atualiza logo, texto, contato e indicador do quadro ativo do carrossel.
function showSponsor(index) {
  if (sponsors.length === 0) return;
  currentSponsor = (index + sponsors.length) % sponsors.length;
  const sponsor = sponsors[currentSponsor];
  const slide = document.querySelector("#sponsor-slide");
  const logo = document.querySelector("#sponsor-logo");
  logo.src = sponsor.logo;
  logo.alt = `Logo demonstrativa de ${sponsor.name}`;
  document.querySelector("#sponsor-logo-panel").style.setProperty("--sponsor-color", sponsor.color);
  const mobileLogo = document.querySelector("#mobile-sponsor-ad-logo");
  mobileLogo.src = sponsor.logo;
  mobileLogo.alt = `Logo de ${sponsor.name}`;
  document.querySelector("#mobile-sponsor-ad-logo-panel").style.setProperty("--sponsor-color", sponsor.color);
  document.querySelector("#mobile-sponsor-ad-name").textContent = sponsor.name;
  document.querySelector("#mobile-sponsor-ad-category").textContent = sponsor.category;
  document.querySelector("#mobile-sponsor-ad-link").setAttribute(
    "aria-label",
    `Ver os parceiros do campeonato. Destaque: ${sponsor.name}.`
  );
  document.querySelector("#sponsor-counter").textContent = `${String(currentSponsor + 1).padStart(2, "0")} / ${String(sponsors.length).padStart(2, "0")}`;
  document.querySelector("#sponsor-category").textContent = sponsor.category;
  document.querySelector("#sponsor-name").textContent = sponsor.name;
  document.querySelector("#sponsor-description").textContent = sponsor.description;
  slide.setAttribute("aria-label", `Patrocinador ${currentSponsor + 1} de ${sponsors.length}: ${sponsor.name}`);
  slide.classList.remove("is-changing");
  requestAnimationFrame(() => slide.classList.add("is-changing"));

  const action = createWhatsAppAction(
    sponsor.phone,
    `Olá, ${sponsor.name}! Vi o perfil da sua empresa no Solo Sagrado.`,
    "button button-whatsapp",
    `Conversar com ${sponsor.name} pelo WhatsApp`
  );
  document.querySelector("#sponsor-contact").replaceChildren(action);

  document.querySelectorAll(".sponsor-indicator").forEach((indicator, indicatorIndex) => {
    const isActive = indicatorIndex === currentSponsor;
    indicator.classList.toggle("is-active", isActive);
    indicator.setAttribute("aria-pressed", String(isActive));
  });
}

// Com telefone válido, abre a conversa da empresa; sem telefone, abre o WhatsApp para escolher contato.
// É reutilizada no carrossel de patrocinadores e no anúncio em destaque.
function createWhatsAppAction(phone, message, className, label, fallbackLabel = "WhatsApp (escolher contato)") {
  const validPhone = typeof phone === "string" && /^[1-9]\d{9,14}$/.test(phone);
  const action = document.createElement("a");
  action.className = className;
  action.href = validPhone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
  action.target = "_blank";
  action.rel = "noopener noreferrer";
  const actionLabel = validPhone ? label : fallbackLabel;
  action.setAttribute(
    "aria-label",
    validPhone ? label : `${label}. Sem telefone cadastrado; escolha um contato no WhatsApp`
  );
  action.append(document.createTextNode(`${actionLabel} `), makeElement("span", "", "↗"));
  return action;
}

// Desenha os cartões com os valores de demonstração definidos em data.js.
function renderMetrics() {
  const grid = document.querySelector("#metric-grid");
  const fragment = document.createDocumentFragment();
  metrics.forEach((metric) => {
    const card = makeElement("article", "metric-card");
    const top = makeElement("div", "metric-card-top");
    top.append(makeElement("span", "metric-icon", metric.icon), makeElement("span", "metric-change", metric.change));
    card.append(top, makeElement("strong", "metric-value", metric.value), makeElement("span", "metric-label", metric.label));
    fragment.append(card);
  });
  grid.replaceChildren(fragment);
}

// Transforma os acessos diários em colunas; o maior valor define a altura máxima das barras.
function renderChart() {
  const section = document.querySelector("#reach-section");
  section.hidden = weeklyViews.length === 0;
  if (weeklyViews.length === 0) return;

  const chart = document.querySelector("#reach-chart");
  const fragment = document.createDocumentFragment();
  const maxViews = Math.max(...weeklyViews.map((item) => item.views));
  weeklyViews.forEach((item) => {
    const column = makeElement("div", "chart-column");
    const value = makeElement("span", "chart-value", new Intl.NumberFormat("pt-BR").format(item.views));
    const track = makeElement("div", "chart-track");
    const bar = makeElement("span", "chart-bar");
    bar.style.height = `${Math.max(8, (item.views / maxViews) * 100)}%`;
    bar.setAttribute("aria-hidden", "true");
    track.append(bar);
    column.append(value, track, makeElement("span", "chart-day", item.day));
    fragment.append(column);
  });
  chart.replaceChildren(fragment);
}

// Mostra o convite para anunciantes e reutiliza o link seguro do WhatsApp.
function renderAdvertiseCallout() {
  const action = createWhatsAppAction(
    "",
    "Olá! Tenho interesse em anunciar no Solo Sagrado. Poderiam me apresentar as opções?",
    "button button-whatsapp",
    "Quero anunciar pelo WhatsApp",
    "Quero anunciar"
  );
  document.querySelector("#advertise-contact").replaceChildren(action);
}

// Controla qual seção (view) aparece, atualiza os botões de navegação e o título da página.
// O nome recebido precisa corresponder a um item de viewNames e a uma seção no index.html.
function setView(viewName) {
  if (!viewNames.includes(viewName)) return;
  viewNames.forEach((name) => {
    const section = document.querySelector(`#view-${name}`);
    const isActive = name === viewName;
    section.hidden = !isActive;
    section.classList.toggle("is-visible", isActive);
  });
  navButtons.forEach((button) => {
    const isActive = button.dataset.view === viewName;
    button.classList.toggle("is-active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const title = document.querySelector(`#view-${viewName} h1`);
  if (title) document.title = `${title.textContent} — Solo Sagrado`;
}

// Atualiza o banner com os dados do anúncio que está ativo.
function renderAd(ad) {
  document.querySelector("#ad-title").textContent = ad.title;
  document.querySelector("#ad-description").textContent = ad.description;
  const action = createWhatsAppAction(
    ad.phone,
    `Olá, ${ad.sponsor}! Vi o anúncio no Solo Sagrado.`,
    "banner-action",
    `Conheça ${ad.sponsor} pelo WhatsApp`
  );
  action.id = "ad-link";
  document.querySelector("#ad-link").replaceWith(action);
}

// Avança o anúncio em destaque. Com zero ou um anúncio, não há nada para alternar.
function rotateAd() {
  if (ads.length < 2) return;
  currentAd = (currentAd + 1) % ads.length;
  renderAd(ads[currentAd]);
}

// Mostra no rodapé se o navegador informa que há conexão com a internet.
function updateConnectionStatus() {
  const status = document.querySelector("#offline-status");
  const online = navigator.onLine;
  status.textContent = online ? "Conectado" : "Modo offline";
  status.classList.toggle("is-offline", !online);
}

// EVENTOS: ao clicar em qualquer botão data-view, troca a tela e atualiza a URL.
navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const viewName = button.dataset.view;
    if (history.state?.soloSagrado && history.state.view === viewName) return;
    setAppRoute(viewName);
    document.querySelector("#main-content").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

// Os botões da marca usam o botão "Tabela" existente para voltar à tela inicial.
homeButtons.forEach((button) => {
  button.addEventListener("click", () => tableButton.click());
});

// Menu lateral dos times: abre pelo hambúrguer, fecha no X, pelo fundo ou com Escape.
document.querySelector("#team-menu-trigger").addEventListener("click", openTeamMenu);
document.querySelector("#team-menu-close").addEventListener("click", closeTeamMenu);
document.querySelector("#team-menu-backdrop").addEventListener("click", closeTeamMenu);
document.querySelector("#team-detail-back").addEventListener("click", () => history.back());
document.querySelector("#match-detail-back").addEventListener("click", () => history.back());
window.addEventListener("popstate", (event) => {
  if (pendingHomeReset) {
    pendingHomeReset = false;
    history.replaceState({ soloSagrado: true, view: "tabela", routeDepth: 0 }, "", "#tabela");
    setView("tabela");
    return;
  }
  if (pendingTeamSelection) {
    const teamName = pendingTeamSelection;
    pendingTeamSelection = null;
    hideTeamMenu();
    const activeView = viewNames.find((name) => {
      const section = document.querySelector(`#view-${name}`);
      return section && !section.hidden;
    });
    if (activeView && activeView !== "time") previousTeamView = activeView;
    setAppRoute("time", { teamName, sourceView: previousTeamView });
    return;
  }
  if (event.state?.teamMenuOpen) {
    showTeamMenu();
    return;
  }
  if (document.querySelector("#team-menu").classList.contains("is-open")) {
    hideTeamMenu();
    if (event.state?.soloSagrado) restoreAppRoute(event.state);
    return;
  }
  if (event.state?.soloSagrado) restoreAppRoute(event.state);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.querySelector("#team-menu").classList.contains("is-open")) {
    closeTeamMenu();
    document.querySelector("#team-menu-trigger").focus();
  }
});

// INICIALIZAÇÃO: desenha os dados primeiro e depois escolhe a tela inicial.
// Para adicionar uma nova tela, veja o passo a passo "Como adicionar uma funcionalidade" no README.
renderStandings();
renderGroupStandings();
renderTeamMenu();
renderResults();
renderPlayers();
renderSponsors();
renderMetrics();
renderChart();
renderAdvertiseCallout();
if (ads.length > 0) {
  document.querySelector("#sponsor-banner").hidden = false;
  renderAd(ads[currentAd]);
}
const initialView = window.location.hash.slice(1);
const startView = viewNames.includes(initialView) && !["time", "jogo"].includes(initialView) ? initialView : "tabela";
history.replaceState({ soloSagrado: true, view: startView, routeDepth: 0 }, "", `#${startView}`);
setView(startView);

// EVENTOS DO NAVEGADOR: atualizam o estado da conexão quando ele muda.
updateConnectionStatus();
window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);

// Só cria o temporizador se houver anúncios suficientes para alternar.
if (ads.length > 1) {
  window.setInterval(() => {
    if (!document.hidden) rotateAd();
  }, 7000);
}

// Em telas pequenas o destaque também roda nas demais telas do aplicativo.
if (sponsors.length > 1) {
  window.setInterval(() => {
    const carousel = document.querySelector("#sponsor-carousel");
    const mobileAd = document.querySelector("#mobile-sponsor-ad");
    const viewIsVisible = !document.querySelector("#view-patrocinadores").hidden;
    const mobileView = window.matchMedia("(max-width: 700px)").matches;
    const hasFocus = carousel.contains(document.activeElement) || mobileAd.contains(document.activeElement);
    const isInteracting = viewIsVisible && carousel.matches(":hover");
    if (!sponsorRotationPaused && !document.hidden && (viewIsVisible || mobileView) && !isInteracting && !hasFocus) {
      showSponsor(currentSponsor + 1);
    }
  }, 7000);
}

// CAMADA PWA: registra o service worker, responsável pelo cache e pelo acesso offline.
if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Não foi possível registrar o service worker:", error);
    });
  });
}
