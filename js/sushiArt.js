// 10-Tier Photorealistic 3D Glossy Sushi Orb Renderer (Cached Offscreen Canvases for 60fps Physics)

export const SUSHI_TIERS = [
  { tier: 0, r: 15, pts: 10,   ko: '오이김밥',    en: 'Kappa Maki',      color: '#4ade80', rim: '#22c55e', src: './assets/sushi0.jpg' },
  { tier: 1, r: 19, pts: 25,   ko: '유부초밥',    en: 'Inari Pouch',     color: '#f59e0b', rim: '#d97706', src: './assets/sushi1.jpg' },
  { tier: 2, r: 24, pts: 55,   ko: '계란초밥',    en: 'Tamago Egg',      color: '#fde047', rim: '#eab308', src: './assets/sushi2.jpg' },
  { tier: 3, r: 29, pts: 110,  ko: '새우초밥',    en: 'Ebi Shrimp',      color: '#fb7185', rim: '#f43f5e', src: './assets/sushi3.jpg' },
  { tier: 4, r: 35, pts: 200,  ko: '연어초밥',    en: 'Salmon Nigiri',   color: '#fb923c', rim: '#f97316', src: './assets/sushi4.jpg' },
  { tier: 5, r: 41, pts: 350,  ko: '참치초밥',    en: 'Maguro Tuna',     color: '#ef4444', rim: '#dc2626', src: './assets/sushi5.jpg' },
  { tier: 6, r: 47, pts: 600,  ko: '장어초밥',    en: 'Glazed Unagi',    color: '#d97706', rim: '#92400e', src: './assets/sushi6.jpg' },
  { tier: 7, r: 54, pts: 1000, ko: '연어알군함',  en: 'Ikura Gunkan',    color: '#fb923c', rim: '#ea580c', src: './assets/sushi7.jpg' },
  { tier: 8, r: 62, pts: 1800, ko: '특선 오토로', en: 'King Otoro',      color: '#f472b6', rim: '#ec4899', src: './assets/sushi8.jpg' },
  { tier: 9, r: 70, pts: 3500, ko: '👑황금오마카세', en: '👑Golden Omakase', color: '#fde047', rim: '#facc15', src: './assets/sushi9.jpg' },
];

const spriteCache = [];
const photoImgs = [];

function loadPhoto(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function renderTierCanvas(tier, photo = null) {
  const def = SUSHI_TIERS[tier];
  const R = def.r * 2; // 2x retina resolution
  const pad = 8;
  const size = (R + pad) * 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.translate(size / 2, size / 2);

  // Soft grounded drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#1f1612';
  ctx.beginPath();
  ctx.arc(0, 0, R - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Clip circle for photorealistic sushi photo (zoomed 1.18x so food fills edge-to-edge cleanly!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R - 2, 0, Math.PI * 2);
  ctx.clip();

  if (photo) {
    const zoom = tier === 9 ? 1.08 : 1.18;
    const aspect = photo.width / photo.height;
    let dw = R * 2 * zoom;
    let dh = R * 2 * zoom;
    if (aspect > 1) dw = dh * aspect;
    else dh = dw / aspect;
    ctx.drawImage(photo, -dw / 2, -dh / 2, dw, dh);
  } else {
    // Rich gradient fallback while photos load
    const fg = ctx.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.1, 0, 0, R);
    fg.addColorStop(0, '#fff7ed');
    fg.addColorStop(0.45, def.color);
    fg.addColorStop(1, def.rim);
    ctx.fillStyle = fg;
    ctx.fillRect(-R, -R, R * 2, R * 2);
  }

  // Subtle bottom inner vignette for 3D spherical volume
  const shade = ctx.createRadialGradient(-R * 0.28, -R * 0.32, R * 0.15, 0, 0, R);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  shade.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  shade.addColorStop(0.84, 'rgba(0, 0, 0, 0.18)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
  ctx.fillStyle = shade;
  ctx.fillRect(-R, -R, R * 2, R * 2);

  // Crisp curved top glass specular sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.ellipse(-R * 0.22, -R * 0.46, R * 0.44, R * 0.2, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tier color-coded double lacquer rim so every tier is unmistakably distinct!
  ctx.strokeStyle = def.rim;
  ctx.lineWidth = tier === 9 ? 7 : 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, R - 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = tier === 9 ? '#fef9c3' : 'rgba(255, 250, 240, 0.85)';
  ctx.lineWidth = tier === 9 ? 2.6 : 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, R - 4.2, 0, Math.PI * 2);
  ctx.stroke();

  return c;
}

export async function preloadSushiPhotos(onReady) {
  await Promise.all(
    SUSHI_TIERS.map(async (def) => {
      const img = await loadPhoto(def.src);
      photoImgs[def.tier] = img;
      spriteCache[def.tier] = renderTierCanvas(def.tier, img);
    })
  );
  onReady?.();
}

export function getSushiSprite(tier) {
  if (!spriteCache[tier]) {
    spriteCache[tier] = renderTierCanvas(tier, photoImgs[tier] || null);
  }
  return spriteCache[tier];
}
