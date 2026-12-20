import type { ReactNode } from "react";
import { PiWarningCircle } from "react-icons/pi";

import { initials } from "@/lib/chat";
import type { Member } from "@/lib/types";

export function cx(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function Avatar({
  member,
  size = "size-8",
  presence = true,
}: {
  member?: Member;
  size?: string;
  presence?: boolean;
}) {
  const color = member?.color ?? "#64748b";
  return (
    <div className={cx("relative shrink-0", size)}>
      <div
        className="grid size-full place-items-center rounded-lg text-xs font-semibold text-white"
        style={{ backgroundColor: color }}
        title={member?.name ?? "Unknown member"}
      >
        {member ? initials(member.name) : "—"}
      </div>
      {presence && member ? (
        <span
          className={cx(
            "border-base-100 absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2",
            member.presence === "online" && "bg-success",
            member.presence === "away" && "bg-warning",
            member.presence === "offline" && "bg-base-content/25",
          )}
        />
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="grid flex-1 place-items-center p-8 text-center">
      <div className="max-w-sm">
        <PiWarningCircle className="text-base-content/30 mx-auto mb-3 size-9" />
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-base-content/60 mt-1 text-sm">{body}</p>
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </div>
  );
}

export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        className="fixed inset-0 cursor-default"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        className={cx(
          "card bg-base-100 relative mx-auto mt-12 shadow-2xl",
          wide ? "max-w-4xl" : "max-w-xl",
        )}
      >
        <div className="card-body">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">{title}</h2>
            <button
              className="btn btn-sm btn-circle btn-ghost"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
