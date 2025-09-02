import { getServerSession } from 'next-auth';
import type { NextAuthOptions } from 'next-auth';
import Google from 'next-auth/providers/google';

const googleClientId =
  process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_ID || process.env.AUTH_GOOGLE_ID || '';
const googleClientSecret =
  process.env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_SECRET || process.env.AUTH_GOOGLE_SECRET || '';

if (!googleClientId || !googleClientSecret) {
  // No throw here to allow non-auth pages, route will throw if used without creds
}

export const authOptions: NextAuthOptions = {
  providers: [
    Google({ clientId: googleClientId, clientSecret: googleClientSecret })
  ],
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
  pages: { signIn: '/login' },
};

export async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || (!session.user.email && !(session.user as any).id)) {
    throw new Error('Unauthenticated');
  }
  return session;
}


