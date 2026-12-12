import * as THREE from 'three';
import type { PlaqueFontStyle, PlaqueStyleConfig } from '../types/museum';

export function createCarraraMarbleTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  // Base warm ivory Carrara stone
  ctx.fillStyle = '#f3efe8';
  ctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#242424'; // low roughness (~0.14) for polished marble
  rctx.fillRect(0, 0, size, size);

  // Subtle tile grid (2x2 large slabs per repeat)
  const tile = size / 2;
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const ox = gx * tile;
      const oy = gy * tile;

      // Subtle slab tone shift
      const shade = (gx + gy) % 2 === 0 ? '#f6f2eb' : '#efebe3';
      ctx.fillStyle = shade;
      ctx.fillRect(ox, oy, tile, tile);

      // Soft cloudy marbling
      for (let i = 0; i < 18; i++) {
        const cx = ox + ((i * 137 + gx * 91) % tile);
        const cy = oy + ((i * 211 + gy * 73) % tile);
        const rad = 45 + (i % 5) * 32;
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        grad.addColorStop(0, 'rgba(205, 198, 188, 0.22)');
        grad.addColorStop(1, 'rgba(205, 198, 188, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(ox, oy, tile, tile);
      }

      // Organic Carrara veins
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, tile, tile);
      ctx.clip();

      for (let v = 0; v < 7; v++) {
        ctx.beginPath();
        let px = ox + ((v * 89 + gx * 120) % tile);
        let py = oy;
        ctx.moveTo(px, py);
        for (let step = 1; step <= 10; step++) {
          px += Math.sin(step * 1.4 + v + gx * 2) * 26 + ((v % 2 === 0 ? 1 : -1) * 14);
          py = oy + (step / 10) * tile;
          ctx.lineTo(px, py);
        }
        ctx.strokeStyle = v % 3 === 0 ? 'rgba(176, 166, 152, 0.34)' : 'rgba(196, 188, 176, 0.22)';
        ctx.lineWidth = v % 2 === 0 ? 2.2 : 1.1;
        ctx.stroke();

        // Slightly higher roughness along veins
        rctx.beginPath();
        rctx.moveTo(px, oy);
        rctx.lineTo(px - 20, oy + tile);
        rctx.strokeStyle = 'rgba(72, 72, 72, 0.35)';
        rctx.lineWidth = 2;
        rctx.stroke();
      }
      ctx.restore();
    }
  }

  // Hairline architectural grout seams
  ctx.strokeStyle = 'rgba(182, 174, 162, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath();
  ctx.moveTo(tile, 0);
  ctx.lineTo(tile, size);
  ctx.moveTo(0, tile);
  ctx.lineTo(size, tile);
  ctx.stroke();

  rctx.strokeStyle = '#909090';
  rctx.lineWidth = 4;
  rctx.strokeRect(0, 0, size, size);
  rctx.beginPath();
  rctx.moveTo(tile, 0);
  rctx.lineTo(tile, size);
  rctx.moveTo(0, tile);
  rctx.lineTo(size, tile);
  rctx.stroke();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 10);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 10);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

