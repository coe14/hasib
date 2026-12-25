import type { ErrorRequestHandler, RequestHandler, Response } from "express";
import { randomUUID } from "node:crypto";
import { STATUS_CODES } from "node:http";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import type { ApiFailure } from "@hasib/shared";

export const correlate: RequestHandler = (_req, res, next) => {
  res.locals.requestId = randomUUID();
  res.set("X-Request-Id", res.locals.requestId);
  next();
};

export function fail(res: Response, status: number) {
  const message = STATUS_CODES[status] ?? "Request failed";
  return res.status(status).json({
    code: message.toUpperCase().replace(/[^A-Z]+/g, "_"),
    message, requestId: res.locals.requestId
  } satisfies ApiFailure);
}

export const notFound: RequestHandler = (_req, res) => fail(res, 404);

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError || err instanceof URIError) return fail(res, 400);
  if (err instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2002", "P2025", "P2034"].includes(err.code)) return fail(res, 409);
  return fail(res, [400, 403, 404, 409, 413, 415].includes(err?.status) ? err.status : 500);
};
