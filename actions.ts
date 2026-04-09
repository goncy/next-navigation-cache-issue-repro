"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

const ADMIN_COOKIE = "admin";

export const createAdminAction = async () => {
  (await cookies()).set(ADMIN_COOKIE, "goncy");
  revalidatePath("/protected");
  redirect("/protected");
};

export const deleteAdminAction = async () => {
  (await cookies()).delete(ADMIN_COOKIE);
  revalidatePath("/protected");
};

export const getAdmin = async () => {
  return (await cookies()).get(ADMIN_COOKIE)?.value ?? "";
};
