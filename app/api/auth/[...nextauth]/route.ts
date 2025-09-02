import NextAuth, { type NextAuthOptions, type Session } from "next-auth";
import Google from "next-auth/providers/google";
import type { JWT } from "next-auth/jwt";
import { sql } from '@/lib/pg';

const googleClientId =
  process.env.GOOGLE_CLIENT_ID ??
  process.env.GOOGLE_ID ??
  process.env.AUTH_GOOGLE_ID;
const googleClientSecret =
  process.env.GOOGLE_CLIENT_SECRET ??
  process.env.GOOGLE_SECRET ??
  process.env.AUTH_GOOGLE_SECRET;

if (!googleClientId || !googleClientSecret) {
  // Provide a clearer error during development instead of a generic client_id error
  throw new Error(
    "Missing Google OAuth env vars: set GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET or GOOGLE_ID/GOOGLE_SECRET in .env.local"
  );
}

export const authOptions: NextAuthOptions = {
  providers: [
    Google({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET,
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ user }) {
      try {
        const email = user?.email || '';
        const name = user?.name || null;
        const image = (user as any)?.image || null;
        if (email) {
          await sql`insert into users (email, name, image) values (${email}, ${name}, ${image})
            on conflict (email) do update set name=excluded.name, image=excluded.image`;
        }
      } catch {}
      return true;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      try {
        const target = new URL(url);
        if (target.origin === baseUrl) return url;
      } catch {}
      return baseUrl;
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (token?.sub && session.user) {
        // Attach the user id at runtime while preserving types
        (session.user as {
          name?: string | null;
          email?: string | null;
          image?: string | null;
          id?: string;
        }).id = token.sub;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };


