import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LoaderCircle } from "lucide-react";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  cancelLabel?: string;
  confirmLabel: string;
  isConfirming: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export default function ConfirmationDialog({
  open,
  title,
  description,
  cancelLabel = "Cancel",
  confirmLabel,
  isConfirming,
  error,
  onOpenChange,
  onConfirm,
}: ConfirmationDialogProps) {
  return (
    <Dialog disablePointerDismissal onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="w-[calc(100%-2rem)] max-w-xl gap-5 sm:max-w-xl"
        showCloseButton={!isConfirming}
      >
        <DialogHeader className="gap-3">
          <DialogTitle className="text-base font-semibold tracking-tight">
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose
            render={
              <Button disabled={isConfirming} type="button" variant="outline" />
            }
          >
            {cancelLabel}
          </DialogClose>
          <Button
            aria-busy={isConfirming}
            disabled={isConfirming}
            onClick={onConfirm}
            type="button"
          >
            {isConfirming && (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
            )}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
