/* =========================================================================
   HyRadio — TUI Deck Application Logic
   ========================================================================= */

const DEFAULT_STATIONS = [
  {
    name: "Aspen Radio 102.3",
    url: "https://playerservices.streamtheworld.com/api/livestream-redirect/ASPEN.mp3",
    tags: "Classics",
    country: "AR",
    homepage: "https://fmaspen.com/",
    color: "none"
  },
  {
    name: "Infobae 97.1",
    url: "https://playerservices.streamtheworld.com/api/livestream-redirect/INFOBAE.mp3",
    tags: "News",
    country: "AR",
    homepage: "https://www.infobae.com/",
    color: "none"
  },
  {
    name: "Public Radio (NPR)",
    url: "https://npr-ice.streamguys1.com/live.mp3",
    tags: "News",
    country: "US",
    homepage: "https://www.npr.org/",
    color: "none"
  },
  {
    name: "Radio Swiss Classic",
    url: "https://stream.srg-ssr.ch/m/rsc_de/mp3_128",
    tags: "Classical",
    country: "CH",
    homepage: "https://www.radioswissclassic.ch/",
    color: "none"
  },
  {
    name: "Chillhop Radio (Lo-Fi)",
    url: "https://stream.zeno.fm/f3wvbbqmdg8uv",
    tags: "Lo-Fi",
    country: "NL",
    homepage: "https://chillhop.com/",
    color: "none"
  },
  {
    name: "Ambient Sleeping Pill",
    url: "https://radio.stereoscenic.com/asp-s",
    tags: "Ambient",
    country: "US",
    homepage: "https://ambientsleepingpill.com/",
    color: "none"
  },
  {
    name: "BBC World Service",
    url: "https://stream.live.vc.bbcmedia.co.uk/bbc_world_service",
    tags: "News",
    country: "GB",
    homepage: "https://www.bbc.co.uk/sounds/play/live:bbc_world_service",
    color: "none"
  }
];

const THEMES = [
  { id: "phosphor-p4", name: "Fósforo P4", themeColor: "#050608", swatches: ["#050608", "#0a0c10", "#edf4ff", "#9db8e0"] },
  { id: "miami-night", name: "Miami Night", themeColor: "#0e071c", swatches: ["#0e071c", "#160c2b", "#ff3ea5", "#1de9ff"] },
  { id: "rose-gold", name: "Rose Gold", themeColor: "#1e191a", swatches: ["#1e191a", "#2d2326", "#e6b981", "#d49bb9"] },
  { id: "sonar-abyss", name: "Sonar Abyss", themeColor: "#041318", swatches: ["#041318", "#0d2e38", "#2cf5c6", "#56ccf2"] },
  { id: "crt-phosphor", name: "Fósforo Verde", themeColor: "#050b07", swatches: ["#050b07", "#08120b", "#39ff7a", "#b4ff57"] },
  { id: "amber-vfd", name: "Amber VFD", themeColor: "#0d0a07", swatches: ["#0d0a07", "#15100b", "#ffb347", "#4deeea"] },
  { id: "tokyo-midnight", name: "Tokyo Midnight", themeColor: "#0c101b", swatches: ["#0c101b", "#121827", "#63d2ff", "#ff6b9d"] },
  { id: "cassette-warm", name: "Tape Deck '84", themeColor: "#181311", swatches: ["#181311", "#221b18", "#ef7d45", "#ecc065"] },
  { id: "braun-lab", name: "Braun Lab", themeColor: "#1c1f1d", swatches: ["#e4e4df", "#161b18", "#ff5a1f", "#6effb8"] },
  { id: "eink-paper", name: "E-Ink Paper", themeColor: "#f4f1ea", swatches: ["#f4f1ea", "#fbf9f4", "#181715", "#d9381e"] },
  { id: "dmg-pocket", name: "Pocket LCD", themeColor: "#1f2419", swatches: ["#c4cfa1", "#9eac78", "#4d533c", "#1f2419"] },
  { id: "arctic-frost", name: "Arctic Frost", themeColor: "#eef2f7", swatches: ["#eef2f7", "#ffffff", "#2563eb", "#059669"] }
];

// =========================================================================
// STATE
// =========================================================================
let favoriteStations = [];
let allStations = [];
let directoryByUrl = new Map();
let directoryByName = new Map();

let currentIndex = -1;
let previewStation = null;
let focusedIndex = -1;
let activeColorFilter = "all";
let draggedIndex = null;
let sortTimeout = null;
let toastTimeout = null;
let pendingDeleteIndex = -1;

let lastSavedVolume = 0.65;
let currentStreamState = "stopped";

// DOM references
const audioPlayer = document.getElementById("audio-player");
const listElement = document.getElementById("station-list");
const stationCountEl = document.getElementById("station-count");
const directoryStatsEl = document.getElementById("directory-stats");
const currentStationText = document.getElementById("current-station");
const streamBadge = document.getElementById("stream-badge");
const streamStatusText = document.getElementById("stream-status-text");
const displayEq = document.getElementById("display-eq");
const nowPlayingBadge = document.getElementById("now-playing-badge");
const nowPlayingMeta = document.getElementById("now-playing-meta");
const nowPlayingHomepage = document.getElementById("now-playing-homepage");
const volumeSlider = document.getElementById("volume-slider");
const volumeText = document.getElementById("volume-text");
const volMuteBtn = document.getElementById("vol-mute-btn");
const playBtn = document.getElementById("play-btn");
const stopBtn = document.getElementById("stop-btn");
const searchInput = document.getElementById("search-input");
const searchResultsEl = document.getElementById("search-results");
const clearSearchBtn = document.getElementById("btn-clear-search");
const themePopover = document.getElementById("theme-popover");
const themePopoverGrid = document.getElementById("theme-popover-grid");
const themeTrigger = document.getElementById("theme-trigger");
const themeTriggerName = document.getElementById("theme-trigger-name");
const toastEl = document.getElementById("tui-toast");

