export enum MorphKind {
  Int24  = 0b00,
  FloatQ = 0b01,
  Flag   = 0b10,
  Ref    = 0b11,
}

export type morph = {
  /** TT = 2 bits type + 6 bits subtype */
  tt: number; // 0..255
  d1: number; // 0..255
  d2: number; // 0..255
  d3: number; // 0..255
};

export type RgbaTuple = [number, number, number, number];

export function makeMorph(kind: MorphKind, subtype: number, data24: number): morph {
  if (subtype < 0 || subtype > 0b0011_1111) {
    throw new RangeError("subtype must be between 0 and 63");
  }
  const tt = ((kind & 0b11) << 6) | (subtype & 0b0011_1111);
  const v = data24 & 0xFFFFFF;
  return {
    tt,
    d1: (v >> 16) & 0xFF,
    d2: (v >> 8) & 0xFF,
    d3: v & 0xFF,
  };
}

export function kindOf(m: morph): MorphKind {
  return (m.tt >> 6) as MorphKind;
}

export function subtypeOf(m: morph): number {
  return m.tt & 0b0011_1111;
}

export function data24Of(m: morph): number {
  return (m.d1 << 16) | (m.d2 << 8) | m.d3;
}

/** Int24 helper */
export function fromInt24(value: number, subtype = 0): morph {
  return makeMorph(MorphKind.Int24, subtype, value);
}

export function toInt24(m: morph): number {
  return data24Of(m);
}

/** Bool / flag helper */
export function fromFlag(flag: boolean, subtype = 0): morph {
  const data = flag ? 1 : 0;
  return makeMorph(MorphKind.Flag, subtype, data);
}

export function toFlag(m: morph): boolean {
  return data24Of(m) !== 0;
}

/** RGBA <-> morph mapping (pour OC8, PNG, etc.) */
export function morphToRgba(m: morph): RgbaTuple {
  return [m.tt & 0xFF, m.d1, m.d2, m.d3];
}

export function rgbaToMorph(rgba: RgbaTuple): morph {
  const [r, g, b, a] = rgba;
  return { tt: r & 0xFF, d1: g & 0xFF, d2: b & 0xFF, d3: a & 0xFF };
}

/** Encode en Uint32 (petit utilitaire pratique) */
export function morphToUint32(m: morph): number {
  return ((m.tt & 0xFF) << 24) |
         ((m.d1 & 0xFF) << 16) |
         ((m.d2 & 0xFF) << 8)  |
         (m.d3 & 0xFF);
}

export function uint32ToMorph(v: number): morph {
  return {
    tt: (v >> 24) & 0xFF,
    d1: (v >> 16) & 0xFF,
    d2: (v >> 8) & 0xFF,
    d3: v & 0xFF,
  };
}

// --- Espaces de références ---
export const enum MorphSpace {
  Global = 0,
  QFlush = 1,
  Spyder = 2,
  A11    = 3,
  Nossen = 4,
  Five   = 5,
  Six    = 6,
  Enigma = 7,
}

// 8 espaces max (0–7)
export const MorphRefSpaces: any[][] = [
  [], // Global
  [], // QFlush
  [], // Spyder
  [], // A11
  [], // Nossen
  [], // 5
  [], // 6
  [], // Enigma
];

function makeSubtype(space: MorphSpace, localTag: number): number {
  if (localTag < 0 || localTag > 0b000111) {
    throw new RangeError("localTag must be between 0 and 7");
  }
  return ((space & 0b00000111) << 3) | (localTag & 0b00000111);
}

export function subtypeToSpace(subtype: number): MorphSpace {
  return ((subtype >> 3) & 0b00000111) as MorphSpace;
}

export function subtypeToLocalTag(subtype: number): number {
  return subtype & 0b00000111;
}

// --- Références puissantes ---
/** Crée un morph REF dans un espace donné */
export function toRef(
  value: any,
  space: MorphSpace = MorphSpace.Global,
  localTag = 0
): morph {
  const spaceTable = getSpaceTable(space);
  const index = spaceTable.push(value) - 1;
  const subtype = makeSubtype(space, localTag);
  return makeMorph(MorphKind.Ref, subtype, index);
}

/** Récupère la valeur référencée par un morph REF */
export function deref(m: morph): any {
  if (kindOf(m) !== MorphKind.Ref) return undefined;
  const space = subtypeToSpace(subtypeOf(m));
  const index = data24Of(m);
  const table = getSpaceTable(space);
  return table[index];
}

/** Clone bit à bit un morph (utile pour alias) */
export function cloneMorph(m: morph): morph {
  return { tt: m.tt, d1: m.d1, d2: m.d2, d3: m.d3 };
}

/** Alias : m2 devient une copie du "shape" de m1 */
export function aliasMorph(target: morph, source: morph): morph {
  target.tt = source.tt;
  target.d1 = source.d1;
  target.d2 = source.d2;
  target.d3 = source.d3;
  return target;
}

// --- Compatibilité JSON ---
/** Enigma JSON : stocke la STRING JSON dans une ref et retourne un morph REF */
export function fromJson(value: any, space: MorphSpace = MorphSpace.Global): morph {
  const json = JSON.stringify(value);
  return toRef(json, space, /* localTag = */ 1);
}

/** Essaie de décoder un morph REF en JSON */
export function toJson(m: morph): any {
  const v = deref(m);
  if (typeof v !== "string") return undefined;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
}

// --- Mode Enigma ---
/** Enigma : stocke une valeur "secrète" dans l'espace Enigma */
export function enigma(value: any, localTag = 0): morph {
  return toRef(value, MorphSpace.Enigma, localTag);
}

/** Enigma : récupère une valeur dans l'espace Enigma */
export function unveil(m: morph): any {
  if (subtypeToSpace(subtypeOf(m)) !== MorphSpace.Enigma) return undefined;
  return deref(m);
}

// --- Porygon API ---
export type PorygonShard = {
  id: number;        // identifiant du morceau
  morph: morph;      // la brique de base
};

export type Porygon = {
  layoutId: number;        // quelle "forme" / masque / puzzle
  shards: PorygonShard[];  // les morceaux
};

export type PorygonLayout = {
  id: number;
  description: string;
  // extension possible : mapping index → coord, clé, etc.
};

/** Crée un Porygon à partir d'un objet JSON (1 shard, layoutId=0) */
export function buildPorygonFromJson(value: any, layoutId = 0): Porygon {
  const m = fromJson(value, MorphSpace.Enigma);
  return {
    layoutId,
    shards: [{ id: 0, morph: m }],
  };
}

/** Résout un Porygon (simple : 1 shard JSON Enigma) */
export function resolvePorygon(p: Porygon): any {
  if (!p.shards.length) return undefined;
  const shard = p.shards[0];
  return toJson(shard.morph);
}

// --- Version ---
export const MORPHING_VERSION = "0.1.2";

// --- Type guard ---
export function isMorph(x: any): x is morph {
  return (
    x != null &&
    typeof x === "object" &&
    typeof x.tt === "number" &&
    typeof x.d1 === "number" &&
    typeof x.d2 === "number" &&
    typeof x.d3 === "number"
  );
}

// --- Ref space safety ---
function getSpaceTable(space: MorphSpace): any[] {
  const idx = space & 0b00000111;
  return MorphRefSpaces[idx] ?? MorphRefSpaces[0];
}
export function clearSpace(space: MorphSpace): void {
  const table = getSpaceTable(space);
  table.length = 0;
}

export function clearAllSpaces(): void {
  for (let i = 0; i < MorphRefSpaces.length; i++) {
    MorphRefSpaces[i].length = 0;
  }
}
