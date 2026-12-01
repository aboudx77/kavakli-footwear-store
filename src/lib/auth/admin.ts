import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { getDataProvider } from '@/lib/repositories';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const ADMIN_SESSION_COOKIE = 'kavakli_admin_session';
const LOCAL_DEV_SESSION_SECRET = 'local-dev-session-secret-change-in-production';
const LOCAL_DEV_ADMIN_PASSWORD = 'kavakli-atelier-demo';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

interface LocalSessionPayload {
  readonly role: 'admin';
  readonly email: string;
  readonly exp: number;
}

function getLocalSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  return configured && configured.length >= 16
    ? configured
    : LOCAL_DEV_SESSION_SECRET;
}

function getLocalDemoPassword(): string {
  const configured = process.env.ADMIN_DEMO_PASSWORD?.trim();
  return configured && configured.length >= 6
    ? configured
    : LOCAL_DEV_ADMIN_PASSWORD;
}

function signTokenPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(payloadB64, 'utf8')
    .digest('hex');
}

function timingSafeEqualUtf8(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createLocalAdminSessionToken(email: string): string {
  const payload: LocalSessionPayload = {
    role: 'admin',
    email,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sigHex = signTokenPayload(payloadB64, getLocalSessionSecret());
  return `${payloadB64}.${sigHex}`;
}

export function verifyLocalAdminSessionToken(
  token: string | undefined | null
): LocalSessionPayload | null {
  if (!token || getDataProvider() !== 'local') return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const expectedSig = signTokenPayload(payloadB64, getLocalSessionSecret());

  if (!timingSafeEqualUtf8(expectedSig, providedSig)) {
    return null;
  }

  try {
    const rawJson = Buffer.from(payloadB64, 'base64url').toString('utf8');
    const parsed = JSON.parse(rawJson) as Partial<LocalSessionPayload>;
    if (
      parsed.role !== 'admin' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      role: 'admin',
      email: parsed.email,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function verifyLocalDemoPassword(password: string): boolean {
  if (getDataProvider() !== 'local') return false;
  return timingSafeEqualUtf8(getLocalDemoPassword(), password.trim());
}

export interface AdminIdentity {
  readonly email: string;
  readonly provider: 'local' | 'supabase';
}

function parseCookieFromHeader(
  cookieHeader: string | null | undefined,
  cookieName: string
): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${cookieName}=`)) {
      return decodeURIComponent(trimmed.slice(cookieName.length + 1));
    }
  }
  return undefined;
}

export async function getAdminIdentity(
  request?: Request
): Promise<AdminIdentity | null> {
  if (getDataProvider() === 'local') {
    let rawToken = parseCookieFromHeader(
      request?.headers.get('cookie'),
      ADMIN_SESSION_COOKIE
    );
    if (!rawToken) {
      try {
        const cookieStore = await cookies();
        rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
      } catch {
        rawToken = undefined;
      }
    }
    const verified = verifyLocalAdminSessionToken(rawToken);
    if (!verified) return null;
    return { email: verified.email, provider: 'local' };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.app_metadata?.role !== 'admin') {
      return null;
    }
    return {
      email: user.email ?? 'admin',
      provider: 'supabase',
    };
  } catch {
    return null;
  }
}

export async function requireAdminPageSession(): Promise<AdminIdentity> {
  const admin = await getAdminIdentity();
  if (!admin) {
    redirect('/admin/login');
  }
  return admin;
}

export async function requireAdminApiAuth(request?: Request): Promise<
  | { readonly ok: true; readonly admin: AdminIdentity }
  | { readonly ok: false; readonly response: NextResponse }
> {
  const admin = await getAdminIdentity(request);
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }),
    };
  }
  return { ok: true, admin };
}