// Modals
const modalBackdrop = document.getElementById("modal-backdrop");
const modalStation = document.getElementById("modal-station");
const modalConfirm = document.getElementById("modal-confirm");
const modalShortcuts = document.getElementById("modal-shortcuts");

// =========================================================================
// INITIALIZATION & LOCAL JSON INDEXING
// =========================================================================
async function initApp() {
  // Load favorites or defaults
  try {
    const saved = localStorage.getItem("favorites");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        favoriteStations = parsed;
      }
    }
  } catch (err) {
    console.warn("Error leyendo favoritos:", err);
  }

  if (favoriteStations.length === 0) {
    favoriteStations = DEFAULT_STATIONS.map(s => ({ ...s }));
    saveStations();
  }

  // Sync theme UI with documentElement attribute
  const activeTheme = document.documentElement.getAttribute("data-theme") || "phosphor-p4";
  buildThemePopover();
  applyTheme(activeTheme, false);

  // Load volume & render deck
  loadVolume();
  renderStations();
  updateNowPlayingDisplay();
  bindEvents();
  setupMediaSession();
  updatePomoDisplay();

  // Load local estacioneslimpias.json directory
  await loadLocalDirectory();
}

async function loadLocalDirectory() {
  try {
    const response = await fetch("estacioneslimpias.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    allStations = await response.json();

    const countries = new Set();
    directoryByUrl = new Map();
    directoryByName = new Map();

    for (const s of allStations) {
      if (s.iso_3166_1) countries.add(s.iso_3166_1);
      if (s.url_stream) directoryByUrl.set(s.url_stream.trim().toLowerCase(), s);
      if (s.name) directoryByName.set(s.name.trim().toLowerCase(), s);
    }

    if (directoryStatsEl) {
      directoryStatsEl.textContent = `┌─ DIRECTORIO LOCAL // ${allStations.length.toLocaleString("es-AR")} EMISORAS · ${countries.size} PAÍSES`;
    }

    // Enrich currently displayed station metadata if already playing
    updateNowPlayingDisplay();
  } catch (error) {
    console.warn("> ADVERTENCIA: No se pudo cargar estacioneslimpias.json", error);
    if (directoryStatsEl) {
      directoryStatsEl.textContent = "┌─ DIRECTORIO LOCAL // NO DISPONIBLE (USÁ SERVIDOR HTTP O GITHUB PAGES)";
    }
  }
}

document.addEventListener("DOMContentLoaded", initApp);

// =========================================================================
// UTILITIES, LOCAL ENRICHMENT & TOAST
// =========================================================================
function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = `> ${message}`;
  toastEl.classList.remove("is-hidden");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add("is-hidden");
  }, 2400);
}

function saveStations() {
  localStorage.setItem("favorites", JSON.stringify(favoriteStations));
}

function getActiveStation() {
  if (previewStation) return previewStation;
  if (currentIndex >= 0 && currentIndex < favoriteStations.length) {
    return favoriteStations[currentIndex];
  }
  return null;
}

function lookupLocalDirectory(station) {
  if (!station) return null;
  if (station.url) {
    const byUrl = directoryByUrl.get(station.url.trim().toLowerCase());
    if (byUrl) return byUrl;
  }
  if (station.name) {
    const byName = directoryByName.get(station.name.trim().toLowerCase());
    if (byName) return byName;
  }
  return null;
}

function getEnrichedMetadata(station) {
  if (!station) return { metaText: "Seleccioná una emisora o presioná Espacio", homepage: "" };
  const localMatch = lookupLocalDirectory(station);

  const country = (station.country || (localMatch && localMatch.iso_3166_1) || "").toUpperCase();
  const rawTags = station.tags || (localMatch && localMatch.tags) || "";
  const cleanTags = rawTags
    .split(",")
    .map(t => t.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(" · ");

  const rawHome = (station.homepage || (localMatch && localMatch.url_homepage) || "").trim();
  const safeHome = /^https?:\/\//i.test(rawHome) ? rawHome : "";

  const parts = [];
  if (country) parts.push(country);
  if (cleanTags) parts.push(cleanTags);
  if (previewStation && station === previewStation) parts.push("PREVIEW");

  return {
    metaText: parts.length > 0 ? parts.join(" · ") : "STREAM EN VIVO",
    homepage: safeHome
  };
}

function updateDocumentTitle() {
  const station = getActiveStation();
  let prefix = "";
  if (isRunning) {
    const m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
    const s = String(timeLeft % 60).padStart(2, "0");
    prefix = `(${m}:${s}) `;
  }
  if (currentStreamState === "online" && station) {
    document.title = `${prefix}▶ ${station.name} — HyRadio`;
  } else {
    document.title = `${prefix}HyRadio`;
  }
}

// =========================================================================
// THEME ENGINE & VISUAL SWATCH POPOVER
// =========================================================================
function buildThemePopover() {
  if (!themePopoverGrid) return;
  themePopoverGrid.innerHTML = "";

  THEMES.forEach(t => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-option-btn";
    btn.dataset.themeId = t.id;

    const label = document.createElement("span");
    label.textContent = t.name;

    const swatches = document.createElement("div");
    swatches.className = "theme-swatches";
    t.swatches.forEach(hex => {
      const chip = document.createElement("span");
      chip.className = "theme-swatch-chip";
      chip.style.backgroundColor = hex;
      swatches.appendChild(chip);
    });

    btn.appendChild(label);
    btn.appendChild(swatches);
    btn.addEventListener("click", () => {
      applyTheme(t.id, true);
      closeThemePopover();
    });
    themePopoverGrid.appendChild(btn);
  });
}

function applyTheme(themeId, announce = false) {
  const theme = THEMES.find(t => t.id === themeId) || THEMES[0];
  document.documentElement.setAttribute("data-theme", theme.id);
  localStorage.setItem("hyradio_theme", theme.id);
  localStorage.setItem("webradio_theme", theme.id);

  if (themeTriggerName) themeTriggerName.textContent = theme.name;
  const metaColor = document.getElementById("meta-theme-color");
  if (metaColor) metaColor.setAttribute("content", theme.themeColor);

  if (themePopoverGrid) {
    themePopoverGrid.querySelectorAll(".theme-option-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.themeId === theme.id);
    });
  }

  if (announce) showToast(`Tema: ${theme.name}`);
}

