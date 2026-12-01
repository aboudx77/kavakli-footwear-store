'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, KeyRound, Lock } from 'lucide-react';
import { useState } from 'react';
import { LanguageToggle } from '@/components/storefront/LanguageToggle';
import { useI18n } from '@/lib/i18n/context';

export function AdminLoginForm({
  isLocalDemo,
}: {
  readonly isLocalDemo: boolean;
}) {
  const router = useRouter();
  const { dict } = useI18n();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isDemoQuickFill, setIsDemoQuickFill] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const submitCredentials = async (payload: {
    email: string;
    password: string;
    demoQuickLogin?: boolean;
  }) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        setErrorMsg(dict.admin.invalidCredentials);
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch {
      setErrorMsg(dict.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitCredentials({
      email,
      password,
      demoQuickLogin: isDemoQuickFill,
    });
  };

  const handleDemoQuickFill = () => {
    if (!isLocalDemo || isSubmitting) return;
    setEmail('demo-admin@kavakli.tr');
    setPassword('••••••••••••');
    setIsDemoQuickFill(true);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-between px-5 py-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="min-h-[44px] inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>{dict.admin.backToStore}</span>
        </Link>
        <LanguageToggle compact />
      </div>

      <div className="max-w-md w-full mx-auto my-10">
        <div className="p-7 md:p-9 bg-sand border border-[#E6E2DA] rounded-3xl space-y-6">
          <div className="space-y-1.5 border-b border-[var(--border-hairline)] pb-5">
            <p className="text-xs uppercase tracking-[0.16em] text-cognac font-medium">
              {dict.brand.name}
            </p>
            <h1 className="font-display text-3xl font-medium text-ink">
              {dict.admin.loginTitle}
            </h1>
            <p className="text-sm text-secondary">{dict.admin.loginSubtitle}</p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 bg-canvas border border-[#B91C1C]/35 rounded-2xl text-xs text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {dict.admin.emailLabel}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setIsDemoQuickFill(false);
                }}
                className="w-full min-h-[46px] px-4 bg-canvas border border-[#E6E2DA] rounded-xl text-base md:text-sm text-ink focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {dict.admin.passwordLabel}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setIsDemoQuickFill(false);
                }}
                className="w-full min-h-[46px] px-4 bg-canvas border border-[#E6E2DA] rounded-xl text-base md:text-sm text-ink focus:outline-none focus:border-ink"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full inline-flex items-center justify-center gap-2 bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] font-medium rounded-full hover:bg-[#9A5B2C] disabled:opacity-55 transition-colors cursor-pointer"
            >
              <Lock size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>
                {isSubmitting ? dict.admin.signingIn : dict.admin.signInCta}
              </span>
            </button>
          </form>

          {isLocalDemo && (
            <div className="pt-5 border-t border-[var(--border-hairline)] space-y-3">
              <p className="text-xs font-medium text-ink">
                {dict.admin.demoQuickFillTitle}
              </p>
              <p className="text-xs text-secondary leading-relaxed">
                {dict.admin.demoQuickFillDesc}
              </p>
              <button
                type="button"
                onClick={handleDemoQuickFill}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 border border-cognac text-cognac text-xs uppercase tracking-[0.1em] font-medium rounded-full hover:bg-cognac hover:text-[#FAF9F6] transition-colors cursor-pointer"
              >
                <KeyRound size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{dict.admin.demoQuickFillCta}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-muted">
        © 2026 {dict.footer.copyright}
      </p>
    </div>
  );
}
