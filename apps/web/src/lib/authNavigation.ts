export function authDestination(next: string | null): string {
  if (!next?.startsWith('/') || next.startsWith('//') || /[\\\u0000-\u0020]/.test(next))
    return '/problems';
  const base = 'https://mlab.invalid';
  const target = new URL(next, base);
  try {
    const pathname = decodeURIComponent(target.pathname);
    if (
      target.origin === base &&
      !pathname.startsWith('//') &&
      !/^\/(login|first-login)(\/|$)/i.test(pathname)
    ) {
      return target.pathname + target.search + target.hash;
    }
  } catch {
    // Malformed path encoding.
  }
  return '/problems';
}

export function authPath(page: '/login' | '/first-login', next: string | null): string {
  return `${page}?next=${encodeURIComponent(authDestination(next))}`;
}
