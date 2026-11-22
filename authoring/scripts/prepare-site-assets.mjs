import { constants } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, readlink, rename, rm, stat, symlink } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const day = 24 * 60 * 60 * 1000;
const retiredDownload = /^(?:school-agents(?:-light)?\.pptx|school-agents-download\.json|pptx-[a-f0-9]{64})$/;

export async function prepareSiteAssets(project) {
  const source = join(project, 'public');
  const cache = join(project, '.wrangler');
  const active = join(cache, 'site-assets');
  await mkdir(cache, {recursive:true});
  const build = await mkdtemp(join(cache, 'site-build-'));
  try {
    const target = join(build, 'assets');
    await cp(source, target, {
      recursive: true,
      mode: constants.COPYFILE_FICLONE,
      filter: path => dirname(path) !== source || !retiredDownload.test(basename(path))
    });
    // A complete snapshot becomes visible in one rename, even with concurrent CLI invocations.
    const link = join(build, 'next');
    await symlink(target, link, 'junction');
    await rename(link, active);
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
