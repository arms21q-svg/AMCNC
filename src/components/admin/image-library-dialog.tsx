"use client";

import { MediaLibrary } from "@/components/admin/media-library";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface ImageLibraryDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}

export function ImageLibraryDialog({ open, onClose, onSelect }: ImageLibraryDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-stretch justify-center overflow-y-auto bg-black/70 p-0 sm:items-start sm:p-4">
      <div className="relative min-h-full w-full max-w-5xl border-border bg-background p-3 shadow-2xl sm:min-h-0 sm:rounded-xl sm:border sm:p-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-2 end-2 z-10 sm:top-3 sm:end-3"
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </Button>
        <MediaLibrary
          selectMode
          onSelect={(url) => {
            onSelect(url);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
