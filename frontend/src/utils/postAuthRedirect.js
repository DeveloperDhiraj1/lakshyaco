const AUTH_PATHS = new Set(['/login', '/register', '/verify']);

export function getPostAuthDestination(role, requestedLocation) {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher';

  const pathname = requestedLocation?.pathname;
  if (
    typeof pathname === 'string' &&
    pathname.startsWith('/') &&
    !pathname.startsWith('//') &&
    !AUTH_PATHS.has(pathname)
  ) {
    return requestedLocation;
  }

  return '/dashboard';
}
