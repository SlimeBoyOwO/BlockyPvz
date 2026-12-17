export const HASH: Record<string, string> = (() => {
  const o: Record<string, string> = {};
  try {
    for (const kv of location.hash.replace(/^#/, '').split('&')) {
      if (!kv) continue;
      const [k, v] = kv.split('=');
      o[k] = v === undefined ? '1' : decodeURIComponent(v);
    }
  } catch {
    /* file:// or a malformed hash must not stop the game */
  }
  return o;
})();

export const SKIP_MENU = !!(
  HASH.nomenu ||
  HASH.egypt ||
  HASH.night ||
  HASH.pool || HASH.poolnight ||
  HASH.west || HASH.harbor || HASH.roof || HASH.music ||
  HASH.ff ||
  HASH.classic
);
