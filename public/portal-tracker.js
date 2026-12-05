/* Roma Studio: optional aggregate page views. Install only after applicable consent/authorization.
   No cookies, page URLs, query strings, device identifiers or user-provided data are transmitted. */
(() => {
  const script = document.currentScript;
  const key = script?.dataset.site;
  if (!key || !/^[a-f0-9]{64}$/.test(key)) return;
  const dedup = '__romaCounted_' + key;
  if (window[dedup]) return;
  window[dedup] = true;
  const endpoint = new URL('/api/portal/track', script.src);
  endpoint.searchParams.set('site', key);
  fetch(endpoint, { method: 'POST', credentials: 'omit', keepalive: true, body: '', referrerPolicy: 'no-referrer' }).catch(() => {});
})();
