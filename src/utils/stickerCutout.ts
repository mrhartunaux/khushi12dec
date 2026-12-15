import { useEffect, useState } from 'react';

const cutoutCache = new Map<string, string>();

export function useTransparentEdgeCutout(src: string, mode: 'light-bg' | 'dark-bg'): string {
  const cacheKey = `${mode}:${src}`;
  const [processedSrc, setProcessedSrc] = useState<string>(
    () => cutoutCache.get(cacheKey) ?? src,
  );

  useEffect(() => {
    const cached = cutoutCache.get(cacheKey);
    if (cached) {
      setProcessedSrc(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    img.onload = () => {
      try {
        const maxSide = 440;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const isBgPixel = (idx: number) => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          if (mode === 'light-bg') {
            return r > 234 && g > 234 && b > 234;
          }
          return r < 34 && g < 34 && b < 34;
        };

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushIfBg = (x: number, y: number) => {
          const pos = y * w + x;
          if (visited[pos]) return;
          if (isBgPixel(pos * 4)) {
            visited[pos] = 1;
            queue[tail++] = pos;
          }
        };

        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }

        while (head < tail) {
          const pos = queue[head++];
          const px = pos % w;
          const py = (pos - px) / w;

          data[pos * 4 + 3] = 0;

          if (px > 0) pushIfBg(px - 1, py);
          if (px < w - 1) pushIfBg(px + 1, py);
          if (py > 0) pushIfBg(px, py - 1);
          if (py < h - 1) pushIfBg(px, py + 1);
        }

        ctx.putImageData(imgData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        cutoutCache.set(cacheKey, resultUrl);
        if (!cancelled) {
          setProcessedSrc(resultUrl);
        }
      } catch {
        // Keep original src on error
      }
    };

    return () => {
      cancelled = true;
    };
  }, [src, mode, cacheKey]);

  return processedSrc;
}
