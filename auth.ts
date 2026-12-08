import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { createHash } from "node:crypto";
import { GOOGLE_CLIENT_ID } from "@/lib/config";

const clientSecret = process.env.AUTH_GOOGLE_SECRET || "";

/**
 * Chave que assina a sessão. Se AUTH_SECRET não for definida, é derivada das chaves
 * secretas já existentes (nunca fica no código). Trocar qualquer chave encerra as sessões abertas.
 */
const secret =
  process.env.AUTH_SECRET ||
  createHash("sha256")
    .update("portal-vara-ob|" + clientSecret + "|" + (process.env.GOOGLE_SA_PRIVATE_KEY || ""))
    .digest("base64");

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google({ clientId: GOOGLE_CLIENT_ID, clientSecret, authorization: { params: { prompt: "select_account" } } })],
  secret,
  pages: { signIn: "/entrar", error: "/entrar" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  trustHost: true,
  callbacks: {
    /**
     * Qualquer conta Google verificada pode entrar (advogados usam a página /oab).
     * As páginas da equipe conferem a lista de Acessos a cada abertura (requireUser).
     */
    async signIn({ profile }) {
      return Boolean(profile?.email) && profile?.email_verified !== false;
    },
  },
});
