"use client";

import { deleteAdminAction } from "@/actions";
import { useTransition } from "react";

export const DeleteAdminButton = () => {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      onClick={() => {
        startTransition(async () => {
          await deleteAdminAction();
        });
      }}
      disabled={isPending}
    >
      Delete Admin
    </button>
  );
};
