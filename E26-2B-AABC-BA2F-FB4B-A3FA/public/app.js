const STORAGE_KEYS = {
  categories: "memora.categories.v1",
  cards: "memora.cards.v1",
  preferences: "memora.preferences.v1",
};

const API = {
  status: "/api/status",
  discordLogin: "/api/auth/discord",
};

const PALETTES = [
  { id: "bordo", name: "Bordô e rosa", dark: "#7f2146", light: "#efb3c9" },
  { id: "azul", name: "Azul e azul-claro", dark: "#244f86", light: "#91c7f2" },
  { id: "verde", name: "Verde e verde-claro", dark: "#276749", light: "#9ed9b5" },
  { id: "vermelho", name: "Vermelho e rosa", dark: "#a12f45", light: "#f0a8b8" },
  { id: "laranja", name: "Laranja e amarelo", dark: "#a95620", light: "#f7d58a" },
  { id: "roxo", name: "Roxo e lilás", dark: "#653b8d", light: "#cfb0ed" },
  { id: "marrom", name: "Marrom e bege", dark: "#76513e", light: "#d9bea7" },
  { id: "branco", name: "Branco no escuro", dark: "#a7a0a4", light: "#f7f7f7" },
  { id: "preto", name: "Preto no claro", dark: "#202020", light: "#777777" },
];

const defaultCategories = [
  { id: "geral", name: "Geral", color: "#7f2146", icon: "book" },
  { id: "portugues", name: "Português", color: "#653b8d", icon: "language" },
  { id: "biologia", name: "Biologia", color: "#276749", icon: "science" },
];

const defaultCards = [
  { id: "c1", front: "Qual é a função principal dos mitocôndrios?", back: "Produzir energia por meio da respiração celular.", categoryId: "biologia", nextReviewAt: new Date().toISOString(), intervalDays: 0, ease: 2.5 },
  { id: "c2", front: "O que é uma orações subordinada?", back: "Uma oração que depende sintaticamente de outra oração.", categoryId: "portugues", nextReviewAt: new Date().toISOString(), intervalDays: 0, ease: 2.5 },
  { id: "c3", front: "Como se define autotextualidade?", back: "É a relação de um texto consigo mesmo ou com outros textos do mesmo autor.", categoryId: "portugues", nextReviewAt: new Date().toISOString(), intervalDays: 0, ease: 2.5 },
  { id: "c4", front: "Qual molécula contém a informação genética?", back: "O DNA.", categoryId: "biologia", nextReviewAt: new Date().toISOString(), intervalDays: 0, ease: 2.5 },
  { id: "c5", front: "Em que consistem mapas mentais?", back: "Organizam ideias por relações visuais e hierarquias.", categoryId: "geral", nextReviewAt: new Date().toISOString(), intervalDays: 0, ease: 2.5 },
  { id: "c6", front: "Qual é a fórmula da velocidade média?", back: "Deslocamento dividido pelo tempo.", categoryId: "geral", nextReviewAt: new Date().toISOString(), intervalDays: 0, ease: 2.5 },
];

const state = {
  categories: readStorage(STORAGE_KEYS.categories, defaultCategories),
  cards: readStorage(STORAGE_KEYS.cards, defaultCards),
  preferences: readStorage(STORAGE_KEYS.preferences, { theme: "dark", palette: "bordo" }),
  activeCategory: "all",
  search: "",
  pages: {},
  importItems: [],
  studyQueue: [],
  studyIndex: 0,
};

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(state.categories));
  localStorage.setItem(STORAGE_KEYS.cards, JSON.stringify(state.cards));
  localStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(state.preferences));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getCategory(categoryId) {
  return state.categories.find((category) => category.id === categoryId) || state.categories[0];
}

function toast(message) {
  const region = document.getElementById("toastRegion");
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  region.appendChild(item);
  window.setTimeout(() => item.remove(), 3200);
}

function openDialog(dialog) {
  if (!dialog.open) dialog.showModal();
}

function closeDialogFromButton(button) {
  const dialog = button.closest("dialog");
  if (dialog) dialog.close();
}

function populateCategorySelects() {
  const options = state.categories.map((category) =>
    `<option value="${escapeHtml(category.id)}">${escapeHtml(category.name)}</option>`
  ).join("");
  document.getElementById("manualCategory").innerHTML = options;
  document.getElementById("importCategory").innerHTML = options;
}

