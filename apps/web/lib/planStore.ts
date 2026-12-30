export function planKey(owner: string, day: string) {
  return "hasib.plan.v1:" + encodeURIComponent(owner) + ":" + day;
}

export function readPlan(key: string): unknown {
  try { return JSON.parse(sessionStorage.getItem(key) ?? "[]"); }
  catch { return null; }
}

export function writePlan(key: string, blocks: readonly unknown[]) {
  try {
    if (blocks.length) sessionStorage.setItem(key, JSON.stringify(blocks));
    else sessionStorage.removeItem(key);
    return true;
  } catch { return false; }
}
