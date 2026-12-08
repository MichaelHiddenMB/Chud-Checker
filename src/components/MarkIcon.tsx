export type Mark = "ok" | "wait" | "fail";

const STYLE: Record<Mark, string> = {
  ok: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/40",
  wait: "bg-amber-500/10 text-amber-400 ring-amber-500/30",
  fail: "bg-rose-500/15 text-rose-400 ring-rose-500/40",
};

const TITLE: Record<Mark, string> = { ok: "Done", wait: "Not done yet", fail: "Missed" };

const PATH: Record<Mark, React.ReactNode> = {
  ok: <path d="M4 10.5l3.5 3.5L16 6" />,
  wait: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="M10 7v3.5l2 1.5" />
    </>
  ),
  fail: <path d="M6 6l8 8M14 6l-8 8" />,
};

export function MarkIcon({ mark, size = "md" }: { mark: Mark; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-5 w-5" : "h-7 w-7";
  const icon = size === "sm" ? "h-3 w-3" : "h-4 w-4";
  return (
    <span title={TITLE[mark]} className={`inline-flex shrink-0 items-center justify-center rounded-full ring-1 ${box} ${STYLE[mark]}`}>
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={icon}>
        {PATH[mark]}
      </svg>
    </span>
  );
}
