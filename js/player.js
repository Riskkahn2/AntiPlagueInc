window.AP = window.AP || {};

AP.UPGRADE_COSTS = [30, 60, 100]; // cost to go from level 0->1, 1->2, 2->3
AP.LAB_COSTS = [40, 80, 140];
AP.MEDICAL_COSTS = [35, 70, 120];
AP.QUARANTINE_UPKEEP_PER_LEVEL = 4;
AP.VACCINATE_UPKEEP = 15;
AP.BASE_RP_INCOME = 3;
AP.BASE_BUDGET_INCOME = 40;
AP.GDP_PER_MILLION_HEALTHY = 0.12;
AP.ECON_DAMAGE_PER_MILLION_SICK = 0.05;

AP.Player = class Player {
  constructor() {
    this.researchPoints = 20;
    this.budget = 150;
    this.techs = new Set();
  }

  techDef(id) { return AP.TECH_TREE.find(t => t.id === id); }

  canResearch(id, disease) {
    const def = this.techDef(id);
    if (!def || this.techs.has(id)) return false;
    if (this.researchPoints < def.cost) return false;
    if (!def.prereqs.every(p => this.techs.has(p))) return false;
    if (def.resistanceCap != null && disease.resistance > def.resistanceCap) return false;
    return true;
  }

  research(id, disease, log) {
    if (!this.canResearch(id, disease)) return false;
    const def = this.techDef(id);
    this.researchPoints -= def.cost;
    this.techs.add(id);
    log(`Research complete: ${def.name}.`);
    return true;
  }

  upgradeCost(costTable, currentLevel) {
    return currentLevel < costTable.length ? costTable[currentLevel] : null;
  }

  upgradeQuarantine(region, log) {
    const cost = this.upgradeCost(AP.UPGRADE_COSTS, region.quarantineLevel);
    if (cost == null || this.budget < cost) return false;
    this.budget -= cost;
    region.quarantineLevel++;
    log(`${region.name}: Quarantine raised to level ${region.quarantineLevel}.`);
    return true;
  }

  upgradeSanitation(region, log) {
    const cost = this.upgradeCost(AP.UPGRADE_COSTS, region.sanitationLevel);
    if (cost == null || this.budget < cost) return false;
    this.budget -= cost;
    region.sanitationLevel++;
    log(`${region.name}: Sanitation raised to level ${region.sanitationLevel}.`);
    return true;
  }

  upgradeMedical(region, log) {
    const cost = this.upgradeCost(AP.MEDICAL_COSTS, region.medicalLevel);
    if (cost == null || this.budget < cost) return false;
    this.budget -= cost;
    region.medicalLevel++;
    log(`${region.name}: Medical deployment raised to level ${region.medicalLevel}.`);
    return true;
  }

  fundLab(region, log) {
    const cost = this.upgradeCost(AP.LAB_COSTS, region.labLevel);
    if (cost == null || this.budget < cost) return false;
    this.budget -= cost;
    region.labLevel++;
    log(`${region.name}: Lab funding raised to level ${region.labLevel}.`);
    return true;
  }

  toggleVaccinate(region, log) {
    if (!this.techs.has("vaccine_research")) return false;
    region.vaccinating = !region.vaccinating;
    log(`${region.name}: Vaccination campaign ${region.vaccinating ? "started" : "stopped"}.`);
    return true;
  }

  tick(world) {
    const diagnosticsBonus = this.techs.has("diagnostics_network") ? 1.25 : 1;
    const fundingBonus = this.techs.has("emergency_funding") ? 1.25 : 1;

    let rpIncome = AP.BASE_RP_INCOME;
    let budgetIncome = AP.BASE_BUDGET_INCOME;
    let upkeep = 0;

    for (const r of world.allRegions()) {
      rpIncome += r.labLevel * 2.5;
      const healthy = Math.max(0, r.pop - r.infected - r.dead);
      budgetIncome += healthy * AP.GDP_PER_MILLION_HEALTHY;
      budgetIncome -= r.infected * AP.ECON_DAMAGE_PER_MILLION_SICK;
      upkeep += r.quarantineLevel * AP.QUARANTINE_UPKEEP_PER_LEVEL;
      if (r.vaccinating) upkeep += AP.VACCINATE_UPKEEP;
    }

    rpIncome *= diagnosticsBonus;
    budgetIncome *= fundingBonus;

    this.researchPoints += rpIncome;
    this.budget = Math.max(0, this.budget + budgetIncome - upkeep);
  }
};
