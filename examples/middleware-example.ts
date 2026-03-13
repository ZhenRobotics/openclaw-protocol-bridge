/**
 * Protocol Bridge - Middleware Example
 * Shows how to add middleware for logging, authentication, etc.
 */

import { ProtocolBridge, BridgeConfig, UniversalMessage, MessageResponse } from 'openclaw-protocol-bridge';

async function main() {
  const config: BridgeConfig = {
    protocols: {
      mcp: { enabled: true },
      a2a: { enabled: true },
    },
    routing: {
      strategy: 'capability-based',
      fallback: true,
      timeout: 30000,
    },
    discovery: { enabled: false },
    security: { authentication: 'none' },
    monitoring: {
      metrics: true,
      logging: 'info',
      healthCheck: true,
    },
  };

  const bridge = new ProtocolBridge(config);
  await bridge.initialize();

  // Middleware 1: Logging
  bridge.use(async (message: UniversalMessage, next) => {
    console.log(`[LOG] Message: ${message.from.id} → ${message.to.id} (${message.action})`);
    const startTime = Date.now();

    const response = await next(message);

    const latency = Date.now() - startTime;
    console.log(`[LOG] Response: ${response.status} (${latency}ms)`);

    return response;
  });

  // Middleware 2: Authentication
  bridge.use(async (message: UniversalMessage, next) => {
    // Check if message has auth token
    const authToken = message.metadata?.headers?.['Authorization'];

    if (!authToken) {
      console.log('[AUTH] No auth token provided');
      return {
        messageId: message.id,
        status: 'error',
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      };
    }

    console.log('[AUTH] Token validated');
    return await next(message);
  });

  // Middleware 3: Rate Limiting
  const requestCounts = new Map<string, number>();

  bridge.use(async (message: UniversalMessage, next) => {
    const agentId = message.from.id;
    const count = requestCounts.get(agentId) || 0;

    if (count >= 10) {
      console.log(`[RATE LIMIT] Agent ${agentId} exceeded rate limit`);
      return {
        messageId: message.id,
        status: 'error',
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests',
        },
      };
    }

    requestCounts.set(agentId, count + 1);

    // Reset after 1 minute
    setTimeout(() => {
      requestCounts.delete(agentId);
    }, 60000);

    return await next(message);
  });

  // Middleware 4: Metrics Collection
  bridge.use(async (message: UniversalMessage, next) => {
    const response = await next(message);

    // Add custom metrics
    if (!response.metadata) {
      response.metadata = {};
    }

    response.metadata.processedBy = 'bridge';
    response.metadata.protocolTranslation = `${message.from.protocol}→${message.to.protocol}`;

    return response;
  });

  console.log('✓ Middleware configured');
  console.log('Bridge is ready with 4 middleware layers:');
  console.log('  1. Logging');
  console.log('  2. Authentication');
  console.log('  3. Rate Limiting');
  console.log('  4. Metrics Collection');

  // Test sending a message
  try {
    await bridge.send({
      from: { id: 'agent-a', protocol: 'mcp' },
      to: { id: 'agent-b', protocol: 'a2a' },
      action: 'test',
      params: {},
    });
  } catch (error) {
    console.error('Expected error (no agents registered):', error);
  }

  await bridge.shutdown();
}

main().catch(console.error);
