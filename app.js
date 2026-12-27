

(() => {
  "use strict";

  const STORAGE_KEY = "voltblr_favourites_v1";

  const STATIONS = [
    {
      id: "blr-01",
      name: "MG Road Metro Fast Hub",
      area: "MG Road",
      latitude: 12.9756,
      longitude: 77.6066,
      chargerType: "DC",
      speedKw: 60,
      connectorType: "CCS2",
      availability: "Available",
      openingHours: "24 Hours",
      pricePerKwh: 18
    },
    {
      id: "blr-02",
      name: "100 Feet Road ChargePoint",
      area: "Indiranagar",
      latitude: 12.9784,
      longitude: 77.6408,
      chargerType: "DC",
      speedKw: 50,
      connectorType: "CCS2",
      availability: "Busy",
      openingHours: "6:00 AM - 11:00 PM",
      pricePerKwh: 17
    },
    {
      id: "blr-03",
      name: "Forum Block AC Plaza",
      area: "Koramangala",
      latitude: 12.9352,
      longitude: 77.6245,
      chargerType: "AC",
      speedKw: 22,
      connectorType: "Type 2",
      availability: "Available",
      openingHours: "7:00 AM - 11:30 PM",
      pricePerKwh: 12
    },
    {
      id: "blr-04",
      name: "ITPL Main Gate Supercharger",
      area: "Whitefield",
      latitude: 12.9698,
      longitude: 77.7499,
      chargerType: "DC",
      speedKw: 120,
      connectorType: "CCS2",
      availability: "Available",
      openingHours: "24 Hours",
      pricePerKwh: 20
    },
    {
      id: "blr-05",
      name: "4th Block Green Plug",
      area: "Jayanagar",
      latitude: 12.9299,
      longitude: 77.5824,
      chargerType: "AC",
      speedKw: 7.4,
      connectorType: "Type 2",
      availability: "Available",
      openingHours: "6:30 AM - 10:00 PM",
      pricePerKwh: 11
    },
    {
      id: "blr-06",
      name: "Outer Ring Road Rapid Hub",
      area: "Hebbal",
      latitude: 13.0358,
      longitude: 77.5970,
      chargerType: "DC",
      speedKw: 60,
      connectorType: "CCS2 / CHAdeMO",
      availability: "Busy",
      openingHours: "24 Hours",
      pricePerKwh: 19
    },
    {
      id: "blr-07",
      name: "Phase 1 Tech Park EV Bay",
      area: "Electronic City",
      latitude: 12.8399,
      longitude: 77.6770,
      chargerType: "DC",
      speedKw: 50,
      connectorType: "CCS2",
      availability: "Available",
      openingHours: "6:00 AM - 11:00 PM",
      pricePerKwh: 16
    },
    {
      id: "blr-08",
      name: "Metro Station West Charger",
      area: "Yeshwanthpur",
      latitude: 13.0285,
      longitude: 77.5409,
      chargerType: "AC",
      speedKw: 11,
      connectorType: "Type 2",
      availability: "Busy",
      openingHours: "5:30 AM - 11:00 PM",
      pricePerKwh: 13
    }
  ];

  const FEATURED_IDS = ["blr-01", "blr-04", "blr-03"];

  const state = {
    currentView: "dashboard",
    searchQuery: "",
    chargerFilter: "all",
    availabilityFilter: "all",
    favourites: loadFavourites()
  };

  let map = null;
  const markersById = new Map();

  const dom = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    menuToggle: document.getElementById("menuToggle"),
    sidebarClose: document.getElementById("sidebarClose"),
    navItems: document.querySelectorAll(".nav-item[data-view]"),
    views: document.querySelectorAll("[data-view-panel]"),

    sidebarFavCount: document.getElementById("sidebarFavCount"),
    mobileFavCount: document.getElementById("mobileFavCount"),
    statTotal: document.getElementById("statTotal"),
    statAvailable: document.getElementById("statAvailable"),
    statDc: document.getElementById("statDc"),
    statFavourites: document.getElementById("statFavourites"),
    heroAvailableText: document.getElementById("heroAvailableText"),

    featuredGrid: document.getElementById("featuredGrid"),
    findGrid: document.getElementById("findGrid"),
    findEmptyState: document.getElementById("findEmptyState"),
    resultCount: document.getElementById("resultCount"),
    searchInput: document.getElementById("searchInput"),
    chargerFilter: document.getElementById("chargerFilter"),
    availabilityFilter: document.getElementById("availabilityFilter"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),

    favouritesGrid: document.getElementById("favouritesGrid"),
    favouritesEmptyState: document.getElementById("favouritesEmptyState"),
    favCountLabel: document.getElementById("favCountLabel"),

    stationsMap: document.getElementById("stationsMap"),
    mapFallback: document.getElementById("mapFallback")
  };

  function loadFavourites() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set();
      const validIds = new Set(STATIONS.map((s) => s.id));
      return new Set(parsed.filter((id) => typeof id === "string" && validIds.has(id)));
    } catch {
      return new Set();
    }
  }

  function saveFavourites() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.favourites]));
    } catch {
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getFilteredStations() {
    const query = state.searchQuery.trim().toLowerCase();
    return STATIONS.filter((station) => {
      const matchesQuery =
        !query ||
        station.name.toLowerCase().includes(query) ||
        station.area.toLowerCase().includes(query);

      const matchesCharger =
        state.chargerFilter === "all" || station.chargerType === state.chargerFilter;

      const matchesAvailability =
        state.availabilityFilter === "all" || station.availability === state.availabilityFilter;

      return matchesQuery && matchesCharger && matchesAvailability;
    });
  }

  function heartSvg() {
    return `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    `;
  }

  function createStationCard(station) {
    const isFav = state.favourites.has(station.id);
    const isAvailable = station.availability === "Available";
    const isDc = station.chargerType === "DC";

    const article = document.createElement("article");
    article.className = "station-card";
    article.innerHTML = `
      <div class="card-top">
        <div>
          <p class="station-area">${escapeHtml(station.area)}</p>
          <h3 class="station-name">${escapeHtml(station.name)}</h3>
        </div>
        <button
          type="button"
          class="heart-btn${isFav ? " is-fav" : ""}"
          data-fav-id="${escapeHtml(station.id)}"
          aria-pressed="${isFav}"
          aria-label="${isFav ? "Remove" : "Save"} ${escapeHtml(station.name)} ${isFav ? "from" : "to"} favourites"
          title="${isFav ? "Remove from favourites" : "Add to favourites"}"
        >
          ${heartSvg()}
        </button>
      </div>

      <div class="badge-row">
        <span class="badge ${isAvailable ? "badge-available" : "badge-busy"}">
          <span class="status-dot ${isAvailable ? "status-dot--available" : "status-dot--busy"}" aria-hidden="true"></span>
          ${escapeHtml(station.availability)}
        </span>
        <span class="badge ${isDc ? "badge-dc" : "badge-ac"}">
          ${escapeHtml(station.chargerType)} &middot; ${escapeHtml(station.speedKw)} kW
        </span>
      </div>

      <dl class="station-specs">
        <div class="spec-item">
          <dt>Connector</dt>
          <dd>${escapeHtml(station.connectorType)}</dd>
        </div>
        <div class="spec-item">
          <dt>Power Output</dt>
          <dd>${escapeHtml(station.speedKw)} kW (${escapeHtml(station.chargerType)})</dd>
        </div>
        <div class="spec-item">
          <dt>Opening Hours</dt>
          <dd>${escapeHtml(station.openingHours)}</dd>
        </div>
        <div class="spec-item">
          <dt>Coordinates</dt>
          <dd>${station.latitude.toFixed(4)}, ${station.longitude.toFixed(4)}</dd>
        </div>
      </dl>

      <div class="card-footer">
        <span class="price-tag">&#8377;${escapeHtml(station.pricePerKwh)} <span>/ kWh</span></span>
        <span>Demo ID: ${escapeHtml(station.id.toUpperCase())}</span>
      </div>
    `;
    return article;
  }

  function renderCardList(container, stations) {
    container.textContent = "";
    const fragment = document.createDocumentFragment();
    stations.forEach((station) => fragment.appendChild(createStationCard(station)));
    container.appendChild(fragment);
  }

  function updateCounts() {
    const total = STATIONS.length;
    const available = STATIONS.filter((s) => s.availability === "Available").length;
    const dcCount = STATIONS.filter((s) => s.chargerType === "DC").length;
    const favCount = state.favourites.size;

    dom.statTotal.textContent = String(total);
    dom.statAvailable.textContent = String(available);
    dom.statDc.textContent = String(dcCount);
    dom.statFavourites.textContent = String(favCount);
    dom.sidebarFavCount.textContent = String(favCount);
    dom.mobileFavCount.textContent = String(favCount);
    dom.heroAvailableText.textContent = `${available} of ${total} Available`;
    dom.favCountLabel.textContent = `${favCount} saved`;
  }

  function renderDashboard() {
    const featured = FEATURED_IDS.map((id) => STATIONS.find((s) => s.id === id)).filter(Boolean);
    renderCardList(dom.featuredGrid, featured);
  }

  function renderFindStations() {
    const filtered = getFilteredStations();
    dom.resultCount.textContent = `Showing ${filtered.length} of ${STATIONS.length} stations`;

    if (filtered.length === 0) {
      dom.findGrid.textContent = "";
      dom.findEmptyState.hidden = false;
    } else {
      dom.findEmptyState.hidden = true;
      renderCardList(dom.findGrid, filtered);
    }
  }

  function renderFavourites() {
    const favStations = STATIONS.filter((s) => state.favourites.has(s.id));
    if (favStations.length === 0) {
      dom.favouritesGrid.textContent = "";
      dom.favouritesEmptyState.hidden = false;
    } else {
      dom.favouritesEmptyState.hidden = true;
      renderCardList(dom.favouritesGrid, favStations);
    }
  }

  function syncHeartButtons() {
    document.querySelectorAll(".heart-btn[data-fav-id]").forEach((btn) => {
      const id = btn.getAttribute("data-fav-id");
      const station = STATIONS.find((s) => s.id === id);
      const isFav = state.favourites.has(id);
      btn.classList.toggle("is-fav", isFav);
      btn.setAttribute("aria-pressed", String(isFav));
      if (station) {
        btn.setAttribute(
          "aria-label",
          `${isFav ? "Remove" : "Save"} ${station.name} ${isFav ? "from" : "to"} favourites`
        );
        btn.title = isFav ? "Remove from favourites" : "Add to favourites";
      }
    });
  }

  function buildPopupHtml(station) {
    const isFav = state.favourites.has(station.id);
    const statusColor = station.availability === "Available" ? "#4ade80" : "#fb923c";
    return `
      <div class="popup-body">
        <p class="popup-area">${escapeHtml(station.area)}</p>
        <p class="popup-title">${escapeHtml(station.name)}</p>
        <div class="popup-meta">
          <span>Status: <strong style="color:${statusColor}">${escapeHtml(station.availability)}</strong></span>
          <span>Charger: <strong>${escapeHtml(station.chargerType)} &middot; ${escapeHtml(station.speedKw)} kW</strong></span>
          <span>Connector: <strong>${escapeHtml(station.connectorType)}</strong></span>
          <span>Hours: <strong>${escapeHtml(station.openingHours)}</strong></span>
          <span>Tariff: <strong>&#8377;${escapeHtml(station.pricePerKwh)} / kWh</strong></span>
        </div>
        <button
          type="button"
          class="popup-fav-btn${isFav ? " is-fav" : ""}"
          data-fav-id="${escapeHtml(station.id)}"
          aria-pressed="${isFav}"
        >
          ${isFav ? "&#9829; Saved in Favourites" : "&#9825; Add to Favourites"}
        </button>
      </div>
    `;
  }

  function updateMapPopups() {
    if (!map) return;
    markersById.forEach((marker, id) => {
      const station = STATIONS.find((s) => s.id === id);
      if (station) {
        marker.setPopupContent(buildPopupHtml(station));
      }
    });
  }

  function toggleFavourite(stationId) {
    if (!STATIONS.some((s) => s.id === stationId)) return;

    if (state.favourites.has(stationId)) {
      state.favourites.delete(stationId);
    } else {
      state.favourites.add(stationId);
    }

    saveFavourites();
    updateCounts();
    syncHeartButtons();
    renderFavourites();
    updateMapPopups();
  }

  function initMapIfNeeded() {
    if (map) return;

    if (typeof window.L === "undefined") {
      dom.stationsMap.hidden = true;
      dom.mapFallback.hidden = false;
      return;
    }

    dom.stationsMap.hidden = false;
    dom.mapFallback.hidden = true;

    map = window.L.map(dom.stationsMap, {
      center: [12.96, 77.62],
      zoom: 11,
      scrollWheelZoom: true
    });

    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener noreferrer\">OpenStreetMap</a> contributors"
    }).addTo(map);

    const bounds = [];

    STATIONS.forEach((station) => {
      const isAvailable = station.availability === "Available";
      const marker = window.L.circleMarker([station.latitude, station.longitude], {
        radius: 10,
        color: "#ffffff",
        weight: 2,
        fillColor: isAvailable ? "#22c55e" : "#f97316",
        fillOpacity: 0.92
      }).addTo(map);

      marker.bindPopup(buildPopupHtml(station), { maxWidth: 260 });
      markersById.set(station.id, marker);
      bounds.push([station.latitude, station.longitude]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36] });
    }
  }

  function setMobileMenuOpen(open) {
    dom.sidebar.classList.toggle("is-open", open);
    dom.sidebarBackdrop.classList.toggle("is-open", open);
    dom.menuToggle.setAttribute("aria-expanded", String(open));
  }

  function switchView(viewName) {
    const valid = ["dashboard", "find", "map", "favourites", "about"];
    if (!valid.includes(viewName)) return;

    state.currentView = viewName;

    dom.views.forEach((section) => {
      const active = section.getAttribute("data-view-panel") === viewName;
      section.hidden = !active;
      section.classList.toggle("is-active", active);
    });

    dom.navItems.forEach((item) => {
      const active = item.getAttribute("data-view") === viewName;
      item.classList.toggle("is-active", active);
      if (active) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
    });

    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });

    if (viewName === "map") {
      initMapIfNeeded();
      if (map) {
        window.requestAnimationFrame(() => {
          map.invalidateSize();
        });
        window.setTimeout(() => {
          if (map) map.invalidateSize();
        }, 180);
      }
    }
  }

  function resetFilters() {
    state.searchQuery = "";
    state.chargerFilter = "all";
    state.availabilityFilter = "all";
    dom.searchInput.value = "";
    dom.chargerFilter.value = "all";
    dom.availabilityFilter.value = "all";
    renderFindStations();
  }

  function bindEvents() {
    dom.navItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        switchView(btn.getAttribute("data-view"));
      });
    });

    document.addEventListener("click", (event) => {
      const navTarget = event.target.closest("[data-navigate]");
      if (navTarget) {
        switchView(navTarget.getAttribute("data-navigate"));
        return;
      }

      const favTarget = event.target.closest("[data-fav-id]");
      if (favTarget) {
        event.preventDefault();
        toggleFavourite(favTarget.getAttribute("data-fav-id"));
      }
    });

    dom.menuToggle.addEventListener("click", () => setMobileMenuOpen(true));
    dom.sidebarClose.addEventListener("click", () => setMobileMenuOpen(false));
    dom.sidebarBackdrop.addEventListener("click", () => setMobileMenuOpen(false));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dom.sidebar.classList.contains("is-open")) {
        setMobileMenuOpen(false);
      }
    });

    dom.searchInput.addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      renderFindStations();
    });

    dom.chargerFilter.addEventListener("change", (event) => {
      state.chargerFilter = event.target.value;
      renderFindStations();
    });

    dom.availabilityFilter.addEventListener("change", (event) => {
      state.availabilityFilter = event.target.value;
      renderFindStations();
    });

    dom.resetFiltersBtn.addEventListener("click", resetFilters);
    dom.emptyResetBtn.addEventListener("click", resetFilters);

    window.addEventListener("resize", () => {
      if (map && state.currentView === "map") {
        map.invalidateSize();
      }
    });
  }

  function init() {
    updateCounts();
    renderDashboard();
    renderFindStations();
    renderFavourites();
    bindEvents();
  }

  init();
})();