export function createNeroMarquinaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#171615');
  bg.addColorStop(0.5, '#1d1b1a');
  bg.addColorStop(1, '#121110');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Fine white & warm gold mineral veining
  for (let v = 0; v < 16; v++) {
    ctx.beginPath();
    let x = (v * 97) % size;
    let y = 0;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 12; s++) {
      x += Math.sin(s * 1.1 + v) * 32 + 12;
      y = (s / 12) * size;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      v % 4 === 0 ? 'rgba(218, 190, 138, 0.22)' : 'rgba(240, 236, 229, 0.14)';
    ctx.lineWidth = v % 3 === 0 ? 1.8 : 0.9;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWallPlasterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f5f1ea';
  ctx.fillRect(0, 0, size, size);

  // Subtle Venetian plaster tonal variation
  for (let i = 0; i < 60; i++) {
    const x = (i * 79) % size;
    const y = (i * 113) % size;
    const r = 30 + (i % 4) * 20;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 253, 249, 0.25)' : 'rgba(229, 222, 211, 0.2)');
    grad.addColorStop(1, 'rgba(245, 241, 234, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export const DEFAULT_PLAQUE_STYLE: PlaqueStyleConfig = {
  fontStyle: 'serif',
  textColor: '#ffffff',
  bgMode: 'dark',
};

function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 1;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function resolvePlaqueFonts(fontStyle: PlaqueFontStyle): {
  heading: string;
  body: string;
  eyebrow: string;
  headingItalic: boolean;
  uppercaseHeading: boolean;
  headingScale: number;
} {
  switch (fontStyle) {
    case 'sans':
      return {
        heading: '"Montserrat", "Inter", "Noto Sans Bengali", sans-serif',
        body: '"Inter", "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif',
        eyebrow: '"Montserrat", "Inter", "Noto Sans Bengali", sans-serif',
        headingItalic: false,
        uppercaseHeading: false,
        headingScale: 0.94,
      };
    case 'script':
      return {
        heading: '"Dancing Script", "Noto Sans Bengali", cursive',
        body: '"Montserrat", "Inter", "Noto Sans Bengali", sans-serif',
        eyebrow: '"Montserrat", "Inter", "Noto Sans Bengali", sans-serif',
        headingItalic: false,
        uppercaseHeading: false,
        headingScale: 1.08,
      };
    case 'display':
      return {
        heading: '"Cinzel", "Noto Sans Bengali", Georgia, serif',
        body: '"Montserrat", "Inter", "Noto Sans Bengali", sans-serif',
        eyebrow: '"Cinzel", "Noto Sans Bengali", Georgia, serif',
        headingItalic: false,
        uppercaseHeading: true,
        headingScale: 0.88,
      };
    case 'serif':
    default:
      return {
        heading: '"Playfair Display", "Cormorant Garamond", "Noto Sans Bengali", Georgia, serif',
        body: '"Inter", "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif',
        eyebrow: '"Montserrat", "Inter", "Noto Sans Bengali", sans-serif',
        headingItalic: true,
        uppercaseHeading: false,
        headingScale: 0.98,
      };
  }
}

function resolvePlaquePalette(style?: Partial<PlaqueStyleConfig>): {
  isDark: boolean;
  bgStops: [string, string, string];
  borderColor: string;
  innerBorderColor: string;
  eyebrowColor: string;
  headingColor: string;
  bodyColor: string;
  signatureColor: string;
  footerColor: string;
} {
  const isDark = style?.bgMode !== 'light';
  const rawHex =
    style?.textColor && /^#[0-9a-f]{6}$/i.test(style.textColor.trim())
      ? style.textColor.trim().toLowerCase()
      : isDark
        ? '#ffffff'
        : '#0f172a';
  const lum = getHexLuminance(rawHex);

  if (isDark) {
    // Guarantee bright high-contrast ink on obsidian #121216
    const safeInk = lum < 0.22 ? '#ffffff' : rawHex;
    const isDefaultWhite = safeInk === '#ffffff';
    return {
      isDark: true,
      bgStops: ['#121216', '#17171d', '#0f0f13'],
      borderColor: '#d4af37',
      innerBorderColor: 'rgba(212, 175, 55, 0.48)',
      eyebrowColor: isDefaultWhite ? '#ffd166' : safeInk,
      headingColor: isDefaultWhite ? '#ffd166' : safeInk,
      bodyColor: safeInk,
      signatureColor: isDefaultWhite ? '#ffd166' : safeInk,
      footerColor: isDefaultWhite ? 'rgba(255, 209, 102, 0.85)' : safeInk,
    };
  }

  // Warm Ivory (#faf7f2) — guard against light/white text washing out
  const safeDarkInk = lum > 0.42 ? '#0f172a' : rawHex;
  const isDefaultBlack = safeDarkInk === '#0f172a';
  return {
    isDark: false,
    bgStops: ['#faf7f2', '#f7f2e8', '#f2ece0'],
    borderColor: '#b89042',
    innerBorderColor: 'rgba(184, 144, 66, 0.45)',
    eyebrowColor: isDefaultBlack ? '#8a621c' : safeDarkInk,
    headingColor: safeDarkInk,
    bodyColor: safeDarkInk,
    signatureColor: isDefaultBlack ? '#7c2d12' : safeDarkInk,
    footerColor: isDefaultBlack ? '#334155' : safeDarkInk,
  };
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: string,
  baseSize: number,
  fontFamily: string,
  maxWidth: number,
  minSize: number,
): number {
  let size = baseSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 4;
  }
  return size;
}

function finalizeSharpPlaqueTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createDedicationPlaqueTexture(
  maxAnisotropy: number,
  herName = 'You',
  myName = 'Me',
  dedicationMessage = 'Every memory with you is my favorite masterpiece.',
  museumName = 'Our Museum',
  plaqueStyle: Partial<PlaqueStyleConfig> = DEFAULT_PLAQUE_STYLE,
): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const fontStyle: PlaqueFontStyle = plaqueStyle.fontStyle ?? 'serif';
  const fonts = resolvePlaqueFonts(fontStyle);
  const palette = resolvePlaquePalette(plaqueStyle);

  // High-contrast obsidian marble or warm ivory stone background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, palette.bgStops[0]);
  grad.addColorStop(0.5, palette.bgStops[1]);
  grad.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle mineral veins
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    let vx = (i * 230) % w;
    ctx.moveTo(vx, 0);
    for (let s = 1; s <= 6; s++) {
      vx += Math.cos(s + i) * 44;
      ctx.lineTo(vx, (s / 6) * h);
    }
    ctx.strokeStyle = palette.isDark
      ? i % 3 === 0
        ? 'rgba(212, 175, 55, 0.08)'
        : 'rgba(248, 250, 252, 0.045)'
      : i % 3 === 0
        ? 'rgba(184, 144, 66, 0.09)'
        : 'rgba(15, 23, 42, 0.035)';
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }

  // Sharp double brass/gold border
  ctx.strokeStyle = palette.borderColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(44, 44, w - 88, h - 88);
  ctx.strokeStyle = palette.innerBorderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(68, 68, w - 136, h - 136);

  // Corner flourishes
  const corners = [
    [94, 94],
    [w - 94, 94],
    [94, h - 94],
    [w - 94, h - 94],
  ];
  ctx.fillStyle = palette.borderColor;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Eyebrow (+45% larger, bold)
  ctx.fillStyle = palette.eyebrowColor;
  ctx.font = `700 42px ${fonts.eyebrow}`;
  ctx.fillText('D E D I C A T I O N', w / 2, 162);

  // Gold ornament hairline
  ctx.strokeStyle = palette.borderColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 140, 196);
  ctx.lineTo(w / 2 + 140, 196);
  ctx.stroke();

  // Headline: For {herName} (+45% larger, 700-800 weight)
  const rawHeading = `For ${herName.trim() || 'You'}`;
  const headingText = fonts.uppercaseHeading ? rawHeading.toUpperCase() : rawHeading;
  const headingWeight =
    fontStyle === 'script'
      ? '700'
      : fonts.headingItalic
        ? 'italic 800'
        : '800';
  const targetHeadingSize = Math.round(148 * fonts.headingScale);
  const fittedHeadingSize = fitFontSize(
    ctx,
    headingText,
    headingWeight,
    targetHeadingSize,
    fonts.heading,
    w - 260,
    84,
  );
  ctx.fillStyle = palette.headingColor;
  ctx.font = `${headingWeight} ${fittedHeadingSize}px ${fonts.heading}`;
  ctx.fillText(headingText, w / 2, 344);

  // Dedication quote body (+35% larger, 600 semi-bold weight, generous spacing)
  const bodySize = fontStyle === 'script' ? 76 : 74;
  ctx.fillStyle = palette.bodyColor;
  ctx.font = `600 ${bodySize}px ${fonts.body}`;
  const lines = wrapTextLines(ctx, `“${dedicationMessage}”`, w - 260, 3);
  const lineStep = 94;
  const startY = lines.length === 1 ? 520 : lines.length === 2 ? 482 : 446;
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * lineStep);
  });

  // Signature (only append if not already in the dedication message)
  const cleanMyName = myName.trim();
  const alreadySigned =
    cleanMyName && dedicationMessage.toLowerCase().includes(cleanMyName.toLowerCase());
  if (!alreadySigned) {
    const rawSig = `Forever yours, ${cleanMyName || 'Me'}`;
    const sigText = fonts.uppercaseHeading ? rawSig.toUpperCase() : rawSig;
    const sigWeight =
      fontStyle === 'script'
        ? '700'
        : fonts.headingItalic
          ? 'italic 700'
          : '700';
    const sigSize = fitFontSize(
      ctx,
      sigText,
      sigWeight,
      Math.round(76 * fonts.headingScale),
      fonts.heading,
      w - 280,
      46,
    );
    ctx.fillStyle = palette.signatureColor;
    ctx.font = `${sigWeight} ${sigSize}px ${fonts.heading}`;
    ctx.fillText(sigText, w / 2, 796);
  }

  const brandFooter = (museumName.trim() || 'Our Museum').toUpperCase();
  ctx.fillStyle = palette.footerColor;
  ctx.font = `700 30px ${fonts.eyebrow}`;
  ctx.fillText(`${brandFooter} · PERMANENT COLLECTION`, w / 2, 906);

  return finalizeSharpPlaqueTexture(canvas, maxAnisotropy);
}

