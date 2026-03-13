/**
 * Protocol Bridge - Basic Usage Example
 */

import { ProtocolBridge, BridgeConfig, AgentInfo } from 'openclaw-protocol-bridge';

async function main() {
  // 1. Create bridge configuration
  const config: BridgeConfig = {
    protocols: {
      mcp: {
        enabled: true,
        version: '2025-11-25',
      },
      a2a: {
        enabled: true,
        version: '1.0',
      },
    },
    routing: {
      strategy: 'capability-based',
      fallback: true,
      timeout: 30000,
    },
    discovery: {
      enabled: true,
    },
    security: {
      authentication: 'none',
    },
    monitoring: {
      metrics: true,
      logging: 'info',
      healthCheck: true,
    },
  };

  // 2. Initialize the bridge
  console.log('Initializing Protocol Bridge...');
  const bridge = new ProtocolBridge(config);
  await bridge.initialize();

  // 3. Register an MCP agent
  console.log('\nRegistering MCP agent...');
  const mcpAgent: AgentInfo = {
    id: 'research-agent',
    protocol: 'mcp',
    name: 'Research Agent',
    endpoint: 'http://localhost:3001',
    transport: 'http',
    capabilities: [
      {
        name: 'search',
        description: 'Search the web for information',
      },
      {
        name: 'summarize',
        description: 'Summarize text content',
      },
    ],
    status: 'active',
  };

  await bridge.registerAgent(mcpAgent);
  console.log('✓ MCP agent registered');

  // 4. Register an A2A agent
  console.log('\nRegistering A2A agent...');
  const a2aAgent: AgentInfo = {
    id: 'assistant-agent',
    protocol: 'a2a',
    name: 'Assistant Agent',
    endpoint: 'http://localhost:3002',
    transport: 'http',
    capabilities: [
      {
        name: 'chat',
        description: 'Conversational AI assistant',
      },
      {
        name: 'task-planning',
        description: 'Plan and break down complex tasks',
      },
    ],
    status: 'active',
  };

  await bridge.registerAgent(a2aAgent);
  console.log('✓ A2A agent registered');

  // 5. Send a message from A2A agent to MCP agent (cross-protocol)
  console.log('\nSending cross-protocol message (A2A → MCP)...');
  const result = await bridge.send({
    from: {
      id: 'assistant-agent',
      protocol: 'a2a',
    },
    to: {
      id: 'research-agent',
      protocol: 'mcp',
    },
    action: 'search',
    params: {
      query: 'AI agent protocols 2026',
      maxResults: 5,
    },
  });

  console.log('✓ Message sent successfully');
  console.log('Response:', JSON.stringify(result, null, 2));

  // 6. Discover agents by capability
  console.log('\nDiscovering agents with "search" capability...');
  const agents = await bridge.discover({
    capabilities: ['search'],
  });

  console.log(`Found ${agents.length} agent(s):`);
  agents.forEach((agent) => {
    console.log(`  - ${agent.name} (${agent.protocol})`);
  });

  // 7. Get bridge metrics
  console.log('\nBridge Metrics:');
  const metrics = bridge.getMetrics();
  console.log(JSON.stringify(metrics, null, 2));

  // 8. Check health
  console.log('\nHealth Check:');
  const health = await bridge.getHealth();
  console.log(JSON.stringify(health, null, 2));

  // 9. Shutdown
  console.log('\nShutting down bridge...');
  await bridge.shutdown();
  console.log('✓ Bridge shut down successfully');
}

main().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
