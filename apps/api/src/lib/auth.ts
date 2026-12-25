import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import type { Prisma } from "@prisma/client";

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || Buffer.byteLength(value) < 32) throw new Error("Set a strong JWT_SECRET");
  return value;
}

export function signAccessToken(user: { id: string }, familyId?: string) {
  return jwt.sign({ familyId }, secret(), { algorithm: "HS256", subject: user.id, expiresIn: "15m" });
}

export function verifyAccessToken(token: string) {
  const key = secret();
  try {
    const payload = jwt.verify(token, key, { algorithms: ["HS256"] });
    if (typeof payload !== "string" && payload.exp && payload.sub)
      return { id: payload.sub, familyId: payload.familyId as string | undefined };
  } catch {
    return undefined;
  }
}

export function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueTokens(tx: Prisma.TransactionClient, user: { id: string }, familyId = randomBytes(24).toString("hex")) {
  const accessToken = signAccessToken(user, familyId);
  const refreshToken = randomBytes(32).toString("hex");
  await tx.refreshToken.create({ data: {
    familyId, userId: user.id, tokenHash: tokenHash(refreshToken),
    expiresAt: new Date(Date.now() + 30 * 86400000)
  } });
  return { accessToken, refreshToken };
}
