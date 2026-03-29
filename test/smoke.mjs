import assert from "node:assert/strict";
import {
  MORPHING_VERSION,
  MorphKind,
  cubeToRef,
  cubeToRgba,
  fromFlag,
  fromInt24,
  fromSignedInt24,
  fromJson,
  morphsToRgbaBytes,
  morphToRgba,
  morphToUint32,
  refToCube,
  rgbaBytesToMorphs,
  rgbaToCube,
  rgbaToMorph,
  toFlag,
  toInt24,
  toSignedInt24,
  toJson,
  toRef,
  deref,
  uint32ToMorph
} from "../dist/morph.js";

const hp = fromInt24(120, 1);
assert.equal(hp.tt >> 6, MorphKind.Int24);
assert.equal(toInt24(hp), 120);

const debt = fromSignedInt24(-42, 5);
assert.equal(toSignedInt24(debt), -42);

const alive = fromFlag(true, 2);
assert.equal(toFlag(alive), true);

const rgba = morphToRgba(hp);
assert.deepEqual(rgbaToMorph(rgba), hp);

const packed = morphToUint32(hp);
assert.deepEqual(uint32ToMorph(packed), hp);

const packedPixels = morphsToRgbaBytes([hp, alive, debt]);
assert.equal(packedPixels.length, 12);
assert.deepEqual(rgbaBytesToMorphs(packedPixels)[2], debt);

const ref = toRef({ name: "Jeff" }, 3, 3);
assert.deepEqual(deref(ref), { name: "Jeff" });

const json = fromJson({ hp: 9001 }, 7);
assert.deepEqual(toJson(json), { hp: 9001 });

const cube = { r: "text", g: "json", b: "railway", a: "resolved" };
const cubePixel = cubeToRgba(cube);
assert.equal(cubePixel.length, 4);
assert.deepEqual(rgbaToCube(cubePixel), { r: cubePixel[0], g: cubePixel[1], b: cubePixel[2], a: cubePixel[3] });
assert.deepEqual(refToCube(cubeToRef(cube)), cube);
assert.equal(MORPHING_VERSION, "0.1.5");

console.log("morphing smoke test passed");
