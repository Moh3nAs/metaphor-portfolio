import type { ComponentPropsWithRef } from "react";
import { cx } from "@/lib/cx";

export interface RetroButtonProps extends ComponentPropsWithRef<"button"> {
  compact?: boolean;
  tone?: "default" | "danger";
}

export function RetroButton({
  compact = false,
  tone = "default",
  className,
  type = "button",
  ...rest
}: RetroButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "retro-btn",
        compact && "retro-btn--compact",
        tone === "danger" && "retro-btn--danger",
        className,
      )}
      {...rest}
    />
  );
}

export function RetroInput({ className, ...rest }: ComponentPropsWithRef<"input">) {
  return <input className={cx("retro-input", className)} {...rest} />;
}

export function RetroTextarea({ className, ...rest }: ComponentPropsWithRef<"textarea">) {
  return <textarea className={cx("retro-textarea", className)} {...rest} />;
}

export function RetroSelect({ className, children, ...rest }: ComponentPropsWithRef<"select">) {
  return (
    <select className={cx("retro-select", className)} {...rest}>
      {children}
    </select>
  );
}
