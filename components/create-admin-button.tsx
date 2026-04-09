"use client";

import { createAdminAction } from "@/actions";
import { useTransition } from "react";

export const CreateAdminButton = () => {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      onClick={() => {
        startTransition(async () => {
          await createAdminAction();
        });
      }}
      disabled={isPending}
    >
      Register Admin
    </button>
  );
};
