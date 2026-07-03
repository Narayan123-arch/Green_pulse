// import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
// import { supabase, Profile } from '../lib/supabase';
// import { Session, User } from '@supabase/supabase-js';

// interface AuthContextType {
//   session: Session | null;
//   user: User | null;
//   profile: Profile | null;
//   loading: boolean;
//   signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
//   signUp: (email: string, password: string, fullName: string, role: Profile['role']) => Promise<{ error: Error | null }>;
//   signOut: () => Promise<void>;
// }

// const AuthContext = createContext<AuthContextType | undefined>(undefined);

// export function AuthProvider({ children }: { children: ReactNode }) {
//   const [session, setSession] = useState<Session | null>(null);
//   const [user, setUser] = useState<User | null>(null);
//   const [profile, setProfile] = useState<Profile | null>(null);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     supabase.auth.getSession().then(({ data: { session } }) => {
//       setSession(session);
//       setUser(session?.user ?? null);
//       if (session?.user) {
//         fetchProfile(session.user.id);
//       } else {
//         setLoading(false);
//       }
//     });

//     const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
//       setSession(session);
//       setUser(session?.user ?? null);
//       if (session?.user) {
//         fetchProfile(session.user.id);
//       } else {
//         setProfile(null);
//         setLoading(false);
//       }
//     });

//     return () => subscription.unsubscribe();
//   }, []);

//   async function fetchProfile(userId: string) {
//     const { data, error } = await supabase
//       .from('profiles')
//       .select('*')
//       .eq('id', userId)
//       .maybeSingle();

//     if (!error && data) {
//       setProfile(data as Profile);
//     }
//     setLoading(false);
//   }

//   async function signIn(email: string, password: string) {
//     const { error } = await supabase.auth.signInWithPassword({ email, password });
//     return { error };
//   }

//   async function signUp(email: string, password: string, fullName: string, role: Profile['role']) {
//     const { data, error } = await supabase.auth.signUp({ email, password });

//     if (error) return { error };

//     if (data.user) {
//       const { error: profileError } = await supabase
//         .from('profiles')
//         .insert({
//           id: data.user.id,
//           full_name: fullName,
//           role: role,
//         });

//       if (profileError) {
//         return { error: profileError };
//       }
//     }

//     return { error: null };
//   }

//   async function signOut() {
//     await supabase.auth.signOut();
//   }

//   const value = {
//     session,
//     user,
//     profile,
//     loading,
//     signIn,
//     signUp,
//     signOut,
//   };

//   return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
// }

// export function useAuth() {
//   const context = useContext(AuthContext);
//   if (context === undefined) {
//     throw new Error('useAuth must be used within an AuthProvider');
//   }
//   return context;
// }
