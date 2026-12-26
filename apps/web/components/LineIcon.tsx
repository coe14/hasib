const paths = {
  sunrise: "M2 17H22M6 20H18M6 17a6 6 0 0 1 12 0M12 3V7M3 7L6 10M21 7L18 10M2 12L3 12.5M22 12L21 12.5",
  focus: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M6.5 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M12 11.5V12.5",
  enter: "M4 12H20M14 6L20 12L14 18",
  preview: "M2 12Q12-3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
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
