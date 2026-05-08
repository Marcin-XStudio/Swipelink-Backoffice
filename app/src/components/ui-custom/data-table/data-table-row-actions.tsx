"use client";

import Link from "next/link";
import { MoreVertical } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type RowActionItem =
  | {
      key: string;
      label: string;
      icon?: ReactNode;
      href: string;
      disabled?: boolean;
    }
  | {
      key: string;
      label: string;
      icon?: ReactNode;
      onSelect: () => void;
      destructive?: boolean;
      confirm?: {
        title: string;
        description?: string;
        confirmLabel?: string;
      };
      disabled?: boolean;
    };

export interface DataTableRowActionsProps {
  /** ARIA label for the trigger button — should reference the row's identity. */
  ariaLabel: string;
  actions: RowActionItem[];
}

export function DataTableRowActions({
  ariaLabel,
  actions,
}: DataTableRowActionsProps) {
  const [pendingConfirm, setPendingConfirm] = useState<RowActionItem | null>(
    null,
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={ariaLabel}>
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map((action) => {
            if ("href" in action) {
              return (
                <DropdownMenuItem
                  key={action.key}
                  asChild
                  disabled={action.disabled}
                >
                  <Link href={action.href} prefetch>
                    {action.icon}
                    {action.label}
                  </Link>
                </DropdownMenuItem>
              );
            }

            const requiresConfirm = !!action.confirm;

            return (
              <DropdownMenuItem
                key={action.key}
                disabled={action.disabled}
                variant={action.destructive ? "destructive" : "default"}
                onSelect={
                  requiresConfirm
                    ? (event) => {
                      event.preventDefault();
                      setPendingConfirm(action);
                    }
                    : action.onSelect
                }
              >
                {action.icon}
                {action.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={!!pendingConfirm}
        onOpenChange={(open) => {
          if (!open) setPendingConfirm(null);
        }}
      >
        {pendingConfirm && "confirm" in pendingConfirm && pendingConfirm.confirm ? (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{pendingConfirm.confirm.title}</AlertDialogTitle>
              {pendingConfirm.confirm.description ? (
                <AlertDialogDescription>
                  {pendingConfirm.confirm.description}
                </AlertDialogDescription>
              ) : null}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (pendingConfirm && "onSelect" in pendingConfirm) {
                    pendingConfirm.onSelect();
                  }
                  setPendingConfirm(null);
                }}
              >
                {pendingConfirm.confirm.confirmLabel ?? "Confirmer"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        ) : null}
      </AlertDialog>
    </>
  );
}
