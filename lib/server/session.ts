import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, userFromToken, type User } from "./auth";

export async function currentUser(): Promise<User | null> {
  return userFromToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}

/** Páginas só do dono: vendedor recebe 404 (a rota nem "existe" para ele); o backend também checa. */
export async function requireOwnerPage(): Promise<User> {
  const u = await requireUser();
  if (u.role !== "owner") notFound();
  return u;
}
