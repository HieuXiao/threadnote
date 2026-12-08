import { useEffect, useState } from 'react';

import { type CanvasBackground, type ThemeMode } from '@/types';

type TextureKey = `${CanvasBackground}:${ThemeMode}`;

const textureCache = new Map<TextureKey, HTMLImageElement>();

function createCorkTextureDataUrl(
  background: CanvasBackground,
  theme: ThemeMode,
): string | null {
  if (typeof document === 'undefined') return null;

  const tile = document.createElement('canvas');
  const size = background === 'paper-dots' ? 64 : 256;
  tile.width = size;
  tile.height = size;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;

  const isDark = theme === 'dark';

  if (background === 'paper-dots') {
    ctx.fillStyle = isDark ? '#1D1B1A' : '#EFECE6';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = isDark ? 'rgba(168, 162, 158, 0.22)' : 'rgba(120, 113, 108, 0.28)';
    ctx.beginPath();
    ctx.arc(32, 32, 1.3, 0, Math.PI * 2);
    ctx.fill();
    return tile.toDataURL('image/png');
  }

  // Light: warm studio cork | Dark: rich smoked espresso corkboard
  ctx.fillStyle = isDark ? '#382C22' : '#D9C09D';
  ctx.fillRect(0, 0, size, size);

  let seed = 48271;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i += 1) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    const rx = 1.5 + nextRand() * 6.5;
    const ry = 1.0 + nextRand() * 3.5;
    const angle = nextRand() * Math.PI;
    const shade = nextRand();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (isDark) {
      if (shade < 0.45) {
        ctx.fillStyle = `rgba(28, 20, 14, ${0.14 + nextRand() * 0.12})`;
      } else if (shade < 0.8) {
        ctx.fillStyle = `rgba(74, 57, 42, ${0.12 + nextRand() * 0.1})`;
      } else {
        ctx.fillStyle = `rgba(110, 86, 62, ${0.08 + nextRand() * 0.08})`;
      }
    } else if (shade < 0.45) {
      ctx.fillStyle = `rgba(146, 110, 68, ${0.06 + nextRand() * 0.08})`;
    } else if (shade < 0.8) {
      ctx.fillStyle = `rgba(176, 138, 92, ${0.06 + nextRand() * 0.08})`;
    } else {
      ctx.fillStyle = `rgba(244, 232, 212, ${0.08 + nextRand() * 0.08})`;
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 900; i += 1) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    const r = 0.5 + nextRand() * 1.1;
    if (isDark) {
      ctx.fillStyle =
        nextRand() > 0.5 ? 'rgba(18, 13, 9, 0.22)' : 'rgba(145, 116, 86, 0.12)';
    } else {
      ctx.fillStyle =
        nextRand() > 0.5 ? 'rgba(92, 64, 38, 0.10)' : 'rgba(255, 248, 235, 0.11)';
    }
    ctx.fillRect(x, y, r, r);
  }

  if (background === 'cork-grid') {
    const step = 32;
    ctx.strokeStyle = isDark ? 'rgba(214, 194, 170, 0.08)' : 'rgba(92, 64, 38, 0.09)';
    ctx.lineWidth = 1;
    for (let p = 0; p < size; p += step) {
      ctx.beginPath();
      ctx.moveTo(p + 0.5, 0);
      ctx.lineTo(p + 0.5, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p + 0.5);
      ctx.lineTo(size, p + 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = isDark ? 'rgba(214, 194, 170, 0.22)' : 'rgba(92, 64, 38, 0.22)';
    for (let gx = 0; gx < size; gx += step) {
      for (let gy = 0; gy < size; gy += step) {
        ctx.beginPath();
        ctx.arc(gx + 0.5, gy + 0.5, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return tile.toDataURL('image/png');
}

/**
 * Generates and caches a seamless procedural corkboard or archival paper tile
 * adapted to both Light and Dark themes.
 */
export function useCorkTexture(
  background: CanvasBackground,
  theme: ThemeMode,
): HTMLImageElement | null {
  const key: TextureKey = `${background}:${theme}`;

  const [loaded, setLoaded] = useState<{
    key: TextureKey;
    image: HTMLImageElement;
  } | null>(() => {
    const cached = textureCache.get(key);
    return cached ? { key, image: cached } : null;
  });

  useEffect(() => {
    const cached = textureCache.get(key);
    if (cached) return;

    const dataUrl = createCorkTextureDataUrl(background, theme);
    if (!dataUrl) return;

    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      textureCache.set(key, img);
      if (!cancelled) {
        setLoaded({ key, image: img });
      }
    };
    img.src = dataUrl;

    return () => {
      cancelled = true;
    };
  }, [background, key, theme]);

  const cached = textureCache.get(key);
  if (cached) return cached;
  if (loaded && loaded.key === key) return loaded.image;
  return null;
}
