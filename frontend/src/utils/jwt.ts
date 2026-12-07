export interface DecodedJwtClaims {
  sub?: string;
  userId?: number;
  roles?: string[];
  exp?: number;
  iat?: number;
}

/**
 * Normalizes role strings (e.g. "ADMIN" or "ROLE_ADMIN") to "ROLE_<NAME>".
 */
export function normalizeRole(role: string): string {
  const upper = role.trim().toUpperCase();
  return upper.startsWith('ROLE_') ? upper : `ROLE_${upper}`;
}

export function normalizeRoles(roles?: string[] | null): string[] {
  if (!Array.isArray(roles)) return [];
  return Array.from(new Set(roles.filter(Boolean).map(normalizeRole)));
}

export function hasAdminRole(roles?: string[] | null): boolean {
  return normalizeRoles(roles).includes('ROLE_ADMIN');
}

export function decodeJwtClaims(token: string | null | undefined): DecodedJwtClaims | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const parsed = JSON.parse(json) as DecodedJwtClaims;
    if (parsed.roles) {
      parsed.roles = normalizeRoles(parsed.roles);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string | null | undefined, skewSeconds = 10): boolean {
  const claims = decodeJwtClaims(token);
  if (!claims || typeof claims.exp !== 'number') {
    return true;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return claims.exp <= nowSeconds + skewSeconds;
}
