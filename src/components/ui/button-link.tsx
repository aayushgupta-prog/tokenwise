import Link from "next/link";
import type { ComponentProps } from "react";

const sizes = {
  compact: "min-h-11 px-4 text-[0.9375rem]",
  regular: "min-h-13 px-6 text-base",
} as const;

const tones = {
  primary: "bg-mint text-on-mint hover:bg-mint-bright",
  quiet: "border border-line-strong bg-raised text-ink hover:border-faint",
} as const;

type ButtonLinkProps = ComponentProps<typeof Link> & {
  size?: keyof typeof sizes;
  tone?: keyof typeof tones;
};

export function ButtonLink({
  size = "regular",
  tone = "primary",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`inline-flex items-center justify-center rounded-control font-semibold whitespace-nowrap transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.97] ${tones[tone]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
