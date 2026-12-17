import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonClass, type ButtonSize, type ButtonTone } from "./button-styles";

type ButtonLinkProps = ComponentProps<typeof Link> & {
  size?: ButtonSize;
  tone?: ButtonTone;
};

export function ButtonLink({
  size = "regular",
  tone = "primary",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={`${buttonClass(tone, size)} ${className}`} {...props} />
  );
}
