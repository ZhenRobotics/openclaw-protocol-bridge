/**
 * Protocol Bridge HTTP Server
 */

import express, { Request, Response } from 'express';
import chalk from 'chalk';
import { ProtocolBridge } from '../core/bridge';
import { BridgeConfig, AgentInfo, ProtocolType } from '../core/types';

export async function startServer(config: BridgeConfig, enableMetrics: boolean = true): Promise<void> {
  const app = express();
  app.use(express.json());

  // Initialize bridge
  const bridge = new ProtocolBridge(config);
  await bridge.initialize();

  // Health endpoint
  app.get('/health', async (req: Request, res: Response) => {
    try {
      const health = await bridge.getHealth();
      res.json(health);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Metrics endpoint
  if (enableMetrics) {
    app.get('/metrics', (req: Request, res: Response) => {
      try {
        const metrics = bridge.getMetrics();
        res.json(metrics);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });
  }

  // Register agent endpoint
  app.post('/agents/register', async (req: Request, res: Response) => {
    try {
      const agent: AgentInfo = req.body;
      await bridge.registerAgent(agent);
      res.json({ success: true, agent });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Unregister agent endpoint
  app.post('/agents/unregister/:id', async (req: Request, res: Response) => {
    try {
      await bridge.unregisterAgent(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // List agents endpoint
  app.get('/agents', (req: Request, res: Response) => {
    try {
      const agents = bridge.getAgents();
      res.json({ agents });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get specific agent
  app.get('/agents/:id', (req: Request, res: Response) => {
    try {
      const agent = bridge.getAgent(req.params.id);
      if (!agent) {
        res.status(404).json({ error: 'Agent not found' });
        return;
      }
      res.json({ agent });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Discover agents endpoint
  app.post('/agents/discover', async (req: Request, res: Response) => {
    try {
      const query = req.body;
      const agents = await bridge.discover(query);
      res.json({ agents });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Send message endpoint
  app.post('/messages/send', async (req: Request, res: Response) => {
    try {
      const { from, to, action, params, metadata } = req.body;

      if (!from || !to || !action) {
        res.status(400).json({ error: 'Missing required fields: from, to, action' });
        return;
      }

      const result = await bridge.send({
        from,
        to,
        action,
        params,
        metadata,
      });

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Root endpoint
  app.get('/', (req: Request, res: Response) => {
    res.json({
      name: 'Protocol Bridge',
      tagline: 'The TCP/IP of Agent Standards',
      version: '1.0.0',
      endpoints: {
        health: 'GET /health',
        metrics: 'GET /metrics',
        registerAgent: 'POST /agents/register',
        unregisterAgent: 'POST /agents/unregister/:id',
        listAgents: 'GET /agents',
        getAgent: 'GET /agents/:id',
        discoverAgents: 'POST /agents/discover',
        sendMessage: 'POST /messages/send',
      },
    });
  });

  // Start server
  const port = config.server?.port || 8080;
  const host = config.server?.host || '0.0.0.0';

  app.listen(port, host, () => {
    console.log(chalk.green(`\n✓ Protocol Bridge server started`));
    console.log(chalk.gray(`  Address: http://${host}:${port}`));
    console.log(chalk.gray(`  Health: http://localhost:${port}/health`));
    if (enableMetrics) {
      console.log(chalk.gray(`  Metrics: http://localhost:${port}/metrics`));
    }
    console.log('');
    console.log(chalk.blue('🌉 Bridge is ready to route messages!\n'));
  });

  // Handle shutdown
  process.on('SIGINT', async () => {
    console.log(chalk.yellow('\n\nShutting down...'));
    await bridge.shutdown();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log(chalk.yellow('\n\nShutting down...'));
    await bridge.shutdown();
    process.exit(0);
  });
}