function applyPreferences() {
  document.body.dataset.theme = state.preferences.theme;
  document.body.dataset.palette = state.preferences.palette;
  const palette = PALETTES.find((item) => item.id === state.preferences.palette) || PALETTES[0];
  document.documentElement.style.setProperty("--accent", palette.dark);
  document.documentElement.style.setProperty("--accent-strong", adjustColor(palette.dark, -18));
  document.documentElement.style.setProperty("--accent-soft", palette.light);

  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.classList.toggle("active", button.dataset.themeChoice === state.preferences.theme);
  });
  document.querySelectorAll("[data-palette-choice]").forEach((button) => {
    button.classList.toggle("active", button.dataset.paletteChoice === state.preferences.palette);
  });
  document.querySelector('meta[name="theme-color"]').setAttribute("content",
    state.preferences.theme === "dark" ? "#171218" : "#f7f2f5");
  saveState();
}

function adjustColor(hex, amount) {
  const value = hex.replace("#", "");
  const number = parseInt(value, 16);
  const red = Math.max(0, Math.min(255, (number >> 16) + amount));
  const green = Math.max(0, Math.min(255, ((number >> 8) & 255) + amount));
  const blue = Math.max(0, Math.min(255, (number & 255) + amount));
  return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function renderPaletteGrid() {
  const grid = document.getElementById("paletteGrid");
  grid.innerHTML = PALETTES.map((palette) => `
    <button class="palette-option" type="button" data-palette-choice="${palette.id}" aria-label="${escapeHtml(palette.name)}">
      <span style="background:${palette.dark}" title="${escapeHtml(palette.name)}"></span>
      <span style="background:${palette.light}" title="${escapeHtml(palette.name)}"></span>
    </button>
  `).join("");
  grid.querySelectorAll("[data-palette-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      state.preferences.palette = button.dataset.paletteChoice;
      applyPreferences();
    });
  });
}

function renderCategoryTabs() {
  const tabs = document.getElementById("categoryTabs");
  const allCount = state.cards.length;
  let html = `<button class="category-tab${state.activeCategory === "all" ? " active" : ""}" type="button" data-category="all">Todos · ${allCount}</button>`;
  html += state.categories.map((category) => {
    const count = state.cards.filter((card) => card.categoryId === category.id).length;
    return `<button class="category-tab${state.activeCategory === category.id ? " active" : ""}" type="button" data-category="${escapeHtml(category.id)}">${escapeHtml(category.name)} · ${count}</button>`;
  }).join("");
  tabs.innerHTML = html;
  tabs.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeCategory = button.dataset.category;
      renderCategoryTabs();
      renderDeckGroups();
    });
  });
}

function filteredCards() {
  const query = state.search.trim().toLowerCase();
  return state.cards.filter((card) => {
    const matchesCategory = state.activeCategory === "all" || card.categoryId === state.activeCategory;
    const matchesSearch = !query || card.front.toLowerCase().includes(query) || card.back.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });
}

function renderDeckGroups() {
  const container = document.getElementById("deckGroups");
  const cards = filteredCards();
  if (!cards.length) {
    container.innerHTML = `<div class="empty-state"><strong>Nenhum cartão encontrado</strong><span>Crie um cartão ou ajuste o filtro da pesquisa.</span></div>`;
    return;
  }

  const grouped = new Map();
  cards.forEach((card) => {
    const category = getCategory(card.categoryId);
    if (!grouped.has(category.id)) grouped.set(category.id, { category, cards: [] });
    grouped.get(category.id).cards.push(card);
  });

  container.innerHTML = "";
  grouped.forEach(({ category, cards: categoryCards }) => {
    const pageSize = 5;
    const page = state.pages[category.id] || 0;
    const pageCount = Math.max(1, Math.ceil(categoryCards.length / pageSize));
    const safePage = Math.min(page, pageCount - 1);
    state.pages[category.id] = safePage;
    const start = safePage * pageSize;
    const visible = categoryCards.slice(start, start + pageSize);

    const section = document.createElement("section");
    section.className = "deck-section";
    section.innerHTML = `
      <div class="deck-heading">
        <h3><span aria-hidden="true">${iconGlyph(category.icon)}</span>${escapeHtml(category.name)}</h3>
        <div class="deck-heading-actions">
          <button class="button button-secondary" type="button" data-study-category="${escapeHtml(category.id)}">Estudar</button>
        </div>
      </div>
      <div class="deck-grid">
        ${visible.map((card) => {
          const globalIndex = state.cards.findIndex((item) => item.id === card.id) + 1;
          return `<button class="deck-card" type="button" data-card-id="${escapeHtml(card.id)}" style="--category-color:${escapeHtml(category.color)}">
            <span class="deck-card-index">Cartão ${String(globalIndex).padStart(2, "0")}</span>
            <strong>${escapeHtml(card.front)}</strong>
            <span class="deck-card-meta">${nextReviewLabel(card.nextReviewAt)}</span>
          </button>`;
        }).join("")}
      </div>
      ${pageCount > 1 ? `<div class="deck-pagination" aria-label="Páginas do baralho">${Array.from({ length: pageCount }, (_, index) =>
        `<button type="button" class="${index === safePage ? "active" : ""}" data-page="${index}" data-category-page="${escapeHtml(category.id)}" aria-label="Página ${index + 1}">${index + 1}</button>`
      ).join("")}</div>` : ""}
    `;
    container.appendChild(section);
  });

  container.querySelectorAll("[data-card-id]").forEach((button) => {
    button.addEventListener("click", () => openStudy([button.dataset.cardId], 0));
  });
  container.querySelectorAll("[data-study-category]").forEach((button) => {
    button.addEventListener("click", () => openCategoryStudy(button.dataset.studyCategory));
  });
  container.querySelectorAll("[data-category-page]").forEach((button) => {
    button.addEventListener("click", () => {
      state.pages[button.dataset.categoryPage] = Number(button.dataset.page);
      renderDeckGroups();
    });
  });
}

