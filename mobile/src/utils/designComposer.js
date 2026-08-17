import { resolveMediaUrl } from './api';

// Best-effort board dimensions from the place's spec values — different flexie types
// use different keys (width/height vs. circumference for a pillar wrap, etc.), so the
// composer needs to know which ones represent the physical size to get the aspect ratio right.
export function getBoardDimensions(flexieType, specs = {}) {
  const s = specs || {};
  if (s.width_ft && s.height_ft) return { widthFt: Number(s.width_ft), heightFt: Number(s.height_ft) };
  if (s.circumference_ft && s.height_ft) return { widthFt: Number(s.circumference_ft), heightFt: Number(s.height_ft) };
  if (s.screen_size_inch) return s.orientation === 'Portrait' ? { widthFt: 9, heightFt: 16 } : { widthFt: 16, heightFt: 9 };
  return { widthFt: 10, heightFt: 5 }; // generic banner-ish fallback when specs don't have usable dimensions
}

const DEFAULT_PALETTE = ['#1967D2', '#D93025', '#188038', '#F9AB00'];

export const PHOTO_SIZE_FRACTIONS = { small: 0.34, medium: 0.5, large: 0.66 }; // fraction of board height
export const FONT_SIZE_FRACTIONS = { small: 0.06, medium: 0.09, large: 0.13 }; // fraction of board height

export const DEFAULT_LAYOUT = { photoAlign: 'center', photoSize: 'medium', fontSize: 'medium' };

// Computes the main-photo rect (0-1 fractions of board width/height) from the align/size
// choices — the one bit of manual layout control offered on top of the fixed template
// (background / logo / sub-photo / text stay in their default corners regardless).
export function getMainPhotoArea(layout = DEFAULT_LAYOUT) {
  const h = PHOTO_SIZE_FRACTIONS[layout.photoSize] || PHOTO_SIZE_FRACTIONS.medium;
  const w = Math.min(0.9, h * 1.5);
  const y = 0.08;
  let x;
  if (layout.photoAlign === 'left') x = 0.05;
  else if (layout.photoAlign === 'right') x = 0.95 - w;
  else x = (1 - w) / 2;
  return { x, y, w, h };
}

// One design request → 4 color-variant recipes sharing the same layout. Photos/logo/
// content stay fixed (they're the brief's actual assets); only the background theme
// color differs per variation — see the Phase-9 clarification this was scoped down to.
export function buildVariationSpecs(designRequest, layout = DEFAULT_LAYOUT) {
  const briefColors = (designRequest.brief_colors || []).filter(Boolean);
  const palette = briefColors.length >= 4 ? briefColors.slice(0, 4) : [...briefColors, ...DEFAULT_PALETTE].slice(0, 4);

  const bySlot = Object.fromEntries(
    (designRequest.assets || []).filter((a) => a.role === 'brief_photo' && a.slot).map((a) => [a.slot, a])
  );

  const mainContent = designRequest.main_content || designRequest.place?.title || '';
  const subContent = designRequest.sub_content || '';

  return palette.map((bgColor, idx) => ({
    id: `v${idx + 1}`,
    bgColor,
    mainPhotoUrl: bySlot.main_photo ? resolveMediaUrl(bySlot.main_photo.image_url) : null,
    subPhotoUrl: bySlot.sub_photo ? resolveMediaUrl(bySlot.sub_photo.image_url) : null,
    logoUrl: bySlot.logo ? resolveMediaUrl(bySlot.logo.image_url) : null,
    mainContent,
    subContent,
    layout,
  }));
}

export function isLightColor(hex) {
  const c = (hex || '#ffffff').replace('#', '');
  const r = parseInt(c.substr(0, 2), 16) || 255;
  const g = parseInt(c.substr(2, 2), 16) || 255;
  const b = parseInt(c.substr(4, 2), 16) || 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
}
