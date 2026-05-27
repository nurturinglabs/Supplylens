"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Header() {
  const pathname = usePathname();
  const isActive = (path: string) => pathname === path;

  return (
    <header>
      <div className="h-1 bg-rockwell-600" />
      <div className="border-b border-supply-950/10 bg-supply-950 text-white shadow-panel">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="group flex items-center gap-3">
            <LogoMark />
            <div className="flex flex-col">
              <h1 className="text-[15px] font-semibold leading-tight tracking-tight text-white">
                SupplyLens
              </h1>
              <p className="text-[11px] leading-tight text-supply-100/75">
                Supplier intelligence · Rockwell ISC AI COE
              </p>
            </div>
          </Link>
          <nav className="flex items-center gap-1">
            <NavLink href="/" active={isActive("/")}>
              Chat
            </NavLink>
            <NavLink href="/documents" active={isActive("/documents")}>
              Documents
            </NavLink>
          </nav>
        </div>
      </div>
    </header>
  );
}

function LogoMark() {
  return (
    <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-white/15">
      <span className="text-base font-bold tracking-tight text-supply-950">SL</span>
      <span className="absolute bottom-0 left-0 h-1 w-full bg-rockwell-600" />
    </div>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`rounded-md px-3 py-1.5 text-[13px] transition-colors ${
        active
          ? "bg-white/10 font-semibold text-white ring-1 ring-white/15"
          : "font-medium text-supply-100/75 hover:bg-white/10 hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}
