// Web engine — real HTML5 Canvas 2D drawing, not a DOM screenshot. Runs headless
// (offscreen canvas, never mounted) so this component renders nothing itself.
import { forwardRef, useImperativeHandle } from 'react';
import { getBoardDimensions, getMainPhotoArea, isLightColor, FONT_SIZE_FRACTIONS } from '../utils/designComposer';

const CANVAS_WIDTH = 1000; // px baseline — print-ish resolution, scaled by aspect ratio

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image failed to load'));
    img.src = url;
  });
}

function drawCover(ctx, img, area) {
  const scale = Math.max(area.w / img.width, area.h / img.height);
  const sw = area.w / scale;
  const sh = area.h / scale;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, area.x, area.y, area.w, area.h);
}

function wrapText(ctx, text, maxWidth) {
  const words = (text || '').split(' ').filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

async function renderOne(spec, widthPx, heightPx) {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = spec.bgColor;
  ctx.fillRect(0, 0, widthPx, heightPx);

  const mainFrac = getMainPhotoArea(spec.layout);
  const mainArea = { x: mainFrac.x * widthPx, y: mainFrac.y * heightPx, w: mainFrac.w * widthPx, h: mainFrac.h * heightPx };
  if (spec.mainPhotoUrl) {
    try { drawCover(ctx, await loadImage(spec.mainPhotoUrl), mainArea); } catch { /* skip on load failure */ }
  }

  if (spec.subPhotoUrl) {
    try {
      const subArea = { x: widthPx * 0.7, y: mainArea.y + mainArea.h - heightPx * 0.14, w: widthPx * 0.22, h: heightPx * 0.14 };
      ctx.save();
      drawCover(ctx, await loadImage(spec.subPhotoUrl), subArea);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.strokeRect(subArea.x, subArea.y, subArea.w, subArea.h);
      ctx.restore();
    } catch { /* skip */ }
  }

  if (spec.logoUrl) {
    try {
      const logoArea = { x: widthPx * 0.04, y: heightPx * 0.04, w: widthPx * 0.14, h: heightPx * 0.14 };
      ctx.fillStyle = '#fff';
      ctx.fillRect(logoArea.x - 4, logoArea.y - 4, logoArea.w + 8, logoArea.h + 8);
      drawCover(ctx, await loadImage(spec.logoUrl), logoArea);
    } catch { /* skip */ }
  }

  const textColor = isLightColor(spec.bgColor) ? '#111111' : '#ffffff';
  const fontFrac = FONT_SIZE_FRACTIONS[spec.layout?.fontSize] || FONT_SIZE_FRACTIONS.medium;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(heightPx * fontFrac)}px Arial, sans-serif`;
  let ty = mainArea.y + mainArea.h + heightPx * 0.12;
  wrapText(ctx, spec.mainContent, widthPx * 0.9).slice(0, 2).forEach((line) => {
    ctx.fillText(line, widthPx / 2, ty);
    ty += heightPx * fontFrac * 1.15;
  });
  if (spec.subContent) {
    ctx.font = `${Math.round(heightPx * fontFrac * 0.55)}px Arial, sans-serif`;
    wrapText(ctx, spec.subContent, widthPx * 0.85).slice(0, 2).forEach((line) => {
      ctx.fillText(line, widthPx / 2, ty);
      ty += heightPx * fontFrac * 0.7;
    });
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  return { dataUrl, blob, widthPx, heightPx };
}

const DesignComposerEngine = forwardRef((_props, ref) => {
  useImperativeHandle(ref, () => ({
    generateAll: async (designRequest, variationSpecs) => {
      const { widthFt, heightFt } = getBoardDimensions(designRequest.place?.flexieType, designRequest.place?.specs);
      const widthPx = CANVAS_WIDTH;
      const heightPx = Math.max(200, Math.round(widthPx / (widthFt / heightFt)));
      const out = [];
      for (const spec of variationSpecs) {
        const rendered = await renderOne(spec, widthPx, heightPx);
        out.push({ ...spec, ...rendered });
      }
      return out;
    },
  }));
  return null;
});

export default DesignComposerEngine;
