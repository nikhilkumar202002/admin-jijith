import type { Blocker } from "react-router-dom"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"

/** Confirmation shown when the router blocks navigation away from a dirty form. */
export function UnsavedChangesDialog({ blocker }: { blocker: Blocker }) {
  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => !open && blocker.state === "blocked" && blocker.reset()}
      title="Discard unsaved changes?"
      description="You have changes that haven't been saved. If you leave this page, they'll be lost."
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      destructive
      onConfirm={() => blocker.state === "blocked" && blocker.proceed()}
    />
  )
}
