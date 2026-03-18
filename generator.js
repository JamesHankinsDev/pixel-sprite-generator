// Procedural pixel sprite generator from text descriptions
// Uses seeded RNG + keyword-based rules to create unique sprites

class SpriteGenerator {
  constructor(seed) {
    this.seed = this.hashString(seed);
  }

  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  // Mulberry32 PRNG
  random() {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  randInt(min, max) {
    return Math.floor(this.random() * (max - min + 1)) + min;
  }

  randChoice(arr) {
    return arr[Math.floor(this.random() * arr.length)];
  }

  // Parse description for color and shape hints
  parseDescription(desc) {
    const lower = desc.toLowerCase();
    const result = {
      colors: [],
      bodyType: 'medium',
      features: [],
      hasWeapon: false,
      hasWings: false,
      hasHorns: false,
      hasTail: false,
      hasShield: false,
      hasHat: false,
    };

    // Color detection
    const colorMap = {
      red: [220, 50, 50], crimson: [180, 30, 30], scarlet: [200, 40, 40],
      blue: [50, 80, 220], navy: [30, 30, 140], cyan: [0, 200, 220], sky: [100, 180, 255],
      green: [50, 180, 50], emerald: [40, 200, 100], lime: [150, 220, 50], forest: [30, 100, 30],
      yellow: [240, 220, 40], gold: [220, 180, 30], golden: [220, 180, 30], amber: [200, 150, 20],
      purple: [150, 50, 200], violet: [130, 60, 180], magenta: [200, 50, 150],
      orange: [240, 140, 30], brown: [140, 90, 50], dark: [60, 50, 60],
      white: [240, 240, 240], silver: [180, 190, 200], gray: [130, 130, 130], grey: [130, 130, 130],
      black: [30, 30, 30], pink: [255, 150, 180],
      fire: [240, 100, 30], ice: [150, 220, 255], lightning: [255, 255, 100],
      shadow: [50, 30, 60], light: [255, 255, 200], holy: [255, 240, 180],
      poison: [120, 200, 50], toxic: [100, 220, 30],
    };

    for (const [word, color] of Object.entries(colorMap)) {
      if (lower.includes(word)) {
        result.colors.push(color);
      }
    }
    if (result.colors.length === 0) {
      result.colors.push([100 + this.randInt(0, 155), 60 + this.randInt(0, 155), 60 + this.randInt(0, 155)]);
    }

    // Body type
    const bigWords = ['large', 'big', 'giant', 'huge', 'dragon', 'ogre', 'golem', 'boss', 'demon', 'titan'];
    const smallWords = ['small', 'tiny', 'mini', 'baby', 'fairy', 'imp', 'sprite', 'slime'];
    if (bigWords.some(w => lower.includes(w))) result.bodyType = 'large';
    else if (smallWords.some(w => lower.includes(w))) result.bodyType = 'small';

    // Features
    const weaponWords = ['sword', 'axe', 'spear', 'staff', 'wand', 'bow', 'dagger', 'weapon', 'blade', 'hammer', 'mace'];
    const wingWords = ['wing', 'flying', 'angel', 'dragon', 'bat', 'bird', 'fairy', 'butterfly'];
    const hornWords = ['horn', 'demon', 'devil', 'bull', 'minotaur', 'dragon'];
    const tailWords = ['tail', 'dragon', 'lizard', 'cat', 'fox', 'wolf', 'demon', 'devil'];
    const shieldWords = ['shield', 'knight', 'paladin', 'guard', 'defender', 'warrior'];
    const hatWords = ['hat', 'wizard', 'witch', 'mage', 'crown', 'king', 'queen', 'helm', 'helmet'];

    result.hasWeapon = weaponWords.some(w => lower.includes(w));
    result.hasWings = wingWords.some(w => lower.includes(w));
    result.hasHorns = hornWords.some(w => lower.includes(w));
    result.hasTail = tailWords.some(w => lower.includes(w));
    result.hasShield = shieldWords.some(w => lower.includes(w));
    result.hasHat = hatWords.some(w => lower.includes(w));

    return result;
  }

  generate(desc, size, style, symmetry, outline) {
    const info = this.parseDescription(desc);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;

    const primary = info.colors[0];
    const secondary = info.colors[1] || this.darkenColor(primary, 0.6);
    const highlight = this.lightenColor(primary, 1.4);
    const dark = this.darkenColor(primary, 0.4);
    const eyeColor = [255, 255, 255];

    // Generate based on style
    switch (style) {
      case 'item':
        this.generateItem(data, size, info, primary, secondary, highlight, dark);
        break;
      case 'tile':
        this.generateTile(data, size, info, primary, secondary, highlight, dark);
        break;
      case 'creature':
        this.generateCreature(data, size, info, primary, secondary, highlight, dark, eyeColor);
        break;
      default: // character
        this.generateCharacter(data, size, info, primary, secondary, highlight, dark, eyeColor);
    }

    // Apply symmetry
    this.applySymmetry(data, size, symmetry);

    // Apply outline
    if (outline) {
      applyOutline(data, size, size);
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  setPixel(data, size, x, y, color, alpha = 255) {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    const i = (y * size + x) * 4;
    data[i] = color[0];
    data[i + 1] = color[1];
    data[i + 2] = color[2];
    data[i + 3] = alpha;
  }

  getAlpha(data, size, x, y) {
    if (x < 0 || x >= size || y < 0 || y >= size) return 0;
    return data[(y * size + x) * 4 + 3];
  }

  fillRect(data, size, x, y, w, h, color) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.setPixel(data, size, x + dx, y + dy, color);
      }
    }
  }