function cycleTheme(step) {
  const currentId = document.documentElement.getAttribute("data-theme") || THEMES[0].id;
  const idx = THEMES.findIndex(t => t.id === currentId);
  const nextIdx = (idx + step + THEMES.length) % THEMES.length;
  applyTheme(THEMES[nextIdx].id, true);
}

function toggleThemePopover() {
  const isOpen = !themePopover.classList.contains("is-hidden");
  if (isOpen) {
    closeThemePopover();
  } else {
    themePopover.classList.remove("is-hidden");
    themeTrigger.setAttribute("aria-expanded", "true");
  }
}

function closeThemePopover() {
  if (!themePopover) return;
  themePopover.classList.add("is-hidden");
  if (themeTrigger) themeTrigger.setAttribute("aria-expanded", "false");
}

// =========================================================================
// TABS & COLOR FILTERS
// =========================================================================
function switchTab(tabName) {
  const isStations = tabName === "stations";
  document.getElementById("tab-stations").classList.toggle("is-active", isStations);
  document.getElementById("tab-stations").setAttribute("aria-selected", String(isStations));
  document.getElementById("tab-discover").classList.toggle("is-active", !isStations);
  document.getElementById("tab-discover").setAttribute("aria-selected", String(!isStations));

  document.getElementById("panel-stations").classList.toggle("is-hidden", !isStations);
  document.getElementById("panel-discover").classList.toggle("is-hidden", isStations);

  if (!isStations && searchInput) {
    setTimeout(() => searchInput.focus(), 40);
  }
}

function setColorFilter(filter) {
  activeColorFilter = filter;
  document.querySelectorAll("#color-filters .tui-filter-btn").forEach(btn => {
    btn.classList.toggle("is-active", btn.dataset.filter === filter);
  });
  renderStations();
}

// =========================================================================
// STATION LIST RENDERING, REORDERING & PRIORITY BADGES
// =========================================================================
function reorderStations(fromIndex, toIndex) {
  const movedItem = favoriteStations.splice(fromIndex, 1)[0];
  favoriteStations.splice(toIndex, 0, movedItem);

  if (currentIndex === fromIndex) {
    currentIndex = toIndex;
  } else if (currentIndex > fromIndex && currentIndex <= toIndex) {
    currentIndex--;
  } else if (currentIndex < fromIndex && currentIndex >= toIndex) {
    currentIndex++;
  }

  saveStations();
  renderStations();
}

