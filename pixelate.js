// Convert an uploaded image to pixel art
function pixelateImage(sourceCanvas, options = {}) {
  const {
    spriteSize = 16,
    palette = 'auto',
    maxColors = 16,
    dither = 'none',
    outline = false
  } = options;

  const src = sourceCanvas.getContext('2d');
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;

  // Create a small canvas at sprite size
  const small = document.createElement('canvas');
  small.width = spriteSize;
  small.height = spriteSize;
  const sCtx = small.getContext('2d');
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'medium';

  // Scale source to fit sprite size, preserving aspect ratio
  const scale = Math.min(spriteSize / srcW, spriteSize / srcH);
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);
  const x = Math.floor((spriteSize - w) / 2);
  const y = Math.floor((spriteSize - h) / 2);
  sCtx.drawImage(sourceCanvas, x, y, w, h);

  const imageData = sCtx.getImageData(0, 0, spriteSize, spriteSize);
  const data = imageData.data;

  // Determine palette
  let colors;
  if (palette === 'auto') {
    colors = quantizeColors(imageData, maxColors);
  } else {
    colors = PALETTES[palette];
  }

  // Apply dithering and color mapping
  if (dither === 'floyd') {
    floydSteinbergDither(data, spriteSize, spriteSize, colors);
  } else if (dither === 'ordered') {
    orderedDither(data, spriteSize, spriteSize, colors);
  } else {
    mapToClosestColors(data, spriteSize, spriteSize, colors);
  }

  // Apply outline
  if (outline) {
    applyOutline(data, spriteSize, spriteSize);
  }

  sCtx.putImageData(imageData, 0, 0);
  return small;
}

function mapToClosestColors(data, w, h, palette) {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) {
      data[i + 3] = 0;
      continue;
    }
    const [r, g, b] = findClosestColor(data[i], data[i + 1], data[i + 2], palette);
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  }
}

function floydSteinbergDither(data, w, h, palette) {
  const errors = new Float32Array(w * h * 3);
  for (let i = 0; i < data.length; i += 4) {
    const idx = (i / 4) * 3;
    errors[idx] = data[i];
    errors[idx + 1] = data[i + 1];
    errors[idx + 2] = data[i + 2];
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pi = (y * w + x) * 4;
      const ei = (y * w + x) * 3;

      if (data[pi + 3] < 128) {
        data[pi + 3] = 0;
        continue;
      }

      const or = Math.max(0, Math.min(255, errors[ei]));
      const og = Math.max(0, Math.min(255, errors[ei + 1]));
      const ob = Math.max(0, Math.min(255, errors[ei + 2]));

      const [nr, ng, nb] = findClosestColor(or, og, ob, palette);
      data[pi] = nr;
      data[pi + 1] = ng;
      data[pi + 2] = nb;
      data[pi + 3] = 255;

      const er = or - nr;
      const eg = og - ng;
      const eb = ob - nb;

      const distribute = (dx, dy, factor) => {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < w && ny < h) {
          const ni = (ny * w + nx) * 3;
          errors[ni] += er * factor;
          errors[ni + 1] += eg * factor;
          errors[ni + 2] += eb * factor;
        }
      };

      distribute(1, 0, 7 / 16);
      distribute(-1, 1, 3 / 16);
      distribute(0, 1, 5 / 16);
      distribute(1, 1, 1 / 16);
    }
  }
}

function orderedDither(data, w, h, palette) {
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 128) {
        data[i + 3] = 0;
        continue;
      }

      const threshold = (bayer[y % 4][x % 4] / 16 - 0.5) * 64;
      const r = Math.max(0, Math.min(255, data[i] + threshold));
      const g = Math.max(0, Math.min(255, data[i + 1] + threshold));
      const b = Math.max(0, Math.min(255, data[i + 2] + threshold));

      const [nr, ng, nb] = findClosestColor(r, g, b, palette);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      data[i + 3] = 255;
    }
  }
}

function applyOutline(data, w, h) {
  const hasPixel = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return false;
    return data[(y * w + x) * 4 + 3] > 0;
  };

  const outlinePixels = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!hasPixel(x, y)) {
        const neighbors = [
          hasPixel(x - 1, y), hasPixel(x + 1, y),
          hasPixel(x, y - 1), hasPixel(x, y + 1)
        ];
        if (neighbors.some(n => n)) {
          outlinePixels.push([x, y]);
        }
      }
    }
  }

  for (const [x, y] of outlinePixels) {
    const i = (y * w + x) * 4;
    data[i] = 0;
    data[i + 1] = 0;
    data[i + 2] = 0;
    data[i + 3] = 255;
  }
}
