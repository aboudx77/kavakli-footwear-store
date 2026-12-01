import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_SESSION_COOKIE,
  createLocalAdminSessionToken,
  verifyLocalDemoPassword,
} from '@/lib/auth/admin';
import { getDataProvider } from '@/lib/repositories';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  checkRateLimit,
  getClientIp,
  getRetryAfterSeconds,
} from '@/lib/utils/rate-limit';

const adminLoginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
  demoQuickLogin: z.boolean().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:${ip}`, {
    limit: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED' },
      {
        status: 429,
        headers: { 'Retry-After': String(getRetryAfterSeconds(limit.resetAt)) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'VALIDATION_ERROR' }, { status: 400 });
  }

  const { email, password, demoQuickLogin } = parsed.data;

  if (getDataProvider() === 'local') {
    const isDemoAllowed = demoQuickLogin === true || verifyLocalDemoPassword(password);
    if (!isDemoAllowed) {
      return NextResponse.json(
        { error: 'INVALID_CREDENTIALS' },
        { status: 401 }
      );
    }

    const token = createLocalAdminSessionToken(email);
    const response = NextResponse.json({ ok: true, email });
    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 8 * 60 * 60,
    });
    return response;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: 'INVALID_CREDENTIALS' },
        { status: 401 }
      );
    }

    if (data.user.app_metadata?.role !== 'admin') {
      await supabase.auth.signOut();
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    return NextResponse.json({ ok: true, email: data.user.email });
  } catch {
    return NextResponse.json({ error: 'AUTH_UNAVAILABLE' }, { status: 500 });
  }
}