function renderStations() {
  if (!listElement) return;
  listElement.innerHTML = "";
  if (stationCountEl) stationCountEl.textContent = `(${favoriteStations.length})`;

  const visibleEntries = favoriteStations
    .map((station, index) => ({ station, index }))
    .filter(({ station }) => activeColorFilter === "all" || (station.color || "none") === activeColorFilter);

  if (visibleEntries.length === 0) {
    const empty = document.createElement("li");
    empty.className = "tui-empty-hint";
    empty.textContent = activeColorFilter === "all"
      ? "> No hay emisoras guardadas. Agregá una con [+ Nueva] o desde 02. DESCUBRIR."
      : "> Ninguna emisora tiene esta etiqueta de prioridad.";
    listElement.appendChild(empty);
    return;
  }

  visibleEntries.forEach(({ station, index }, displayPos) => {
    const stationColor = station.color || "none";
    const isActive = index === currentIndex && !previewStation;
    const isFocused = index === focusedIndex;

    const li = document.createElement("li");
    li.className = "station-item";
    li.draggable = true;
    li.dataset.index = String(index);

    if (isActive) li.classList.add("active-station");
    if (isFocused && !isActive) li.classList.add("is-focused");

    // Drag & Drop within same color priority group
    li.addEventListener("dragstart", e => {
      draggedIndex = index;
      e.dataTransfer.effectAllowed = "move";
      li.classList.add("is-dragging");
    });

    li.addEventListener("dragover", e => {
      if (draggedIndex !== null) {
        const draggedColor = favoriteStations[draggedIndex].color || "none";
        if (draggedColor === stationColor) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          li.classList.add("drop-target");
        }
      }
    });

    li.addEventListener("dragleave", () => li.classList.remove("drop-target"));

    li.addEventListener("drop", e => {
      e.preventDefault();
      li.classList.remove("drop-target");
      if (draggedIndex !== null && draggedIndex !== index) {
        reorderStations(draggedIndex, index);
      }
    });

    li.addEventListener("dragend", () => {
      draggedIndex = null;
      li.classList.remove("is-dragging");
    });

    // Click row to tune
    li.addEventListener("click", () => selectStation(index));

    // Left section
    const leftDiv = document.createElement("div");
    leftDiv.className = "station-left";

    const badgeSpan = document.createElement("span");
    badgeSpan.className = `badge-color badge-${stationColor}`;
    badgeSpan.title = "Clic para cambiar prioridad de color";
    badgeSpan.addEventListener("click", e => {
      e.stopPropagation();
      toggleBadge(index, badgeSpan);
    });

    const numSpan = document.createElement("span");
    numSpan.className = "station-num";
    numSpan.textContent = isActive ? "▸" : `${String(displayPos + 1).padStart(2, "0")}.`;

    const textSpan = document.createElement("span");
    textSpan.className = "station-text";
    textSpan.textContent = station.name;
    textSpan.title = station.name;

    leftDiv.appendChild(badgeSpan);
    leftDiv.appendChild(numSpan);
    leftDiv.appendChild(textSpan);

    if (station.tags) {
      const tagSpan = document.createElement("span");
      tagSpan.className = "station-tag";
      tagSpan.textContent = `[${station.tags}]`;
      leftDiv.appendChild(tagSpan);
    }

    // Right actions
    const actionDiv = document.createElement("div");
    actionDiv.className = "station-actions";

    if (isActive && currentStreamState === "online") {
      const miniEq = document.createElement("div");
      miniEq.className = "eq-bars";
      miniEq.innerHTML = `<span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span>`;
      actionDiv.appendChild(miniEq);
    }

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "action-btn btn-edit";
    editBtn.textContent = "[E]";
    editBtn.title = "Editar emisora";
    editBtn.addEventListener("click", e => {
      e.stopPropagation();
      openStationModal(index);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "action-btn btn-delete";
    deleteBtn.textContent = "[X]";
    deleteBtn.title = "Eliminar emisora";
    deleteBtn.addEventListener("click", e => {
      e.stopPropagation();
      openDeleteConfirm(index);
    });

    actionDiv.appendChild(editBtn);
    actionDiv.appendChild(deleteBtn);

    li.appendChild(leftDiv);
    li.appendChild(actionDiv);
    listElement.appendChild(li);
  });
}

function toggleBadge(index, badgeElement) {
  const cycle = ["none", "red", "blue", "yellow"];
  const station = favoriteStations[index];
  const currentColor = station.color || "none";
  const newColor = cycle[(cycle.indexOf(currentColor) + 1) % cycle.length];

  station.color = newColor;
  saveStations();
  badgeElement.className = `badge-color badge-${newColor}`;

  clearTimeout(sortTimeout);
  sortTimeout = setTimeout(() => {
    const currentPlayingUrl = currentIndex !== -1 && favoriteStations[currentIndex]
      ? favoriteStations[currentIndex].url
      : null;

    const priority = { red: 1, blue: 2, yellow: 3, none: 4 };
    favoriteStations.sort((a, b) => priority[a.color || "none"] - priority[b.color || "none"]);

    if (currentPlayingUrl) {
      currentIndex = favoriteStations.findIndex(s => s.url === currentPlayingUrl);
    }

    saveStations();
    renderStations();
  }, 1200);
}

// =========================================================================
// PLAYBACK, SINGLE NOW PLAYING DISPLAY & STREAM STATE
// =========================================================================
function selectStation(index) {
  if (index < 0 || index >= favoriteStations.length) return;
  currentIndex = index;
  focusedIndex = index;
  previewStation = null;

  const station = favoriteStations[index];
  audioPlayer.pause();
  audioPlayer.src = station.url;

  renderStations();
  updateNowPlayingDisplay();
  playRadio();
}

function playRadio() {
  if (!audioPlayer.getAttribute("src")) {
    if (favoriteStations.length > 0) {
      selectStation(0);
      return;
    }
    showToast("Ninguna emisora seleccionada.");
    return;
  }

  setStreamState("connecting");
  audioPlayer.play().catch(err => {
    setStreamState("error");
    showToast("No se pudo conectar al stream (verificá HTTPS/URL)");
    console.error("Fallo al reproducir:", err);
  });
}

function stopRadio() {
  audioPlayer.pause();
  setStreamState("stopped");
}

function setStreamState(state) {
  currentStreamState = state;
  if (streamBadge) {
    streamBadge.classList.remove("state-stopped", "state-connecting", "state-online", "state-error");
    streamBadge.classList.add(`state-${state}`);
  }

  const labels = {
    connecting: "CONECTANDO...",
    online: "EN LÍNEA",
    error: "ERROR",
    stopped: "DETENIDO"
  };
  if (streamStatusText) streamStatusText.textContent = labels[state] || "DETENIDO";

  const isPlaying = state === "online";
  if (displayEq) displayEq.classList.toggle("eq-paused", !isPlaying);
  if (stopBtn) stopBtn.classList.toggle("is-playing", isPlaying || state === "connecting");
  if (playBtn) playBtn.textContent = isPlaying ? "[ ❚❚ Pausa ]" : "[ ▶ Play ]";

  updateNowPlayingDisplay();
  updateMediaSession();
  updateDocumentTitle();
  renderStations();
}

function updateNowPlayingDisplay() {
  const station = getActiveStation();
  const { metaText, homepage } = getEnrichedMetadata(station);

  if (nowPlayingMeta) nowPlayingMeta.textContent = metaText;

  if (nowPlayingHomepage) {
    if (station && homepage) {
      nowPlayingHomepage.href = homepage;
      nowPlayingHomepage.classList.remove("is-hidden");
    } else {
      nowPlayingHomepage.classList.add("is-hidden");
    }
  }

  if (currentStationText) {
    const title = station ? station.name : "Ninguna radio seleccionada";
    currentStationText.textContent = title;
    currentStationText.title = title;
  }

  if (!nowPlayingBadge) return;
  if (currentStreamState === "online") {
    nowPlayingBadge.textContent = "♪ SUENA AHORA";
    nowPlayingBadge.classList.add("is-live");
  } else if (currentStreamState === "connecting") {
    nowPlayingBadge.textContent = "SINCRONIZANDO";
    nowPlayingBadge.classList.remove("is-live");
  } else if (currentStreamState === "error") {
    nowPlayingBadge.textContent = "ERROR DE SEÑAL";
    nowPlayingBadge.classList.remove("is-live");
  } else {
    nowPlayingBadge.textContent = "EN ESPERA";
    nowPlayingBadge.classList.remove("is-live");
  }
}

// Native audio events
audioPlayer.addEventListener("loadstart", () => {
  if (audioPlayer.getAttribute("src")) setStreamState("connecting");
});
audioPlayer.addEventListener("waiting", () => setStreamState("connecting"));
audioPlayer.addEventListener("playing", () => setStreamState("online"));
audioPlayer.addEventListener("pause", () => setStreamState("stopped"));
audioPlayer.addEventListener("ended", () => setStreamState("stopped"));
audioPlayer.addEventListener("error", () => setStreamState("error"));

// =========================================================================
// OS MEDIA SESSION API (Lock screen & media keys)
// =========================================================================
function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.setActionHandler("play", () => playRadio());
  navigator.mediaSession.setActionHandler("pause", () => stopRadio());
  navigator.mediaSession.setActionHandler("stop", () => stopRadio());
  navigator.mediaSession.setActionHandler("previoustrack", () => {
    if (favoriteStations.length === 0) return;
    const prev = currentIndex <= 0 ? favoriteStations.length - 1 : currentIndex - 1;
    selectStation(prev);
  });
  navigator.mediaSession.setActionHandler("nexttrack", () => {
    if (favoriteStations.length === 0) return;
    const next = (currentIndex + 1) % favoriteStations.length;
    selectStation(next);
  });
}

