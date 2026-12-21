// Edge-safe session helpers (used by middleware and server code).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "pluto_session";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me-dev-secret-change-me");

export type Role = "ADMIN" | "MANAGER" | "REP" | "DELIVERY";
/** uid = user, cid = business being used, role = access level, sa = platform super admin */
export type SessionPayload = { uid: string; cid: string; role: Role; sa?: boolean };

export async function signSession(p: SessionPayload) {
  return new SignJWT(p).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(secret());
}
export async function verifySession(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
export function homeFor(role: Role) {
  return role === "REP" ? "/rep" : role === "DELIVERY" ? "/delivery" : "/";
}
