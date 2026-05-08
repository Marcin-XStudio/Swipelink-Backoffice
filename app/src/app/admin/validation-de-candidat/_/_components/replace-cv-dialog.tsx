"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MAX_BYTES = 20 * 1024 * 1024;

export interface ReplaceCvDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bucketPath: string;
  candidateLabel: string;
  currentCvUrl: string | null;
}

export function ReplaceCvDialog({
  open,
  onOpenChange,
  bucketPath,
  candidateLabel,
  currentCvUrl,
}: ReplaceCvDialogProps) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  function reset() {
    setFile(null);
    setError(null);
  }

  async function handleSubmit() {
    if (!file) return;
    setError(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("bucketPath", bucketPath);
      formData.append("cv", file);

      const response = await fetch("/api/admin/replace-cv", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(body.error ?? "Échec de l'upload.");
        setIsUploading(false);

        return;
      }

      toast.success(
        "CV mis à jour. La propagation peut prendre jusqu'à 60 secondes.",
      );
      reset();
      onOpenChange(false);
      startTransition(() => router.refresh());
    } catch (err) {
      setError(
        err instanceof Error
          ? `Échec de l'upload : ${err.message}`
          : "Échec de l'upload.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remplacer le CV</DialogTitle>
          <DialogDescription>
            {candidateLabel}
            {currentCvUrl ? (
              <>
                <br />
                <a
                  href={currentCvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  CV actuel
                </a>
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="cv-file">Nouveau fichier (PDF, max 20 Mo)</Label>
          <Input
            id="cv-file"
            type="file"
            accept="application/pdf"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null;
              if (next && next.size > MAX_BYTES) {
                setError("Fichier trop volumineux (max 20 Mo).");
                setFile(null);

                return;
              }
              setError(null);
              setFile(next);
            }}
          />
          {error ? (
            <p className="text-destructive text-sm">{error}</p>
          ) : null}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isUploading || isPending}
          >
            Annuler
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!file || isUploading || isPending}
          >
            {isUploading ? "Upload..." : "Mettre à jour"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
