import { CanvasTexture, SRGBColorSpace } from 'three';

const paper = '#fff4d9';
const ink = '#142c43';
const blue = '#3567b5';
const message = 'Good ideas travel. We make thoughtful brands and expressive websites, with curiosity at the helm and a little sea air in everything we do.';

export async function loadPostcardArtwork() {
  const artwork = new Image();
  artwork.src = '/images/hero/postcard-coast-v3.webp';
  await Promise.all([artwork.decode(), document.fonts.load('800 120px thunder')]);
  return artwork;
}

function canvas(width, height) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return [element, element.getContext('2d')];
}

function grain(ctx, width, height) {
  let seed = 61;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < width * height / 15; i++) {
    ctx.fillStyle = `rgba(63,44,15,${random() * .055})`;
    ctx.fillRect(random() * width, random() * height, 1 + random(), 1 + random());
  }
}

function text(ctx, content, x, y, font, color = ink, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(content, x, y);
}

function wrap(ctx, content, x, y, width, lineHeight) {
  let line = '';
  for (const word of content.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, y);
  return y;
}

function stamp(ctx, x, y, size) {
  ctx.fillStyle = '#a9c9e3';
  ctx.fillRect(x, y, size, size * 1.2);
  ctx.strokeStyle = paper;
  ctx.lineWidth = 8;
  ctx.setLineDash([2, 10]);
  ctx.strokeRect(x, y, size, size * 1.2);
  ctx.setLineDash([]);
  ctx.fillStyle = '#f2d77d';
  ctx.beginPath(); ctx.arc(x + size * .7, y + size * .3, size * .15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.moveTo(x + size * .4, y + size * .28); ctx.lineTo(x + size * .56, y + size * .28); ctx.lineTo(x + size * .64, y + size * .86); ctx.lineTo(x + size * .3, y + size * .86); ctx.closePath(); ctx.fill();
  ctx.fillStyle = paper;
  ctx.fillRect(x + size * .41, y + size * .44, size * .15, size * .08);
  text(ctx, 'SYRENA', x + size / 2, y + size * 1.08, `700 ${size * .12}px monospace`, ink, 'center');
  ctx.strokeStyle = ink; ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const px = x - size * .75 + i * size / 75;
      const py = y + size * .75 + row * 9 + Math.sin(i / 9) * 5;
      if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function cover(ctx, artwork, x, y, width, height) {
  const scale = Math.max(width / artwork.width, height / artwork.height);
  const sourceW = width / scale;
  const sourceH = height / scale;
  ctx.drawImage(artwork, (artwork.width - sourceW) * .65, (artwork.height - sourceH) * .2, sourceW, sourceH, x, y, width, height);
}

export function createPostcardTextures(artwork, portrait, anisotropy) {
  const width = portrait ? 1100 : 1600;
  const height = portrait ? 1550 : 1100;
  const [front, ctx] = canvas(width, height);
  ctx.fillStyle = paper; ctx.fillRect(0, 0, width, height);
  const margin = 64;
  text(ctx, 'THE SYRENA COAST', margin, 74, '700 22px monospace');
  text(ctx, 'EDITION / 001', width - margin, 74, '700 22px monospace', ink, 'right');
  const artHeight = portrait ? 950 : 665;
  cover(ctx, artwork, margin, 110, width - margin * 2, artHeight);
  ctx.fillStyle = paper; ctx.fillRect(margin + 26, artHeight + 36, 470, 50);
  text(ctx, 'Somewhere between ideas & the sea.', margin + 40, artHeight + 69, 'italic 26px Georgia');
  const titleY = portrait ? 1267 : 956;
  const fontSize = portrait ? 190 : 225;
  ctx.font = `800 ${fontSize}px thunder`;
  const first = ctx.measureText('SYRENA').width;
  text(ctx, 'SYRENA', margin, titleY, `800 ${fontSize}px thunder`);
  text(ctx, 'STUDIOS', margin + first + 22, titleY, `800 ${fontSize}px thunder`, blue);
  text(ctx, 'From our shore to yours.', margin + 2, titleY + (portrait ? 93 : 68), `italic ${portrait ? 48 : 43}px Georgia`);
  text(ctx, 'BRAND / DIGITAL / GOOD IDEAS', margin, height - (portrait ? 57 : 30), '700 20px monospace');
  grain(ctx, width, height);

  const [back, b] = canvas(width, height);
  b.fillStyle = paper; b.fillRect(0, 0, width, height);
  b.strokeStyle = '#9fabb0'; b.lineWidth = 2; b.setLineDash([10, 10]); b.strokeRect(34, 34, width - 68, height - 68); b.setLineDash([]);
  text(b, 'POST CARD', 76, 145, '800 98px thunder');
  text(b, 'A LITTLE NOTE FROM SYRENA', 78, 185, '700 20px monospace');
  stamp(b, width - 225, 75, 135);
  const dividerX = portrait ? 0 : 860;
  if (!portrait) {
    b.strokeStyle = '#8c9aa1'; b.lineWidth = 2; b.setLineDash([12, 10]); b.beginPath(); b.moveTo(dividerX, 310); b.lineTo(dividerX, height - 100); b.stroke(); b.setLineDash([]);
  }
  text(b, 'Dear curious mind,', 80, portrait ? 380 : 352, `italic ${portrait ? 68 : 62}px Georgia`, blue);
  b.font = `${portrait ? 45 : 41}px Georgia`; b.fillStyle = ink; b.textAlign = 'left';
  const lastLine = wrap(b, message, 82, portrait ? 480 : 450, portrait ? 900 : 690, portrait ? 70 : 65);
  text(b, 'From our shore to yours,', 82, lastLine + 105, 'italic 39px Georgia');
  text(b, 'Syrena', 82, lastLine + 175, 'italic 65px Georgia', blue);
  const addressX = portrait ? 82 : 935;
  const addressY = portrait ? 1195 : 500;
  text(b, 'TO: YOUR NEXT CHAPTER', addressX, addressY, '700 23px monospace');
  b.strokeStyle = '#8c9aa1'; b.lineWidth = 2;
  for (let line = 0; line < (portrait ? 3 : 5); line++) {
    b.beginPath(); b.moveTo(addressX, addressY + 50 + line * 60); b.lineTo(width - 85, addressY + 50 + line * 60); b.stroke();
  }
  text(b, 'SENT WITH CURIOSITY. ALWAYS.', width - 85, height - 75, '700 20px monospace', ink, 'right');
  grain(b, width, height);

  // Separate print for the raised stamp: the surrounding cancellation remains on paper.
  const [stampPrint, stampCtx] = canvas(270, 324);
  stampCtx.drawImage(back, width - 225, 75, 135, 162, 0, 0, 270, 324);

  const maps = [front, back, stampPrint].map(source => {
    const texture = new CanvasTexture(source);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  });
  const [bumpCanvas, bumpCtx] = canvas(256, 256);
  bumpCtx.fillStyle = '#aaa'; bumpCtx.fillRect(0, 0, 256, 256); grain(bumpCtx, 256, 256);
  const bump = new CanvasTexture(bumpCanvas);
  const [embossCanvas, embossCtx] = canvas(width, height);
  embossCtx.fillStyle = '#888'; embossCtx.fillRect(0, 0, width, height);
  text(embossCtx, 'SYRENA', margin, titleY, `800 ${fontSize}px thunder`, '#b0b0b0');
  text(embossCtx, 'STUDIOS', margin + first + 22, titleY, `800 ${fontSize}px thunder`, '#b0b0b0');
  grain(embossCtx, width, height);
  const emboss = new CanvasTexture(embossCanvas);
  return { front: maps[0], back: maps[1], stamp: maps[2], bump, emboss, dispose() { maps.forEach(map => map.dispose()); bump.dispose(); emboss.dispose(); } };
}
