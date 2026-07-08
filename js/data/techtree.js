window.AP = window.AP || {};

// Cure-side tech tree. cost is in Research Points. prereqs are tech ids.
// `resistanceCap`: max disease resistance allowed to purchase this tech (null = no cap).
AP.TECH_TREE = [
  {
    id: "genome_sequencing", name: "Genome Sequencing", cost: 40, prereqs: [],
    desc: "Sequence the pathogen's genome. Reveals its true traits instead of rough estimates.",
  },
  {
    id: "diagnostics_network", name: "Diagnostics Network", cost: 60, prereqs: ["genome_sequencing"],
    desc: "Global testing network. +25% Research Point income.",
  },
  {
    id: "public_health_edu", name: "Public Health Education", cost: 50, prereqs: ["genome_sequencing"],
    desc: "Hygiene campaigns worldwide. Sanitation upgrades are 40% more effective.",
  },
  {
    id: "emergency_funding", name: "Emergency Funding", cost: 70, prereqs: ["genome_sequencing"],
    desc: "International relief funding. +25% Budget income.",
  },
  {
    id: "symptom_treatment", name: "Symptom Treatment", cost: 90, prereqs: ["diagnostics_network"],
    desc: "Basic supportive care. Medical deployments cut lethality by 25% where staffed.",
  },
  {
    id: "rapid_response", name: "Rapid Response Teams", cost: 90, prereqs: ["public_health_edu"],
    desc: "Newly-infected regions automatically receive a free tier of sanitation.",
  },
  {
    id: "antiviral_therapy", name: "Antiviral Therapy", cost: 150, prereqs: ["symptom_treatment"],
    desc: "Targeted antivirals. Medical deployments cut a further 25% lethality (stacks). Pathogen resistance will erode this over time.",
  },
  {
    id: "vaccine_research", name: "Vaccine Research", cost: 220, prereqs: ["antiviral_therapy", "diagnostics_network"],
    desc: "Unlocks Vaccination campaigns: convert susceptible population directly to immune.",
  },
  {
    id: "cold_chain_logistics", name: "Cold-Chain Logistics", cost: 130, prereqs: ["vaccine_research"],
    desc: "Global distribution network. Vaccination campaigns are 60% faster and cheaper.",
  },
  {
    id: "global_cure", name: "Global Cure", cost: 420, prereqs: ["vaccine_research", "antiviral_therapy"],
    resistanceCap: 75,
    desc: "Mass-produce and roll out a definitive cure worldwide. Eradicating the pathogen wins the game. Pathogen resistance above 75 blocks this research.",
  },
];