function iconGlyph(icon) {
  const icons = { book: "▤", science: "◌", language: "文", code: "</>", history: "◷", star: "★" };
  return icons[icon] || "▤";
}

function nextReviewLabel(nextReviewAt) {
  if (!nextReviewAt) return "Sem próxima revisão";
  const date = new Date(nextReviewAt);
  if (Number.isNaN(date.getTime())) return "Sem próxima revisão";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target - today) / 86400000);
  if (diff <= 0) return "Pendente hoje";
  if (diff === 1) return "Próxima revisão: amanhã";
  return `Próxima revisão: ${target.toLocaleDateString("pt-BR")}`;
}

function renderDueSummary() {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const due = state.cards.filter((card) => !card.nextReviewAt || new Date(card.nextReviewAt) <= today);
  const summary = document.getElementById("dueSummary");
  summary.textContent = due.length === 1
    ? "1 cartão precisa ser revisado hoje."
    : `${due.length} cartões precisam ser revisados hoje.`;
  document.getElementById("startStudyButton").disabled = due.length === 0;
}

function openCategoryStudy(categoryId) {
  const cards = state.cards
    .filter((card) => card.categoryId === categoryId)
    .sort((a, b) => (new Date(a.nextReviewAt || 0) - new Date(b.nextReviewAt || 0)));
  openStudy(cards.map((card) => card.id), 0);
}

function openStudy(cardIds, index) {
  if (!cardIds.length) {
    toast("Não há cartões disponíveis para revisar.");
    return;
  }
  state.studyQueue = cardIds;
  state.studyIndex = index;
  renderStudyCard();
  openDialog(document.getElementById("studyModal"));
}

function renderStudyCard() {
  const card = state.cards.find((item) => item.id === state.studyQueue[state.studyIndex]);
  if (!card) {
    document.getElementById("studyModal").close();
    return;
  }
  const category = getCategory(card.categoryId);
  const flashcard = document.getElementById("flashcard");
  flashcard.classList.remove("flipped");
  document.getElementById("studyCardCategory").textContent = category.name;
  document.getElementById("studyCardFront").textContent = card.front;
  document.getElementById("studyCardBack").textContent = card.back;
  document.getElementById("studyProgressText").textContent =
    `${state.studyIndex + 1} de ${state.studyQueue.length}`;
  document.getElementById("studyProgressBar").style.width =
    `${((state.studyIndex + 1) / state.studyQueue.length) * 100}%`;
}

