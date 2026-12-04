export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const dims = size === "lg" ? "h-16 w-16 text-xl" : "h-10 w-10 text-sm";
  return (
    <span className={`flex flex-none items-center justify-center rounded-full bg-zinc-800 font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900 ${dims}`}>
      {initials || "?"}
    </span>
  );
}
