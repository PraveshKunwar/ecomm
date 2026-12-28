"use client"

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/src/components/ui/toast"
import { CircleAlert, CircleCheck, Info } from "lucide-react"
import { useToast } from "@/src/components/ui/use-toast"

const ICONS = {
  default: <Info className="h-5 w-5 shrink-0 text-primary" />,
  info: <Info className="h-5 w-5 shrink-0 text-info" />,
  success: <CircleCheck className="h-5 w-5 shrink-0 text-success" />,
  destructive: <CircleAlert className="h-5 w-5 shrink-0 text-destructive" />,
}

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            {ICONS[props.variant ?? "default"]}
            <div className="grid flex-1 gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}


