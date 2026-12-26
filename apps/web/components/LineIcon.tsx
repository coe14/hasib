const paths = {
  arch: "M4 21V10Q4 5 12 2Q20 5 20 10V21ZM8 21V12Q8 9 12 7Q16 9 16 12V21M12 14V16",
  globe: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 2C6 7 6 17 12 22C18 17 18 7 12 2M2 12H22"
};

// Decorative only. The adjacent text or control supplies the accessible name.
export function LineIcon({ name, size }: { name: keyof typeof paths; size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    aria-hidden="true" focusable="false" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} vectorEffect="non-scaling-stroke" />
  </svg>;
}