  fillEllipse(data, size, cx, cy, rx, ry, color) {
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
          this.setPixel(data, size, Math.round(cx + x), Math.round(cy + y), color);
        }
      }
    }
  }

  darkenColor(c, factor) {
    return [
      Math.round(Math.max(0, c[0] * factor)),
      Math.round(Math.max(0, c[1] * factor)),
      Math.round(Math.max(0, c[2] * factor))
    ];
  }

  lightenColor(c, factor) {
    return [
      Math.round(Math.min(255, c[0] * factor)),
      Math.round(Math.min(255, c[1] * factor)),
      Math.round(Math.min(255, c[2] * factor))
    ];
  }

  generateCharacter(data, size, info, primary, secondary, highlight, dark, eyeColor) {
    const s = size;
    const mid = Math.floor(s / 2);
    const unit = Math.max(1, Math.floor(s / 16));

    // Body proportions based on size type
    let headH, bodyH, legH, bodyW, headW;
    if (info.bodyType === 'large') {
      headH = Math.floor(s * 0.2);
      bodyH = Math.floor(s * 0.45);
      legH = Math.floor(s * 0.2);
      bodyW = Math.floor(s * 0.5);
      headW = Math.floor(s * 0.35);
    } else if (info.bodyType === 'small') {
      headH = Math.floor(s * 0.35);
      bodyH = Math.floor(s * 0.25);
      legH = Math.floor(s * 0.15);
      bodyW = Math.floor(s * 0.3);
      headW = Math.floor(s * 0.35);
    } else {
      headH = Math.floor(s * 0.25);
      bodyH = Math.floor(s * 0.35);
      legH = Math.floor(s * 0.18);
      bodyW = Math.floor(s * 0.35);
      headW = Math.floor(s * 0.3);
    }

    const topY = Math.floor(s * 0.08);

    // Hat
    if (info.hasHat) {
      const hatH = Math.max(unit * 2, Math.floor(headH * 0.6));
      const hatW = headW + unit * 2;
      const hatX = mid - Math.floor(hatW / 2);
      const hatY = topY - hatH + unit;
      this.fillRect(data, s, hatX, hatY, hatW, hatH, secondary);
      // Brim
      this.fillRect(data, s, hatX - unit, hatY + hatH - unit, hatW + unit * 2, unit, secondary);
    }

    // Horns
    if (info.hasHorns) {
      const hornH = Math.max(unit * 2, Math.floor(headH * 0.5));
      this.fillRect(data, s, mid - headW - unit, topY - hornH + unit * 2, unit * 2, hornH, dark);
      this.fillRect(data, s, mid + headW - unit, topY - hornH + unit * 2, unit * 2, hornH, dark);
    }

    // Head
    const headX = mid - Math.floor(headW / 2);
    this.fillEllipse(data, s, mid, topY + Math.floor(headH / 2), headW, headH, primary);

    // Eyes
    const eyeY = topY + Math.floor(headH * 0.45);
    const eyeSpacing = Math.max(unit, Math.floor(headW * 0.35));
    this.setPixel(data, s, mid - eyeSpacing, eyeY, eyeColor);
    this.setPixel(data, s, mid + eyeSpacing, eyeY, eyeColor);
    if (size >= 32) {
      this.setPixel(data, s, mid - eyeSpacing, eyeY + 1, [0, 0, 0]);
      this.setPixel(data, s, mid + eyeSpacing, eyeY + 1, [0, 0, 0]);
    }

    // Body
    const bodyY = topY + headH;
    const bodyX = mid - Math.floor(bodyW / 2);
    this.fillRect(data, s, bodyX, bodyY, bodyW, bodyH, primary);
    // Shading
    this.fillRect(data, s, bodyX, bodyY, unit, bodyH, dark);
    this.fillRect(data, s, bodyX + bodyW - unit, bodyY, unit, bodyH, dark);
    // Belt/detail
    const beltY = bodyY + Math.floor(bodyH * 0.7);
    this.fillRect(data, s, bodyX, beltY, bodyW, unit, secondary);

    // Arms
    const armW = Math.max(unit, Math.floor(bodyW * 0.2));
    const armH = Math.floor(bodyH * 0.8);
    this.fillRect(data, s, bodyX - armW, bodyY + unit, armW, armH, primary);
    this.fillRect(data, s, bodyX + bodyW, bodyY + unit, armW, armH, primary);

    // Weapon (in right hand)
    if (info.hasWeapon) {
      const weaponX = bodyX + bodyW + armW;
      const weaponH = Math.floor(s * 0.45);
      const weaponY = bodyY - Math.floor(weaponH * 0.3);
      // Handle
      this.fillRect(data, s, weaponX, weaponY + Math.floor(weaponH * 0.4), unit, Math.floor(weaponH * 0.6), [140, 100, 50]);
      // Blade
      this.fillRect(data, s, weaponX - unit, weaponY, unit * 3, Math.floor(weaponH * 0.45), [200, 200, 210]);
      this.setPixel(data, s, weaponX, weaponY - unit, highlight);
    }

    // Shield (in left hand)
    if (info.hasShield) {
      const shieldX = bodyX - armW - unit * 3;
      const shieldY = bodyY + unit * 2;
      const shieldH = Math.floor(bodyH * 0.6);
      const shieldW = unit * 3;
      this.fillRect(data, s, shieldX, shieldY, shieldW, shieldH, secondary);
      this.fillRect(data, s, shieldX + unit, shieldY + unit, unit, shieldH - unit * 2, highlight);
    }

    // Wings
    if (info.hasWings) {
      const wingH = Math.floor(bodyH * 0.8);
      const wingW = Math.floor(s * 0.2);
      const wingY = bodyY;
      // Left wing
      for (let i = 0; i < wingH; i++) {
        const w = Math.floor(wingW * (1 - (i / wingH) * 0.5));
        this.fillRect(data, s, bodyX - armW - w, wingY + i, w, 1, highlight);
      }
      // Right wing
      for (let i = 0; i < wingH; i++) {
        const w = Math.floor(wingW * (1 - (i / wingH) * 0.5));
        this.fillRect(data, s, bodyX + bodyW + armW, wingY + i, w, 1, highlight);
      }
    }

    // Legs
    const legY = bodyY + bodyH;
    const legW = Math.max(unit, Math.floor(bodyW * 0.3));
    const legSpacing = Math.floor(bodyW * 0.15);
    this.fillRect(data, s, mid - legSpacing - legW, legY, legW, legH, dark);
    this.fillRect(data, s, mid + legSpacing, legY, legW, legH, dark);
    // Feet
    this.fillRect(data, s, mid - legSpacing - legW - unit, legY + legH - unit, legW + unit, unit, secondary);
    this.fillRect(data, s, mid + legSpacing, legY + legH - unit, legW + unit, unit, secondary);

    // Tail
    if (info.hasTail) {
      const tailLen = Math.floor(s * 0.2);
      for (let i = 0; i < tailLen; i++) {
        this.setPixel(data, s, bodyX + bodyW + armW + i, legY - unit + Math.floor(i * 0.5), secondary);
        this.setPixel(data, s, bodyX + bodyW + armW + i, legY + Math.floor(i * 0.5), secondary);
      }
    }
  }

  generateCreature(data, size, info, primary, secondary, highlight, dark, eyeColor) {
    const s = size;
    const mid = Math.floor(s / 2);
    const unit = Math.max(1, Math.floor(s / 16));

    // More organic, blobby shape
    const bodyRx = Math.floor(s * (info.bodyType === 'large' ? 0.4 : info.bodyType === 'small' ? 0.2 : 0.3));
    const bodyRy = Math.floor(s * (info.bodyType === 'large' ? 0.3 : info.bodyType === 'small' ? 0.2 : 0.25));
    const bodyY = Math.floor(s * 0.45);

    // Main body
    this.fillEllipse(data, s, mid, bodyY, bodyRx, bodyRy, primary);

    // Texture - random spots
    for (let i = 0; i < Math.floor(s * 0.3); i++) {
      const px = mid + this.randInt(-bodyRx + unit, bodyRx - unit);
      const py = bodyY + this.randInt(-bodyRy + unit, bodyRy - unit);
      if (this.random() > 0.5) {
        this.setPixel(data, s, px, py, highlight);
      } else {
        this.setPixel(data, s, px, py, dark);
      }
    }

    // Eyes
    const eyeY = bodyY - Math.floor(bodyRy * 0.3);
    const eyeSpacing = Math.max(unit * 2, Math.floor(bodyRx * 0.4));
    const eyeR = Math.max(unit, Math.floor(s * 0.06));
    this.fillEllipse(data, s, mid - eyeSpacing, eyeY, eyeR, eyeR, eyeColor);
    this.fillEllipse(data, s, mid + eyeSpacing, eyeY, eyeR, eyeR, eyeColor);
    this.setPixel(data, s, mid - eyeSpacing, eyeY, [0, 0, 0]);
    this.setPixel(data, s, mid + eyeSpacing, eyeY, [0, 0, 0]);

    // Mouth
    const mouthY = bodyY + Math.floor(bodyRy * 0.2);
    for (let mx = -Math.floor(bodyRx * 0.3); mx <= Math.floor(bodyRx * 0.3); mx++) {
      this.setPixel(data, s, mid + mx, mouthY, dark);
    }

    // Horns
    if (info.hasHorns) {
      const hornH = Math.floor(s * 0.15);
      for (let i = 0; i < hornH; i++) {
        this.setPixel(data, s, mid - bodyRx + Math.floor(i * 0.5), bodyY - bodyRy - i, secondary);
        this.setPixel(data, s, mid + bodyRx - Math.floor(i * 0.5), bodyY - bodyRy - i, secondary);
      }
    }

    // Legs/appendages
    const legCount = info.bodyType === 'large' ? 3 : 2;
    const legSpread = Math.floor(bodyRx * 2 / (legCount + 1));
    for (let l = 0; l < legCount; l++) {
      const lx = mid - bodyRx + legSpread * (l + 1);
      const legH = Math.floor(s * 0.15);
      this.fillRect(data, s, lx - unit, bodyY + bodyRy, unit * 2, legH, dark);
    }

    // Wings
    if (info.hasWings) {
      const wingSpan = Math.floor(s * 0.25);
      const wingH = Math.floor(s * 0.2);
      for (let i = 0; i < wingH; i++) {
        const w = Math.floor(wingSpan * (1 - i / wingH));
        this.fillRect(data, s, mid - bodyRx - w, bodyY - bodyRy + i, w, 1, highlight);
        this.fillRect(data, s, mid + bodyRx, bodyY - bodyRy + i, w, 1, highlight);
      }
    }

    // Tail
    if (info.hasTail) {
      const tailLen = Math.floor(s * 0.25);
      for (let i = 0; i < tailLen; i++) {
        const ty = bodyY + Math.floor(Math.sin(i * 0.3) * unit * 2);
        this.setPixel(data, s, mid + bodyRx + i, ty, secondary);
        this.setPixel(data, s, mid + bodyRx + i, ty + 1, secondary);
      }
    }
  }

  generateItem(data, size, info, primary, secondary, highlight, dark) {
    const s = size;
    const mid = Math.floor(s / 2);
    const unit = Math.max(1, Math.floor(s / 16));

    const desc = info.colors; // reuse parsed info
    // Generate a procedural item shape
    const itemH = Math.floor(s * 0.7);
    const itemW = Math.floor(s * 0.25);
    const startY = Math.floor(s * 0.1);

    if (info.hasWeapon) {
      // Sword shape
      const bladeH = Math.floor(itemH * 0.6);
      const bladeW = Math.max(unit * 2, Math.floor(itemW * 0.4));
      const handleH = Math.floor(itemH * 0.3);
      const guardW = Math.max(unit * 3, Math.floor(itemW * 1.2));

      // Blade
      this.fillRect(data, s, mid - Math.floor(bladeW / 2), startY, bladeW, bladeH, [200, 205, 215]);
      // Blade highlight
      this.fillRect(data, s, mid - Math.floor(bladeW / 2), startY, unit, bladeH, [230, 235, 240]);
      // Tip
      this.setPixel(data, s, mid, startY - unit, [220, 225, 230]);
      // Guard
      const guardY = startY + bladeH;
      this.fillRect(data, s, mid - Math.floor(guardW / 2), guardY, guardW, unit * 2, secondary);
      // Handle
      this.fillRect(data, s, mid - unit, guardY + unit * 2, unit * 2, handleH, [140, 100, 50]);
      // Pommel
      this.fillEllipse(data, s, mid, guardY + unit * 2 + handleH + unit, unit * 2, unit * 2, primary);
    } else {
      // Generic item - potion/gem shape
      // Glow effect
      this.fillEllipse(data, s, mid, Math.floor(s * 0.5), Math.floor(s * 0.3), Math.floor(s * 0.35), dark);
      // Main shape
      this.fillEllipse(data, s, mid, Math.floor(s * 0.5), Math.floor(s * 0.22), Math.floor(s * 0.28), primary);
      // Highlight
      this.fillEllipse(data, s, mid - unit * 2, Math.floor(s * 0.4), unit * 2, unit * 2, highlight);
      // Top detail
      this.fillRect(data, s, mid - unit, Math.floor(s * 0.18), unit * 2, Math.floor(s * 0.08), secondary);
      this.fillRect(data, s, mid - unit * 2, Math.floor(s * 0.16), unit * 4, unit * 2, secondary);
    }
  }

  generateTile(data, size, info, primary, secondary, highlight, dark) {
    const s = size;
    const unit = Math.max(1, Math.floor(s / 16));

    // Fill base
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        this.setPixel(data, s, x, y, primary);
      }
    }

    // Add texture
    for (let i = 0; i < s * s * 0.15; i++) {
      const x = this.randInt(0, s - 1);
      const y = this.randInt(0, s - 1);
      if (this.random() > 0.5) {
        this.setPixel(data, s, x, y, highlight);
      } else {
        this.setPixel(data, s, x, y, dark);
      }
    }

    // Add border/edges
    for (let i = 0; i < s; i++) {
      this.setPixel(data, s, i, 0, dark);
      this.setPixel(data, s, i, s - 1, dark);
      this.setPixel(data, s, 0, i, dark);
      this.setPixel(data, s, s - 1, i, dark);
    }

    // Add some random features based on noise
    const featureCount = this.randInt(2, 5);
    for (let f = 0; f < featureCount; f++) {
      const fx = this.randInt(unit * 2, s - unit * 2);
      const fy = this.randInt(unit * 2, s - unit * 2);
      const fr = this.randInt(unit, unit * 3);
      this.fillEllipse(data, s, fx, fy, fr, fr, secondary);
    }
  }

  applySymmetry(data, size, symmetry) {
    const half = Math.floor(size / 2);

    if (symmetry === 'vertical') {
      // Mirror left to right
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < half; x++) {
          const srcI = (y * size + x) * 4;
          const dstI = (y * size + (size - 1 - x)) * 4;
          data[dstI] = data[srcI];
          data[dstI + 1] = data[srcI + 1];
          data[dstI + 2] = data[srcI + 2];
          data[dstI + 3] = data[srcI + 3];
        }
      }
    } else if (symmetry === 'horizontal') {
      // Mirror top to bottom
      for (let y = 0; y < half; y++) {
        for (let x = 0; x < size; x++) {
          const srcI = (y * size + x) * 4;
          const dstI = ((size - 1 - y) * size + x) * 4;
          data[dstI] = data[srcI];
          data[dstI + 1] = data[srcI + 1];
          data[dstI + 2] = data[srcI + 2];
          data[dstI + 3] = data[srcI + 3];
        }
      }
    } else if (symmetry === 'quad') {
      // Mirror both axes
      for (let y = 0; y < half; y++) {
        for (let x = 0; x < half; x++) {
          const srcI = (y * size + x) * 4;
          const r = data[srcI], g = data[srcI + 1], b = data[srcI + 2], a = data[srcI + 3];
          // Top right
          let dstI = (y * size + (size - 1 - x)) * 4;
          data[dstI] = r; data[dstI + 1] = g; data[dstI + 2] = b; data[dstI + 3] = a;
          // Bottom left
          dstI = ((size - 1 - y) * size + x) * 4;
          data[dstI] = r; data[dstI + 1] = g; data[dstI + 2] = b; data[dstI + 3] = a;
          // Bottom right
          dstI = ((size - 1 - y) * size + (size - 1 - x)) * 4;
          data[dstI] = r; data[dstI + 1] = g; data[dstI + 2] = b; data[dstI + 3] = a;
        }
      }
    }
  }
}
