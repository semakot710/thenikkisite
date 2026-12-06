export type PantherSequence = {
  version: 1;
  frameCount: number;
  columns: number;
  rows: number;
  /** Total movement over this pass, measured in widths of the panther image. */
  travelInFrameWidths: number;
  /** Repeat a complete cycle over this scroll pass; omit for a linear sequence. */
  cyclesPerPass?: number;
  variants: { width: number; height: number; pages: string[] }[];
};

/** A pass is indexed by distance, so reverse scroll retraces the exact same poses. */
export function sequenceFrame(progress: number, frameCount: number, cyclesPerPass?: number) {
  const position = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  if (cyclesPerPass) return Math.floor(position * cyclesPerPass * frameCount + 1e-9) % frameCount;
  return Math.round(position * (frameCount - 1));
}

/** Keep only the current and neighbouring atlas pages decoded in memory. */
export function createSequencePlayer(
  canvas: HTMLCanvasElement,
  shadow: HTMLCanvasElement,
  sequence: PantherSequence,
  resolveUrl: (path: string) => string,
  onFrame: (available: boolean) => void,
) {
  const context = canvas.getContext('2d');
  const shadowContext = shadow.getContext('2d');
  if (!context || !shadowContext || typeof createImageBitmap !== 'function') return null;
  const wantedWidth = canvas.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 2);
  const variants = [...sequence.variants].sort((a, b) => a.width - b.width);
  const variant = variants.find(item => item.width >= wantedWidth) ?? variants.at(-1);
  if (!variant || sequence.frameCount < 2) return null;
  const perPage = sequence.columns * sequence.rows;
  if (perPage < 1 || variant.pages.length !== Math.ceil(sequence.frameCount / perPage)) return null;
  canvas.width = variant.width;
  canvas.height = variant.height;
  shadow.width = Math.min(variant.width, 640);
  shadow.height = Math.round(shadow.width * variant.height / variant.width);
  const abort = new AbortController();
  const blobs = new Map<number, Blob>();
  const pages = new Map<number, ImageBitmap>();
  const pending = new Map<number, Promise<ImageBitmap>>();
  let disposed = false, requestedFrame = -1, paintedFrame = -1;

  function trim() {
    const currentPage = Math.floor(requestedFrame / perPage);
    for (const [index, bitmap] of pages) {
      if (Math.abs(index - currentPage) > 1) {
        bitmap.close();
        pages.delete(index);
      }
    }
  }

  async function loadPage(index: number): Promise<ImageBitmap> {
    const cached = pages.get(index);
    if (cached) return cached;
    const loading = pending.get(index);
    if (loading) return loading;
    const promise = (async () => {
      let blob = blobs.get(index);
      if (!blob) {
        const response = await fetch(resolveUrl(variant!.pages[index]), { signal: abort.signal });
        if (!response.ok) throw new Error('Panther frame page unavailable');
        blob = await response.blob();
        blobs.set(index, blob);
      }
      const bitmap = await createImageBitmap(blob);
      if (disposed) { bitmap.close(); throw new Error('Panther player disposed'); }
      if (bitmap.width !== variant!.width * sequence.columns || bitmap.height !== variant!.height * sequence.rows) {
        bitmap.close(); throw new Error('Unexpected panther atlas dimensions');
      }
      pages.set(index, bitmap);
      return bitmap;
    })();
    pending.set(index, promise);
    try { return await promise; }
    finally { pending.delete(index); }
  }

  async function draw(progress: number) {
    const frame = sequenceFrame(progress, sequence.frameCount, sequence.cyclesPerPass);
    requestedFrame = frame;
    if (disposed) return;
    if (paintedFrame === frame) { onFrame(true); return; }
    const page = Math.floor(frame / perPage);
    try {
      const bitmap = await loadPage(page);
      // An older decode must never overwrite a later scroll position.
      if (disposed || frame !== requestedFrame || paintedFrame === frame) { trim(); return; }
      const cell = frame % perPage;
      context!.clearRect(0, 0, canvas.width, canvas.height);
      context!.drawImage(bitmap,
        cell % sequence.columns * variant!.width,
        Math.floor(cell / sequence.columns) * variant!.height,
        variant!.width, variant!.height, 0, 0, canvas.width, canvas.height);
      shadowContext!.clearRect(0, 0, shadow.width, shadow.height);
      shadowContext!.drawImage(canvas, 0, 0, shadow.width, shadow.height);
      paintedFrame = frame;
      onFrame(true);
      trim();
      for (const next of [page - 1, page + 1]) {
        if (next >= 0 && next < variant!.pages.length) {
          void loadPage(next).then(trim, () => undefined);
        }
      }
    } catch {
      if (!disposed && frame === requestedFrame) onFrame(false);
    }
  }

  return {
    draw,
    dispose() {
      disposed = true;
      abort.abort();
      pages.forEach(bitmap => bitmap.close());
      pages.clear();
      blobs.clear();
    },
  };
}
