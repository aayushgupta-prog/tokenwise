/** One set of button styles for links and buttons alike. */
const sizes = {
  compact: "min-h-11 px-4 text-[0.9375rem]",
  regular: "min-h-13 px-6 text-base",
} as const;

const tones = {
  primary:
    "bg-mint text-on-mint shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_10px_30px_-12px_rgb(53_214_168/0.55)] hover:bg-mint-bright",
  quiet:
    "border border-line-strong bg-raised/80 text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] hover:border-faint hover:bg-raised",
  ghost: "text-muted hover:text-ink",
} as const;

export type ButtonSize = keyof typeof sizes;
export type ButtonTone = keyof typeof tones;

export function buttonClass(
  tone: ButtonTone = "primary",
  size: ButtonSize = "regular",
): string {
  return `inline-flex cursor-pointer items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${tones[tone]} ${sizes[size]}`;
}
