window.AP = window.AP || {};

// The disease is the "opponent". It holds 0-100 traits and adaptively spends
// mutation points each tick, weighting whichever trait best counters whatever
// the player has been investing in — mirroring Plague Inc's DNA-point spend,
// but reactive instead of scripted.
AP.Disease = class Disease {
  constructor(name) {
    this.name = name;
    this.transmission = 18;
    this.lethality = 8;
    this.resistance = 0;
    this.visibility = 15;
    this.mutationPoints = 0;
  }

  tick(world, player, log) {
    const totalInfected = world.totalInfected();
    const totalPop = world.totalPopulation();
    const infectedFraction = totalPop > 0 ? totalInfected / totalPop : 0;

    this.mutationPoints += 0.4 + infectedFraction * 6;

    if (this.mutationPoints < 12) return;

    const weights = { transmission: 1, lethality: 1, resistance: 1, visibility: 0.4 };

    const avgQuarantine = world.averageRegionLevel("quarantineLevel");
    const avgSanitation = world.averageRegionLevel("sanitationLevel");
    if (avgQuarantine > 0.4 || avgSanitation > 0.4) weights.transmission += 2.5;

    if (player.techs.has("symptom_treatment") || player.techs.has("antiviral_therapy")) {
      weights.resistance += 3;
    }
    if (player.techs.has("vaccine_research")) {
      weights.resistance += 2;
      weights.transmission += 1;
    }
    if (this.visibility > 60) {
      weights.visibility -= 0.3; // diminishing returns on staying hidden once already spotted
    }

    const traits = Object.keys(weights);
    const totalWeight = traits.reduce((s, t) => s + weights[t], 0);
    let roll = Math.random() * totalWeight;
    let chosen = traits[0];
    for (const t of traits) {
      if (roll < weights[t]) { chosen = t; break; }
      roll -= weights[t];
    }

    const gain = 3 + Math.random() * 4;
    this[chosen] = Math.min(100, this[chosen] + gain);
    this.mutationPoints -= 12;

    log(`The pathogen mutates: ${AP.TRAIT_LABELS[chosen]} rises to ${Math.round(this[chosen])}.`);
  }
};

AP.TRAIT_LABELS = {
  transmission: "Transmission",
  lethality: "Lethality",
  resistance: "Drug Resistance",
  visibility: "Visibility",
};
