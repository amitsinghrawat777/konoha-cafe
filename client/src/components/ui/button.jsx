import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:     "bg-gradient-to-br from-[#1c6d25] to-[#096119] text-white shadow-sm hover:opacity-90",
        destructive: "bg-[#fd795a] text-[#6e1400] shadow-sm hover:bg-[#fd795a]/90",
        outline:     "border border-[#dde4e1] bg-white shadow-sm hover:bg-[#f1f4f2] text-[#2d3432]",
        secondary:   "bg-[#dde4e1] text-[#2d3432] shadow-sm hover:bg-[#d4dcd9]",
        ghost:       "hover:bg-[#f1f4f2] text-[#4d626c] hover:text-[#2d3432]",
        link:        "text-[#1c6d25] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm:      "h-8 rounded-full px-4 text-xs",
        lg:      "h-12 rounded-full px-8 text-base",
        icon:    "h-10 w-10 rounded-full",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return (
    <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  )
})
Button.displayName = "Button"

export { Button, buttonVariants }
