"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { hasUnreadApplication, subscribeToAdoptions, type Adoption } from "@/lib/adoptions";
import { getDashboardRole } from "@/lib/pet-firestore";

type Role = Awaited<ReturnType<typeof getDashboardRole>>;
type State = {
  uid: string;
  role: Role | null;
  applications: Adoption[] | null;
  error: string;
};

type ApplicationInbox = Omit<State, "uid"> & { unread: number };
const empty: ApplicationInbox = { role: null, applications: null, error: "", unread: 0 };
const ApplicationInboxContext = createContext<ApplicationInbox>(empty);

export function ApplicationInboxProvider({ uid, children }: { uid: string | null; children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;

    getDashboardRole(uid).then((role) => {
      if (!active) return;
      setState({ uid, role, applications: null, error: "" });
      unsubscribe = subscribeToAdoptions(uid, role === "SHELTER_ADMIN",
        (applications) => { if (active) setState({ uid, role, applications, error: "" }); },
        () => { if (active) setState({ uid, role, applications: null, error: "Unable to load applications. Refresh and try again." }); },
      );
    }).catch(() => {
      if (active) setState({ uid, role: null, applications: null, error: "Unable to verify your account. Refresh and try again." });
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [uid]);

  const inbox = state?.uid === uid ? state : null;
  return (
    <ApplicationInboxContext.Provider value={inbox ? {
      role: inbox.role,
      applications: inbox.applications,
      error: inbox.error,
      unread: inbox.applications?.filter((item) => hasUnreadApplication(item, inbox.role === "SHELTER_ADMIN")).length ?? 0,
    } : empty}>
      {children}
    </ApplicationInboxContext.Provider>
  );
}

export function useApplicationInbox() {
  return useContext(ApplicationInboxContext);
}

