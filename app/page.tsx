'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

type Segment = { text: string; start: number; duration: number };

type ApiResponse = {
  videoId: string;
  language: string;
  segments: Segment[];
};

const defaultUrl = '';

export default function Page() {
  const [url, setUrl] = useState<string>(defaultUrl);
  const [language, setLanguage] = useState<string>('en');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [segments, setSegments] = useState<Segment[] | null>(null);

  const controllerRef = useRef<AbortController | null>(null);

  const hasTranscript = !!segments && segments.length > 0;

  const joinedText = useMemo(() => {
    if (!segments) return '';
    return segments.map((s) => s.text).join(' ');
  }, [segments]);

  const fetchTranscript = useCallback(async () => {
    setLoading(true);
    setError(null);
    controllerRef.current?.abort();
    controllerRef.current = new AbortController();
    try {
      const res = await fetch('/api/transcript', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, lang: language }),
        signal: controllerRef.current.signal
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      const data: ApiResponse = await res.json();
      setSegments(data.segments);
    } catch (err: any) {
      setSegments(null);
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [url, language]);

  const download = useCallback(async (format: 'txt' | 'srt' | 'vtt') => {
    setError(null);
    const params = new URLSearchParams({ url, lang: language, format });
    const dlUrl = `/api/transcript?${params.toString()}`;
    try {
      const res = await fetch(dlUrl);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Download failed (${res.status})`);
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      const fileBase = 'transcript';
      a.download = `${fileBase}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err: any) {
      setError(err.message || 'Download failed');
    }
  }, [url, language]);

  return (
    <main>
      <h1 style={{ fontSize: 28, margin: '0 0 12px 0' }}>YouTube URL → Transcript</h1>
      <p style={{ color: '#9ca3af', marginTop: 0 }}>Paste a YouTube URL, fetch transcript, and export to TXT/SRT/VTT.</p>

      <div style={{
        display: 'grid',
        gap: 12,
        gridTemplateColumns: '1fr',
        background: '#0f1720',
        border: '1px solid #1f2937',
        borderRadius: 12,
        padding: 16
      }}>
        <label style={{ display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 14, color: '#9ca3af' }}>YouTube URL</span>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
            style={{
              padding: '12px 14px',
              borderRadius: 10,
              border: '1px solid #253041',
              background: '#0b1220',
              color: '#e5e7eb'
            }}
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 14, color: '#9ca3af' }}>Language code (e.g., en, es, fr)</span>
          <input
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            placeholder="en"
            style={{
              width: 120,
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid #253041',
              background: '#0b1220',
              color: '#e5e7eb'
            }}
          />
        </label>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            onClick={fetchTranscript}
            disabled={loading || !url}
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              border: '1px solid #374151',
              background: loading ? '#1f2937' : '#111827',
              color: '#e5e7eb',
              cursor: loading || !url ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Fetching…' : 'Get Transcript'}
          </button>
          <button onClick={() => download('txt')} disabled={!url} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid #374151', background: '#111827', color: '#e5e7eb' }}>Download TXT</button>
          <button onClick={() => download('srt')} disabled={!url} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid #374151', background: '#111827', color: '#e5e7eb' }}>Download SRT</button>
          <button onClick={() => download('vtt')} disabled={!url} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid #374151', background: '#111827', color: '#e5e7eb' }}>Download VTT</button>
        </div>

        {error ? (
          <div style={{ color: '#fecaca' }}>{error}</div>
        ) : null}
      </div>

      {hasTranscript ? (
        <section style={{ marginTop: 18 }}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px 0' }}>Transcript</h2>
          <div style={{
            whiteSpace: 'pre-wrap',
            background: '#0f1720',
            border: '1px solid #1f2937',
            borderRadius: 12,
            padding: 16
          }}>
            {segments!.map((s, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <span style={{ color: '#9ca3af' }}>{formatTime(s.start)} </span>
                <span>{s.text}</span>
              </div>
            ))}
          </div>

          <details style={{ marginTop: 12 }}>
            <summary style={{ cursor: 'pointer', color: '#9ca3af' }}>Raw text</summary>
            <div style={{
              whiteSpace: 'pre-wrap',
              background: '#0f1720',
              border: '1px solid #1f2937',
              borderRadius: 12,
              padding: 16,
              marginTop: 8
            }}>{joinedText}</div>
          </details>
        </section>
      ) : null}
    </main>
  );
}

function formatTime(startSeconds: number): string {
  const totalMs = Math.round(startSeconds * 1000);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}
