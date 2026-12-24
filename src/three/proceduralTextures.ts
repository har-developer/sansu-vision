import * as THREE from 'three';

export interface ProceduralTextureSet {
  contactShadow: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  matteBump: THREE.CanvasTexture;
  floorGrid: THREE.CanvasTexture;
  floorGridDark: THREE.CanvasTexture;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(24, 52, 102, 0.30)');
  grad.addColorStop(0.55, 'rgba(24, 52, 102, 0.11)');
  grad.addColorStop(1, 'rgba(24, 52, 102, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createWoodTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base warm oak tone
  cCtx.fillStyle = '#c8a986';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.14) * 0.25;
    for (let x = 0; x < size; x += 2) {
      const grain =
        Math.sin((x * 0.018 + wave * 2.2) * Math.PI * 2) * 0.5 +
        Math.sin((y * 0.28 + x * 0.008) * 1.4) * 0.3 +
        Math.sin(y * 0.85) * 0.2;
      const t = (grain + 1) * 0.5;
      const r = Math.round(176 + t * 38);
      const g = Math.round(140 + t * 36);
      const b = Math.round(104 + t * 32);
      cCtx.fillStyle = `rgb(${r},${g},${b})`;
      cCtx.fillRect(x, y, 2, 1);

      const rv = Math.round(135 + (1 - t) * 58);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, 2, 1);
    }
  }

  // Subtle darker growth streaks
  cCtx.strokeStyle = 'rgba(110, 78, 48, 0.14)';
  cCtx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const baseY = (i / 24) * size;
    cCtx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const offset = Math.sin((x / size) * Math.PI * 2 + i * 0.7) * 5;
      if (x === 0) cCtx.moveTo(x, baseY + offset);
      else cCtx.lineTo(x, baseY + offset);
    }
    cCtx.stroke();
  }

  const albedo = new THREE.CanvasTexture(colorCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(1, 1);
  albedo.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.colorSpace = THREE.NoColorSpace;
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(1, 1);
  roughness.anisotropy = maxAnisotropy;

  return { albedo, roughness };
}

function createMatteBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  // Deterministic pseudo-noise so surface stays repeatable without Math.random flicker
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.round(120 + (nextRand() - 0.5) * 32);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

function createFloorGridTexture(
  maxAnisotropy: number,
  dark = false,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Minor subdivision lines (4x4 per tile)
  ctx.strokeStyle = dark
    ? 'rgba(56, 189, 248, 0.24)'
    : 'rgba(245, 158, 11, 0.28)';
  ctx.lineWidth = 1.25;
  const sub = size / 4;
  for (let i = 1; i < 4; i++) {
    const p = Math.round(i * sub) + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major border line
  ctx.strokeStyle = dark
    ? 'rgba(129, 140, 248, 0.45)'
    : 'rgba(234, 88, 12, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 14);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  const contactShadow = createContactShadowTexture();
  const { albedo: woodAlbedo, roughness: woodRoughness } = createWoodTextures(maxAnisotropy);
  const matteBump = createMatteBumpTexture();
  const floorGrid = createFloorGridTexture(maxAnisotropy, false);
  const floorGridDark = createFloorGridTexture(maxAnisotropy, true);

  return {
    contactShadow,
    woodAlbedo,
    woodRoughness,
    matteBump,
    floorGrid,
    floorGridDark,
    dispose: () => {
      contactShadow.dispose();
      woodAlbedo.dispose();
      woodRoughness.dispose();
      matteBump.dispose();
      floorGrid.dispose();
      floorGridDark.dispose();
    },
  };
}
