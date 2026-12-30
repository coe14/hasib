const paths = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  planner: "M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 15h4",
  goals: "M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0",
  reflections: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  sadaqah: "M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h4",
  sunrise: "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 1.5V4M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8",
  focus: "M14 3a9.5 9.5 0 1 0 7 7M12 7a5 5 0 1 0 5 5M12 12l6-6V3l3-2v3h2l-2 2h-3",
  enter: "M3 12h16M12 4l8 8-8 8",
  preview: "M1.5 12C6 3 18 3 22.5 12C18 21 6 21 1.5 12ZM8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0",
  globe: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 2C6 7 6 17 12 22C18 17 18 7 12 2M2 12H22"
};

// Decorative only. The adjacent text or control supplies the accessible name.
export function LineIcon({ name, size }: { name: keyof typeof paths; size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    aria-hidden="true" focusable="false" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} vectorEffect="non-scaling-stroke" />
  </svg>;
}
