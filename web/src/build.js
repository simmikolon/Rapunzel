// Which build this is: tools/stamp_build.sh writes build.json next to index.html when the app is built
// (tools/ios_run.sh, tools/ios_upload.sh) and when the site is put together (tools/build_site.sh), and
// tools/serve.py answers for it from the checkout. The title shows it in a small line at its foot
// (title.js), so that Simon sees on the phone which branch and commit he has installed. Without the file
// (a plain http.server) there is nothing to show, and nothing else changes.
export const BUILD = { text: '', info: null };

export async function loadBuild() {
  try {
    const r = await fetch('build.json', { cache: 'no-store' });
    if (!r.ok) return;
    const b = await r.json();
    BUILD.info = b;
    const day = (b.built || '').replace(/^\d{4}-(\d\d)-(\d\d)/, '$2.$1.');      // (2026-12-15 14:02 -> 15.12. 14:02)
    BUILD.text = [b.branch, `${b.commit}${b.dirty ? '+' : ''}`, b.number ? `build ${b.number}` : '', day].filter(Boolean).join('  ');
  } catch (e) { /* no build.json: nothing to show */ }
}
