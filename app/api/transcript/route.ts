import { NextRequest } from 'next/server';
import { z } from 'zod';
import { extractYouTubeVideoId, fetchTranscriptByVideoId } from '../../../lib/youtube';
import { formatSrt, formatTxt, formatVtt } from '../../../lib/format';

export const runtime = 'nodejs';

const BodySchema = z.object({
  url: z.string().min(1),
  lang: z.string().min(1).max(10).optional()
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const { url, lang } = BodySchema.parse(json);

    const videoId = extractYouTubeVideoId(url);
    if (!videoId) {
      return Response.json({ error: 'Invalid YouTube URL' }, { status: 400 });
    }

    const segments = await fetchTranscriptByVideoId(videoId, { language: lang });

    return Response.json({ videoId, language: lang || 'auto', segments });
  } catch (err: any) {
    const message = err?.message || 'Failed to fetch transcript';
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get('url') || '';
  const lang = searchParams.get('lang') || undefined;
  const format = (searchParams.get('format') || 'txt').toLowerCase();

  const videoId = extractYouTubeVideoId(url);
  if (!videoId) {
    return Response.json({ error: 'Invalid YouTube URL' }, { status: 400 });
  }

  try {
    const segments = await fetchTranscriptByVideoId(videoId, { language: lang });

    let content = '';
    let contentType = 'text/plain; charset=utf-8';
    let fileExt = 'txt';
    if (format === 'srt') {
      content = formatSrt(segments);
      fileExt = 'srt';
    } else if (format === 'vtt') {
      content = formatVtt(segments);
      fileExt = 'vtt';
      contentType = 'text/vtt; charset=utf-8';
    } else {
      content = formatTxt(segments);
      fileExt = 'txt';
    }

    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('Content-Disposition', `attachment; filename="${videoId}.${lang || 'auto'}.${fileExt}"`);

    return new Response(content, { status: 200, headers });
  } catch (err: any) {
    const message = err?.message || 'Failed to fetch transcript';
    return Response.json({ error: message }, { status: 400 });
  }
}
