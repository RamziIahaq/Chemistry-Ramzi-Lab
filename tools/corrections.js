/* ---------------------------------------------------------------------------
 * corrections.js — scientific corrections applied on top of the raw dataset.
 * The raw Periodic-Table-JSON file contains a few wrong / unreliable values.
 * Instead of editing the generated data/elements.js by hand, every fix lives
 * here so it survives `npm run build-data`. Each entry says WHY it was changed.
 * ------------------------------------------------------------------------- */

// 1) Atomic masses -> IUPAC abridged standard atomic weights (2013/2021 tables)
const MASS = {
  Zn: 65.38, Ge: 72.630, Se: 78.971, Sr: 87.62, Mo: 95.95, Ru: 101.07,
  Pd: 106.42, Sn: 118.710, Te: 127.60, Xe: 131.293, Ba: 137.327,
  Sm: 150.36, Eu: 151.96, Gd: 157.25, Hf: 178.49, W: 183.84, Os: 190.23,
  Ir: 192.22, Pt: 195.084, Pb: 207.2
};

// 2) Per-element value fixes (raw-data errors)
const FIX = {
  Ra: { melt: 973 },                // raw value 1233 K is outdated; accepted value 700 °C = 973 K
  Hs: { melt: null },               // raw "126 K" is not a real melting point (never measured)
  Cn: { boil: null, phase: null },  // raw "3570 K" was a typo of a predicted ~357 K; state is not known
  Nh: { category: 'post-transition metal' }, // group 13, p-block: it cannot be a transition metal
  La: { configSemantic: '[Xe] 5d1 6s2' },    // raw string "[Xe] 5d16s2" read as 5d^16
  Ds: { configSemantic: '[Rn] 5f14 6d8 7s2' },   // make consistent with `config`
  Rg: { configSemantic: '[Rn] 5f14 6d9 7s2' },
  Cs: { name: 'Caesium' }           // IUPAC spelling, consistent with "Aluminium"
};

// 3) Discoverer / namer text (raw data had scraped junk such as "Isotopes of vanadium")
const PEOPLE = {
  He: { discoveredBy: 'Pierre Janssen, Norman Lockyer' },
  C:  { discoveredBy: 'Known since antiquity' },
  F:  { discoveredBy: 'Henri Moissan (isolated 1886)' },
  Ne: { discoveredBy: 'William Ramsay, Morris Travers' },
  Al: { discoveredBy: 'Hans Christian Ørsted (isolated 1825)' },
  S:  { discoveredBy: 'Known since antiquity' },
  Ar: { discoveredBy: 'Lord Rayleigh, William Ramsay' },
  Mn: { discoveredBy: 'Johan Gottlieb Gahn' },
  Fe: { discoveredBy: 'Known since antiquity' },
  Cu: { discoveredBy: 'Known since antiquity' },
  Zn: { discoveredBy: 'Known since antiquity (metal first isolated in India)' },
  Kr: { discoveredBy: 'William Ramsay, Morris Travers' },
  Xe: { discoveredBy: 'William Ramsay, Morris Travers' },
  Rb: { discoveredBy: 'Robert Bunsen, Gustav Kirchhoff' },
  Cs: { discoveredBy: 'Robert Bunsen, Gustav Kirchhoff' },
  Si: { namedBy: 'Thomas Thomson' },
  Sr: { discoveredBy: 'William Cruickshank, Adair Crawford' },
  V:  { namedBy: 'Nils Gabriel Sefström' },
  Cd: { discoveredBy: 'Friedrich Stromeyer, Karl Samuel Leberecht Hermann', namedBy: 'Friedrich Stromeyer' },
  Ag: { discoveredBy: 'Known since antiquity' },
  Sn: { discoveredBy: 'Known since antiquity' },
  Sb: { discoveredBy: 'Known since antiquity' },
  Tc: { discoveredBy: 'Carlo Perrier, Emilio Segrè' },
  Pm: { discoveredBy: 'Jacob A. Marinsky, Lawrence E. Glendenin, Charles D. Coryell', namedBy: 'Grace Mary Coryell' },
  Hf: { discoveredBy: 'Dirk Coster, George de Hevesy' },
  Re: { discoveredBy: 'Walter Noddack, Ida Tacke, Otto Berg', namedBy: 'Walter Noddack' },
  Au: { discoveredBy: 'Known since antiquity' },
  Hg: { discoveredBy: 'Known since antiquity' },
  Pb: { discoveredBy: 'Known since antiquity' },
  Po: { discoveredBy: 'Marie Curie, Pierre Curie' },
  Ra: { discoveredBy: 'Marie Curie, Pierre Curie' },
  Pa: { discoveredBy: 'Kasimir Fajans, Oswald Göhring', namedBy: 'Otto Hahn, Lise Meitner' },
  Np: { discoveredBy: 'Edwin McMillan, Philip Abelson' }
};

module.exports = function applyCorrections(list) {
  list.forEach(function (e) {
    if (MASS[e.symbol] != null) e.mass = MASS[e.symbol];
    Object.assign(e, FIX[e.symbol] || {}, PEOPLE[e.symbol] || {});

    // Predicted "*[Rn] ..." configs: drop the stray asterisk from the raw data
    if (e.configSemantic) e.configSemantic = e.configSemantic.replace(/^\*/, '');

    // Elements 100-118 are made a few atoms at a time, so melting/boiling points and
    // the "state at room temperature" are estimates, not measurements. Showing them
    // as facts (and letting the state slider act on them) would be misleading.
    if (e.number >= 100) {
      const keepEsMelt = e.symbol === 'Es';           // einsteinium melting point is measured
      if (!keepEsMelt) { e.melt = null; e.phase = null; }
      e.boil = null;
    }
    if (e.symbol === 'Es') e.boil = null;           // einsteinium boiling point is only estimated
    // Densities of 104-118 and electron affinities of 94-118 are theoretical only.
    if (e.number >= 104) e.density = null;
    if (e.number >= 94) e.electronAffinity = null;
  });
  return list;
};
