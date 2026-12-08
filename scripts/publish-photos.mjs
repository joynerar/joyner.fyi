import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imagePattern = /\.(jpe?g|png|tiff?|webp|avif)$/i;
const widths = [480, 960, 1600, 2200];
const root = fileURLToPath(new URL('../', import.meta.url));

async function publish() {
  const [input, config, ...storage] = process.argv.slice(2);
  if (!input || !config || (storage.length && (storage.length !== 2 || storage[0] !== '--r2-base'))) {
    throw new Error('Usage: pnpm photos:publish <export-dir> <photo-batch.json> [--r2-base https://photos.example.com]');
  }

  const remote = storage[1] ? new URL(storage[1]) : undefined;
  if (remote && (remote.protocol !== 'https:' || remote.pathname !== '/' || remote.search || remote.hash || remote.username || remote.password)) {
    throw new Error('The R2 base must be a public HTTPS origin, without a path or credentials.');
  }

  const { slug, placeholder, photos } = JSON.parse(await readFile(config, 'utf8'));
  if (typeof slug !== 'string' || !slugPattern.test(slug) || !Array.isArray(photos) || !photos.length) {
    throw new Error('Provide a lowercase batch slug and at least one photo.');
  }
  const ids = new Set();
  for (const { file, id, alt, credit } of photos) {
    if (typeof file !== 'string' || basename(file) !== file || /[\\/:]/.test(file) || !imagePattern.test(file)
        || typeof id !== 'string' || !slugPattern.test(id) || ids.has(id) || typeof alt !== 'string' || !alt.trim()) {
      throw new Error('Each photo needs an image filename, a unique lowercase id, and descriptive alt text.');
    }
    if (credit && (typeof credit.label !== 'string' || !credit.label.trim() || new URL(credit.url).protocol !== 'https:')) {
      throw new Error('Photo credits require a label and an HTTPS URL.');
    }
    ids.add(id);
  }

  const output = [];
  for (const { file, id, alt, credit } of photos) {
    const source = await readFile(resolve(input, file));
    const image = sharp(source, { failOn: 'error', limitInputPixels: 80_000_000 });
    const metadata = await image.metadata();
    if ((metadata.pages ?? 1) > 1) throw new Error('Export a single still image for ' + file);
    const naturalWidth = metadata.autoOrient.width;
    const variants = [];
    const targetWidths = [...new Set(widths.map((width) => Math.min(width, naturalWidth)))];
    for (const width of targetWidths) {
      // Sharp drops source metadata by default. Apply EXIF orientation before encoding.
      const { data, info } = await image.clone().autoOrient().resize({ width }).webp({ quality: 83 }).toBuffer({ resolveWithObject: true });
      const clean = await sharp(data).metadata();
      if (clean.exif || clean.iptc || clean.xmp || clean.icc || clean.hasProfile || clean.comments?.length) {
        throw new Error('Unexpected output metadata for ' + file);
      }
      const hash = createHash('sha256').update(data).digest('hex').slice(0, 16);
      const key = 'photos/' + slug + '/' + id + '-' + width + '-' + hash + '.webp';
      const target = join(root, remote ? '.r2-stage' : 'public', key);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, data);
      variants.push({ src: (remote?.origin ?? '') + '/' + key, width: info.width, height: info.height });
    }
    output.push({ id, alt, credit, variants });
  }

  const manifest = remote
    ? join(root, '.r2-stage', 'manifests', slug + '.json')
    : join(root, 'src', 'data', 'photos', slug + '.json');
  await mkdir(dirname(manifest), { recursive: true });
  const temporary = manifest + '.' + process.pid + '.tmp';
  await writeFile(temporary, JSON.stringify({ slug, placeholder: placeholder === true, photos: output }, null, 2) + '\n');
  await rename(temporary, manifest);
  console.log('Prepared ' + output.length + ' photo(s) for ' + slug + '.');
  if (remote) {
    const manifests = dirname(manifest);
    const files = (await readdir(manifests)).filter((file) => file.endsWith('.json')).sort();
    const batches = await Promise.all(files.map(async (file) => JSON.parse(await readFile(join(manifests, file), 'utf8'))));
    await writeFile(join(root, '.r2-stage', 'gallery.json'), JSON.stringify(batches.filter((batch) => !batch.placeholder).flatMap((batch) => batch.photos)) + '\n');
    console.log('Upload .r2-stage/photos/ first, then .r2-stage/gallery.json.');
  }
}

publish().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
