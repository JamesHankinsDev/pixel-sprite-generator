// Main application logic
(function () {
  // State
  let currentSprite = null; // small canvas with pixel art
  const spriteSheet = [];

  // DOM elements
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const previewCanvas = document.getElementById('preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');
  const zoomSlider = document.getElementById('zoom');
  const zoomVal = document.getElementById('zoom-val');
  const showGrid = document.getElementById('show-grid');
  const exportScaleSelect = document.getElementById('export-scale');
  const maxColorsSlider = document.getElementById('photo-max-colors');
  const maxColorsVal = document.getElementById('photo-max-colors-val');

  // --- Tabs ---
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(tc => tc.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab + '-tab').classList.add('active');
    });
  });

  // --- Max colors slider ---
  maxColorsSlider.addEventListener('input', () => {
    maxColorsVal.textContent = maxColorsSlider.value;
  });

  // --- Photo Upload ---
  dropZone.addEventListener('click', () => fileInput.click());
  dropZone.addEventListener('dragover', e => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) {
      handleImageFile(fileInput.files[0]);
    }
  });

  function handleImageFile(file) {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        processPhoto(img);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function processPhoto(img) {
    // Draw to temp canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = img.naturalWidth;
    tempCanvas.height = img.naturalHeight;
    const tCtx = tempCanvas.getContext('2d');
    tCtx.drawImage(img, 0, 0);

    const spriteSize = parseInt(document.getElementById('photo-sprite-size').value);
    const palette = document.getElementById('photo-palette').value;
    const maxColors = parseInt(maxColorsSlider.value);
    const dither = document.getElementById('photo-dither').value;
    const outline = document.getElementById('photo-outline').checked;

    currentSprite = pixelateImage(tempCanvas, { spriteSize, palette, maxColors, dither, outline });
    renderPreview();
  }

  // Re-process when controls change
  let lastUploadedImage = null;
  const origHandleImageFile = handleImageFile;
  handleImageFile = function (file) {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        lastUploadedImage = img;
        processPhoto(img);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  function reprocessPhoto() {
    if (lastUploadedImage) processPhoto(lastUploadedImage);
  }

  document.getElementById('photo-sprite-size').addEventListener('change', reprocessPhoto);
  document.getElementById('photo-palette').addEventListener('change', reprocessPhoto);
  maxColorsSlider.addEventListener('input', reprocessPhoto);
  document.getElementById('photo-dither').addEventListener('change', reprocessPhoto);
  document.getElementById('photo-outline').addEventListener('change', reprocessPhoto);

  // --- Description Generator ---
  document.getElementById('generate-btn').addEventListener('click', generateFromDescription);
  document.getElementById('desc-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      generateFromDescription();
    }
  });

  document.getElementById('randomize-btn').addEventListener('click', () => {
    const adjectives = ['red', 'blue', 'green', 'golden', 'dark', 'fire', 'ice', 'shadow', 'holy', 'purple', 'silver'];
    const nouns = ['knight', 'dragon', 'wizard', 'slime', 'warrior', 'fairy', 'demon', 'golem', 'fox', 'wolf', 'phoenix'];
    const extras = ['with sword', 'with staff', 'with shield', 'with wings', 'with horns', 'with tail', ''];
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const extra = extras[Math.floor(Math.random() * extras.length)];
    document.getElementById('desc-input').value = `${adj} ${noun} ${extra}`.trim();
    generateFromDescription();
  });

  function generateFromDescription() {
    const desc = document.getElementById('desc-input').value.trim();
    if (!desc) return;

    const size = parseInt(document.getElementById('desc-sprite-size').value);
    const style = document.getElementById('desc-style').value;
    const symmetry = document.getElementById('desc-symmetry').value;
    const outline = document.getElementById('desc-outline').checked;

    const gen = new SpriteGenerator(desc + Date.now());
    currentSprite = gen.generate(desc, size, style, symmetry, outline);
    renderPreview();
  }

  // --- Preview Rendering ---
  function renderPreview() {
    if (!currentSprite) return;

    const zoom = parseInt(zoomSlider.value);
    const spriteSize = currentSprite.width;
    const canvasSize = spriteSize * zoom;

    previewCanvas.width = canvasSize;
    previewCanvas.height = canvasSize;

    previewCtx.imageSmoothingEnabled = false;
    previewCtx.clearRect(0, 0, canvasSize, canvasSize);
    previewCtx.drawImage(currentSprite, 0, 0, canvasSize, canvasSize);

    // Grid
    if (showGrid.checked && zoom >= 4) {
      previewCtx.strokeStyle = 'rgba(255,255,255,0.15)';
      previewCtx.lineWidth = 1;
      for (let x = 0; x <= spriteSize; x++) {
        previewCtx.beginPath();
        previewCtx.moveTo(x * zoom + 0.5, 0);
        previewCtx.lineTo(x * zoom + 0.5, canvasSize);
        previewCtx.stroke();
      }
      for (let y = 0; y <= spriteSize; y++) {
        previewCtx.beginPath();
        previewCtx.moveTo(0, y * zoom + 0.5);
        previewCtx.lineTo(canvasSize, y * zoom + 0.5);
        previewCtx.stroke();
      }
    }
  }

  zoomSlider.addEventListener('input', () => {
    zoomVal.textContent = zoomSlider.value + 'x';
    renderPreview();
  });

  showGrid.addEventListener('change', renderPreview);

  // --- Export ---
  document.getElementById('export-png').addEventListener('click', () => {
    if (!currentSprite) return;
    const scale = parseInt(exportScaleSelect.value);
    const out = document.createElement('canvas');
    out.width = currentSprite.width * scale;
    out.height = currentSprite.height * scale;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(currentSprite, 0, 0, out.width, out.height);

    const link = document.createElement('a');
    link.download = 'sprite.png';
    link.href = out.toDataURL('image/png');
    link.click();
  });

  document.getElementById('copy-btn').addEventListener('click', async () => {
    if (!currentSprite) return;
    const scale = parseInt(exportScaleSelect.value);
    const out = document.createElement('canvas');
    out.width = currentSprite.width * scale;
    out.height = currentSprite.height * scale;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(currentSprite, 0, 0, out.width, out.height);

    try {
      const blob = await new Promise(resolve => out.toBlob(resolve, 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    } catch {
      // Fallback - just open in new tab
      window.open(out.toDataURL('image/png'));
    }
  });

  // --- Sprite Sheet ---
  document.getElementById('add-to-sheet').addEventListener('click', () => {
    if (!currentSprite) return;
    const copy = document.createElement('canvas');
    copy.width = currentSprite.width;
    copy.height = currentSprite.height;
    copy.getContext('2d').drawImage(currentSprite, 0, 0);
    spriteSheet.push(copy);
    renderSheet();
  });

  document.getElementById('clear-sheet').addEventListener('click', () => {
    spriteSheet.length = 0;
    renderSheet();
  });

  document.getElementById('export-sheet').addEventListener('click', () => {
    if (spriteSheet.length === 0) return;
    const size = spriteSheet[0].width;
    const cols = Math.ceil(Math.sqrt(spriteSheet.length));
    const rows = Math.ceil(spriteSheet.length / cols);
    const scale = parseInt(exportScaleSelect.value);

    const out = document.createElement('canvas');
    out.width = cols * size * scale;
    out.height = rows * size * scale;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    spriteSheet.forEach((sprite, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      ctx.drawImage(sprite, col * size * scale, row * size * scale, size * scale, size * scale);
    });

    const link = document.createElement('a');
    link.download = 'spritesheet.png';
    link.href = out.toDataURL('image/png');
    link.click();
  });

  function renderSheet() {
    const container = document.getElementById('sheet-preview');
    container.innerHTML = '';
    spriteSheet.forEach((sprite, idx) => {
      const display = document.createElement('canvas');
      const displaySize = 48;
      display.width = displaySize;
      display.height = displaySize;
      display.title = `Sprite ${idx + 1} — click to remove`;
      const ctx = display.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, 0, 0, displaySize, displaySize);
      display.addEventListener('click', () => {
        spriteSheet.splice(idx, 1);
        renderSheet();
      });
      container.appendChild(display);
    });
  }

  // Initial empty state
  previewCtx.fillStyle = '#333';
  previewCtx.font = '14px sans-serif';
  previewCtx.textAlign = 'center';
  previewCtx.fillText('Upload a photo or enter a description', previewCanvas.width / 2, previewCanvas.height / 2);
})();
