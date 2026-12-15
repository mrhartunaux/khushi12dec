import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createCobblestoneTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9c8f7e';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const cols = 8;
    const w = 512 / cols;
    const h = 512 / rows;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : w * 0.5;
      for (let c = -1; c <= cols; c++) {
        const hash = (r * 29 + c * 47) % 22;
        const base = 186 + hash;
        const x = c * w + offset + 3;
        const y = r * h + 3;

        const stoneGrad = ctx.createLinearGradient(x, y, x, y + h - 6);
        stoneGrad.addColorStop(0, `rgb(${base + 14}, ${base + 7}, ${base - 4})`);
        stoneGrad.addColorStop(0.55, `rgb(${base}, ${base - 8}, ${base - 20})`);
        stoneGrad.addColorStop(1, `rgb(${base - 14}, ${base - 22}, ${base - 34})`);

        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.roundRect(x, y, w - 6, h - 6, 9);
        ctx.fill();

        // Warm sunlit sandstone edge highlight
        ctx.fillStyle = 'rgba(255, 248, 232, 0.35)';
        ctx.fillRect(x + 6, y + 3, w - 18, 3);
      }
    }
  }
  return finalizeColorTexture(canvas, anisotropy, 9, 16);
}

export function createWetGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4f9c46';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 2400; i++) {
      const x = (i * 197) % 512;
      const y = (i * 353) % 512;
      const g = 132 + (i % 46);
      ctx.fillStyle = `rgba(${56 + (i % 24)}, ${g}, ${48 + (i % 20)}, 0.55)`;
      ctx.fillRect(x, y, 3, 10);
    }
  }
  return finalizeColorTexture(canvas, anisotropy, 16, 16);
}

export function createSweaterTexture(
  baseHex: string,
  cableShadowHex: string,
  cableHighlightHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Chunky vertical cable-knit braids + V-stitches (matches sticker knitwear)
    for (let col = 0; col < 8; col++) {
      const cx = col * 32 + 16;
      const isCenterBraid = col % 2 === 1;

      for (let y = 8; y < 220; y += 18) {
        if (isCenterBraid) {
          // Interlocking cable twist ovals
          ctx.strokeStyle = cableShadowHex;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx - 7, y);
          ctx.quadraticCurveTo(cx + 7, y + 9, cx - 7, y + 18);
          ctx.stroke();

          ctx.strokeStyle = cableHighlightHex;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cx + 7, y);
          ctx.quadraticCurveTo(cx - 7, y + 9, cx + 7, y + 18);
          ctx.stroke();
        } else {
          // Fine V-knit stitches
          ctx.strokeStyle = cableShadowHex;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx - 5, y);
          ctx.lineTo(cx, y + 9);
          ctx.lineTo(cx + 5, y);
          ctx.stroke();
        }
      }
    }

    // Thick ribbed bottom sweater band
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 218, 256, 38);
    ctx.strokeStyle = cableShadowHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 218);
    ctx.lineTo(256, 218);
    ctx.stroke();
    for (let x = 4; x < 256; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 220);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createFloralSkirtTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#292228';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle fabric pleats
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(x, 0, 7, 256);
    }

    // Tiny dusty-rose blossoms & sage leaves matching her dance sticker skirt
    for (let i = 0; i < 38; i++) {
      const fx = ((i * 67 + 19) % 236) + 10;
      const fy = ((i * 53 + 29) % 220) + 18;

      ctx.fillStyle = '#6f8f6e';
      ctx.beginPath();
      ctx.ellipse(fx + 7, fy + 4, 4, 2.2, 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = i % 3 === 0 ? '#f0a3af' : '#df7b88';
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * 4.2, fy + Math.sin(ang) * 4.2, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f6d186';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createAwningStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#235ea8' : '#e8eef8';
      ctx.fillRect(i * 32, 0, 32, 128);
    }
  }
  return finalizeColorTexture(canvas, anisotropy, 2, 1);
}

