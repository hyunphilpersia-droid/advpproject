"use client";

import { browserLocalPersistence, onAuthStateChanged, setPersistence, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ApplicationInboxProvider } from "@/components/adoptions/application-inbox-provider";
import { InboxProvider } from "@/components/chat/inbox-provider";
import { auth } from "@/lib/firebase";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
};

const AuthContext = createContext<AuthContextValue>({ user: null, loading: true });

export function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPersistence(auth, browserLocalPersistence).catch(() => undefined);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      <InboxProvider uid={user?.uid ?? null}>
        <ApplicationInboxProvider uid={user?.uid ?? null}>{children}</ApplicationInboxProvider>
      </InboxProvider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
