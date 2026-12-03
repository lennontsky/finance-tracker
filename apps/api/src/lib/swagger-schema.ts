import { zodToJsonSchema } from 'zod-to-json-schema';
import type { ZodTypeAny } from 'zod';

export function toJsonSchema(schema: ZodTypeAny) {
  const { $schema, ...rest } = zodToJsonSchema(schema, {
    target: 'openApi3',
  }) as Record<string, unknown>;

  return rest;
}