function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const station = getActiveStation();
  navigator.mediaSession.playbackState = currentStreamState === "online" ? "playing" : "paused";
  if (station && typeof MediaMetadata !== "undefined") {
    const { metaText } = getEnrichedMetadata(station);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: station.name,
      artist: metaText,
      album: "HyRadio"
    });
  }
}

// =========================================================================
// HIGH-VISIBILITY VOLUME BAR & MUTE
// =========================================================================
function syncVolumeUI(val) {
  const clamped = Math.max(0, Math.min(1, Number(val)));
  const pct = Math.round(clamped * 100);
  audioPlayer.volume = clamped;

  if (volumeSlider) {
    volumeSlider.value = String(clamped);
    volumeSlider.style.setProperty("--vol", `${pct}%`);
  }
  if (volumeText) {
    volumeText.textContent = `[${String(pct).padStart(3, " ")}%]`;
  }
  if (volMuteBtn) {
    volMuteBtn.textContent = pct === 0 ? "MUTE" : "VOL";
    volMuteBtn.classList.toggle("is-muted", pct === 0);
  }
}

function loadVolume() {
  const saved = parseFloat(localStorage.getItem("webradio_volume"));
  const initial = Number.isFinite(saved) ? saved : 0.65;
  if (initial > 0) lastSavedVolume = initial;
  syncVolumeUI(initial);
}

function toggleMute() {
  if (audioPlayer.volume > 0.001) {
    lastSavedVolume = audioPlayer.volume;
    syncVolumeUI(0);
    localStorage.setItem("webradio_volume", "0");
    showToast("Audio silenciado");
  } else {
    const restore = lastSavedVolume > 0.05 ? lastSavedVolume : 0.65;
    syncVolumeUI(restore);
    localStorage.setItem("webradio_volume", String(restore));
    showToast(`Volumen restaurado (${Math.round(restore * 100)}%)`);
  }
}

// =========================================================================
// WORLD RADIO SEARCH & RANDOM DISCOVERY (estacioneslimpias.json)
// =========================================================================
function renderSearchList(results) {
  if (!searchResultsEl) return;
  searchResultsEl.innerHTML = "";

  if (results.length === 0) {
    const empty = document.createElement("div");
    empty.className = "tui-empty-hint";
    empty.textContent = "> No se encontraron emisoras para esa búsqueda.";
    searchResultsEl.appendChild(empty);
    return;
  }

  results.forEach(station => {
    const streamUrl = station.url_stream;
    const exists = favoriteStations.some(f => f.url === streamUrl);

    const row = document.createElement("div");
    row.className = "search-result-row";

    const info = document.createElement("div");
    info.className = "search-result-name";
    info.title = station.name;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = station.name;

    const metaSpan = document.createElement("span");
    metaSpan.className = "search-result-meta";
    const country = station.iso_3166_1 || "??";
    const tagPreview = station.tags ? ` · ${station.tags.split(",")[0].trim()}` : "";
    metaSpan.textContent = ` (${country}${tagPreview})`;

    info.appendChild(nameSpan);
    info.appendChild(metaSpan);

    const actions = document.createElement("div");
    actions.className = "search-result-actions";

    const previewBtn = document.createElement("button");
    previewBtn.type = "button";
    previewBtn.className = "action-btn";
    previewBtn.style.color = "var(--hr-accent)";
    previewBtn.textContent = "[Escuchar]";
    previewBtn.addEventListener("click", () => previewFromSearch(station));

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "action-btn";
    toggleBtn.style.color = exists ? "var(--hr-danger)" : "var(--hr-live)";
    toggleBtn.textContent = exists ? "[- Quitar]" : "[+ Agregar]";
    toggleBtn.addEventListener("click", () => {
      if (exists) {
        removeStationByUrl(streamUrl);
      } else {
        addStationFromDirectory(station);
      }
      renderSearchList(results);
    });

    actions.appendChild(previewBtn);
    actions.appendChild(toggleBtn);
    row.appendChild(info);
    row.appendChild(actions);
    searchResultsEl.appendChild(row);
  });
}

function runDirectorySearch() {
  const query = (searchInput.value || "").trim().toLowerCase();
  if (clearSearchBtn) clearSearchBtn.classList.toggle("is-hidden", query.length === 0);

  if (query.length < 2) {
    searchResultsEl.innerHTML = `<div class="tui-empty-hint">&gt; Escribí al menos 2 letras para buscar en miles de emisoras o tocá [?] 25 al azar.</div>`;
    return;
  }

  if (allStations.length === 0) {
    searchResultsEl.innerHTML = `<div class="tui-empty-hint">&gt; Cargando base local estacioneslimpias.json...</div>`;
    return;
  }

  const invalidExts = [".pls", ".m3u", ".asx"];
  const results = [];
  for (let i = 0; i < allStations.length && results.length < 25; i++) {
    const s = allStations[i];
    const url = (s.url_stream || "").toLowerCase();
    if (!url || invalidExts.some(ext => url.endsWith(ext))) continue;
    const nameMatch = (s.name || "").toLowerCase().includes(query);
    const countryMatch = (s.iso_3166_1 || "").toLowerCase().includes(query);
    const tagMatch = (s.tags || "").toLowerCase().includes(query);
    if (nameMatch || countryMatch || tagMatch) {
      results.push(s);
    }
  }

  renderSearchList(results);
}

