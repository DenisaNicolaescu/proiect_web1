// The Fastify app, without listening, so tests use inject(). No endpoints yet: each build part adds its own.
import Fastify from 'fastify';

export function buildServer() {
  return Fastify({ logger: false });
}
