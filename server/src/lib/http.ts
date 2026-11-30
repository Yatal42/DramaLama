import type { Context } from 'hono';
import type { ZodType } from 'zod';

import { HttpError } from './errors';

export async function readBody<T>(c: Context, schema: ZodType<T>, message: string) {
  const parsed = schema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) throw new HttpError(400, 'invalid_body', message);
  return parsed.data;
}

export function cursorOffset(value: string | undefined) {
  const offset = Number(value ?? '0');
  return Number.isFinite(offset) && offset > 0 ? offset : 0;
}
