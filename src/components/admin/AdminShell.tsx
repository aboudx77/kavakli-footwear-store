'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Truck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { LanguageToggle } from '@/components/storefront/LanguageToggle';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';

interface AdminShellProps {
  readonly adminEmail: string;
  readonly children: React.ReactNode;
}

export function AdminShell({ adminEmail, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict } = useI18n();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useOverlayDialog(isMobileMenuOpen, () => setIsMobileMenuOpen(false));

  const navItems = [
    { href: '/admin', label: dict.admin.dashboard, Icon: LayoutDashboard },
    { href: '/admin/urunler', label: dict.admin.products, Icon: Package },
    { href: '/admin/siparisler', label: dict.admin.orders, Icon: Truck },
  ];

  const handleSignOut = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  };

  const navLinksContent = (onItemClick?: () => void) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="pb-6 border-b border-[var(--border-hairline)]">
          <Link
            href="/admin"
            onClick={onItemClick}
            className="font-display text-2xl font-medium tracking-[0.12em] text-ink block"
          >
            {dict.brand.name}
          </Link>
          <p className="mt-1 text-xs uppercase tracking-[0.08em] text-cognac font-medium">
            {dict.admin.title}
          </p>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label={dict.admin.title}>
          {navItems.map(({ href, label, Icon }) => {
            const active =
              href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onItemClick}
                className={`min-h-[44px] px-4 rounded-full flex items-center gap-3 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[#181816] text-[#FAF9F6]'
                    : 'text-secondary hover:bg-sand hover:text-ink'
                }`}
              >
                <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-6 border-t border-[var(--border-hairline)] space-y-3">
        <p className="text-xs text-muted truncate px-1">{adminEmail}</p>

        <div className="flex items-center justify-between px-1">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{dict.admin.backToStore}</span>
          </Link>
          <LanguageToggle compact />
        </div>

        <button
          type="button"
          disabled={isLoggingOut}
          onClick={handleSignOut}
          className="min-h-[44px] w-full px-4 inline-flex items-center gap-2.5 border border-[#E6E2DA] bg-canvas rounded-full text-xs font-medium text-ink hover:border-ink hover:bg-sand transition-colors cursor-pointer"
        >
          <LogOut size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>{dict.admin.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Left Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col bg-sand/70 border-r border-[var(--border-hairline)] p-6 sticky top-0 h-screen">
        {navLinksContent()}
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-16 px-4 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[var(--border-hairline)] flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          aria-label={dict.nav.openMenu}
          className="min-h-[44px] min-w-[44px] -ml-2 inline-flex items-center justify-center text-ink cursor-pointer"
        >
          <Menu size={20} strokeWidth={1.5} />
        </button>
        <span className="font-display text-xl font-medium text-ink">
          {dict.admin.title}
        </span>
        <LanguageToggle compact />
      </header>

      {/* Mobile Nav Drawer */}
      <div
        inert={!isMobileMenuOpen}
        aria-hidden={!isMobileMenuOpen}
        role="dialog"
        aria-modal="true"
        aria-label={dict.admin.title}
        className={`lg:hidden fixed inset-0 z-[var(--z-drawer)] transition-opacity duration-200 ${
          isMobileMenuOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="absolute inset-0 bg-[#1A1918]/35 backdrop-blur-[2px]"
        />
        <div
          className={`relative h-full w-[min(85vw,320px)] bg-canvas border-r border-[var(--border-hairline)] p-6 transition-transform duration-280 ease-[var(--ease-enter)] ${
            isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label={dict.cart.close}
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-ink cursor-pointer"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
          {navLinksContent(() => setIsMobileMenuOpen(false))}
        </div>
      </div>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 px-5 md:px-10 py-8 md:py-10">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
