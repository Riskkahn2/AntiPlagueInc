window.AP = window.AP || {};

function fmtPeople(millions) {
  if (millions >= 1000) return (millions / 1000).toFixed(2) + "B";
  if (millions < 1) return Math.round(millions * 1000) + "K";
  return millions.toFixed(1) + "M";
}

function fmtNum(n) { return Math.round(n).toLocaleString(); }

function regionColor(region) {
  const infectedFrac = region.pop > 0 ? region.infected / region.pop : 0;
  const deadFrac = region.pop > 0 ? region.dead / region.pop : 0;
  const hue = 120 - Math.min(1, infectedFrac * 3) * 120;
  const lightness = Math.max(15, 45 - deadFrac * 100);
  return `hsl(${hue}, 70%, ${lightness}%)`;
}

function traitBucket(value) {
  if (value < 20) return "Low";
  if (value < 45) return "Moderate";
  if (value < 70) return "High";
  return "Extreme";
}

AP.UI = {
  init(state) {
    this.el = {
      globalStats: document.getElementById("global-stats"),
      map: document.getElementById("map"),
      tabButtons: [...document.querySelectorAll(".tab-btn")],
      tabRegion: document.getElementById("tab-region"),
      tabTech: document.getElementById("tab-tech"),
      tabPathogen: document.getElementById("tab-pathogen"),
      tabLog: document.getElementById("tab-log"),
      pauseBtn: document.getElementById("btn-pause"),
      overlay: document.getElementById("overlay"),
      overlayTitle: document.getElementById("overlay-title"),
      overlayText: document.getElementById("overlay-text"),
      restartBtn: document.getElementById("btn-restart"),
    };

    this.el.tabButtons.forEach(btn => {
      btn.addEventListener("click", () => this.switchTab(btn.dataset.tab));
    });
    document.querySelectorAll("[data-speed]").forEach(btn => {
      btn.addEventListener("click", () => AP.Game.setSpeed(Number(btn.dataset.speed)));
    });
    this.el.pauseBtn.addEventListener("click", () => AP.Game.togglePause());
    this.el.restartBtn.addEventListener("click", () => location.reload());

    this.activeTab = "region";
    this.buildMapSkeleton(state);
  },

  switchTab(tab) {
    this.activeTab = tab;
    this.el.tabButtons.forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    ["region", "tech", "pathogen", "log"].forEach(t => {
      document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== tab);
    });
  },

  buildMapSkeleton(state) {
    const svg = this.el.map;
    svg.innerHTML = "";
    const linesGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    linesGroup.setAttribute("id", "map-lines");
    svg.appendChild(linesGroup);
    for (const [a, b] of AP.CONNECTIONS) {
      const ra = state.world.region(a), rb = state.world.region(b);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", ra.x); line.setAttribute("y1", ra.y);
      line.setAttribute("x2", rb.x); line.setAttribute("y2", rb.y);
      line.setAttribute("class", "route");
      linesGroup.appendChild(line);
    }
    const nodesGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    nodesGroup.setAttribute("id", "map-nodes");
    svg.appendChild(nodesGroup);
    for (const r of state.world.allRegions()) {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "node");
      g.dataset.regionId = r.id;
      g.addEventListener("click", () => {
        AP.Game.state.selectedRegionId = r.id;
        this.switchTab("region");
        AP.Game.render();
      });
      const radius = Math.min(3.6, 1 + Math.sqrt(r.pop) * 0.13);
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", r.x); circle.setAttribute("cy", r.y); circle.setAttribute("r", radius);
      g.appendChild(circle);
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = r.name;
      g.appendChild(title);
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", r.x); label.setAttribute("y", r.y + radius + 2.6);
      label.setAttribute("class", "node-label");
      label.textContent = r.name;
      g.appendChild(label);
      nodesGroup.appendChild(g);
    }
  },

  renderMap(state) {
    for (const r of state.world.allRegions()) {
      const g = this.el.map.querySelector(`.node[data-region-id="${r.id}"]`);
      if (!g) continue;
      g.querySelector("circle").setAttribute("fill", regionColor(r));
      g.classList.toggle("selected", r.id === state.selectedRegionId);
    }
  },

  renderGlobalStats(state) {
    const w = state.world;
    this.el.globalStats.innerHTML = `
      <span class="stat">Day <b>${state.day}</b></span>
      <span class="stat">Alive <b>${fmtPeople(w.totalAlive())}</b></span>
      <span class="stat infected">Infected <b>${fmtPeople(w.totalInfected())}</b></span>
      <span class="stat dead">Dead <b>${fmtPeople(w.totalDead())}</b></span>
      <span class="stat immune">Immune <b>${fmtPeople(w.totalImmune())}</b></span>
      <span class="stat rp">RP <b>${fmtNum(state.player.researchPoints)}</b></span>
      <span class="stat budget">$ <b>${fmtNum(state.player.budget)}</b></span>
    `;
    this.el.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
  },

  renderRegionPanel(state) {
    const region = state.selectedRegionId ? state.world.region(state.selectedRegionId) : null;
    if (!region) {
      this.el.tabRegion.innerHTML = `<p class="hint">Click a region on the map to inspect and manage it.</p>`;
      return;
    }
    const p = state.player;
    const susceptible = Math.max(0, region.pop - region.infected - region.dead - region.immune);

    const actionRow = (label, level, costTable, onclick, extraDisabled, extraNote) => {
      const cost = level < costTable.length ? costTable[level] : null;
      const disabled = extraDisabled || cost == null || p.budget < cost;
      return `<div class="action-row">
        <span>${label} (Lv ${level}/3)${extraNote || ""}</span>
        <button data-action="${onclick}" ${disabled ? "disabled" : ""}>${cost == null ? "Max" : `$${cost}`}</button>
      </div>`;
    };

    this.el.tabRegion.innerHTML = `
      <h3>${region.name}</h3>
      <div class="region-stats">
        <div>Population: ${fmtPeople(region.pop)}</div>
        <div>Susceptible: ${fmtPeople(susceptible)}</div>
        <div class="infected">Infected: ${fmtPeople(region.infected)}</div>
        <div class="dead">Dead: ${fmtPeople(region.dead)}</div>
        <div class="immune">Immune: ${fmtPeople(region.immune)}</div>
      </div>
      <h4>Response</h4>
      ${actionRow("Quarantine", region.quarantineLevel, AP.UPGRADE_COSTS, "quarantine")}
      ${actionRow("Sanitation", region.sanitationLevel, AP.UPGRADE_COSTS, "sanitation")}
      ${actionRow("Medical Deployment", region.medicalLevel, AP.MEDICAL_COSTS, "medical")}
      ${actionRow("Lab Funding", region.labLevel, AP.LAB_COSTS, "lab")}
      <div class="action-row">
        <span>Vaccination Campaign${p.techs.has("vaccine_research") ? "" : " (needs Vaccine Research)"}</span>
        <button data-action="vaccinate" ${p.techs.has("vaccine_research") ? "" : "disabled"}>
          ${region.vaccinating ? "Stop" : "Start"}
        </button>
      </div>
    `;

    this.el.tabRegion.querySelectorAll("[data-action]").forEach(btn => {
      btn.addEventListener("click", () => {
        const log = (m) => AP.Game.log(m);
        const action = btn.dataset.action;
        if (action === "quarantine") p.upgradeQuarantine(region, log);
        if (action === "sanitation") p.upgradeSanitation(region, log);
        if (action === "medical") p.upgradeMedical(region, log);
        if (action === "lab") p.fundLab(region, log);
        if (action === "vaccinate") p.toggleVaccinate(region, log);
        AP.Game.render();
      });
    });
  },

  renderTechTree(state) {
    const p = state.player;
    const rows = AP.TECH_TREE.map(def => {
      const researched = p.techs.has(def.id);
      const missingPrereqs = def.prereqs.filter(x => !p.techs.has(x));
      const resistanceBlocked = def.resistanceCap != null && state.disease.resistance > def.resistanceCap;
      let status = "available";
      if (researched) status = "researched";
      else if (missingPrereqs.length || resistanceBlocked) status = "locked";

      return `<div class="tech-card ${status}">
        <div class="tech-head">
          <b>${def.name}</b>
          <span class="tech-cost">${researched ? "Researched" : def.cost + " RP"}</span>
        </div>
        <p>${def.desc}</p>
        ${missingPrereqs.length ? `<p class="tech-note">Requires: ${missingPrereqs.map(id => p.techDef(id).name).join(", ")}</p>` : ""}
        ${resistanceBlocked ? `<p class="tech-note">Blocked: pathogen resistance too high (${Math.round(state.disease.resistance)})</p>` : ""}
        ${!researched ? `<button data-tech="${def.id}" ${p.canResearch(def.id, state.disease) ? "" : "disabled"}>Research</button>` : ""}
      </div>`;
    }).join("");

    this.el.tabTech.innerHTML = rows;
    this.el.tabTech.querySelectorAll("[data-tech]").forEach(btn => {
      btn.addEventListener("click", () => {
        p.research(btn.dataset.tech, state.disease, (m) => AP.Game.log(m));
        AP.Game.render();
      });
    });
  },

  renderPathogenPanel(state) {
    const d = state.disease;
    const sequenced = state.player.techs.has("genome_sequencing");
    const bar = (label, value) => `
      <div class="trait-row">
        <span>${label}</span>
        <div class="trait-bar"><div class="trait-fill" style="width:${value}%"></div></div>
        <span class="trait-value">${sequenced ? Math.round(value) : traitBucket(value)}</span>
      </div>`;
    this.el.tabPathogen.innerHTML = `
      <h3>${sequenced ? d.name : "Unidentified Pathogen"}</h3>
      ${bar("Transmission", d.transmission)}
      ${bar("Lethality", d.lethality)}
      ${bar("Drug Resistance", d.resistance)}
      ${bar("Visibility", d.visibility)}
      ${!sequenced ? '<p class="hint">Research Genome Sequencing for exact readings.</p>' : ""}
    `;
  },

  renderLog(state) {
    this.el.tabLog.innerHTML = state.events
      .map(e => `<div class="log-row"><span class="log-day">Day ${e.day}</span> ${e.message}</div>`)
      .join("");
  },

  renderOverlay(state) {
    if (!state.over) { this.el.overlay.classList.add("hidden"); return; }
    this.el.overlay.classList.remove("hidden");
    const win = state.over === "win";
    this.el.overlayTitle.textContent = win ? "Humanity Survives" : "Extinction";
    this.el.overlayTitle.className = win ? "win" : "lose";
    this.el.overlayText.textContent = win
      ? `${state.disease.name} was eradicated on day ${state.day}.`
      : `${state.disease.name} wiped out humanity on day ${state.day}.`;
  },

  render(state) {
    this.renderGlobalStats(state);
    this.renderMap(state);
    this.renderRegionPanel(state);
    this.renderTechTree(state);
    this.renderPathogenPanel(state);
    this.renderLog(state);
    this.renderOverlay(state);
  },
};
