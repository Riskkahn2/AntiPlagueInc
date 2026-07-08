window.AP = window.AP || {};

const DISEASE_NAMES = ["Crimson Fever", "Grey Rot", "Helix-19", "Obelisk Flu", "Nyx Strain", "Meridian Pox"];
const OUTBREAK_ORIGINS = ["china", "se_asia", "w_africa", "central_am", "south_asia"];
const EXTINCTION_THRESHOLD = 0.02; // lose if <=2% of original population remains alive

AP.Game = {
  init() {
    this.state = {
      world: new AP.World(),
      disease: new AP.Disease(DISEASE_NAMES[Math.floor(Math.random() * DISEASE_NAMES.length)]),
      player: new AP.Player(),
      day: 0,
      paused: false,
      speedMs: 700,
      selectedRegionId: null,
      events: [],
      over: null,
    };
    const origin = OUTBREAK_ORIGINS[Math.floor(Math.random() * OUTBREAK_ORIGINS.length)];
    this.state.world.seedOutbreak(origin, 0.05);
    this.originalPopulation = this.state.world.totalPopulation();
    this.log(`Patient zero identified in ${this.state.world.region(origin).name}.`);
    AP.UI.init(this.state);
    this.render();
    this.scheduleTick();
  },

  log(message) {
    this.state.events.unshift({ day: this.state.day, message });
    if (this.state.events.length > 60) this.state.events.length = 60;
  },

  scheduleTick() {
    if (this._timer) clearInterval(this._timer);
    this._timer = setInterval(() => this.tick(), this.state.speedMs);
  },

  setSpeed(ms) {
    this.state.speedMs = ms;
    this.state.paused = false;
    this.scheduleTick();
    this.render();
  },

  togglePause() {
    this.state.paused = !this.state.paused;
    this.render();
  },

  tick() {
    const s = this.state;
    if (s.paused || s.over) return;

    s.day++;
    s.world.tick(s.disease, s.player, (m) => this.log(m));
    s.disease.tick(s.world, s.player, (m) => this.log(m));
    s.player.tick(s.world);

    const outcome = this.checkEndConditions();
    if (outcome) {
      s.over = outcome;
      s.paused = true;
      this.log(outcome === "win"
        ? `The cure eradicates ${s.disease.name}. Humanity survives.`
        : `${s.disease.name} has ended human civilization.`);
    }

    this.render();
  },

  checkEndConditions() {
    const s = this.state;
    if (s.player.techs.has("global_cure") && s.world.totalInfected() < 0.05) {
      return "win";
    }
    if (s.world.totalAlive() <= this.originalPopulation * EXTINCTION_THRESHOLD) {
      return "lose";
    }
    return null;
  },

  render() {
    AP.UI.render(this.state);
  },
};

window.addEventListener("DOMContentLoaded", () => AP.Game.init());
