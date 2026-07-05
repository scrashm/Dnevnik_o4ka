import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('Установите sharp локально: npm install sharp --save-dev');
  console.error('Это нужно только для сжатия картинок перед сборкой, не для EAS.');
  process.exit(1);
}

const ROOT = path.resolve(import.meta.dirname, '..');
const TARGETS = [
  { dir: 'assets/AD', maxWidth: 900, quality: 82 },
  { dir: 'assets/startlogo', maxWidth: 1280, quality: 80 },
];

async function optimizeFile(filePath, maxWidth, quality) {
  const before = (await stat(filePath)).size;
  const ext = path.extname(filePath).toLowerCase();

  if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return null;

  const image = sharp(filePath).rotate();
  const meta = await image.metadata();
  const needsResize = (meta.width ?? 0) > maxWidth;

  let pipeline = image;
  if (needsResize) {
    pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
  }

  if (ext === '.png') {
    await pipeline.png({ compressionLevel: 9, effort: 10 }).toFile(`${filePath}.opt`);
  } else {
    await pipeline.jpeg({ quality, mozjpeg: true }).toFile(`${filePath}.opt`);
  }

  const { rename, unlink } = await import('node:fs/promises');
  await unlink(filePath);
  await rename(`${filePath}.opt`, filePath);

  const after = (await stat(filePath)).size;
  const saved = ((1 - after / before) * 100).toFixed(0);
  return { file: path.relative(ROOT, filePath), before, after, saved };
}

async function walk(dir, maxWidth, quality, results) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, maxWidth, quality, results);
    } else {
      const result = await optimizeFile(full, maxWidth, quality);
      if (result) results.push(result);
    }
  }
}

const results = [];
for (const target of TARGETS) {
  const dir = path.join(ROOT, target.dir);
  try {
    await walk(dir, target.maxWidth, target.quality, results);
  } catch {
    console.warn(`Skip missing dir: ${target.dir}`);
  }
}

if (results.length === 0) {
  console.log('No images optimized.');
} else {
  let totalBefore = 0;
  let totalAfter = 0;
  for (const row of results) {
    totalBefore += row.before;
    totalAfter += row.after;
    console.log(
      `${row.file}: ${(row.before / 1024 / 1024).toFixed(2)} MB → ${(row.after / 1024 / 1024).toFixed(2)} MB (−${row.saved}%)`
    );
  }
  console.log(
    `Total: ${(totalBefore / 1024 / 1024).toFixed(2)} MB → ${(totalAfter / 1024 / 1024).toFixed(2)} MB`
  );
}
