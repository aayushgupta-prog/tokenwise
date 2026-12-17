/** One set of button styles for links and buttons alike. */
const sizes = {
  compact: "min-h-11 px-5 text-[0.9375rem]",
  regular: "min-h-12 px-6 text-base",
} as const;

const tones = {
  primary:
    "bg-accent text-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] hover:bg-accent-hover",
  quiet:
    "border border-line-strong text-ink hover:border-faint hover:bg-white/[0.04]",
  ghost: "text-muted hover:text-ink",
} as const;

export type ButtonSize = keyof typeof sizes;
export type ButtonTone = keyof typeof tones;

export function buttonClass(
  tone: ButtonTone = "primary",
  size: ButtonSize = "regular",
): string {
  return `inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${tones[tone]} ${sizes[size]}`;
}
