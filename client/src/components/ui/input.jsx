import * as React from "react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-[10px] border border-[#e5e7e0] bg-white px-3 py-2 text-sm text-gray-900",
        "placeholder:text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
        "focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20",
        "disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Input.displayName = "Input"

export { Input }
