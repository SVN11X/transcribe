const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readScreen, pickCaptures } = require('../src/captures.js');

const W = 320, H = 180;

function screen(background, draw) {
  const px = new Uint8ClampedArray(W * H * 4);
  const rect = (x, y, w, h, c) => {
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) px.set([...c, 255], (j * W + i) * 4);
  };
  const disc = (cx, cy, r, color) => {
    for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++)
      if (Math.hypot(i - cx, j - cy) <= r) rect(i, j, 1, 1, typeof color === 'function' ? color(i, j) : color);
  };
  // text-like marks: 2 px strokes with gaps
  const text = (x, y, letters, c) => { for (let k = 0; k < letters; k++) { rect(x + k * 4, y, 2, 5, c); rect(x + k * 4, y + 2, 3, 1, c); } };
  rect(0, 0, W, H, background);
  draw({ rect, disc, text });
  return readScreen(px, W, H);
}

const DARK = [32, 33, 36], TILE = [60, 64, 67], WHITE = [255, 255, 255], INK = [30, 30, 30], BLUE = [138, 180, 248];
const COLORS = [[200, 80, 60], [60, 140, 90], [90, 90, 200], [170, 90, 170]];

// 2 x 2 gallery with the camera off, like Meet, Teams or Zoom
function gallery({ speaking = -1, clock = 5, photo = false } = {}) {
  return screen(DARK, ({ rect, disc, text }) => {
    for (let k = 0; k < 4; k++) {
      const x = 8 + (k % 2) * 154, y = 6 + (k >> 1) * 80;
      if (k === speaking) rect(x - 2, y - 2, 154, 80, BLUE);
      rect(x, y, 150, 76, TILE);
      disc(x + 75, y + 36, 18, photo ? (i, j) => [90 + (i * 37 + j * 11) % 120, 80 + (i * 13 + j * 29) % 120, 70] : COLORS[k]);
      text(x + 5, y + 67, 8, WHITE);
    }
    text(4, 172, clock, WHITE);
  });
}
function speaker(k) {
  return screen(DARK, ({ rect, disc, text }) => {
    rect(8, 6, 304, 156, TILE); disc(160, 82, 32, COLORS[k]); text(14, 152, 6 + k * 3, WHITE); text(4, 172, 5, WHITE);
  });
}
function slide(lines, strip = true) {
  return screen(DARK, ({ rect, disc, text }) => {
    rect(4, 6, 240, 160, WHITE);
    for (let l = 0; l < lines; l++) text(14, 16 + l * 12, 50, INK);
    if (strip) for (let k = 0; k < 3; k++) { rect(250, 6 + k * 54, 64, 50, TILE); disc(282, 28 + k * 54, 12, COLORS[k]); }
  });
}

// a long meeting repeats a few distinct screens, so each one is drawn once
function repeat(total, screens) { return Array.from({ length: total }, (_, i) => screens[i % screens.length]); }

function count(screens, step = 5) { return pickCaptures(screens, step).length; }

// a person on camera: uneven texture that sways a little at every moment
function person({ rect }, x, y, w, h, at, tone) {
  const sway = Math.round(Math.sin(at * 1.7) * w * 0.05), nod = Math.round(Math.cos(at * 2.3) * h * 0.04);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i - sway) / w - 0.5, v = (j - nod) / h;
    const body = Math.hypot(u / 0.16, (v - 0.4) / 0.25) < 1 || (v > 0.65 && Math.abs(u) < 0.32);
    const g = body ? tone + 45 * Math.sin((i - sway) * 0.7) * Math.cos((j - nod) * 0.6)
      : 120 + 50 * Math.sin(i * 0.5 + tone) * Math.sin(j * 0.45);
    rect(x + i, y + j, 1, 1, [g, g * 0.9, g * 0.8]);
  }
}
const TONES = [70, 190, 100, 160];
const cameras = at => screen(DARK, tools => {
  for (let k = 0; k < 4; k++) person(tools, 6 + (k % 2) * 156, 4 + (k >> 1) * 84, 152, 80, at + k * 3, TONES[k]);
});
const onePerson = (k, at) => screen(DARK, tools => person(tools, 0, 0, W, H, at, TONES[k]));
const slideWithCameras = (lines, at) => screen(DARK, tools => {
  tools.rect(4, 6, 240, 160, WHITE);
  for (let l = 0; l < lines; l++) tools.text(14, 16 + l * 12, 50, INK);
  for (let k = 0; k < 3; k++) person(tools, 250, 6 + k * 54, 64, 50, at + k * 3, TONES[k]);
});
const series = (n, make) => Array.from({ length: n }, (_, i) => make(i));

test('recognizes avatars without cameras or shared content', () => {
  assert.equal(gallery().avatars, true);
  assert.equal(gallery({ speaking: 2 }).avatars, true);
  assert.equal(gallery({ photo: true }).avatars, true);
  assert.equal(speaker(1).avatars, true);
});

test('does not take shared content for avatars', () => {
  assert.equal(slide(3).avatars, false);
  assert.equal(slide(10).avatars, false);
  assert.equal(slide(3, false).avatars, false);
});

test('saves one capture in a long meeting where only the speaker changes', () => {
  assert.equal(count(repeat(240, Array.from({ length: 12 }, (_, i) => gallery({ speaking: i % 4, clock: 4 + i % 3 })))), 1);
  assert.equal(count(repeat(240, Array.from({ length: 16 }, (_, i) => speaker(i >> 2)))), 1);
});

test('does not repeat a screen that stays the same', () => {
  assert.equal(count(repeat(240, [slide(6)])), 1);
});

test('saves the start and the end of a shared screen', () => {
  assert.equal(count([gallery(), gallery({ speaking: 1 }), slide(6), slide(6), gallery({ speaking: 2 }), gallery()]), 3);
});

test('saves one new line of text once 45 seconds have passed', () => {
  const typed = [slide(4), ...repeat(12, [slide(5)])];
  assert.deepEqual(pickCaptures(typed, 5), [0, 9]);
});

test('saves one capture while people only move in a camera gallery', () => {
  assert.equal(count(series(40, cameras)), 1);
});

test('saves one capture when the speaker on camera changes', () => {
  assert.equal(count(series(40, i => onePerson((i >> 3) % 4, i))), 1);
});

test('does not repeat a slide because of the cameras next to it', () => {
  assert.equal(count(series(40, i => slideWithCameras(6, i))), 1);
});

test('saves every slide and the return to the cameras', () => {
  const meeting = series(40, i => i < 10 || i >= 30 ? cameras(i) : slideWithCameras(i < 20 ? 3 : 10, i));
  assert.deepEqual(pickCaptures(meeting, 5), [0, 10, 20, 30]);
});

test('saves slides that change at every moment', () => {
  assert.equal(count([2, 12, 4, 13, 1, 11].map(n => slide(n))), 6);
});
