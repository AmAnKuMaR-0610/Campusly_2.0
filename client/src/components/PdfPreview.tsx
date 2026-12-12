import { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Pagination from './Pagination';

GlobalWorkerOptions.workerSrc = workerUrl;

export default function PdfPreview({ url, title }: { url: string; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(1);
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current!;
    let active = true;
    const task = getDocument({ url });
    task.promise.then(async (pdf) => {
      if (!active) return;
      setCount(pdf.numPages);
      const sheet = await pdf.getPage(page);
      if (!active) return;
      const size = sheet.getViewport({ scale: 1 });
      const viewport = sheet.getViewport({ scale: 2000 / Math.max(size.width, size.height) });
      element.width = viewport.width;
      element.height = viewport.height;
      await sheet.render({ canvas: element, viewport }).promise;
      if (!active) return;
      setReady(true);
      const content = await sheet.getTextContent();
      if (active) setText(content.items.map((item) => 'str' in item ? item.str : '').join(' '));
    }).catch(() => { if (active) setError(true); });
    return () => {
      active = false;
      void task.destroy();
    };
  }, [page, url]);

  return (
    <div className="w-full space-y-3">
      {error ? <p role="alert">Preview unavailable. Download the PDF to view it.</p>
        : !ready && <p role="status">Opening PDF…</p>}
      {ready && (
        <button type="button" onClick={() => setZoomed((value) => !value)}
          className="rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--accent)]">
          {zoomed ? 'Fit to screen' : 'Zoom in'}
        </button>
      )}
      <div className="overflow-auto max-h-[60dvh]">
        <canvas ref={canvas} role="img" aria-label={text || title}
          className={!ready ? 'hidden' : zoomed ? 'w-[1200px] max-w-none' : 'mx-auto max-w-full max-h-[60dvh] shadow-sm'} />
      </div>
      <Pagination page={page} totalPages={count} onChange={(next) => {
        setReady(false);
        setText('');
        setError(false);
        setPage(next);
      }} />
    </div>
  );
}
