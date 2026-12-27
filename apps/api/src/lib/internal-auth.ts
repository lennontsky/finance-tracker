import crypto from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';

/**
 * Extracts an internal API key from `x-api-key` or `Authorization: Bearer <key>`.
 */
export function extractInternalApiKey(headers: FastifyRequest['headers']): string | null {
  const apiKeyHeader = headers['x-api-key'];
  if (typeof apiKeyHeader === 'string' && apiKeyHeader.trim().length > 0) {
    return apiKeyHeader.trim();
  }
  if (Array.isArray(apiKeyHeader) && typeof apiKeyHeader[0] === 'string' && apiKeyHeader[0].trim().length > 0) {
    return apiKeyHeader[0].trim();
  }

  const authHeader = headers.authorization;
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match && match[1].trim().length > 0) {
      return match[1].trim();
    }
  }

  return null;
}

/**
 * Optional preHandler guard for service-to-service routes running inside `homelab_net`.
 * When `INTERNAL_API_KEY` is unset or empty, requests pass through unchanged to preserve
 * backwards compatibility in isolated private networks. When configured, callers must
 * supply the matching key via `x-api-key` or `Authorization: Bearer <key>`.
 */
export async function requireInternalApiKey(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const expected = process.env.INTERNAL_API_KEY?.trim();
  if (!expected) {
    return;
  }

  const provided = extractInternalApiKey(request.headers);
  if (!provided) {
    return reply.code(401).send({
      error: 'Unauthorized',
      message: 'Missing or invalid internal API key.',
    });
  }

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  const isValid =
    providedBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(providedBuf, expectedBuf);

  if (!isValid) {
    return reply.code(401).send({
      error: 'Unauthorized',
      message: 'Missing or invalid internal API key.',
    });
  }
}
