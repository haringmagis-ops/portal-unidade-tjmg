"use server";

export async function sair() {
  const { signOut } = await import("@/auth");
  await signOut({ redirectTo: "/entrar" });
}

export async function entrar() {
  const { signIn } = await import("@/auth");
  await signIn("google", { redirectTo: "/" });
}

export async function entrarOAB() {
  const { signIn } = await import("@/auth");
  await signIn("google", { redirectTo: "/oab" });
}

export async function sairOAB() {
  const { signOut } = await import("@/auth");
  await signOut({ redirectTo: "/oab" });
}
