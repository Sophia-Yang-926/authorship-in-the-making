import test from "node:test";
import assert from "node:assert/strict";
import { fitGuide, guideRect } from "../lib/fit-guide.ts";

test("fits a wide, tall, or matching guide without cropping", () => {
  assert.deepEqual(guideRect(1600, 900, 512, 896), { x: 0, y: 304, width: 512, height: 288 });
  assert.deepEqual(guideRect(900, 1600, 512, 896), { x: 4, y: 0, width: 504, height: 896 });
  assert.deepEqual(guideRect(512, 896, 512, 896), { x: 0, y: 0, width: 512, height: 896 });
  assert.deepEqual(guideRect(8, 14, 512, 512), { x: 109, y: 0, width: 293, height: 512 });
});

test("keeps a visible pixel for thin guides and centers odd padding", () => {
  assert.deepEqual(guideRect(1, 4000, 512, 512), { x: 255, y: 0, width: 1, height: 512 });
  assert.deepEqual(guideRect(4000, 1, 512, 512), { x: 0, y: 255, width: 512, height: 1 });
  assert.equal(guideRect(1024, 513, 512, 512).height, 256);
  assert.equal(guideRect(1024, 515, 512, 512).height, 258);
});

test("validates input pixels and queue canvas limits", () => {
  assert.doesNotThrow(() => guideRect(8000, 5000, 512, 1024));
  for (const size of [[0, 1], [2, -3], [3.2, 4], [NaN, 1], [8000, 5001]]) {
    assert.throws(() => guideRect(...size, 512, 896), /dimensions/);
  }
  for (const size of [[0, 0], [513, 512], [768, 768], [512, Infinity], [512, 511]]) {
    assert.throws(() => guideRect(800, 600, ...size), /output format/);
  }
});

const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6V1cAAAAASUVORK5CYII=";
const oversized = "data:image/png;base64," + "AAAA".repeat(Math.floor(8 * 1024 * 1024 / 3) + 1);

test("rejects non-local, malformed and oversized inputs before reading any image", async () => {
  for (const input of ["https://example.invalid/a.jpg", "data:image/svg+xml;base64,AAAA",
    "data:image/png;base64,", "data:image/png;base64,AB=!", oversized]) {
    await assert.rejects(fitGuide(input, 512, 512), /8 MB/);
  }
  await assert.rejects(fitGuide(png, 512, 4096), /output format/);
});

test("draws the whole oriented image over white and checks the PNG export", async (t) => {
  // Exercise the browser calls without a DOM, image library or network.
  const calls = [];
  let exported = png;
  let decode = true;
  const ctx = {
    fillRect(...args) { calls.push(["fill", this.fillStyle, ...args]); },
    drawImage(image, ...args) { calls.push(["draw", image.style.imageOrientation, ...args]); },
  };
  const canvas = {
    getContext(type) { assert.equal(type, "2d"); return ctx; },
    toDataURL(type) { assert.equal(type, "image/png"); return exported; },
  };
  const originals = ["Image", "document"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  t.after(() => {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  globalThis.document = { createElement(tag) { assert.equal(tag, "canvas"); return canvas; } };
  globalThis.Image = class {
    style = {};
    naturalWidth = 600;
    naturalHeight = 1200;
    set src(value) { assert.equal(value, png); if (decode) this.onload(); else this.onerror(); }
  };
  assert.equal(await fitGuide(png, 512, 896), png);
  assert.deepEqual([canvas.width, canvas.height], [512, 896]);
  assert.deepEqual(calls, [["fill", "#fff", 0, 0, 512, 896], ["draw", "from-image", 32, 0, 448, 896]]);
  for (const invalid of ["data:,", oversized]) {
    exported = invalid;
    await assert.rejects(fitGuide(png, 512, 512), /export/);
  }
  decode = false;
  await assert.rejects(fitGuide(png, 512, 512), /opened/);
});