function applyLocalReview(rating) {
  const card = state.cards.find((item) => item.id === state.studyQueue[state.studyIndex]);
  if (!card) return;

  const ratingConfig = {
    difficult: { interval: 1, easeDelta: -0.15 },
    good: { interval: 3, easeDelta: 0 },
    easy: { interval: 7, easeDelta: 0.15 },
  }[rating];
  card.ease = Math.max(1.3, (card.ease || 2.5) + ratingConfig.easeDelta);
  card.intervalDays = ratingConfig.interval;
  const next = new Date();
  next.setDate(next.getDate() + ratingConfig.interval);
  card.nextReviewAt = next.toISOString();
  saveState();
  toast(`${rating === "difficult" ? "Difícil" : rating === "good" ? "Bom" : "Fácil"} · próxima revisão em ${ratingConfig.interval} dia(s).`);

  if (state.studyIndex < state.studyQueue.length - 1) {
    state.studyIndex += 1;
    renderStudyCard();
  } else {
    document.getElementById("studyModal").close();
    refreshAll();
  }
}

function deleteCard(cardId) {
  const card = state.cards.find((item) => item.id === cardId);
  if (!card) return;
  if (!window.confirm("Excluir este cartão permanentemente?")) return;
  state.cards = state.cards.filter((item) => item.id !== cardId);
  state.studyQueue = state.studyQueue.filter((id) => id !== cardId);
  saveState();
  const studyModal = document.getElementById("studyModal");
  if (studyModal.open) studyModal.close();
  refreshAll();
  toast("Cartão excluído.");
}

