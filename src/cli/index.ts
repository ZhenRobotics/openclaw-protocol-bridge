#!/usr/bin/env node

/**
 * Protocol Bridge CLI
 */

import { Command } from 'commander';
import chalk from 'chalk';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { ProtocolBridge } from '../core/bridge';
import { BridgeConfig, AgentInfo, ProtocolType } from '../core/types';
import { startServer } from './server';

dotenv.config();

const program = new Command();

program
  .name('protocol-bridge')
  .description('The TCP/IP of Agent Standards - Universal protocol translation layer for AI Agents')
  .version('1.0.0');

/**
 * Serve command - Start the bridge server
 */
program
  .command('serve')
  .description('Start the protocol bridge server')
  .option('-p, --port <number>', 'Server port', '8080')
  .option('-h, --host <string>', 'Server host', '0.0.0.0')
  .option('-c, --config <path>', 'Config file path', './bridge.config.json')
  .option('--metrics', 'Enable metrics endpoint')
  .action(async (options) => {
    try {
      console.log(chalk.blue('🌉 Starting Protocol Bridge...'));

      const config = loadConfig(options.config);

      if (!config.server) {
        config.server = { port: 8080, host: '0.0.0.0' };
      }
      config.server.port = parseInt(options.port);
      config.server.host = options.host;

      await startServer(config, options.metrics);
    } catch (error: any) {
      console.error(chalk.red('Failed to start bridge:'), error.message);
      process.exit(1);
    }
  });

/**
 * Register command - Register an agent
 */
program
  .command('register')
  .description('Register an agent with the bridge')
  .requiredOption('--id <string>', 'Agent ID')
  .requiredOption('--protocol <string>', 'Protocol type (mcp, a2a, acp)')
  .requiredOption('--endpoint <string>', 'Agent endpoint URL')
  .option('--name <string>', 'Agent name')
  .option('--transport <string>', 'Transport type (http, websocket, grpc)', 'http')
  .action(async (options) => {
    try {
      const agent: AgentInfo = {
        id: options.id,
        protocol: options.protocol as ProtocolType,
        endpoint: options.endpoint,
        name: options.name || options.id,
        transport: options.transport as 'http' | 'websocket' | 'grpc',
        capabilities: [],
        status: 'active',
      };

      console.log(chalk.blue('Registering agent...'));
      saveAgentRegistration(agent);

      console.log(chalk.green('✓ Agent registered successfully'));
      console.log(chalk.gray(`  ID: ${agent.id}`));
      console.log(chalk.gray(`  Protocol: ${agent.protocol}`));
      console.log(chalk.gray(`  Endpoint: ${agent.endpoint}`));
    } catch (error: any) {
      console.error(chalk.red('Failed to register agent:'), error.message);
      process.exit(1);
    }
  });

/**
 * List command - List registered agents
 */
program
  .command('list')
  .description('List all registered agents')
  .option('-p, --protocol <string>', 'Filter by protocol')
  .action(async (options) => {
    try {
      const agents = loadRegisteredAgents();

      if (agents.length === 0) {
        console.log(chalk.yellow('No agents registered'));
        return;
      }

      console.log(chalk.blue(`\n📋 Registered Agents (${agents.length}):\n`));

      agents.forEach((agent) => {
        if (options.protocol && agent.protocol !== options.protocol) {
          return;
        }

        const statusColor = agent.status === 'active' ? chalk.green : chalk.gray;
        console.log(`${statusColor('●')} ${chalk.bold(agent.id)}`);
        console.log(`  Protocol: ${agent.protocol}`);
        console.log(`  Endpoint: ${agent.endpoint}`);
        console.log(`  Status: ${statusColor(agent.status)}`);
        console.log(`  Capabilities: ${agent.capabilities.length}`);
        console.log('');
      });
    } catch (error: any) {
      console.error(chalk.red('Failed to list agents:'), error.message);
      process.exit(1);
    }
  });

/**
 * Init command - Initialize configuration
 */
program
  .command('init')
  .description('Initialize a new protocol bridge configuration')
  .action(() => {
    try {
      const configPath = './bridge.config.json';

      if (fs.existsSync(configPath)) {
        console.log(chalk.yellow('⚠ Configuration file already exists'));
        return;
      }

      const defaultConfig: BridgeConfig = {
        server: { port: 8080, host: '0.0.0.0' },
        protocols: {
          mcp: { enabled: true, version: '2025-11-25' },
          a2a: { enabled: true, version: '1.0' },
        },
        routing: {
          strategy: 'capability-based',
          fallback: true,
          timeout: 30000,
        },
        discovery: {
          enabled: true,
          interval: 30000,
          ttl: 60000,
        },
        security: {
          authentication: 'none',
          encryption: { enabled: false },
        },
        monitoring: {
          metrics: true,
          logging: 'info',
          healthCheck: true,
        },
      };

      fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2));

      console.log(chalk.green('✓ Configuration file created: bridge.config.json'));
      console.log(chalk.gray('\nNext steps:'));
      console.log(chalk.gray('  1. Edit bridge.config.json to configure protocols'));
      console.log(chalk.gray('  2. Start the bridge: protocol-bridge serve'));
      console.log(chalk.gray('  3. Register agents: protocol-bridge register --id my-agent --protocol mcp --endpoint http://localhost:3000'));
    } catch (error: any) {
      console.error(chalk.red('Failed to initialize:'), error.message);
      process.exit(1);
    }
  });

/**
 * Helper functions
 */
function loadConfig(configPath: string): BridgeConfig {
  const defaultConfig: BridgeConfig = {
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

  if (!fs.existsSync(configPath)) {
    console.log(chalk.yellow(`Config file not found: ${configPath}`));
    console.log(chalk.gray('Using default configuration'));
    return defaultConfig;
  }

  try {
    const configData = fs.readFileSync(configPath, 'utf-8');
    return JSON.parse(configData);
  } catch (error) {
    console.log(chalk.yellow('Failed to parse config file, using defaults'));
    return defaultConfig;
  }
}

function saveAgentRegistration(agent: AgentInfo): void {
  const registryPath = './agents-registry.json';
  let agents: AgentInfo[] = [];

  if (fs.existsSync(registryPath)) {
    const data = fs.readFileSync(registryPath, 'utf-8');
    agents = JSON.parse(data);
  }

  agents = agents.filter((a) => a.id !== agent.id);
  agents.push(agent);

  fs.writeFileSync(registryPath, JSON.stringify(agents, null, 2));
}

function loadRegisteredAgents(): AgentInfo[] {
  const registryPath = './agents-registry.json';

  if (!fs.existsSync(registryPath)) {
    return [];
  }

  try {
    const data = fs.readFileSync(registryPath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

program.parse();
