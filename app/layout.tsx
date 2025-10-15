export const metadata = {
  title: 'YouTube Transcript Tool',
  description: 'Convert YouTube URLs to transcripts with export options'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Helvetica Neue, Arial',
        backgroundColor: '#0b0f14',
        color: '#e5e7eb',
        margin: 0
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 20px' }}>
          {children}
        </div>
      </body>
    </html>
  );
}
