/** Site palette for 3D scenes — mirrors the --site-* CSS variables in site.css. */
export const PALETTE = {
  accent: '#b794f6',
  accentSoft: '#e9d8fd',
  deep: '#7b3fe4',
  warm: '#e39774',
  cyan: '#7dd3fc',
  ink: '#120a18',
  dim: '#5b4a78',
};

/** Small canvas-text sprite texture, used for labels inside scenes. */
export function makeLabelTexture(THREE, text, { color = PALETTE.accentSoft, size = 44, backing = null } = {}) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `600 ${size}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.font = font;
  const pad = backing ? size * 0.6 : 12;
  const width = Math.ceil(ctx.measureText(text).width) + pad * 2;
  canvas.width = width;
  canvas.height = size + 24;
  if (backing) {
    // rounded pill behind the text so lines passing behind it can't cut through the glyphs
    const r = canvas.height / 2;
    ctx.fillStyle = backing;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(width, 0, width, canvas.height, r);
    ctx.arcTo(width, canvas.height, 0, canvas.height, r);
    ctx.arcTo(0, canvas.height, 0, 0, r);
    ctx.arcTo(0, 0, width, 0, r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pad, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: canvas.width / canvas.height };
}
