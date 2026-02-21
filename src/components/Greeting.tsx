"use client";

export function Greeting() {
  const hour = new Date().getHours();
  const message =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <p className="text-2xl md:text-3xl font-bold text-[var(--buddy-ink)] tracking-tight leading-tight">
      {message}.<br />
      <span className="text-stone-500 font-semibold">What can I help with?</span>
    </p>
  );
}
