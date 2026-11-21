const mediaType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

function selectBytes(request, size, headers) {
  const etag = headers.get('ETag');
  const ifRange = request.headers.get('If-Range');
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  let start = 0;
  let end = size - 1;
  let status = 200;
  headers.set('Accept-Ranges', 'bytes');
  // An unsupported multipart range is served as the complete representation.
  if (range && (range[1] || range[2]) && (!ifRange || ifRange === etag)) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end) {
      headers.set('Content-Range', 'bytes */' + size);
      headers.set('Content-Length', '0');
      return { status: 416 };
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    status = 206;
  }
  headers.set('Content-Length', String(end - start + 1));
  return { start, end, status };
}

async function writeChunks(assets, url, manifest, start, end, output) {
  const { partSize, size, digest } = manifest;
  try {
    for (let i = Math.floor(start / partSize); i <= Math.floor(end / partSize); i++) {
      const offset = i * partSize;
      const first = Math.max(start - offset, 0);
      const last = Math.min(end + 1, size, offset + partSize) - offset;
      const whole = first === 0 && last === Math.min(partSize, size - offset);
      const part = await assets.fetch(new URL(`/pptx-${digest}/${i}.bin`, url));
      if (part.status !== 200 || !part.body) throw new Error('Missing PowerPoint part ' + i);
      if (whole) {
        await part.body.pipeTo(output, { preventClose: true });
      } else {
        // Only the boundary chunks need clipping, so memory use is bounded.
        const bytes = new Uint8Array(await part.arrayBuffer());
        const writer = output.getWriter();
        try {
          await writer.write(bytes.subarray(first, last));
        } finally {
          writer.releaseLock();
        }
      }
    }
    await output.close();
  } catch (error) {
    await output.abort(error).catch(() => {});
    throw error;
  }
}

export async function serveDeck(request, assets, context) {
  if (!['GET', 'HEAD'].includes(request.method)) return assets.fetch(request);
  const assetHeaders = new Headers(request.headers);
  assetHeaders.delete('Range');
  assetHeaders.delete('If-Range');
  const asset = await assets.fetch(new Request(request.url, { headers: assetHeaders }));
  if (asset.status !== 404) {
    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    if (asset.status !== 200 || (request.method === 'GET' && !request.headers.has('Range'))) {
      return new Response(request.method === 'HEAD' ? null : asset.body, { status: asset.status, headers });
    }
    let bytes;
    if (!headers.has('Content-Length')) bytes = new Uint8Array(await asset.arrayBuffer());
    const size = bytes?.length ?? Number(headers.get('Content-Length'));
    const { start, end, status } = selectBytes(request, size, headers);
    if (request.method === 'HEAD' || status === 416) {
      if (!bytes) await asset.body?.cancel();
      return new Response(null, { status, headers });
    }
    if (status === 200 && !bytes) return new Response(asset.body, { status, headers });
    bytes ??= new Uint8Array(await asset.arrayBuffer());
    return new Response(bytes.subarray(start, end + 1), { status, headers });
  }

  const info = await assets.fetch(new URL('/school-agents-download.json', request.url));
  if (!info.ok) return asset;
  const manifest = await info.json();
  const etag = '"' + manifest.digest + '"';
  const headers = new Headers({
    'Content-Type': mediaType,
    'Content-Disposition': 'attachment; filename="school-agents.pptx"',
    'ETag': etag,
    'Cache-Control': 'public, max-age=0, must-revalidate'
  });
  const tags = (request.headers.get('If-None-Match') || '').split(',').map(t => t.trim().replace(/^W\//, ''));
  if (tags.includes(etag) || tags.includes('*')) return new Response(null, { status: 304, headers });
  const { start, end, status } = selectBytes(request, manifest.size, headers);
  if (request.method === 'HEAD' || status === 416) return new Response(null, { status, headers });
  const { readable, writable } = new FixedLengthStream(end - start + 1);
  context.waitUntil(writeChunks(assets, request.url, manifest, start, end, writable));
  return new Response(readable, { status, headers });
}
