// Pre-defined color palettes for pixel art
const PALETTES = {
  nes: [
    [0,0,0],[124,124,124],[0,0,252],[0,0,188],
    [68,40,188],[148,0,132],[168,0,32],[168,16,0],
    [136,20,0],[80,48,0],[0,120,0],[0,104,0],
    [0,88,0],[0,64,88],[0,0,0],[188,188,188],
    [0,120,248],[0,88,248],[104,68,252],[216,0,204],
    [228,0,88],[248,56,0],[228,92,16],[172,124,0],
    [0,184,0],[0,168,0],[0,168,68],[0,136,136],
    [0,0,0],[248,248,248],[60,188,252],[104,136,252],
    [152,120,248],[248,120,248],[248,88,152],[248,120,88],
    [252,160,68],[248,184,0],[184,248,24],[88,216,84],
    [88,248,152],[0,232,216],[120,120,120],[252,252,252],
    [164,228,252],[184,184,248],[216,184,248],[248,184,248],
    [248,164,192],[240,208,176],[252,224,168],[248,216,120],
    [216,248,120],[184,248,184],[184,248,216],[0,252,252],
    [216,216,216]
  ],
  gameboy: [
    [15,56,15],[48,98,48],[139,172,15],[155,188,15]
  ],
  pico8: [
    [0,0,0],[29,43,83],[126,37,83],[0,135,81],
    [171,82,54],[95,87,79],[194,195,199],[255,241,232],
    [255,0,77],[255,163,0],[255,236,39],[0,228,54],
    [41,173,255],[131,118,156],[255,119,168],[255,204,170]
  ],
  grayscale: [
    [0,0,0],[34,34,34],[68,68,68],[102,102,102],
    [136,136,136],[170,170,170],[204,204,204],[238,238,238],
    [255,255,255]
  ]
};

// Find closest color in a palette using Euclidean distance
function findClosestColor(r, g, b, palette) {
  let minDist = Infinity;
  let closest = palette[0];
  for (const c of palette) {
    const dr = r - c[0];
    const dg = g - c[1];
    const db = b - c[2];
    const dist = dr * dr + dg * dg + db * db;
    if (dist < minDist) {
      minDist = dist;
      closest = c;
    }
  }
  return closest;
}

// Median-cut color quantization to extract N colors from image data
function quantizeColors(imageData, maxColors) {
  const pixels = [];
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue; // skip transparent
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (pixels.length === 0) return [[0, 0, 0]];

  function getRange(bucket) {
    let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
    for (const p of bucket) {
      rMin = Math.min(rMin, p[0]); rMax = Math.max(rMax, p[0]);
      gMin = Math.min(gMin, p[1]); gMax = Math.max(gMax, p[1]);
      bMin = Math.min(bMin, p[2]); bMax = Math.max(bMax, p[2]);
    }
    return { rRange: rMax - rMin, gRange: gMax - gMin, bRange: bMax - bMin };
  }

  function average(bucket) {
    let r = 0, g = 0, b = 0;
    for (const p of bucket) { r += p[0]; g += p[1]; b += p[2]; }
    const n = bucket.length;
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  }

  let buckets = [pixels];
  while (buckets.length < maxColors) {
    let maxRange = -1;
    let splitIdx = 0;
    for (let i = 0; i < buckets.length; i++) {
      const { rRange, gRange, bRange } = getRange(buckets[i]);
      const range = Math.max(rRange, gRange, bRange);
      if (range > maxRange && buckets[i].length > 1) {
        maxRange = range;
        splitIdx = i;
      }
    }
    if (maxRange <= 0) break;

    const bucket = buckets[splitIdx];
    const { rRange, gRange, bRange } = getRange(bucket);
    let channel = 0;
    if (gRange >= rRange && gRange >= bRange) channel = 1;
    else if (bRange >= rRange && bRange >= gRange) channel = 2;

    bucket.sort((a, b) => a[channel] - b[channel]);
    const mid = Math.floor(bucket.length / 2);
    buckets.splice(splitIdx, 1, bucket.slice(0, mid), bucket.slice(mid));
  }

  return buckets.map(average);
}
