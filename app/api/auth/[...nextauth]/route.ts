import NextAuth, { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { dbConnect } from '@/lib/db/connection';
import { User } from '@/lib/db/models/User';

interface ExtendedUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: string;
  username: string;
  restaurantId?: string;
  counterId?: string;
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || ''
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
        role: { label: 'Role', type: 'text' }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          throw new Error('Username and password are required.');
        }

        await dbConnect();

        const user = await User.findOne({
          username: credentials.username.trim().toLowerCase()
        });

        if (!user) {
          throw new Error('No user found with this username.');
        }

        // Verify password strictly against user's bcrypt hash
        if (!user.passwordHash) {
          throw new Error('Invalid credentials.');
        }

        const isValid = await bcrypt.compare(credentials.password, user.passwordHash);

        if (!isValid) {
          throw new Error('Invalid credentials.');
        }

        if (credentials.role && user.role !== credentials.role) {
          throw new Error(`Role mismatch. User is registered as ${user.role}.`);
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email || `${user.username}@plateful.app`,
          image: user.avatar,
          role: user.role,
          username: user.username,
          restaurantId: user.restaurantId,
          counterId: user.counterId
        };
      }
    })
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60 // 30 days
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        try {
          await dbConnect();
          const email = user.email?.toLowerCase();
          if (!email) return false;

          let existingUser = await User.findOne({ email });
          if (!existingUser) {
            const baseUsername = email.split('@')[0].replace(/[^a-z0-9]/gi, '');
            const username = `${baseUsername}_${Math.floor(1000 + Math.random() * 9000)}`;

            existingUser = await User.create({
              id: `u_g_${Date.now()}`,
              name: user.name || 'Google User',
              email: email,
              username: username,
              role: 'customer',
              avatar: user.image || user.name?.slice(0, 2).toUpperCase() || 'GU',
              createdAt: new Date().toISOString()
            });
          }

          const extUser = user as unknown as ExtendedUser;
          extUser.id = existingUser.id;
          extUser.role = existingUser.role;
          extUser.username = existingUser.username;
          extUser.restaurantId = existingUser.restaurantId;
          extUser.counterId = existingUser.counterId;
          return true;
        } catch (error) {
          console.error('Google sign-in database error:', error);
          return true; // allow sign in fallback
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        const extUser = user as unknown as Partial<ExtendedUser>;
        token.id = user.id;
        token.role = extUser.role || 'customer';
        token.username = extUser.username || token.email?.split('@')[0];
        token.restaurantId = extUser.restaurantId;
        token.counterId = extUser.counterId;
      }
      if (trigger === 'update' && session) {
        token = { ...token, ...session };
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        const sessUser = session.user as unknown as ExtendedUser;
        sessUser.id = String(token.id || '');
        sessUser.role = String(token.role || 'customer');
        sessUser.username = String(token.username || '');
        sessUser.restaurantId = token.restaurantId as string | undefined;
        sessUser.counterId = token.counterId as string | undefined;
      }
      return session;
    }
  },
  pages: {
    signIn: '/login',
    error: '/login'
  },
  secret: process.env.NEXTAUTH_SECRET || (process.env.NODE_ENV === 'production' ? (() => { throw new Error('NEXTAUTH_SECRET must be configured in production'); })() : 'd3c1a967f62d854ea0134bc57b290dfc')
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