export function createSmoothGradientArtworkTexture(
  title: string,
  subtitle: string,
  colors: [string, string],
  aspect: 'landscape' | 'portrait',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = aspect === 'landscape' ? 1024 : 768;
  const h = aspect === 'landscape' ? 768 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(1, colors[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft radial light bloom
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.42, w * 0.52);
  glow.addColorStop(0, 'rgba(255, 252, 248, 0.55)');
  glow.addColorStop(1, 'rgba(255, 252, 248, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Fine inner museum border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(28, 25, 23, 0.58)';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.toUpperCase(), w / 2, h * 0.43);

  ctx.fillStyle = 'rgba(28, 25, 23, 0.84)';
  ctx.font = 'italic 600 56px "Cormorant Garamond", Georgia, serif';
  const titleLines = wrapTextLines(ctx, title, w - 160, 2);
  titleLines.forEach((l, i) => {
    ctx.fillText(l, w / 2, h * 0.52 + i * 64);
  });

  ctx.fillStyle = '#9f2b47';
  ctx.font = '500 32px Georgia, serif';
  ctx.fillText('♥', w / 2, h * 0.68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPlacardTexture(
  title: string,
  caption: string,
  maxAnisotropy: number,
  plaqueStyle: Partial<PlaqueStyleConfig> = DEFAULT_PLAQUE_STYLE,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const fontStyle: PlaqueFontStyle = plaqueStyle.fontStyle ?? 'serif';
  const fonts = resolvePlaqueFonts(fontStyle);
  const palette = resolvePlaquePalette(plaqueStyle);

  // High-contrast Obsidian (#121216) or Warm Ivory (#faf7f2) placard card
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, palette.bgStops[0]);
  grad.addColorStop(0.5, palette.bgStops[1]);
  grad.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Double luxury brass border
  ctx.strokeStyle = palette.borderColor;
  ctx.lineWidth = 7;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = palette.innerBorderColor;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(32, 32, w - 64, h - 64);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Bold high-contrast title (+45% larger)
  const rawTitle = title.trim() || 'Untitled Memory';
  const baseTitle = fonts.uppercaseHeading ? rawTitle.toUpperCase() : rawTitle;
  const clippedTitle = baseTitle.length > 32 ? `${baseTitle.slice(0, 30)}…` : baseTitle;
  const titleWeight = fontStyle === 'script' ? '700' : '800';
  const fittedTitleSize = fitFontSize(
    ctx,
    clippedTitle,
    titleWeight,
    Math.round(74 * fonts.headingScale),
    fonts.heading,
    w - 116,
    46,
  );
  ctx.fillStyle = palette.headingColor;
  ctx.font = `${titleWeight} ${fittedTitleSize}px ${fonts.heading}`;
  ctx.fillText(clippedTitle, w / 2, 162);

  // Hairline divider rule
  ctx.strokeStyle = palette.innerBorderColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 120, 198);
  ctx.lineTo(w / 2 + 120, 198);
  ctx.stroke();

  // Crisp semi-bold caption (+35% larger, zero faint grey washout)
  ctx.fillStyle = palette.bodyColor;
  ctx.font = `600 44px ${fonts.body}`;
  const captionLines = wrapTextLines(ctx, caption.trim(), w - 128, 3);
  const lineStep = 60;
  const startY =
    captionLines.length === 1 ? 320 : captionLines.length === 2 ? 290 : 268;
  captionLines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * lineStep);
  });

  return finalizeSharpPlaqueTexture(canvas, maxAnisotropy);
}

