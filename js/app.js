// CAMADA DE DADOS: estes valores vêm de data.js e alimentam as telas.
import { ads, matches, metrics, players, sponsors, teams, weeklyViews } from "./data.js?v=54";

const appBootStartedAt = performance.now();

// CAMADA DE INTERFACE: estes seletores conectam o JavaScript aos elementos do HTML.
const viewNames = ["times", "tabela", "resultados", "craques", "patrocinadores", "visao-geral", "time", "jogo"];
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

// Cria elementos HTML de forma segura: o texto vai para textContent, não para HTML interpretado.
// As funções de renderização usam este ajudante para montar a interface.
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function hasCutoutCrest(team) {
  return team.crest?.endsWith("/braguense-master.png") ?? false;
}

function renderTeamDetail(teamName) {
  const team = teams.find((item) => item.name === teamName);
  if (!team) return;

  document.querySelector("#team-detail-title").textContent = team.name;
  document.querySelector("#team-detail-series").textContent = "TIME DO CAMPEONATO";

  const crest = document.querySelector("#team-detail-crest");
  crest.classList.toggle("is-cutout", hasCutoutCrest(team));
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

  renderTeamRoster();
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

  const nextView = viewNames.includes(state?.view) && !["time", "jogo"].includes(state.view) ? state.view : "tabela";
  setView(nextView);
  if (nextView === "craques" && state.playerId) {
    window.requestAnimationFrame(() => openPlayerHighlightCollection(state.playerId));
  }
}

function openPlayerHighlightCollection(playerId) {
  const card = [...document.querySelectorAll(".player-card")].find((item) => item.dataset.playerId === String(playerId));
  if (!card) return;
  document.querySelectorAll(".player-card.is-player-highlight-focused").forEach((item) => item.classList.remove("is-player-highlight-focused"));
  card.scrollIntoView({ behavior: "smooth", block: "start" });
  card.classList.add("is-player-highlight-focused");
  card.querySelectorAll(".player-highlight-button").forEach((button) => {
    button.dataset.openOnly = "true";
    button.click();
  });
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

function createRosterPlayer(player, variant) {
  const card = makeElement("div", `roster-player roster-player--${variant}`);
  const photo = makeElement("span", "roster-photo");
  photo.setAttribute("aria-hidden", "true");
  photo.append(makeElement("span", "roster-photo-empty"));
  card.append(
    makeElement("span", "roster-shirt-number", String(player.number)),
    photo,
    makeElement("strong", "roster-player-name", player.name),
    makeElement("small", "roster-player-role", player.role)
  );

  if (Array.isArray(player.awards) && player.awards.length > 0) {
    const trigger = makeElement("button", "roster-award-trigger", "★");
    trigger.type = "button";
    trigger.setAttribute("aria-label", `Ver destaques e prêmios de ${player.name}`);
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const existing = document.querySelector(".roster-award-popup");
      if (existing?.dataset.player === player.name) {
        existing.remove();
        trigger.setAttribute("aria-expanded", "false");
        return;
      }
      closeRosterAwardPopup();

      const popup = makeElement("section", "roster-award-popup");
      popup.dataset.player = player.name;
      popup.setAttribute("aria-label", `Destaques de ${player.name}`);
      popup.append(makeElement("strong", "roster-award-popup-title", player.name));
      const list = makeElement("ul", "roster-award-list");
      player.awards.forEach((award) => list.append(makeElement("li", "", award)));
      popup.append(list);
      const highlightsLink = makeElement("button", "roster-award-highlights-link", "Ver jogadas e destaques →");
      highlightsLink.type = "button";
      highlightsLink.addEventListener("click", () => {
        closeRosterAwardPopup();
        setAppRoute("craques", { playerId: player.id || player.name });
      });
      popup.append(highlightsLink);
      document.body.append(popup);

      const bounds = trigger.getBoundingClientRect();
      const popupBounds = popup.getBoundingClientRect();
      const left = Math.min(Math.max(12, bounds.left + bounds.width / 2 - popupBounds.width / 2), window.innerWidth - popupBounds.width - 12);
      const top = bounds.bottom + popupBounds.height + 12 <= window.innerHeight
        ? bounds.bottom + 8
        : Math.max(12, bounds.top - popupBounds.height - 8);
      popup.style.left = `${left}px`;
      popup.style.top = `${top}px`;
      trigger.setAttribute("aria-expanded", "true");
      popup.addEventListener("click", (popupEvent) => popupEvent.stopPropagation());
      popup.dataset.triggerId = trigger.id || (trigger.id = `roster-award-trigger-${Math.random().toString(36).slice(2)}`);
    });
    card.append(trigger);
  }
  return card;
}

