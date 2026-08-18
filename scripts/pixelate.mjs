// 폴더/파일 단위 일괄 픽셀화 CLI — 앱의 "픽셀화" 탭과 같은 알고리즘.
// 사용법: node scripts/pixelate.mjs <폴더|파일...> [--size 128] [--mode sharp|dominant|soft] [--scale 1|2|4|8|orig] [--out 폴더]
// 결과는 기본적으로 입력 폴더 아래 pixelated\ 에 원본이름_px해상도.png 로 저장된다. (PNG만 지원)
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const args = process.argv.slice(2);
const inputs = [];
let size = 128;
let mode = 'sharp';
let scaleOpt = '1';
let outDir = null;

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--size') size = parseInt(args[++i], 10);
  else if (a === '--mode') mode = args[++i];
  else if (a === '--scale') scaleOpt = args[++i];
  else if (a === '--out') outDir = args[++i];
  else inputs.push(a);
}

if (!inputs.length || !Number.isFinite(size) || size < 1 || !['sharp', 'dominant', 'soft'].includes(mode)) {
  console.log('사용법: node pixelate.mjs <폴더|파일...> [--size 128] [--mode sharp|dominant|soft] [--scale 1|2|4|8|orig] [--out 폴더]');
  process.exit(1);
}

function pixelate(src, target, mode) {
  const w = src.width, h = src.height;
  const scale = Math.min(1, target / Math.max(w, h));
  const ow = Math.max(1, Math.round(w * scale));
  const oh = Math.max(1, Math.round(h * scale));
  const sd = src.data;
  const od = Buffer.alloc(ow * oh * 4);
  for (let oy = 0; oy < oh; oy++) {
    const y0 = Math.floor(oy * h / oh);
    const y1 = Math.max(y0 + 1, Math.floor((oy + 1) * h / oh));
    for (let ox = 0; ox < ow; ox++) {
      const x0 = Math.floor(ox * w / ow);
      const x1 = Math.max(x0 + 1, Math.floor((ox + 1) * w / ow));
      const oo = (oy * ow + ox) * 4;

      if (mode === 'sharp') {
        const o = (((y0 + y1) >> 1) * w + ((x0 + x1) >> 1)) * 4;
        if (sd[o + 3] >= 128) {
          od[oo] = sd[o]; od[oo + 1] = sd[o + 1]; od[oo + 2] = sd[o + 2];
          od[oo + 3] = 255;
        }
        continue;
      }

      if (mode === 'dominant') {
        const buckets = new Map();
        let n = 0, on = 0;
        for (let y = y0; y < y1; y++) {
          let o = (y * w + x0) * 4;
          for (let x = x0; x < x1; x++, o += 4) {
            n++;
            if (sd[o + 3] < 128) continue;
            on++;
            const key = ((sd[o] >> 4) << 8) | ((sd[o + 1] >> 4) << 4) | (sd[o + 2] >> 4);
            let b = buckets.get(key);
            if (!b) { b = [0, 0, 0, 0]; buckets.set(key, b); }
            b[0]++; b[1] += sd[o]; b[2] += sd[o + 1]; b[3] += sd[o + 2];
          }
        }
        if (on > 0 && on * 2 >= n) {
          let best = null;
          for (const b of buckets.values()) if (!best || b[0] > best[0]) best = b;
          od[oo] = Math.round(best[1] / best[0]);
          od[oo + 1] = Math.round(best[2] / best[0]);
          od[oo + 2] = Math.round(best[3] / best[0]);
          od[oo + 3] = 255;
        }
        continue;
      }

      // soft
      let r = 0, g = 0, b = 0, aSum = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        let o = (y * w + x0) * 4;
        for (let x = x0; x < x1; x++, o += 4) {
          const a = sd[o + 3];
          n++; aSum += a;
          r += sd[o] * a; g += sd[o + 1] * a; b += sd[o + 2] * a;
        }
      }
      if (aSum > 0) {
        od[oo] = Math.round(r / aSum);
        od[oo + 1] = Math.round(g / aSum);
        od[oo + 2] = Math.round(b / aSum);
        od[oo + 3] = Math.round(aSum / n);
      }
    }
  }
  return { width: ow, height: oh, data: od };
}

// 니어리스트 정수/원본 확대
function upscale(img, mode, origW, origH) {
  let fw, fh;
  if (mode === 'orig') { fw = origW; fh = origH; }
  else {
    const m = parseInt(mode, 10) || 1;
    fw = img.width * m; fh = img.height * m;
  }
  if (fw === img.width && fh === img.height) return img;
  const od = Buffer.alloc(fw * fh * 4);
  for (let y = 0; y < fh; y++) {
    const sy = Math.min(img.height - 1, Math.floor(y * img.height / fh));
    for (let x = 0; x < fw; x++) {
      const sx = Math.min(img.width - 1, Math.floor(x * img.width / fw));
      const so = (sy * img.width + sx) * 4;
      const oo = (y * fw + x) * 4;
      od[oo] = img.data[so]; od[oo + 1] = img.data[so + 1];
      od[oo + 2] = img.data[so + 2]; od[oo + 3] = img.data[so + 3];
    }
  }
  return { width: fw, height: fh, data: od };
}

function collectPngs(input) {
  const st = fs.statSync(input);
  if (st.isFile()) return input.toLowerCase().endsWith('.png') ? [input] : [];
  return fs.readdirSync(input)
    .filter(f => f.toLowerCase().endsWith('.png'))
    .map(f => path.join(input, f));
}

let ok = 0, fail = 0;
for (const input of inputs) {
  if (!fs.existsSync(input)) {
    console.error(`없음: ${input}`);
    fail++;
    continue;
  }
  const pngs = collectPngs(input);
  if (!pngs.length) {
    console.error(`PNG 파일이 없습니다: ${input}`);
    continue;
  }
  const baseDir = fs.statSync(input).isFile() ? path.dirname(input) : input;
  const dest = outDir || path.join(baseDir, 'pixelated');
  fs.mkdirSync(dest, { recursive: true });

  for (const file of pngs) {
    try {
      const src = PNG.sync.read(fs.readFileSync(file));
      const small = pixelate(src, size, mode);
      const final = upscale(small, scaleOpt, src.width, src.height);
      const out = new PNG({ width: final.width, height: final.height });
      final.data.copy(out.data);
      const name = `${path.basename(file, path.extname(file))}_px${size}.png`;
      fs.writeFileSync(path.join(dest, name), PNG.sync.write(out));
      console.log(`${path.basename(file)} ${src.width}x${src.height} -> ${final.width}x${final.height}  (${path.join(dest, name)})`);
      ok++;
    } catch (e) {
      console.error(`실패: ${file} — ${e.message}`);
      fail++;
    }
  }
}
console.log(`완료: 성공 ${ok}개${fail ? `, 실패 ${fail}개` : ''}`);
process.exit(fail && !ok ? 1 : 0);
