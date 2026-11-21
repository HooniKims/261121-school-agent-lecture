import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { cp, mkdir, mkdtemp, open, readdir, readlink, rename, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const assetLimit = 25 * 1024 * 1024;
const partSize = 8 * 1024 * 1024;
const day = 24 * 60 * 60 * 1000;
const deckName = 'school-agents.pptx';

async function splitDeck(deck, directory, original) {
  const { size } = original;
  const parts = join(directory, 'parts');
  await mkdir(parts);
  const hash = createHash('sha256');
  const input = await open(deck, 'r');
  try {
    const buffer = Buffer.allocUnsafe(partSize);
    for (let offset = 0, index = 0; offset < size; index++) {
      const expected = Math.min(partSize, size - offset);
      let filled = 0;
      while (filled < expected) {
        const {bytesRead} = await input.read(buffer, filled, expected - filled, offset + filled);
        if (!bytesRead) throw new Error('PowerPoint changed during asset preparation');
        filled += bytesRead;
      }
      const bytes = buffer.subarray(0, expected);
      hash.update(bytes);
      await writeFile(join(parts, index + '.bin'), bytes);
      offset += expected;
    }
    const latest = await stat(deck);
    if (latest.ino !== original.ino || latest.size !== size || latest.mtimeMs !== original.mtimeMs) {
      throw new Error('PowerPoint changed during asset preparation');
    }
  } finally {
    await input.close();
  }
  const digest = hash.digest('hex');
  await rename(parts, join(directory, 'pptx-' + digest));
  await writeFile(join(directory, 'school-agents-download.json'), JSON.stringify({digest, size, partSize}));
}

export async function prepareSiteAssets(project) {
  const source = join(project, 'public');
  const deck = join(source, deckName);
  const cache = join(project, '.wrangler');
  const active = join(cache, 'site-assets');
  const original = await stat(deck);
  await mkdir(cache, {recursive:true});
  const build = await mkdtemp(join(cache, 'site-build-'));
  try {
    let target = source;
    if (original.size > assetLimit) {
      target = join(build, 'assets');
      await cp(source, target, {
        recursive: true,
        mode: constants.COPYFILE_FICLONE,
        filter: path => path !== deck
      });
      await splitDeck(deck, target, original);
    }
    // A complete snapshot becomes visible in one rename, even with concurrent CLI invocations.
    const link = join(build, 'next');
    await symlink(target, link, 'junction');
    await rename(link, active);
    if (target === source) await rm(build, {recursive:true});
  } catch (error) {
    await rm(build, {recursive:true, force:true});
    throw error;
  }

  // Preserve recent snapshots for dev servers and uploads that are still reading them.
  const current = await readlink(active);
  for (const entry of await readdir(cache, {withFileTypes:true})) {
    if (!entry.isDirectory() || !entry.name.startsWith('site-build-')) continue;
    const previous = join(cache, entry.name);
    if (join(previous, 'assets') === current) continue;
    const details = await stat(previous).catch(() => null);
    if (details && details.mtimeMs < Date.now() - day) await rm(previous, {recursive:true, force:true});
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await prepareSiteAssets(fileURLToPath(new URL('../../', import.meta.url)));
}