function closeRosterAwardPopup() {
  const popup = document.querySelector(".roster-award-popup");
  if (!popup) return;
  const trigger = popup.dataset.triggerId && document.getElementById(popup.dataset.triggerId);
  trigger?.setAttribute("aria-expanded", "false");
  popup.remove();
}

document.addEventListener("click", (event) => {
  if (!event.target.closest(".roster-award-trigger, .roster-award-popup")) closeRosterAwardPopup();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeRosterAwardPopup();
});

function renderTeamRoster() {
  const lines = [
    [
      { number: 7, name: "Jogador 07", role: "Atacante" },
      { number: 9, name: "Jogador 09", role: "Atacante" },
      { number: 11, name: "Jogador 11", role: "Atacante" }
    ],
    [
      { number: 8, name: "Jogador 08", role: "Meio-campo" },
      { number: 10, name: "Jogador 10", role: "Meio-campo" },
      { number: 6, name: "Jogador 06", role: "Meio-campo" }
    ],
    [
      { number: 2, name: "Jogador 02", role: "Defesa" },
      { number: 3, name: "Jogador 03", role: "Defesa" },
      { number: 4, name: "Jogador 04", role: "Defesa" },
      { number: 5, name: "Jogador 05", role: "Defesa" }
    ],
    [{ number: 1, name: "Jogador 01", role: "Goleiro" }]
  ];
  const field = makeElement("section", "roster-field");
  field.setAttribute("aria-label", "Campo com a formação titular ilustrativa");
  field.append(
    makeElement("span", "roster-field-markings"),
    makeElement("span", "roster-goal-area roster-goal-area--top"),
    makeElement("span", "roster-goal-area roster-goal-area--bottom")
  );
  lines.forEach((playersInLine, index) => {
    const line = makeElement("div", `roster-line roster-line--${index + 1}`);
    playersInLine.forEach((player) => line.append(createRosterPlayer(player, "field")));
    field.append(line);
  });

  const reserves = makeElement("section", "roster-panel roster-reserves");
  reserves.append(makeElement("h3", "roster-panel-title", "Reservas"));
  const reserveGrid = makeElement("div", "roster-reserve-grid");
  for (let number = 12; number <= 22; number += 1) {
    reserveGrid.append(createRosterPlayer({
      number,
      name: `Jogador ${String(number).padStart(2, "0")}`,
      role: "Reserva"
    }, "reserve"));
  }
  reserves.append(reserveGrid);

  const staff = makeElement("section", "roster-panel roster-staff");
  staff.append(makeElement("h3", "roster-panel-title", "Comissão técnica"));
  const staffGrid = makeElement("div", "roster-staff-grid");
  for (let index = 1; index <= 3; index += 1) {
    staffGrid.append(createRosterPlayer({
      number: "•",
      name: `Integrante ${index}`,
      role: "Comissão"
    }, "staff"));
  }
  staff.append(staffGrid);

  const side = makeElement("div", "roster-side");
  side.append(reserves, staff);
  document.querySelector("#team-roster").replaceChildren(field, side);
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

// Monta a tela com os clubes participantes; cada cartão abre os jogos do time.
function renderParticipatingTeams() {
  const grid = document.querySelector("#participant-team-grid");
  const cards = teams.map((team) => {
    const button = makeElement("button", "participant-team-card");
    button.type = "button";
    button.setAttribute("aria-label", `Ver jogos de ${team.name}`);

    const crest = makeElement("span", "participant-team-crest", team.crest ? "" : team.short);
    crest.classList.toggle("is-cutout", hasCutoutCrest(team));
    crest.style.setProperty("--team-color", team.color);
    if (team.crest) {
      const image = document.createElement("img");
      image.src = team.crest;
      image.alt = "";
      image.loading = "lazy";
      crest.append(image);
    }

    const copy = makeElement("span", "participant-team-copy");
    copy.append(makeElement("strong", "", team.name), makeElement("small", "", "Abrir elenco →"));
    button.append(crest, copy);
    button.addEventListener("click", () => setAppRoute("time", { teamName: team.name, sourceView: "times" }));
    return button;
  });
  grid.replaceChildren(...cards);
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
    if (index < 3) row.classList.add(`is-podium-${index + 1}`);

    const position = makeElement("td", "position-cell");
    position.append(makeElement("span", "rank-badge", String(index + 1).padStart(2, "0")));
    const teamCell = makeElement("td", "team-cell");
    const crest = makeElement("span", "team-crest");
    crest.classList.toggle("is-cutout", hasCutoutCrest(team));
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
      const cell = makeElement("td", valueIndex === 0 ? "points-cell" : "");
      cell.append(valueIndex === 0 ? makeElement("span", "points-badge", String(value)) : document.createTextNode(String(value)));
      row.append(cell);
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
      crest.classList.toggle("is-cutout", hasCutoutCrest(team));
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
    card.dataset.playerId = String(player.id || player.name);
    const media = makeElement("div", "player-media");
    const highlights = Array.isArray(player.highlights) ? player.highlights : player.highlight ? [player.highlight] : [];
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
    if (highlights.length > 0) addPlayerHighlight(media, player, card, highlights[0], 0);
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
    if (highlights.length > 1) {
      const highlightStack = makeElement("section", "player-highlight-stack");
      highlightStack.append(makeElement("h4", "player-highlight-stack-title", "Mais jogadas e destaques"));
      highlights.slice(1).forEach((highlight, offset) => {
        const index = offset + 1;
        const entry = makeElement("div", "player-highlight-entry");
        entry.append(makeElement("h5", "player-highlight-entry-title", highlight.title || `Destaque ${index + 1}`));
        const highlightMedia = makeElement("div", "player-media player-highlight-entry-media");
        addPlayerHighlight(highlightMedia, player, card, highlight, index);
        entry.append(highlightMedia);
        highlightStack.append(entry);
      });
      card.append(highlightStack);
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
function addPlayerHighlight(media, player, playerCard, highlight, highlightIndex) {
  const isVideoHighlight = Boolean(highlight.video);
  const button = makeElement("button", "player-highlight-button", "▶ LANCE");
  button.type = "button";
  button.setAttribute("aria-label", `${isVideoHighlight ? "Assistir lance" : "Exibir lance fictício"} de ${player.name}`);
  button.setAttribute("aria-expanded", "false");

  const preview = makeElement("div", "player-highlight-preview");
  const playerIdentifier = Number.isInteger(player.number)
    ? player.number
    : player.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  preview.id = `player-highlight-${playerIdentifier}-${highlightIndex + 1}`;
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
    source.src = highlight.video;
    source.type = "video/mp4";
    video.append(source);
    const caption = makeElement("div", "player-highlight-video-caption");
    caption.append(makeElement("strong", "highlight-title", highlight.title));
    playbackStatus = makeElement("p", "highlight-video-status", "Não foi possível iniciar automaticamente. Use os controles do vídeo.");
    playbackStatus.hidden = true;
    caption.append(playbackStatus);
    video.addEventListener("waiting", () => {
      playbackStatus.textContent = "Carregando vídeo…";
      playbackStatus.hidden = false;
    });
    video.addEventListener("canplay", () => {
      playbackStatus.hidden = true;
    });
    video.addEventListener("error", () => {
      playbackStatus.textContent = "Não foi possível carregar o vídeo. Confira a conexão e tente novamente.";
      playbackStatus.hidden = false;
    });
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
    scene.dataset.play = highlight.animation;
    scene.setAttribute("aria-hidden", "true");
    scene.append(
      makeElement("span", "highlight-goal"),
      makeElement("span", "highlight-runner"),
      makeElement("span", "highlight-ball", "⚽")
    );
    preview.append(
      scene,
      makeElement("span", "highlight-demo-label", "LANCE FICTÍCIO · ANIMAÇÃO"),
      makeElement("strong", "highlight-title", highlight.title),
      makeElement("p", "highlight-description", highlight.description)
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
        playbackStatus.textContent = "Carregando vídeo…";
        playbackStatus.hidden = false;
        video.muted = mutedPlayback;
        video.play().catch(() => {
          playbackStatus.textContent = "Toque no botão de reprodução para iniciar o vídeo.";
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
    if (button.dataset.openOnly === "true") {
      button.dataset.openOnly = "false";
      setPlaying(true);
      return;
    }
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
    `Olá, ${sponsor.name}! Vi o perfil da sua empresa no FutBrasil Várzea Pro.`,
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
    "Olá! Tenho interesse em anunciar no FutBrasil Várzea Pro. Poderiam me apresentar as opções?",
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
  document.body.classList.toggle("is-team-roster", viewName === "time");
  const selectedNavView = viewName === "time" ? previousTeamView : viewName === "jogo" ? previousMatchView : viewName;
  viewNames.forEach((name) => {
    const section = document.querySelector(`#view-${name}`);
    const isActive = name === viewName;
    section.hidden = !isActive;
    section.classList.toggle("is-visible", isActive);
  });
  navButtons.forEach((button) => {
    const isActive = button.dataset.view === selectedNavView;
    button.classList.toggle("is-active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const title = document.querySelector(`#view-${viewName} h1`);
  if (title) document.title = `${title.textContent} — FutBrasil Várzea Pro`;
}

// Atualiza o banner com os dados do anúncio que está ativo.
function renderAd(ad) {
  document.querySelector("#ad-title").textContent = ad.title;
  document.querySelector("#ad-description").textContent = ad.description;
  const action = createWhatsAppAction(
    ad.phone,
    `Olá, ${ad.sponsor}! Vi o anúncio no FutBrasil Várzea Pro.`,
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

document.querySelector("#team-detail-back").addEventListener("click", () => history.back());
document.querySelector("#match-detail-back").addEventListener("click", () => history.back());
window.addEventListener("popstate", (event) => {
  if (pendingHomeReset) {
    pendingHomeReset = false;
    history.replaceState({ soloSagrado: true, view: "tabela", routeDepth: 0 }, "", "#tabela");
    setView("tabela");
    return;
  }
  if (event.state?.soloSagrado) restoreAppRoute(event.state);
});

// INICIALIZAÇÃO: desenha os dados primeiro e depois escolhe a tela inicial.
// Para adicionar uma nova tela, veja o passo a passo "Como adicionar uma funcionalidade" no README.
renderStandings();
renderGroupStandings();
renderParticipatingTeams();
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
const startView = "times";
history.replaceState({ soloSagrado: true, view: startView, routeDepth: 0 }, "", `#${startView}`);
setView(startView);

// Conta ate quatro em 0,8 segundo e libera o app assim que a transicao termina.
const splash = document.querySelector("#app-splash");
const splashCount = document.querySelector("#app-splash-count");
const splashDuration = 800;
const splashRemaining = Math.max(0, splashDuration - (performance.now() - appBootStartedAt));
const splashCountdown = window.setInterval(() => {
  const elapsed = performance.now() - appBootStartedAt;
  const count = Math.min(4, Math.floor(elapsed / (splashDuration / 4)) + 1);
  splashCount.textContent = String(count);
  if (elapsed >= splashDuration) window.clearInterval(splashCountdown);
}, 100);
window.setTimeout(() => {
  splash.classList.add("is-exiting");
  document.body.classList.remove("is-starting");
  document.querySelector(".app-shell").inert = false;
  window.setTimeout(() => splash.remove(), 260);
}, splashRemaining);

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
