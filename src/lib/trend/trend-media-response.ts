import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { parseByteRange } from '@/lib/trend/trend-clips';
import type { SafeLocalMediaFile } from '@/services/trend-media.service';

/**
 * Builds a Node-streamed HTTP Response for local clip media with full HTTP Range (`206`)
 * support (required for HTML5 `<video>` seeking on Chrome/Safari/iOS) and safe attachment download.
 */
export function buildLocalMediaResponse(
  request: Request,
  file: SafeLocalMediaFile,
  forceDownload = false,
): Response {
  const baseHeaders = new Headers({
    'Content-Type': file.contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });

  if (forceDownload) {
    const safeName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    baseHeaders.set('Content-Disposition', `attachment; filename="${safeName}"`);
  }

  const rangeResult = parseByteRange(request.headers.get('range'), file.sizeBytes);
  if (rangeResult.kind === 'unsatisfiable') {
    baseHeaders.set('Content-Range', `bytes */${file.sizeBytes}`);
    return new Response(null, { status: 416, headers: baseHeaders });
  }

  if (rangeResult.kind === 'partial') {
    const { start, end } = rangeResult;
    const chunkLength = end - start + 1;
    baseHeaders.set('Content-Range', `bytes ${start}-${end}/${file.sizeBytes}`);
    baseHeaders.set('Content-Length', String(chunkLength));
    const stream = Readable.toWeb(createReadStream(file.absPath, { start, end })) as ReadableStream;
    return new Response(stream, { status: 206, headers: baseHeaders });
  }

  baseHeaders.set('Content-Length', String(file.sizeBytes));
  const stream = Readable.toWeb(createReadStream(file.absPath)) as ReadableStream;
  return new Response(stream, { status: 200, headers: baseHeaders });
}