function discoverRandomStations() {
  if (allStations.length === 0) {
    searchResultsEl.innerHTML = `<div class="tui-empty-hint">&gt; [ERROR] La base de datos local aún no ha cargado.</div>`;
    return;
  }
  const invalidExts = [".pls", ".m3u", ".asx"];
  const picked = [];
  let attempts = 0;
  while (picked.length < 25 && attempts < 200) {
    attempts++;
    const s = allStations[Math.floor(Math.random() * allStations.length)];
    const url = (s.url_stream || "").toLowerCase();
    if (!url || invalidExts.some(ext => url.endsWith(ext))) continue;
    if (!picked.includes(s)) picked.push(s);
  }
  renderSearchList(picked);
  showToast("25 frecuencias globales al azar");
}

function previewFromSearch(station) {
  currentIndex = -1;
  previewStation = {
    name: station.name,
    url: station.url_stream,
    tags: station.tags ? station.tags.split(",")[0].trim() : "",
    country: station.iso_3166_1 || "",
    homepage: station.url_homepage || ""
  };
  audioPlayer.pause();
  audioPlayer.src = previewStation.url;
  renderStations();
  updateNowPlayingDisplay();
  playRadio();
}

function addStationFromDirectory(station) {
  favoriteStations.push({
    name: station.name,
    url: station.url_stream,
    tags: station.tags ? station.tags.split(",")[0].trim() : "",
    country: station.iso_3166_1 || "",
    homepage: station.url_homepage || "",
    color: "none"
  });
  saveStations();
  renderStations();
  showToast(`Agregada: ${station.name}`);
}

function removeStationByUrl(url) {
  const index = favoriteStations.findIndex(s => s.url === url);
  if (index === -1) return;
  const removed = favoriteStations.splice(index, 1)[0];
  if (currentIndex === index) {
    stopRadio();
    currentIndex = -1;
  } else if (currentIndex > index) {
    currentIndex--;
  }
  saveStations();
  renderStations();
  updateNowPlayingDisplay();
  showToast(`Eliminada: ${removed.name}`);
}

// =========================================================================
// BACKUP EXPORT / IMPORT
// =========================================================================
function exportStations() {
  const dataStr = JSON.stringify(favoriteStations, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "hyradio_backup.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("Respaldo guardado (hyradio_backup.json)");
}

function importStations(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const importedData = JSON.parse(e.target.result);
      if (Array.isArray(importedData)) {
        favoriteStations = importedData;
        saveStations();
        stopRadio();
        currentIndex = -1;
        previewStation = null;
        renderStations();
        updateNowPlayingDisplay();
        showToast(`Importadas ${importedData.length} emisoras`);
      } else {
        showToast("EXCEPCIÓN: Formato JSON inválido");
      }
    } catch {
      showToast("EXCEPCIÓN: Archivo JSON inválido");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

// =========================================================================
// THEMED CONSOLE MODALS
// =========================================================================
function closeAllModals() {
  modalBackdrop.classList.add("is-hidden");
  [modalStation, modalConfirm, modalShortcuts].forEach(m => m.classList.add("is-hidden"));
  pendingDeleteIndex = -1;
}

function openModal(modalEl) {
  closeThemePopover();
  closeAllModals();
  modalBackdrop.classList.remove("is-hidden");
  modalEl.classList.remove("is-hidden");
}

function openStationModal(index = -1) {
  const isEdit = index >= 0 && index < favoriteStations.length;
  document.getElementById("modal-station-title").textContent = isEdit ? "> EDITAR EMISORA" : "> AGREGAR EMISORA PERSONALIZADA";
  document.getElementById("form-station-index").value = String(index);

  const st = isEdit ? favoriteStations[index] : { name: "", url: "", tags: "", country: "", homepage: "" };
  document.getElementById("form-station-name").value = st.name || "";
  document.getElementById("form-station-url").value = st.url || "";
  document.getElementById("form-station-tags").value = st.tags || "";
  document.getElementById("form-station-country").value = st.country || "";
  document.getElementById("form-station-homepage").value = st.homepage || "";

  openModal(modalStation);
  setTimeout(() => document.getElementById("form-station-name").focus(), 30);
}

function openDeleteConfirm(index) {
  const st = favoriteStations[index];
  if (!st) return;
  pendingDeleteIndex = index;
  document.getElementById("modal-confirm-text").textContent = `¿Eliminar [ ${st.name} ] de tu lista de emisoras?`;
  openModal(modalConfirm);
}

// =========================================================================
// POMODORO TIMER, AUDIO DUCKING & WEB AUDIO CHIME FALLBACK
// =========================================================================
const alertAudio = new Audio("./assets/sounds/notificacion.mp3");
alertAudio.preload = "auto";

let workTime = 20 * 60;
const breakTime = 5 * 60;
let timeLeft = workTime;
let isRunning = false;
let isBreak = false;
let endTime = null;
let timerId = null;

const pomoContainer = document.getElementById("pomodoro");
const pomoDisplayTime = document.getElementById("pomo-time");
const pomoDisplayMode = document.getElementById("pomo-mode");
const pomoToggleBtn = document.getElementById("pomo-toggle");
const pomoResetBtn = document.getElementById("pomo-reset");
const pomoAsciiEl = document.getElementById("pomo-ascii");
const pomoPresetBtns = document.querySelectorAll(".pomo-preset");

function fadeVolume(audioEl, targetVolume, duration = 400) {
  if (!audioEl) return Promise.resolve();
  return new Promise(resolve => {
    const startVolume = audioEl.volume;
    const delta = targetVolume - startVolume;
    const start = performance.now();

    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      audioEl.volume = Math.max(0, Math.min(1, startVolume + delta * progress));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        audioEl.volume = targetVolume;
        resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

function playSynthBell() {
  return new Promise(resolve => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.22);
        gain.gain.setValueAtTime(0.001, now + i * 0.22);
        gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.22 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.22);
        osc.stop(now + i * 0.22 + 0.58);
      });
      setTimeout(() => {
        ctx.close().catch(() => {});
        resolve();
      }, 900);
    } catch {
      resolve();
    }
  });
}

