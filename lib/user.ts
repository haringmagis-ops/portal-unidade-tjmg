import "server-only";
import { redirect } from "next/navigation";
import { authConfigured, demoMode } from "./config";
import { isAllowed } from "./acessos";

export type User = { name: string; firstName: string; email: string; initials: string; demo?: boolean };

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(w));
  return ((p[0]?.[0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase() || "?";
}

/** Usuário logado e autorizado; senão manda para /entrar. */
export async function requireUser(): Promise<User> {
  if (demoMode) {
    return { name: "Modo demonstração", firstName: "", email: "demo@local", initials: "TC", demo: true };
  }
  if (!authConfigured) redirect("/entrar?erro=config");
  const { auth } = await import("@/auth");
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect("/entrar");
  if (!(await isAllowed(email))) redirect("/entrar?error=AccessDenied");
  const name = session.user?.name || email;
  const first = name.includes("@") ? "" : name.trim().split(/\s+/)[0];
  return { name, firstName: first, email, initials: initials(name) };
}
