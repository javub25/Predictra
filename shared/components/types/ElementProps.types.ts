import type { ComponentProps, ElementType } from "react"
import type { useRender } from "@base-ui/react/use-render"

export type ElementProps<Element extends ElementType = "div"> = ComponentProps<Element>

export type ElementPropsWithRender<Element extends ElementType = "div"> = useRender.ComponentProps<Element>

export type HorizontalAlignProps = {
  align?: "start" | "end"
}

export type VerticalSideProps = {
  side?: "top" | "bottom"
}