async function triggerNotificationWithDucking() {
  const isRadioPlaying = audioPlayer && !audioPlayer.paused;
  const originalVolume = audioPlayer ? audioPlayer.volume : 0.65;

  if (isRadioPlaying) {
    const ducked = Math.max(0.08, originalVolume * 0.25);
    await fadeVolume(audioPlayer, ducked, 300);
  }

  let playedFile = false;
  try {
    alertAudio.currentTime = 0;
    await alertAudio.play();
    playedFile = true;
    await new Promise(res => {
      alertAudio.onended = res;
      setTimeout(res, 2500);
    });
  } catch {
    playedFile = false;
  }

  if (!playedFile) {
    await playSynthBell();
  }

  if (isRadioPlaying) {
    await fadeVolume(audioPlayer, originalVolume, 500);
  }
}

function updatePomoDisplay() {
  if (!pomoDisplayTime) return;
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");
  pomoDisplayTime.textContent = `${mins}:${secs}`;

  const total = isBreak ? breakTime : workTime;
  const pct = Math.max(0, Math.min(100, Math.round(((total - timeLeft) / total) * 100)));
  const barWidth = 22;
  const filled = Math.round((pct / 100) * barWidth);
  if (pomoAsciiEl) {
    pomoAsciiEl.textContent = `[${"█".repeat(filled)}${"░".repeat(barWidth - filled)}] ${pct}%`;
  }
  updateDocumentTitle();
}

function pomoTick() {
  const remaining = Math.round((endTime - Date.now()) / 1000);
  if (remaining <= 0) {
    triggerNotificationWithDucking();
    isBreak = !isBreak;
    timeLeft = isBreak ? breakTime : workTime;
    if (pomoDisplayMode) pomoDisplayMode.textContent = isBreak ? "BREAK" : "FOCUS";
    pomoContainer.classList.toggle("is-break", isBreak);
    showToast(isBreak ? "Descanso iniciado (5 min)" : "Nuevo bloque Focus iniciado");
    endTime = Date.now() + timeLeft * 1000;
  } else {
    timeLeft = remaining;
  }
  updatePomoDisplay();
}

// =========================================================================
// SLEEP TIMER (Gentle fade-out to stop)
// =========================================================================
let sleepEndTime = null;
let sleepTimerId = null;

const sleepStatusEl = document.getElementById("sleep-status");
const sleepCancelBtn = document.getElementById("sleep-cancel");
const sleepPresetBtns = document.querySelectorAll(".sleep-preset[data-sleep]");

function startSleepTimer(mins) {
  cancelSleepTimer(false);
  sleepEndTime = Date.now() + mins * 60 * 1000;
  sleepPresetBtns.forEach(b => b.classList.toggle("is-active", Number(b.dataset.sleep) === mins));
  if (sleepCancelBtn) sleepCancelBtn.classList.remove("is-hidden");
  if (sleepStatusEl) sleepStatusEl.classList.add("is-active");
  showToast(`Sleep timer activado: ${mins} min`);

  const tick = async () => {
    const rem = Math.max(0, Math.round((sleepEndTime - Date.now()) / 1000));
    const m = String(Math.floor(rem / 60)).padStart(2, "0");
    const s = String(rem % 60).padStart(2, "0");
    if (sleepStatusEl) sleepStatusEl.textContent = `SLEEP: ${m}:${s}`;

    if (rem <= 0) {
      clearInterval(sleepTimerId);
      sleepTimerId = null;
      const savedVol = audioPlayer.volume;
      if (!audioPlayer.paused) {
        await fadeVolume(audioPlayer, 0, 2400);
        stopRadio();
        syncVolumeUI(savedVol);
      }
      cancelSleepTimer(false);
      showToast("Sleep timer finalizado — radio detenida");
    }
  };
  tick();
  sleepTimerId = setInterval(tick, 1000);
}

function cancelSleepTimer(announce = true) {
  if (sleepTimerId) {
    clearInterval(sleepTimerId);
    sleepTimerId = null;
  }
  sleepEndTime = null;
  sleepPresetBtns.forEach(b => b.classList.remove("is-active"));
  if (sleepCancelBtn) sleepCancelBtn.classList.add("is-hidden");
  if (sleepStatusEl) {
    sleepStatusEl.textContent = "SLEEP: OFF";
    sleepStatusEl.classList.remove("is-active");
  }
  if (announce) showToast("Sleep timer cancelado");
}

