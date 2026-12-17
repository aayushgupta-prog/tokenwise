import type { ComponentProps } from "react";
import { buttonClass, type ButtonSize, type ButtonTone } from "./button-styles";

type ButtonProps = ComponentProps<"button"> & {
  size?: ButtonSize;
  tone?: ButtonTone;
};

export function Button({
  size = "compact",
  tone = "quiet",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonClass(tone, size)} ${className}`}
      {...props}
    />
  );
}
