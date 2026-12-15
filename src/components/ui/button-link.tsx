import Link from "next/link";
import type { ComponentProps } from "react";

type ButtonLinkProps = ComponentProps<typeof Link> & {
  tone?: "ink" | "light";
};

const tones = {
  ink: "bg-ink text-on-petrol hover:bg-petrol",
  light: "bg-on-petrol text-ink hover:bg-white",
} as const;

export function ButtonLink({
  tone = "ink",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`inline-flex min-h-12 items-center justify-center rounded-control px-5 text-base font-semibold transition-[background-color,transform] duration-150 ease-out active:scale-[0.97] ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