// =========================================================================
// EVENT LISTENERS & KEYBOARD CONSOLE NAVIGATION
// =========================================================================
function bindEvents() {
  // Tabs
  document.querySelectorAll(".tui-tab").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Color filters
  document.querySelectorAll("#color-filters .tui-filter-btn").forEach(btn => {
    btn.addEventListener("click", () => setColorFilter(btn.dataset.filter));
  });

  // Toolbar & header buttons
  document.getElementById("btn-add-station").addEventListener("click", () => openStationModal(-1));
  document.getElementById("btn-export").addEventListener("click", exportStations);
  document.getElementById("btn-import").addEventListener("click", () => document.getElementById("import-file").click());
  document.getElementById("import-file").addEventListener("change", importStations);
  document.getElementById("btn-random-stations").addEventListener("click", discoverRandomStations);
  document.getElementById("btn-shortcuts").addEventListener("click", () => openModal(modalShortcuts));

  // Search
  searchInput.addEventListener("input", runDirectorySearch);
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    runDirectorySearch();
    searchInput.focus();
  });

  // Transport & volume
  playBtn.addEventListener("click", () => {
    if (currentStreamState === "online") {
      stopRadio();
    } else {
      playRadio();
    }
  });
  stopBtn.addEventListener("click", stopRadio);
  volMuteBtn.addEventListener("click", toggleMute);

  volumeSlider.addEventListener("input", e => {
    const val = parseFloat(e.target.value);
    if (val > 0) lastSavedVolume = val;
    syncVolumeUI(val);
    localStorage.setItem("webradio_volume", String(val));
  });

  // Theme controls
  document.getElementById("btn-prev-theme").addEventListener("click", () => cycleTheme(-1));
  document.getElementById("btn-next-theme").addEventListener("click", () => cycleTheme(1));
  themeTrigger.addEventListener("click", e => {
    e.stopPropagation();
    toggleThemePopover();
  });
  document.addEventListener("click", e => {
    if (!themePopover.classList.contains("is-hidden") && !themePopover.contains(e.target) && !themeTrigger.contains(e.target)) {
      closeThemePopover();
    }
  });

  // Pomodoro controls
  pomoToggleBtn.addEventListener("click", () => {
    if (isRunning) {
      clearInterval(timerId);
      isRunning = false;
      pomoToggleBtn.textContent = "▶";
      pomoContainer.classList.remove("is-running");
    } else {
      isRunning = true;
      endTime = Date.now() + timeLeft * 1000;
      timerId = setInterval(pomoTick, 250);
      pomoToggleBtn.textContent = "❚❚";
      pomoContainer.classList.add("is-running");
    }
    updateDocumentTitle();
  });

  pomoResetBtn.addEventListener("click", () => {
    clearInterval(timerId);
    isRunning = false;
    isBreak = false;
    timeLeft = workTime;
    pomoContainer.classList.remove("is-running", "is-break");
    pomoDisplayMode.textContent = "FOCUS";
    pomoToggleBtn.textContent = "▶";
    updatePomoDisplay();
  });

  pomoPresetBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      pomoPresetBtns.forEach(b => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      workTime = parseInt(btn.dataset.mins, 10) * 60;
      if (!isBreak) {
        clearInterval(timerId);
        isRunning = false;
        pomoContainer.classList.remove("is-running");
        pomoToggleBtn.textContent = "▶";
        timeLeft = workTime;
        updatePomoDisplay();
      }
    });
  });

  // Sleep timer buttons
  sleepPresetBtns.forEach(btn => {
    btn.addEventListener("click", () => startSleepTimer(Number(btn.dataset.sleep)));
  });
  sleepCancelBtn.addEventListener("click", () => cancelSleepTimer(true));

  // Modal close buttons & backdrop click
  document.querySelectorAll("[data-close-modal]").forEach(btn => {
    btn.addEventListener("click", closeAllModals);
  });
  modalBackdrop.addEventListener("click", e => {
    if (e.target === modalBackdrop) closeAllModals();
  });

  // Add/Edit Station form
  document.getElementById("station-form").addEventListener("submit", e => {
    e.preventDefault();
    const idx = parseInt(document.getElementById("form-station-index").value, 10);
    const name = document.getElementById("form-station-name").value.trim();
    const url = document.getElementById("form-station-url").value.trim();
    const tags = document.getElementById("form-station-tags").value.trim();
    const country = document.getElementById("form-station-country").value.trim().toUpperCase();
    const homepage = document.getElementById("form-station-homepage").value.trim();

    if (!name || !url) return;

    if (idx >= 0 && idx < favoriteStations.length) {
      favoriteStations[idx] = { ...favoriteStations[idx], name, url, tags, country, homepage };
      if (currentIndex === idx) {
        audioPlayer.src = url;
        updateNowPlayingDisplay();
        playRadio();
      }
      showToast(`Actualizada: ${name}`);
    } else {
      favoriteStations.push({ name, url, tags, country, homepage, color: "none" });
      showToast(`Agregada: ${name}`);
    }
    saveStations();
    renderStations();
    closeAllModals();
  });

  // Delete confirmation
  document.getElementById("btn-confirm-delete").addEventListener("click", () => {
    if (pendingDeleteIndex < 0 || pendingDeleteIndex >= favoriteStations.length) return;
    const removed = favoriteStations.splice(pendingDeleteIndex, 1)[0];
    if (currentIndex === pendingDeleteIndex) {
      stopRadio();
      currentIndex = -1;
    } else if (currentIndex > pendingDeleteIndex) {
      currentIndex--;
    }
    saveStations();
    renderStations();
    updateNowPlayingDisplay();
    closeAllModals();
    showToast(`Eliminada: ${removed.name}`);
  });

  // Global Keyboard Console Shortcuts
  document.addEventListener("keydown", e => {
    const tag = (e.target.tagName || "").toLowerCase();
    const isTyping = tag === "input" || tag === "textarea" || tag === "select";

    if (e.key === "Escape") {
      closeAllModals();
      closeThemePopover();
      return;
    }

    if (isTyping) return;
    if (!modalBackdrop.classList.contains("is-hidden")) return;

    if (e.code === "Space") {
      e.preventDefault();
      if (audioPlayer.paused) {
        if (audioPlayer.getAttribute("src")) playRadio();
        else selectStation(0);
      } else {
        stopRadio();
      }
    } else if (e.key === "/") {
      e.preventDefault();
      switchTab("discover");
    } else if (e.key === "m" || e.key === "M") {
      toggleMute();
    } else if (e.key === "t" || e.key === "T") {
      cycleTheme(1);
    } else if (e.key === "?") {
      e.preventDefault();
      openModal(modalShortcuts);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (favoriteStations.length === 0) return;
      focusedIndex = (focusedIndex + 1) % favoriteStations.length;
      renderStations();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (favoriteStations.length === 0) return;
      focusedIndex = focusedIndex <= 0 ? favoriteStations.length - 1 : focusedIndex - 1;
      renderStations();
    } else if (e.key === "Enter" && focusedIndex >= 0 && focusedIndex < favoriteStations.length) {
      e.preventDefault();
      selectStation(focusedIndex);
    } else if (e.key >= "1" && e.key <= "9") {
      const idx = parseInt(e.key, 10) - 1;
      if (idx < favoriteStations.length) selectStation(idx);
    }
  });
}
