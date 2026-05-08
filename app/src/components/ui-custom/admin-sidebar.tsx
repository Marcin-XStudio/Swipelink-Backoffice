import Link from "next/link";
import { AdminSidebarItem } from "./admin-sidebar-item";

const NAV_ITEMS = [
  { href: "/admin/personal-space", label: "Mon espace" },
  { href: "/admin/suivi-des-offres", label: "Suivi des offres" },
  {
    href: "/admin/suivi-des-personnes-contactees",
    label: "Suivi des personnes contactées",
  },
  { href: "/admin/validation-de-candidat", label: "Validation de candidat" },
  { href: "/admin/missing-informations", label: "Informations manquantes" },
  { href: "/admin/duplicates", label: "Doublons" },
] as const;

export function AdminSidebar({ email }: { email: string }) {
  return (
    <aside className="bg-card border-border flex w-64 shrink-0 flex-col border-r">
      <div className="border-border border-b px-4 py-4">
        <Link href="/admin" className="typo-h3 block">
          Swipelink
        </Link>
        <p className="text-muted-foreground typo-caption mt-1 truncate">
          {email}
        </p>
      </div>
      <nav className="flex flex-col gap-1 p-2">
        {NAV_ITEMS.map((item) => (
          <AdminSidebarItem key={item.href} href={item.href} label={item.label} />
        ))}
      </nav>
      <div className="mt-auto border-border border-t p-2">
        <form action="/auth/logout" method="post">
          <button
            type="submit"
            className="text-muted-foreground hover:bg-muted hover:text-foreground w-full rounded-md px-3 py-2 text-left text-sm transition-colors"
          >
            Se déconnecter
          </button>
        </form>
      </div>
    </aside>
  );
}
