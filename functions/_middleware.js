// The copyright year is written into each page as it is sent, so it is right with scripts off too.
export async function onRequest({ next }) {
  const res = await next();
  if (!res.body || !(res.headers.get('content-type') || '').startsWith('text/html')) return res;
  const page = (await res.text()).replace(/(<span data-year>)\d{4}/g, `$1${new Date().getUTCFullYear()}`);
  const headers = new Headers(res.headers);
  headers.delete('etag');            // a saved copy must not outlive the year it was written in
  headers.delete('content-length');
  return new Response(page, { status: res.status, headers });
}
