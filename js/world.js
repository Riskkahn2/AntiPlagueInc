window.AP = window.AP || {};

AP.SIM = {
  TRANSMISSION_SCALE: 0.5,
  IMPORT_SCALE: 0.18,
  SANITATION_STEP: 0.13,
  QUARANTINE_STEP: 0.15,
  LETHALITY_SCALE: 0.05,
  RECOVERY_BASE: 0.10,
  MEDICAL_REDUCTION_PER_TECH: 0.25,
  VACCINE_RATE_BASE: 0.10,
  CURE_ROLLOUT_RATE: 0.15,
};

AP.World = class World {
  constructor() {
    this.regions = new Map();
    for (const r of AP.REGIONS) {
      this.regions.set(r.id, {
        id: r.id, name: r.name, pop: r.pop, x: r.x, y: r.y,
        infected: 0, dead: 0, immune: 0,
        quarantineLevel: 0, sanitationLevel: 0, medicalLevel: 0, labLevel: 0,
        vaccinating: false,
      });
    }
    this.neighborIndex = new Map();
    for (const r of AP.REGIONS) this.neighborIndex.set(r.id, []);
    for (const [a, b, weight] of AP.CONNECTIONS) {
      this.neighborIndex.get(a).push({ id: b, weight });
      this.neighborIndex.get(b).push({ id: a, weight });
    }
    this._respondedOnce = new Set();
  }

  region(id) { return this.regions.get(id); }
  allRegions() { return [...this.regions.values()]; }
  neighborsOf(id) { return this.neighborIndex.get(id) || []; }

  totalPopulation() { return this.allRegions().reduce((s, r) => s + r.pop, 0); }
  totalInfected() { return this.allRegions().reduce((s, r) => s + r.infected, 0); }
  totalDead() { return this.allRegions().reduce((s, r) => s + r.dead, 0); }
  totalImmune() { return this.allRegions().reduce((s, r) => s + r.immune, 0); }
  totalAlive() { return this.totalPopulation() - this.totalDead(); }

  averageRegionLevel(field) {
    const regions = this.allRegions();
    if (!regions.length) return 0;
    return regions.reduce((s, r) => s + r[field] / 3, 0) / regions.length;
  }

  seedOutbreak(regionId, amount) {
    const r = this.region(regionId);
    r.infected = Math.min(r.pop, amount);
  }

  medicalReduction(region, player, disease) {
    let reduction = 0;
    if (player.techs.has("symptom_treatment")) reduction += AP.SIM.MEDICAL_REDUCTION_PER_TECH;
    if (player.techs.has("antiviral_therapy")) reduction += AP.SIM.MEDICAL_REDUCTION_PER_TECH;
    reduction *= region.medicalLevel / 3;
    reduction *= Math.max(0, 1 - disease.resistance / 150);
    return Math.min(0.85, reduction);
  }

  tick(disease, player, log) {
    const sanitationBoost = player.techs.has("public_health_edu") ? 1.4 : 1;
    const cureActive = player.techs.has("global_cure");
    const vaccineRate = AP.SIM.VACCINE_RATE_BASE * (player.techs.has("cold_chain_logistics") ? 1.6 : 1);
    const cureRate = AP.SIM.CURE_ROLLOUT_RATE * (player.techs.has("cold_chain_logistics") ? 1.4 : 1);

    const snapshot = new Map();
    for (const r of this.allRegions()) snapshot.set(r.id, { infected: r.infected, pop: r.pop });

    for (const region of this.allRegions()) {
      const susceptible = Math.max(0, region.pop - region.infected - region.dead - region.immune);
      const sanitationEffect = Math.min(0.75, region.sanitationLevel * AP.SIM.SANITATION_STEP * sanitationBoost);
      const effectiveTransmission = (disease.transmission / 100) * AP.SIM.TRANSMISSION_SCALE * (1 - sanitationEffect);

      const internalNew = effectiveTransmission * region.infected * (susceptible / region.pop || 0);

      let importedNew = 0;
      for (const n of this.neighborsOf(region.id)) {
        const neighborSnap = snapshot.get(n.id);
        const neighborRegion = this.region(n.id);
        const avgQuarantine = (region.quarantineLevel + neighborRegion.quarantineLevel) / 6;
        const quarantineEffect = Math.min(0.9, avgQuarantine * AP.SIM.QUARANTINE_STEP * 2);
        importedNew += effectiveTransmission * neighborSnap.infected * n.weight *
          (1 - quarantineEffect) * AP.SIM.IMPORT_SCALE * (susceptible / region.pop || 0);
      }

      let newInfections = Math.min(susceptible, internalNew + importedNew);

      if (region.infected === 0 && newInfections > 0 && player.techs.has("rapid_response") &&
          !this._respondedOnce.has(region.id)) {
        region.sanitationLevel = Math.max(region.sanitationLevel, 1);
        this._respondedOnce.add(region.id);
        log(`Rapid Response Teams deploy free sanitation to ${region.name} as the outbreak arrives.`);
      }

      const medReduction = this.medicalReduction(region, player, disease);
      const lethalityRate = (disease.lethality / 100) * AP.SIM.LETHALITY_SCALE * (1 - medReduction);
      const deaths = region.infected * lethalityRate;
      const recoveries = region.infected * AP.SIM.RECOVERY_BASE;

      let vaccinated = 0;
      if (region.vaccinating && player.techs.has("vaccine_research")) {
        vaccinated = Math.min(susceptible - newInfections, region.pop * vaccineRate);
      }

      let curedFromInfected = 0;
      let curedFromSusceptible = 0;
      if (cureActive) {
        curedFromInfected = region.infected * cureRate;
        curedFromSusceptible = Math.max(0, susceptible - newInfections - vaccinated) * cureRate;
      }

      region.infected = Math.max(0, region.infected - deaths - recoveries - curedFromInfected + newInfections);
      region.dead += deaths;
      region.immune += recoveries + vaccinated + curedFromInfected + curedFromSusceptible;

      // clamp against float drift
      const alive = region.pop - region.dead;
      if (region.infected + region.immune > alive) {
        const overflow = region.infected + region.immune - alive;
        region.immune = Math.max(0, region.immune - overflow);
      }
    }
  }
};