export function createCityBuildingTexture(anisotropy: number, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const tones = ['#dbe5f0', '#e7dfd5', '#cedae8', '#e3e8ee'];
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, tones[seed % tones.length]);
    grad.addColorStop(1, '#b8c6d6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    const cols = 7;
    const rows = 18;
    const cellW = 256 / cols;
    const cellH = 512 / rows;

    for (let r = 1; r < rows - 1; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = (r * 41 + c * 79 + seed * 23) % 10;
        ctx.fillStyle = hash < 3 ? '#93bee6' : hash < 7 ? '#7da9d4' : '#b7d4ee';
        ctx.fillRect(c * cellW + 7, r * cellH + 6, cellW - 14, cellH - 12);
      }
    }
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createSignBannerTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  textColor: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = 'rgba(255, 224, 178, 0.8)';
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, 492, 140);

    ctx.fillStyle = textColor;
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, subtitle ? 64 : 80);

    if (subtitle) {
      ctx.font = '26px sans-serif';
      ctx.fillStyle = 'rgba(255, 232, 224, 0.94)';
      ctx.fillText(subtitle, 256, 118);
    }
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createMemoryPhotoTexture(
  caption: string,
  accentHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#faf5ed';
    ctx.fillRect(0, 0, 320, 360);

    const grad = ctx.createLinearGradient(0, 20, 0, 270);
    grad.addColorStop(0, '#78c3f7');
    grad.addColorStop(0.65, '#c7e9ff');
    grad.addColorStop(1, '#6eb863');
    ctx.fillStyle = grad;
    ctx.fillRect(20, 20, 280, 255);

    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.arc(248, 64, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(160, 146, 36, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#f3ead8';
    ctx.beginPath();
    ctx.roundRect(126, 178, 28, 65, 10);
    ctx.fill();
    ctx.fillStyle = '#d87b81';
    ctx.beginPath();
    ctx.roundRect(162, 182, 28, 61, 10);
    ctx.fill();

    ctx.fillStyle = '#dfa07a';
    ctx.beginPath();
    ctx.arc(140, 166, 14, 0, Math.PI * 2);
    ctx.arc(176, 170, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e05a6d';
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❤', 160, 96);

    ctx.fillStyle = '#2b2024';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText(caption, 160, 320);
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createRadialSoftTexture(innerRgba: string, outerRgba: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.45, innerRgba);
    grad.addColorStop(1, outerRgba);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface CharacterFaceTextures {
  normal: THREE.CanvasTexture;
  happy: THREE.CanvasTexture;
  kiss: THREE.CanvasTexture;
}

export function createCharacterFaceTextures(
  role: 'harshit' | 'khushi',
  anisotropy: number,
): CharacterFaceTextures {
  const isHarshit = role === 'harshit';
  const skinHex = isHarshit ? '#dfa37f' : '#e4ab88';
  const skinShadowHex = isHarshit ? 'rgba(182, 114, 78, 0.34)' : 'rgba(196, 125, 92, 0.30)';
  const hairHex = isHarshit ? '#221816' : '#261b1a';

  const drawExpression = (mode: 'normal' | 'happy' | 'kiss'): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Base skin tone matching neck/ears/hands seamlessly
      ctx.fillStyle = skinHex;
      ctx.fillRect(0, 0, 1024, 512);

      // Subtle warm face illumination around front center
      const faceGlow = ctx.createRadialGradient(512, 272, 20, 512, 272, 190);
      faceGlow.addColorStop(0, isHarshit ? 'rgba(242, 192, 160, 0.28)' : 'rgba(248, 202, 174, 0.32)');
      faceGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = faceGlow;
      ctx.fillRect(300, 110, 424, 340);

      // Natural painted upper hairline + side temple frame (smooth & clean)
      ctx.fillStyle = hairHex;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1024, 0);
      ctx.lineTo(1024, 290);
      ctx.lineTo(735, 270);
      ctx.quadraticCurveTo(680, 165, 580, 164);
      if (isHarshit) {
        ctx.quadraticCurveTo(590, 178, 535, 194);
        ctx.quadraticCurveTo(506, 178, 476, 198);
        ctx.quadraticCurveTo(420, 172, 352, 190);
        ctx.quadraticCurveTo(324, 210, 290, 276);
      } else {
        ctx.quadraticCurveTo(528, 176, 512, 154);
        ctx.quadraticCurveTo(496, 176, 444, 164);
        ctx.quadraticCurveTo(356, 165, 295, 270);
      }
      ctx.lineTo(0, 290);
      ctx.closePath();
      ctx.fill();

      // Soft cheek blush airbrushed smoothly onto cheeks
      const blushStrength = mode === 'kiss' || mode === 'happy' ? 0.44 : isHarshit ? 0.18 : 0.34;
      for (const bx of [432, 592]) {
        const blushGrad = ctx.createRadialGradient(bx, 298, 4, bx, 298, 34);
        blushGrad.addColorStop(0, `rgba(229, 108, 120, ${blushStrength})`);
        blushGrad.addColorStop(1, 'rgba(229, 108, 120, 0)');
        ctx.fillStyle = blushGrad;
        ctx.beginPath();
        ctx.ellipse(bx, 298, 34, 21, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft painted nose bridge & subtle tip shadow (zero protruding ball)
      const noseGrad = ctx.createRadialGradient(512, 290, 1, 512, 290, 11);
      noseGrad.addColorStop(0, skinShadowHex);
      noseGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = noseGrad;
      ctx.beginPath();
      ctx.ellipse(512, 290, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 232, 216, 0.34)';
      ctx.beginPath();
      ctx.ellipse(512, 283, 3.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw Eyes & Eyebrows cleanly for both sides
      for (const side of [-1, 1]) {
        const ex = 512 + side * 49;
        const ey = 262;

        // Tapered natural eyebrows
        ctx.strokeStyle = hairHex;
        ctx.lineCap = 'round';
        ctx.lineWidth = isHarshit ? 5.8 : 4.2;
        ctx.beginPath();
        ctx.moveTo(ex - side * 19, 224 + (mode === 'happy' ? -2 : 0));
        ctx.quadraticCurveTo(ex, 214 + (mode === 'happy' ? -3 : 0), ex + side * 21, 225);
        ctx.stroke();

        if (mode === 'happy') {
          // Joyful curved smiling eyes (^ ^)
          ctx.strokeStyle = '#201311';
          ctx.lineWidth = isHarshit ? 5.2 : 5.6;
          ctx.beginPath();
          ctx.moveTo(ex - 17, ey + 4);
          ctx.quadraticCurveTo(ex, ey - 14, ex + 17, ey + 4);
          ctx.stroke();
        } else if (mode === 'kiss') {
          // Soft romantic relaxed closed eyes
          ctx.strokeStyle = '#241614';
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(ex - 17, ey - 2);
          ctx.quadraticCurveTo(ex, ey + 10, ex + 17, ey - 2);
          ctx.stroke();
          if (!isHarshit) {
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(ex + side * 14, ey + 1);
            ctx.lineTo(ex + side * 22, ey - 4);
            ctx.stroke();
          }
        } else {
          // Soulful layered character eye (soft almond sclera + warm espresso iris + catchlights + tapered lash)
          const ew = isHarshit ? 18.5 : 19.5;
          const eh = isHarshit ? 16 : 18;

          // Sclera clip path
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#fffaf6';
          ctx.fill();
          ctx.clip();

          // Soft upper eyelid ambient shadow on sclera
          ctx.fillStyle = 'rgba(155, 118, 112, 0.24)';
          ctx.fillRect(ex - ew - 2, ey - eh - 2, ew * 2 + 4, 9);

          // Rich warm gradient dark-brown iris
          const irisR = isHarshit ? 12.2 : 13.4;
          const irisGrad = ctx.createRadialGradient(ex, ey + 2, 2, ex, ey + 2, irisR);
          irisGrad.addColorStop(0, '#160c0a');
          irisGrad.addColorStop(0.55, '#3b2119');
          irisGrad.addColorStop(0.88, '#5a3629');
          irisGrad.addColorStop(1, '#261410');
          ctx.fillStyle = irisGrad;
          ctx.beginPath();
          ctx.arc(ex, ey + 1, irisR, 0, Math.PI * 2);
          ctx.fill();

          // Deep pupil
          ctx.fillStyle = '#0e0706';
          ctx.beginPath();
          ctx.arc(ex, ey + 1, irisR * 0.52, 0, Math.PI * 2);
          ctx.fill();

          // Crisp primary + secondary eye catchlights
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 4.5, ey - 4.5, 4.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(ex + 4.8, ey + 5.2, 2.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Subtle double-eyelid crease line
          ctx.strokeStyle = 'rgba(150, 92, 68, 0.45)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(ex - ew * 0.72, ey - eh - 3);
          ctx.quadraticCurveTo(ex, ey - eh - 7.5, ex + ew * 0.72, ey - eh - 3);
          ctx.stroke();

          // Sleek dark upper lash curve
          ctx.strokeStyle = '#1b110f';
          ctx.lineWidth = isHarshit ? 4.4 : 5.4;
          ctx.beginPath();
          ctx.moveTo(ex - side * (ew - 1), ey + 1);
          ctx.quadraticCurveTo(ex, ey - eh - 3.5, ex + side * (ew + 1.5), ey + 1);
          ctx.stroke();

          if (!isHarshit) {
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(ex + side * (ew - 1), ey);
            ctx.quadraticCurveTo(ex + side * (ew + 5), ey - 2, ex + side * (ew + 8), ey - 7);
            ctx.stroke();
          }
        }
      }

      // Warm Mouth / Lips
      if (mode === 'kiss') {
        // Soft painted blush lip base underneath the puckered 3D kiss lips
        ctx.fillStyle = isHarshit ? '#c66167' : '#d64c64';
        ctx.beginPath();
        ctx.ellipse(512, 323, 12, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const smileWidth = mode === 'happy' ? 22 : 18;
        const smileDepth = mode === 'happy' ? 11 : 7.5;
        if (!isHarshit) {
          // Soft rosy upper & lower lips for Khushi
          ctx.fillStyle = 'rgba(214, 92, 108, 0.65)';
          ctx.beginPath();
          ctx.ellipse(512, 323, 15.5, 6.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = isHarshit ? '#86423d' : '#9c3645';
        ctx.lineCap = 'round';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(512 - smileWidth, 320);
        ctx.quadraticCurveTo(512, 320 + smileDepth, 512 + smileWidth, 320);
        ctx.stroke();

        // Subtle lower-lip highlight
        ctx.strokeStyle = isHarshit ? 'rgba(255, 215, 192, 0.35)' : 'rgba(255, 224, 228, 0.45)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(512 - 7, 329);
        ctx.quadraticCurveTo(512, 331.5, 512 + 7, 329);
        ctx.stroke();
      }
    }
    return finalizeColorTexture(canvas, anisotropy);
  };

  return {
    normal: drawExpression('normal'),
    happy: drawExpression('happy'),
    kiss: drawExpression('kiss'),
  };
}

