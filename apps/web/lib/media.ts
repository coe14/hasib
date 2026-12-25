// A separate origin keeps browser storage independent. Never carry session parameters.
export function mediaDestination(origin: string, configured?: string) {
  const local = ["localhost", "127.0.0.1"];
  const source = new URL(origin);
  const destination = configured || (local.includes(source.hostname) ? "http://127.0.0.1:5187/" : "");
  let target: URL;
  try { target = new URL(destination); } catch { return; }
  if (target.origin === source.origin || target.username || target.password || target.search || target.hash) return;
  if (target.protocol === "https:" ||
      (target.protocol === "http:" && local.includes(source.hostname) && local.includes(target.hostname)))
    return target.href;
}
