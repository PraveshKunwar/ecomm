"use client";

import { motion } from "framer-motion";
import { AlertCircle, X, AlertTriangle, Info } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { Button } from "@/src/components/ui/button";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/src/components/ui/alert";

type ErrorSeverity = "error" | "warning" | "info";

interface ErrorMessageProps {
  message: string;
  severity?: ErrorSeverity;
  onRetry?: () => void;
  onDismiss?: () => void;
  dismissible?: boolean;
}

const severityConfig = {
  error: {
    icon: AlertCircle,
    variant: "destructive" as const,
  },
  warning: {
    icon: AlertTriangle,
    variant: "default" as const,
  },
  info: {
    icon: Info,
    variant: "default" as const,
  },
};

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  severity = "error",
  onRetry,
  onDismiss,
  dismissible = false,
}) => {
  const config = severityConfig[severity];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      <Alert variant={config.variant}>
        <Icon className="h-4 w-4" />
        <AlertTitle className="sr-only">
          {severity.charAt(0).toUpperCase() + severity.slice(1)}
        </AlertTitle>
        <AlertDescription className="flex items-center justify-between">
          <span>{message}</span>
          <div className="flex items-center gap-2">
            {onRetry && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onRetry}
                className="h-auto p-0 text-xs underline"
              >
                Try again
              </Button>
            )}
            {(dismissible || onDismiss) && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={onDismiss}
                aria-label="Dismiss"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </AlertDescription>
      </Alert>
    </motion.div>
  );
};

export default ErrorMessage;
