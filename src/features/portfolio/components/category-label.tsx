import { Tag } from "lucide-react"

import type { PortfolioCategoryRef } from "@/types"
import { cn } from "@/lib/utils"

/** A video's category, or a muted "Uncategorised". */
export function CategoryLabel({ category, className }: { category: PortfolioCategoryRef | null | undefined; className?: string }) {
  return (
    <span className={cn("inline-flex max-w-full min-w-0 items-center gap-1 text-caption", category ? "text-foreground/80" : "text-muted-foreground", className)}>
      <Tag className="size-3 shrink-0" aria-hidden />
      <span className="truncate" title={category?.name}>
        <span className="sr-only">Category: </span>
        {category ? category.name : "Uncategorised"}
      </span>
    </span>
  )
}
