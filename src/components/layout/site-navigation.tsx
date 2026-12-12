"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApplicationInbox } from "@/components/adoptions/application-inbox-provider";
import { useAuth } from "@/components/auth/providers";
import { useInbox } from "@/components/chat/inbox-provider";

export function SiteNavigation() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { unread: unreadMessages } = useInbox();
  const { role, unread: unreadApplications } = useApplicationInbox();
  const shelter = role === "SHELTER_ADMIN";

  const links = user ? [
    { label: "Dashboard", href: "/dashboard" },
    ...(shelter ? [{ label: "Pet Listings", href: "/dashboard#listings" }] : []),
    { label: "Find a Pet", href: "/pets" },
    { label: "Messages", href: "/messages", count: unreadMessages, notification: "unread chats" },
    { label: "Applications", href: "/adoptions", count: unreadApplications, notification: "unread application updates" },
    ...(!shelter ? [{ label: "Vet Visits", href: "/vet-visits" }] : []),
    { label: shelter ? "Shelter Profile" : "Profile", href: "/dashboard#profile" },
  ] : [
    { label: "Home", href: "/" },
    { label: "Find a Pet", href: "/pets" },
    { label: "Log in", href: "/login" },
  ];

  return (
    <nav className="border-t border-[#e6e7df] py-2" aria-label="Main navigation">
      <ul className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
        {links.map(({ label, href, count = 0, notification }) => {
          const current = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          return (
            <li key={href}>
              <Link href={href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-bold transition hover:bg-[#edf3ef] hover:text-[#1e6b55] sm:min-h-10 sm:px-4 sm:text-sm ${current ? "bg-[#e5efe9] text-[#1e6b55]" : "text-[#4f625a]"}`}
              >
                {label}
                {notification && <span role="status" className="inline-flex">
                  {count > 0 && <>
                    <span aria-hidden="true" className="rounded-full bg-[#1e6b55] px-1.5 py-0.5 text-[0.65rem] leading-none text-white">
                      {count > 9 ? "9+" : count}
                    </span>
                    <span className="sr-only">{count} {notification}</span>
                  </>}
                </span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

