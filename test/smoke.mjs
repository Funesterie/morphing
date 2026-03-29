import assert from "node:assert/strict";
import {
  MorphKind,
  fromFlag,
  fromInt24,
  fromJson,
  morphToRgba,
  morphToUint32,
  rgbaToMorph,
  toFlag,
  toInt24,
  toJson,
  toRef,
  deref,
  uint32ToMorph
} from "../dist/morph.js";

const hp = fromInt24(120, 1);
assert.equal(hp.tt >> 6, MorphKind.Int24);
assert.equal(toInt24(hp), 120);

const alive = fromFlag(true, 2);
assert.equal(toFlag(alive), true);

const rgba = morphToRgba(hp);
assert.deepEqual(rgbaToMorph(rgba), hp);

const packed = morphToUint32(hp);
assert.deepEqual(uint32ToMorph(packed), hp);

const ref = toRef({ name: "Jeff" }, 3, 3);
assert.deepEqual(deref(ref), { name: "Jeff" });

const json = fromJson({ hp: 9001 }, 7);
assert.deepEqual(toJson(json), { hp: 9001 });

console.log("morphing smoke test passed");
