// Top-10 word frequency: byte-slice hash table for words of 4+ letters,
// direct counters for 1-3 letter words, insertion selection for the top 10.
const fs = require('node:fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;
let cap = 1024;
while (cap * 8 < n) cap <<= 1;
let mask = cap - 1;
// interleaved slots: [start, count, hash] x cap ; count 0 = empty
let table = new Int32Array(cap * 3);
let used = new Int32Array(cap);
let usedN = 0;
const direct = new Int32Array(18278);
const dUsed = new Int32Array(18278);
let dUsedN = 0;
let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const start = i;
  let h = 0;
  do { h = (Math.imul(h, 33) ^ c) | 0; i++; c = buf[i]; } while (c >= 97 && c <= 122);
  const len = i - start;
  if (len <= 3) {
    let idx;
    if (len === 1) idx = buf[start] - 97;
    else if (len === 2) idx = 26 + (buf[start] - 97) * 26 + buf[start + 1] - 97;
    else idx = 702 + ((buf[start] - 97) * 26 + buf[start + 1] - 97) * 26 + buf[start + 2] - 97;
    if (direct[idx] === 0) dUsed[dUsedN++] = idx;
    direct[idx]++;
    continue;
  }
  if (usedN * 10 > cap * 7) {
    const old = table, oldUsed = used, oldN = usedN;
    cap <<= 1; mask = cap - 1;
    table = new Int32Array(cap * 3);
    used = new Int32Array(cap);
    usedN = 0;
    for (let u = 0; u < oldN; u++) {
      const o = oldUsed[u] * 3;
      const oh = old[o + 2];
      let idx = (oh ^ (oh >>> 16)) & mask;
      while (table[idx * 3 + 1] !== 0) idx = (idx + 1) & mask;
      table[idx * 3] = old[o];
      table[idx * 3 + 1] = old[o + 1];
      table[idx * 3 + 2] = oh;
      used[usedN++] = idx;
    }
  }
  let idx = (h ^ (h >>> 16)) & mask;
  for (;;) {
    const o = idx * 3;
    if (table[o + 1] === 0) {
      table[o] = start; table[o + 1] = 1; table[o + 2] = h;
      used[usedN++] = idx;
      break;
    }
    if (table[o + 2] === h) {
      const st = table[o];
      let eq = true;
      for (let k = 0; k < len; k++) if (buf[st + k] !== buf[start + k]) { eq = false; break; }
      if (eq) {
        const after = buf[st + len];
        if (after < 97 || after > 122) { table[o + 1]++; break; }
      }
    }
    idx = (idx + 1) & mask;
  }
}
const tw = [], tc = [];
for (let u = 0; u < usedN; u++) {
  const o = used[u] * 3, c = table[o + 1];
  if (tw.length === 10 && c < tc[9]) continue;
  const st = table[o];
  let e = st;
  while (buf[e] >= 97 && buf[e] <= 122) e++;
  const w = buf.toString('latin1', st, e);
  if (tw.length === 10 && c === tc[9] && w > tw[9]) continue;
  let j = Math.min(tw.length, 9);
  while (j > 0 && (tc[j - 1] < c || (tc[j - 1] === c && tw[j - 1] > w))) {
    tw[j] = tw[j - 1]; tc[j] = tc[j - 1]; j--;
  }
  tw[j] = w; tc[j] = c;
  if (tw.length > 10) { tw.length = 10; tc.length = 10; }
}
for (let u = 0; u < dUsedN; u++) {
  const idx = dUsed[u], c = direct[idx];
  if (tw.length === 10 && c < tc[9]) continue;
  let w;
  if (idx < 26) w = String.fromCharCode(97 + idx);
  else if (idx < 702) { const x = idx - 26; w = String.fromCharCode(97 + ((x / 26) | 0), 97 + (x % 26)); }
  else { const x = idx - 702; w = String.fromCharCode(97 + ((x / 676) | 0), 97 + (((x / 26) | 0) % 26), 97 + (x % 26)); }
  if (tw.length === 10 && c === tc[9] && w > tw[9]) continue;
  let j = Math.min(tw.length, 9);
  while (j > 0 && (tc[j - 1] < c || (tc[j - 1] === c && tw[j - 1] > w))) {
    tw[j] = tw[j - 1]; tc[j] = tc[j - 1]; j--;
  }
  tw[j] = w; tc[j] = c;
  if (tw.length > 10) { tw.length = 10; tc.length = 10; }
}
let out = '';
for (let k = 0; k < tw.length; k++) out += tw[k] + ' ' + tc[k] + '\n';
fs.writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out);
