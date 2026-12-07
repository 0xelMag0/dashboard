import * as React from "react"
import { cn } from "@/lib/utils"

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn("flex flex-col gap-6 overflow-hidden rounded-xl border bg-card py-6 text-sm text-card-foreground", className)}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("grid gap-1 px-6", className)} {...props} />
}

// Real heading so screen readers can navigate by it; pass as="h1" for the page title.
function CardTitle({ as: Heading = "h2", className, ...props }: React.ComponentProps<"h2"> & { as?: "h1" | "h2" }) {
  return <Heading data-slot="card-title" className={cn("text-xl leading-snug font-semibold", className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-6", className)} {...props} />
}

export { Card, CardHeader, CardTitle, CardContent }
