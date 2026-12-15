import { Link } from "react-router-dom"

import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ROUTES } from "@/config/routes"
import { usePortfolioCategories } from "@/features/portfolio/category-hooks"
import { cn } from "@/lib/utils"

/** Radix Select can't use "" as an item value. */
const NONE = "none"

interface CategorySelectProps {
  id?: string
  value: number | null
  onChange: (value: number | null) => void
  disabled?: boolean
  className?: string
  "aria-label"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
}

/** Pick a portfolio category, or none (uncategorised). */
export function CategorySelect({ id, value, onChange, disabled, className, ...aria }: CategorySelectProps) {
  const { data: categories, isPending, isError } = usePortfolioCategories()
  // Keep a selected category visible while the list loads or if it was just deleted.
  const known = value === null || categories?.some((c) => c.id === value)

  return (
    <Select
      value={value === null ? NONE : String(value)}
      onValueChange={(next) => onChange(next === NONE ? null : Number(next))}
      disabled={disabled || isPending}
    >
      <SelectTrigger id={id} className={cn("w-full", className)} {...aria}>
        <SelectValue placeholder={isPending ? "Loading categories…" : "No category"} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>No category</SelectItem>
        {categories?.length ? <SelectSeparator /> : null}
        {categories?.map((category) => (
          <SelectItem key={category.id} value={String(category.id)}>
            {category.name}
          </SelectItem>
        ))}
        {!known && value !== null ? <SelectItem value={String(value)}>Unknown category</SelectItem> : null}
        {isError ? <p className="px-2 py-1.5 text-caption text-destructive-text">Couldn't load categories.</p> : null}
        {categories && categories.length === 0 ? (
          <p className="px-2 py-1.5 text-caption text-muted-foreground">
            No categories yet.{" "}
            <Link to={ROUTES.portfolioCategories} className="font-medium text-foreground underline underline-offset-2">
              Create one
            </Link>
          </p>
        ) : null}
      </SelectContent>
    </Select>
  )
}