export function createProceduralArtworkTexture(
  kind: 'rose_gold' | 'moon_botanical' | 'horizon_dusk' | 'love_letter',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const isLandscape = kind === 'horizon_dusk' || kind === 'love_letter';
  const w = isLandscape ? 1024 : 768;
  const h = isLandscape ? 768 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'rose_gold') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#f7ebe8');
    bg.addColorStop(0.55, '#efd4cf');
    bg.addColorStop(1, '#d9a7a2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Organic rose-gold abstract washes
    for (let i = 0; i < 6; i++) {
      const grad = ctx.createRadialGradient(
        w * (0.3 + i * 0.08),
        h * (0.28 + (i % 3) * 0.18),
        20,
        w * 0.5,
        h * 0.5,
        w * 0.48,
      );
      grad.addColorStop(0, 'rgba(184, 74, 98, 0.28)');
      grad.addColorStop(1, 'rgba(184, 74, 98, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Gold leaf arch & circle motif
    ctx.strokeStyle = '#c5a059';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.44, 180, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w / 2, h * 0.58, 120, Math.PI, 0);
    ctx.stroke();

    // Stylized botanical stems
    ctx.strokeStyle = '#6f4249';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.42, h * 0.84);
    ctx.quadraticCurveTo(w * 0.48, h * 0.52, w * 0.56, h * 0.28);
    ctx.stroke();
  } else if (kind === 'moon_botanical') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#16202e');
    bg.addColorStop(0.6, '#233245');
    bg.addColorStop(1, '#314252');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Luminous full moon
    const moonGrad = ctx.createRadialGradient(w * 0.5, h * 0.3, 12, w * 0.5, h * 0.3, 180);
    moonGrad.addColorStop(0, '#fff9ef');
    moonGrad.addColorStop(0.35, 'rgba(255, 240, 215, 0.85)');
    moonGrad.addColorStop(1, 'rgba(255, 240, 215, 0)');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#fcf6e9';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.3, 76, 0, Math.PI * 2);
    ctx.fill();

    // Silhouetted botanical branches
    ctx.strokeStyle = '#0f1620';
    ctx.fillStyle = '#141d29';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h);
    ctx.quadraticCurveTo(w * 0.38, h * 0.65, w * 0.68, h * 0.34);
    ctx.stroke();

    for (let i = 0; i < 14; i++) {
      const t = i / 14;
      const lx = w * (0.24 + t * 0.44);
      const ly = h * (0.86 - t * 0.5);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate((i % 2 === 0 ? 1 : -1) * 0.65);
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (kind === 'horizon_dusk') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#2e3856');
    sky.addColorStop(0.45, '#8e5770');
    sky.addColorStop(0.82, '#e2987e');
    sky.addColorStop(1, '#f4cfa6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.65);

    const sea = ctx.createLinearGradient(0, h * 0.65, 0, h);
    sea.addColorStop(0, '#d89b86');
    sea.addColorStop(0.4, '#6d5d73');
    sea.addColorStop(1, '#292c3e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);

    // Sun reflection shimmer
    ctx.fillStyle = 'rgba(255, 224, 178, 0.72)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.62, 46, Math.PI, 0);
    ctx.fill();

    for (let r = 0; r < 18; r++) {
      const ry = h * 0.67 + r * 12;
      const rw = 85 - r * 3.5;
      ctx.fillStyle = `rgba(255, 224, 180, ${0.42 - r * 0.02})`;
      ctx.fillRect(w * 0.5 - rw, ry, rw * 2, 4);
    }
  } else {
    // love_letter
    ctx.fillStyle = '#fbf6ee';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#d8cbb8';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    ctx.fillStyle = '#44403c';
    ctx.textAlign = 'center';
    ctx.font = 'italic 500 56px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('“In every lifetime,', w / 2, h * 0.36);
    ctx.fillText('I would still find you.”', w / 2, h * 0.47);

    // Wax seal heart emblem
    ctx.fillStyle = '#9f2b47';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.69, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5f7';
    ctx.font = '600 38px Georgia, serif';
    ctx.fillText('♥', w / 2, h * 0.71);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export class ProposalScreenCanvas {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private accepted = false;
  private pulse = 0;
  private question = 'Will you be mine forever? 🥺❤️';
  private herName = 'You';
  private myName = 'Me';

  constructor(maxAnisotropy: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1280;
    this.canvas.height = 800;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;
    this.draw(0);
  }

  setAccepted(accepted: boolean): void {
    this.accepted = accepted;
    this.draw(this.pulse);
  }

  setCustomContent(question: string, herName: string, myName: string): void {
    this.question = question || 'Will you be mine forever? 🥺❤️';
    this.herName = herName.trim() || 'You';
    this.myName = myName.trim() || 'Me';
    this.draw(this.pulse);
  }

  draw(time: number): void {
    this.pulse = time;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Warm museum parchment-blush gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (this.accepted) {
      bg.addColorStop(0, '#fff5f7');
      bg.addColorStop(1, '#fce4ec');
    } else {
      bg.addColorStop(0, '#fdfaf5');
      bg.addColorStop(1, '#f7ece9');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Brass hairline frame
    ctx.strokeStyle = '#c5a059';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // Draw cute cat holding a heart in the upper-center
    const cx = w / 2;
    const cy = 285;
    const bob = Math.sin(time * 2.4) * 5;

    ctx.save();
    ctx.translate(cx, cy + bob);

    // Ears
    ctx.fillStyle = '#f5ebe0';
    ctx.strokeStyle = '#3d3531';
    ctx.lineWidth = 5;

    ctx.beginPath();
    ctx.moveTo(-78, -55);
    ctx.lineTo(-96, -132);
    ctx.lineTo(-24, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(78, -55);
    ctx.lineTo(96, -132);
    ctx.lineTo(24, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner pink ears
    ctx.fillStyle = '#f2b5c4';
    ctx.beginPath();
    ctx.moveTo(-68, -66);
    ctx.lineTo(-82, -112);
    ctx.lineTo(-34, -84);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(68, -66);
    ctx.lineTo(82, -112);
    ctx.lineTo(34, -84);
    ctx.closePath();
    ctx.fill();

    // Chubby body
    ctx.fillStyle = '#f8f2ea';
    ctx.beginPath();
    ctx.ellipse(0, 76, 86, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.ellipse(0, -24, 92, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(232, 128, 152, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-52, -8, 16, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(52, -8, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (blinking occasionally)
    const blink = Math.sin(time * 1.1) > 0.96;
    ctx.fillStyle = '#292220';
    if (blink || this.accepted) {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-34, -26, 11, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(34, -26, 11, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-34, -28, 11, 0, Math.PI * 2);
      ctx.arc(34, -28, 11, 0, Math.PI * 2);
      ctx.fill();
      // Eye catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-37, -32, 4, 0, Math.PI * 2);
      ctx.arc(31, -32, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little nose & ":3" smile
    ctx.fillStyle = '#e07a94';
    ctx.beginPath();
    ctx.arc(0, -14, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3d3531';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-7, -6, 7, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -6, 7, 0, Math.PI);
    ctx.stroke();

    // Pulsing Heart held by paws
    const hs = 1 + Math.sin(time * 4) * 0.06;
    ctx.save();
    ctx.translate(0, 74);
    ctx.scale(hs, hs);
    ctx.fillStyle = '#d63f63';
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.bezierCurveTo(-56, -4, -48, -50, 0, -20);
    ctx.bezierCurveTo(48, -50, 56, -4, 0, 32);
    ctx.fill();
    ctx.restore();

    // Paws hugging heart
    ctx.fillStyle = '#f8f2ea';
    ctx.strokeStyle = '#3d3531';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-44, 72, 20, 14, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(44, 72, 20, 14, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Typography on screen
    ctx.textAlign = 'center';
    if (this.accepted) {
      ctx.fillStyle = '#9f2b47';
      ctx.font = 'italic 700 66px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Forever starts now ❤️', w / 2, 540);
      ctx.fillStyle = '#292524';
      ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(`${this.myName} & ${this.herName}`, w / 2, 608);
    } else {
      ctx.fillStyle = '#1c1917';
      ctx.font = 'italic 600 60px "Cormorant Garamond", Georgia, serif';
      const qLines = wrapTextLines(ctx, this.question, w - 160, 2);
      if (qLines.length === 1) {
        ctx.fillText(qLines[0], w / 2, 534);
      } else {
        ctx.fillText(qLines[0], w / 2, 502);
        ctx.fillText(qLines[1], w / 2, 560);
      }

      // Decorative Yes / No preview buttons on the 3D screen
      ctx.fillStyle = '#9f2b47';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 210, 592, 185, 68, 14);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Yes ❤️', w / 2 - 117, 636);

      ctx.fillStyle = '#e7e1d8';
      ctx.beginPath();
      ctx.roundRect(w / 2 + 25, 592, 185, 68, 14);
      ctx.fill();
      ctx.fillStyle = '#44403c';
      ctx.fillText('No', w / 2 + 117, 636);

      ctx.fillStyle = '#78716c';
      ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Tap this screen to answer', w / 2, 718);
    }

    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}

export function createHeartSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft warm pink outer glow
  const halo = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, 58);
  halo.addColorStop(0, 'rgba(255, 118, 156, 0.55)');
  halo.addColorStop(0.55, 'rgba(244, 63, 94, 0.22)');
  halo.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  ctx.translate(size / 2, size / 2 + 6);
  const heartGrad = ctx.createLinearGradient(0, -32, 0, 34);
  heartGrad.addColorStop(0, '#ff6b98');
  heartGrad.addColorStop(0.55, '#e11d48');
  heartGrad.addColorStop(1, '#be123c');
  ctx.fillStyle = heartGrad;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.bezierCurveTo(-54, -4, -44, -50, 0, -20);
  ctx.bezierCurveTo(44, -50, 54, -4, 0, 34);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPetalSpriteTexture(): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(48, 42, 4, 48, 48, 36);
  grad.addColorStop(0, '#ffd6e0');
  grad.addColorStop(0.6, '#f48ca7');
  grad.addColorStop(1, '#d65578');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(48, 48, 28, 18, 0.35, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallSpotWashTexture(warmTint = '255, 232, 198'): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Soft downward architectural wall-washer cone gradient
  const coneGrad = ctx.createRadialGradient(w * 0.5, h * 0.16, 12, w * 0.5, h * 0.42, w * 0.62);
  coneGrad.addColorStop(0, `rgba(${warmTint}, 0.46)`);
  coneGrad.addColorStop(0.42, `rgba(${warmTint}, 0.22)`);
  coneGrad.addColorStop(0.78, `rgba(${warmTint}, 0.06)`);
  coneGrad.addColorStop(1, `rgba(${warmTint}, 0)`);
  ctx.fillStyle = coneGrad;
  ctx.fillRect(0, 0, w, h);

  // Taper top & bottom edges smoothly so no rectangular seam ever appears
  ctx.globalCompositeOperation = 'destination-in';
  const fadeV = ctx.createLinearGradient(0, 0, 0, h);
  fadeV.addColorStop(0, 'rgba(0,0,0,0)');
  fadeV.addColorStop(0.14, 'rgba(0,0,0,1)');
  fadeV.addColorStop(0.72, 'rgba(0,0,0,0.7)');
  fadeV.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fadeV;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFrameDropShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft museum frame drop shadow (slightly heavier toward bottom-right)
  ctx.fillStyle = 'rgba(0, 0, 0, 0)';
  ctx.fillRect(0, 0, size, size);

  const rad = ctx.createRadialGradient(size * 0.52, size * 0.54, size * 0.16, size * 0.5, size * 0.52, size * 0.49);
  rad.addColorStop(0, 'rgba(20, 16, 12, 0.34)');
  rad.addColorStop(0.65, 'rgba(20, 16, 12, 0.16)');
  rad.addColorStop(1, 'rgba(20, 16, 12, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