function renderCategoryList() {
  const list = document.getElementById("categoryList");
  list.innerHTML = state.categories.map((category) => `
    <div class="category-row" data-category-row="${escapeHtml(category.id)}">
      <span class="category-icon" style="background:${escapeHtml(category.color)}" aria-hidden="true">${iconGlyph(category.icon)}</span>
      <strong>${escapeHtml(category.name)}</strong>
      <div class="category-row-actions">
        <button class="button button-secondary" type="button" data-open-category="${escapeHtml(category.id)}">Abrir</button>
        <button class="button button-secondary" type="button" data-rename-category="${escapeHtml(category.id)}">Renomear</button>
        <button class="button button-secondary" type="button" data-move-category="${escapeHtml(category.id)}">Mover cartões</button>
        <button class="button button-secondary" type="button" data-delete-category="${escapeHtml(category.id)}">Excluir</button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-open-category]").forEach((button) => button.addEventListener("click", () => {
    state.activeCategory = button.dataset.openCategory;
    document.getElementById("categoriesModal").close();
    renderCategoryTabs();
    renderDeckGroups();
  }));
  list.querySelectorAll("[data-rename-category]").forEach((button) => button.addEventListener("click", () => {
    const category = getCategory(button.dataset.renameCategory);
    const name = window.prompt("Novo nome da categoria", category.name);
    if (!name || !name.trim()) return;
    category.name = name.trim().slice(0, 40);
    saveState();
    refreshAll();
    renderCategoryList();
  }));
  list.querySelectorAll("[data-move-category]").forEach((button) => button.addEventListener("click", () => {
    const sourceId = button.dataset.moveCategory;
    const cards = state.cards.filter((card) => card.categoryId === sourceId);
    if (!cards.length) {
      toast("Não há cartões nesta categoria.");
      return;
    }
    const destinationOptions = state.categories
      .filter((category) => category.id !== sourceId)
      .map((category, index) => `${index + 1}. ${category.name}`)
      .join("\n");
    const destinationIndex = window.prompt(`Mover todos os cartões para:\n${destinationOptions}`);
    const destinations = state.categories.filter((category) => category.id !== sourceId);
    const selected = destinations[Number(destinationIndex) - 1];
    if (!selected) return;
    cards.forEach((card) => { card.categoryId = selected.id; });
    saveState();
    refreshAll();
    renderCategoryList();
    toast(`${cards.length} cartão(ões) movido(s).`);
  }));
  list.querySelectorAll("[data-delete-category]").forEach((button) => button.addEventListener("click", () => {
    const categoryId = button.dataset.deleteCategory;
    if (state.categories.length <= 1) {
      toast("É necessário manter ao menos uma categoria.");
      return;
    }
    const categoryCards = state.cards.filter((card) => card.categoryId === categoryId);
    if (categoryCards.length && !window.confirm("Excluir a categoria? Seus cartões serão movidos para a primeira categoria disponível.")) return;
    const remaining = state.categories.filter((category) => category.id !== categoryId);
    categoryCards.forEach((card) => { card.categoryId = remaining[0].id; });
    state.categories = remaining;
    if (state.activeCategory === categoryId) state.activeCategory = "all";
    saveState();
    refreshAll();
    renderCategoryList();
  }));
}

function parseImportFile(file, text) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "json") {
    const parsed = JSON.parse(text);
    const items = Array.isArray(parsed) ? parsed : parsed.cards;
    if (!Array.isArray(items)) throw new Error("O JSON deve conter um array ou uma propriedade cards.");
    return items.map((item) => ({
      front: String(item.frente || item.front || item.pergunta || "").trim(),
      back: String(item.resposta || item.back || item.answer || "").trim(),
    })).filter((item) => item.front && item.back);
  }
  if (extension === "csv") {
    return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(1).map((line) => {
      const columns = parseCsvLine(line);
      return { front: (columns[0] || "").trim(), back: (columns[1] || "").trim() };
    }).filter((item) => item.front && item.back);
  }
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const separator = line.indexOf("|");
    if (separator < 1) return null;
    return { front: line.slice(0, separator).trim(), back: line.slice(separator + 1).trim() };
  }).filter((item) => item && item.front && item.back);
}

function parseCsvLine(line) {
  const values = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"') {
      current += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      values.push(current);
      current = "";
    } else {
      current += character;
    }
  }
  values.push(current);
  return values;
}

function renderImportPreview() {
  const preview = document.getElementById("importPreview");
  document.getElementById("previewCount").textContent =
    `${state.importItems.length} item(ns)`;
  preview.innerHTML = state.importItems.length ? state.importItems.map((item, index) => `
    <div class="preview-item" data-preview-index="${index}">
      <input type="text" value="${escapeHtml(item.front)}" aria-label="Pergunta do item ${index + 1}" data-preview-front>
      <input type="text" value="${escapeHtml(item.back)}" aria-label="Resposta do item ${index + 1}" data-preview-back>
      <button class="icon-button" type="button" data-remove-preview aria-label="Remover item ${index + 1}">×</button>
    </div>
  `).join("") : `<div class="empty-state">Nenhum cartão identificado.</div>`;

  preview.querySelectorAll("[data-preview-front]").forEach((input) => {
    input.addEventListener("input", () => {
      state.importItems[Number(input.closest("[data-preview-index]").dataset.previewIndex)].front = input.value;
      updateImportButton();
    });
  });
  preview.querySelectorAll("[data-preview-back]").forEach((input) => {
    input.addEventListener("input", () => {
      state.importItems[Number(input.closest("[data-preview-index]").dataset.previewIndex)].back = input.value;
      updateImportButton();
    });
  });
  preview.querySelectorAll("[data-remove-preview]").forEach((button) => {
    button.addEventListener("click", () => {
      state.importItems.splice(Number(button.closest("[data-preview-index]").dataset.previewIndex), 1);
      renderImportPreview();
      updateImportButton();
    });
  });
  updateImportButton();
}

function updateImportButton() {
  const valid = state.importItems.some((item) => item.front.trim() && item.back.trim());
  document.getElementById("confirmImportButton").disabled = !valid;
}

function refreshAll() {
  populateCategorySelects();
  renderCategoryTabs();
  renderDeckGroups();
  renderDueSummary();
  renderCategoryList();
}

async function loadDiscordStatus() {
  const profile = document.getElementById("discordProfile");
  profile.href = API.discordLogin;
  try {
    const response = await fetch(API.status, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("Status indisponível");
    const data = await response.json();
    if (data.sessionUser) {
      const username = data.sessionUser.username || "Usuário Discord";
      document.getElementById("discordUsername").textContent = username;
      document.getElementById("discordUserId").textContent = data.sessionUser.userId || "Discord";
      if (data.sessionUser.avatar) {
        document.getElementById("discordAvatar").innerHTML =
          `<img src="${escapeHtml(data.sessionUser.avatar)}" alt="">`;
      } else {
        document.getElementById("discordAvatar").textContent =
          username.charAt(0).toUpperCase();
      }
      profile.href = "/?logout=1";
      profile.title = "Sessão Discord ativa";
    }
  } catch {
    document.getElementById("discordUsername").textContent = "Entrar com Discord";
    document.getElementById("discordUserId").textContent = "Modo local";
  }
}

function bindCreateMenu() {
  const button = document.getElementById("createButton");
  const menu = document.getElementById("createMenu");
  button.addEventListener("click", () => {
    const isHidden = menu.hidden;
    menu.hidden = !isHidden;
    button.setAttribute("aria-expanded", String(isHidden));
  });
  document.querySelectorAll("[data-open-manual]").forEach((item) => item.addEventListener("click", () => {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    openDialog(document.getElementById("manualModal"));
  }));
  document.querySelectorAll("[data-open-import]").forEach((item) => item.addEventListener("click", () => {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    state.importItems = [];
    renderImportPreview();
    openDialog(document.getElementById("importModal"));
  }));
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".create-wrap")) {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
    }
  });
}

function bindManualForm() {
  document.getElementById("manualForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const front = document.getElementById("manualFront").value.trim();
    const back = document.getElementById("manualBack").value.trim();
    const categoryId = document.getElementById("manualCategory").value;
    if (!front || !back || !categoryId) {
      toast("Preencha a pergunta, a resposta e a categoria.");
      return;
    }
    state.cards.push({
      id: makeId("card"),
      front,
      back,
      categoryId,
      nextReviewAt: new Date().toISOString(),
      intervalDays: 0,
      ease: 2.5,
    });
    saveState();
    event.currentTarget.reset();
    document.getElementById("manualModal").close();
    refreshAll();
    toast("Cartão criado.");
  });
}

function bindImportForm() {
  document.getElementById("importFile").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast("O arquivo deve ter no máximo 2 MB.");
      event.target.value = "";
      return;
    }
    try {
      const text = await file.text();
      state.importItems = parseImportFile(file, text);
      renderImportPreview();
      if (!state.importItems.length) toast("Nenhum cartão válido foi encontrado.");
    } catch (error) {
      state.importItems = [];
      renderImportPreview();
      toast(error instanceof Error ? error.message : "Não foi possível ler o arquivo.");
    }
  });

  document.getElementById("importForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const categoryId = document.getElementById("importCategory").value;
    const validItems = state.importItems.filter((item) => item.front.trim() && item.back.trim());
    if (!categoryId || !validItems.length) {
      toast("Corrija ou adicione ao menos um cartão válido.");
      return;
    }
    validItems.forEach((item) => {
      state.cards.push({
        id: makeId("card"),
        front: item.front.trim().slice(0, 1000),
        back: item.back.trim().slice(0, 2000),
        categoryId,
        nextReviewAt: new Date().toISOString(),
        intervalDays: 0,
        ease: 2.5,
      });
    });
    saveState();
    event.currentTarget.reset();
    state.importItems = [];
    document.getElementById("importModal").close();
    refreshAll();
    toast(`${validItems.length} cartão(ões) importado(s).`);
  });
}

function bindCategoryForm() {
  document.getElementById("categoryForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("categoryName").value.trim();
    const color = document.getElementById("categoryColor").value;
    const icon = document.getElementById("categoryIcon").value;
    if (!name) return;
    state.categories.push({ id: makeId("category"), name: name.slice(0, 40), color, icon });
    saveState();
    event.currentTarget.reset();
    refreshAll();
    renderCategoryList();
    toast("Categoria criada.");
  });
}

function bindGlobalActions() {
  document.getElementById("categoriesButton").addEventListener("click", () => {
    renderCategoryList();
    openDialog(document.getElementById("categoriesModal"));
  });
  document.getElementById("settingsButton").addEventListener("click", () => {
    openDialog(document.getElementById("settingsModal"));
  });
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => closeDialogFromButton(button));
  });
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });
  document.getElementById("searchInput").addEventListener("input", (event) => {
    state.search = event.target.value;
    renderDeckGroups();
  });
  document.getElementById("startStudyButton").addEventListener("click", () => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const dueIds = state.cards
      .filter((card) => !card.nextReviewAt || new Date(card.nextReviewAt) <= today)
      .map((card) => card.id);
    openStudy(dueIds, 0);
  });
  document.getElementById("flashcard").addEventListener("click", (event) => {
    event.currentTarget.classList.toggle("flipped");
  });
  document.querySelectorAll("[data-rating]").forEach((button) => {
    button.addEventListener("click", () => applyLocalReview(button.dataset.rating));
  });
  document.getElementById("deleteStudyCard").addEventListener("click", () => {
    const card = state.cards.find((item) => item.id === state.studyQueue[state.studyIndex]);
    if (card) deleteCard(card.id);
  });
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      state.preferences.theme = button.dataset.themeChoice;
      applyPreferences();
    });
  });
}

function initialize() {
  applyPreferences();
  renderPaletteGrid();
  applyPreferences();
  bindCreateMenu();
  bindManualForm();
  bindImportForm();
  bindCategoryForm();
  bindGlobalActions();
  refreshAll();
  loadDiscordStatus();
}

initialize();
