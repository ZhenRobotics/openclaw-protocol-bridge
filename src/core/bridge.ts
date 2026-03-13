/**
 * Protocol Bridge - Core Bridge Implementation
 * The TCP/IP of Agent Standards
 */

import { v4 as uuidv4 } from 'uuid';
import { EventEmitter } from 'events';
import { BaseAdapter } from '../adapters/base';
import { MCPAdapter } from '../adapters/mcp';
import { A2AAdapter } from '../adapters/a2a';
import {
  BridgeConfig,
  UniversalMessage,
  MessageResponse,
  AgentInfo,
  AgentIdentity,
  DiscoveryQuery,
  BridgeMetrics,
  HealthStatus,
  MiddlewareFunction,
  BridgeEvent,
  EventHandler,
  ProtocolType,
  BridgeError,
  RoutingError,
} from './types';

export class ProtocolBridge extends EventEmitter {
  private config: BridgeConfig;
  private adapters: Map<ProtocolType, BaseAdapter> = new Map();
  private agents: Map<string, AgentInfo> = new Map();
  private middleware: MiddlewareFunction[] = [];
  private metrics: BridgeMetrics;
  private startTime: Date;
  private running: boolean = false;

  constructor(config: BridgeConfig) {
    super();
    this.config = config;
    this.startTime = new Date();
    this.metrics = this.initializeMetrics();
  }

  /**
   * Initialize the bridge
   */
  async initialize(): Promise<void> {
    console.log('Initializing Protocol Bridge...');

    // Initialize protocol adapters
    await this.initializeAdapters();

    // Start discovery if enabled
    if (this.config.discovery.enabled) {
      await this.startDiscovery();
    }

    this.running = true;
    this.emit('bridge:started');
    console.log('Protocol Bridge initialized successfully');
  }

  /**
   * Shutdown the bridge
   */
  async shutdown(): Promise<void> {
    console.log('Shutting down Protocol Bridge...');

    // Disconnect all adapters
    for (const [protocol, adapter] of this.adapters) {
      await adapter.disconnect();
      console.log(`Disconnected ${protocol} adapter`);
    }

    this.running = false;
    this.emit('bridge:stopped');
    console.log('Protocol Bridge shut down');
  }

  /**
   * Register an agent
   */
  async registerAgent(agent: AgentInfo): Promise<boolean> {
    try {
      const adapter = this.adapters.get(agent.protocol);
      if (!adapter) {
        throw new BridgeError(
          'PROTOCOL_NOT_FOUND',
          `Protocol ${agent.protocol} is not enabled`
        );
      }

      // Validate agent with protocol adapter
      const isValid = await adapter.validateAgent(agent);
      if (!isValid) {
        throw new BridgeError('VALIDATION_FAILED', `Failed to validate agent ${agent.id}`);
      }

      // Store agent
      agent.status = 'active';
      agent.lastSeen = new Date();
      this.agents.set(agent.id, agent);

      this.emit('agent:registered', agent);
      console.log(`Agent registered: ${agent.id} (${agent.protocol})`);

      return true;
    } catch (error: any) {
      console.error(`Failed to register agent ${agent.id}:`, error);
      throw error;
    }
  }

  /**
   * Unregister an agent
   */
  async unregisterAgent(agentId: string): Promise<void> {
    const agent = this.agents.get(agentId);
    if (agent) {
      this.agents.delete(agentId);
      this.emit('agent:unregistered', agent);
      console.log(`Agent unregistered: ${agentId}`);
    }
  }

  /**
   * Send a message from one agent to another
   */
  async send(params: {
    from: AgentIdentity;
    to: AgentIdentity;
    action: string;
    params?: any;
    metadata?: any;
  }): Promise<MessageResponse> {
    // Create universal message
    const message: UniversalMessage = {
      id: uuidv4(),
      timestamp: new Date(),
      from: params.from,
      to: params.to,
      type: 'request',
      action: params.action,
      payload: params.params || {},
      metadata: params.metadata,
    };

    return await this.route(message);
  }

  /**
   * Route a message through the bridge
   */
  async route(message: UniversalMessage): Promise<MessageResponse> {
    const startTime = Date.now();

    try {
      // Apply middleware
      let response: MessageResponse;
      const finalHandler = async (msg: UniversalMessage): Promise<MessageResponse> => {
        return await this.executeRoute(msg);
      };

      if (this.middleware.length > 0) {
        response = await this.applyMiddleware(message, finalHandler);
      } else {
        response = await finalHandler(message);
      }

      // Update metrics
      const latency = Date.now() - startTime;
      this.updateMetrics(message, response, latency);

      this.emit('message:routed', { message, response, latency });

      return response;
    } catch (error: any) {
      this.emit('message:failed', { message, error });
      throw error;
    }
  }

  /**
   * Execute the actual routing
   */
  private async executeRoute(message: UniversalMessage): Promise<MessageResponse> {
    // Get target agent
    const targetAgent = this.agents.get(message.to.id);
    if (!targetAgent) {
      throw new RoutingError(`Agent not found: ${message.to.id}`);
    }

    // Get source and target adapters
    const sourceAdapter = this.adapters.get(message.from.protocol);
    const targetAdapter = this.adapters.get(message.to.protocol);

    if (!sourceAdapter || !targetAdapter) {
      throw new RoutingError('Protocol adapter not found');
    }

    // If protocols are the same, just forward
    if (message.from.protocol === message.to.protocol) {
      return await targetAdapter.send(message);
    }

    // Translate between protocols
    // The message is already in universal format, so we just need to send it
    return await targetAdapter.send(message);
  }

  /**
   * Discover agents
   */
  async discover(query?: DiscoveryQuery): Promise<AgentInfo[]> {
    let agents: AgentInfo[] = [];

    // Query all enabled protocol adapters
    for (const [protocol, adapter] of this.adapters) {
      if (adapter.isEnabled()) {
        const protocolAgents = await adapter.discover();
        agents = agents.concat(protocolAgents);
      }
    }

    // Filter based on query
    if (query) {
      agents = this.filterAgents(agents, query);
    }

    return agents;
  }

  /**
   * Get bridge metrics
   */
  getMetrics(): BridgeMetrics {
    const uptime = Math.floor((Date.now() - this.startTime.getTime()) / 1000);
    return {
      ...this.metrics,
      uptime,
    };
  }

  /**
   * Get health status
   */
  async getHealth(): Promise<HealthStatus> {
    const protocols: { [protocol: string]: 'active' | 'degraded' | 'inactive' } = {};

    for (const [protocol, adapter] of this.adapters) {
      const isHealthy = await adapter.healthCheck();
      protocols[protocol] = isHealthy ? 'active' : 'inactive';
    }

    const activeAgents = Array.from(this.agents.values()).filter(
      (a) => a.status === 'active'
    ).length;
    const inactiveAgents = this.agents.size - activeAgents;

    const uptime = Math.floor((Date.now() - this.startTime.getTime()) / 1000);

    return {
      status: this.running ? 'healthy' : 'unhealthy',
      uptime,
      protocols,
      agents: {
        registered: this.agents.size,
        active: activeAgents,
        inactive: inactiveAgents,
      },
      lastCheck: new Date(),
    };
  }

  /**
   * Add middleware
   */
  use(middleware: MiddlewareFunction): void {
    this.middleware.push(middleware);
  }

  /**
   * Get list of registered agents
   */
  getAgents(): AgentInfo[] {
    return Array.from(this.agents.values());
  }

  /**
   * Get specific agent
   */
  getAgent(agentId: string): AgentInfo | undefined {
    return this.agents.get(agentId);
  }

  /**
   * Initialize protocol adapters
   */
  private async initializeAdapters(): Promise<void> {
    // MCP
    if (this.config.protocols.mcp?.enabled) {
      const mcpAdapter = new MCPAdapter(this.config.protocols.mcp);
      await mcpAdapter.initialize();
      await mcpAdapter.connect();
      this.adapters.set('mcp', mcpAdapter);
      console.log('MCP adapter initialized');
    }

    // A2A
    if (this.config.protocols.a2a?.enabled) {
      const a2aAdapter = new A2AAdapter(this.config.protocols.a2a);
      await a2aAdapter.initialize();
      await a2aAdapter.connect();
      this.adapters.set('a2a', a2aAdapter);
      console.log('A2A adapter initialized');
    }

    // TODO: Add more protocol adapters (ACP, LangChain, etc.)
  }

  /**
   * Start discovery service
   */
  private async startDiscovery(): Promise<void> {
    const interval = this.config.discovery.interval || 30000; // 30 seconds default

    setInterval(async () => {
      try {
        // Discover agents from all protocols
        const discoveredAgents = await this.discover();

        // Update agent status
        for (const agent of discoveredAgents) {
          if (!this.agents.has(agent.id)) {
            // New agent discovered
            await this.registerAgent(agent);
          } else {
            // Update existing agent
            const existing = this.agents.get(agent.id)!;
            existing.lastSeen = new Date();
            existing.status = 'active';
          }
        }

        // Mark stale agents as inactive
        const ttl = this.config.discovery.ttl || 60000; // 60 seconds default
        const now = Date.now();
        for (const [id, agent] of this.agents) {
          if (agent.lastSeen && now - agent.lastSeen.getTime() > ttl) {
            agent.status = 'inactive';
            this.emit('agent:status_changed', agent);
          }
        }
      } catch (error) {
        console.error('Discovery error:', error);
      }
    }, interval);

    console.log(`Discovery service started (interval: ${interval}ms)`);
  }

  /**
   * Filter agents based on query
   */
  private filterAgents(agents: AgentInfo[], query: DiscoveryQuery): AgentInfo[] {
    return agents.filter((agent) => {
      // Filter by capabilities
      if (query.capabilities && query.capabilities.length > 0) {
        const hasCapabilities = query.capabilities.every((cap) =>
          agent.capabilities.some((c) => c.name === cap)
        );
        if (!hasCapabilities) return false;
      }

      // Filter by protocols
      if (query.protocols && query.protocols.length > 0) {
        if (!query.protocols.includes(agent.protocol)) return false;
      }

      // Filter by max cost
      if (query.maxCost !== undefined) {
        const totalCost = agent.capabilities.reduce((sum, c) => sum + (c.cost || 0), 0);
        if (totalCost > query.maxCost) return false;
      }

      // Filter by max latency
      if (query.maxLatency !== undefined) {
        const maxLatency = Math.max(...agent.capabilities.map((c) => c.latency || 0));
        if (maxLatency > query.maxLatency) return false;
      }

      return true;
    });
  }

  /**
   * Apply middleware chain
   */
  private async applyMiddleware(
    message: UniversalMessage,
    finalHandler: (msg: UniversalMessage) => Promise<MessageResponse>
  ): Promise<MessageResponse> {
    let index = 0;

    const next = async (msg: UniversalMessage): Promise<MessageResponse> => {
      if (index >= this.middleware.length) {
        return await finalHandler(msg);
      }

      const middleware = this.middleware[index++];
      return await middleware(msg, next);
    };

    return await next(message);
  }

  /**
   * Initialize metrics
   */
  private initializeMetrics(): BridgeMetrics {
    return {
      totalMessages: 0,
      successRate: 0,
      averageLatency: 0,
      protocolStats: {},
      agentStats: {
        registered: 0,
        active: 0,
        inactive: 0,
      },
      uptime: 0,
    };
  }

  /**
   * Update metrics
   */
  private updateMetrics(
    message: UniversalMessage,
    response: MessageResponse,
    latency: number
  ): void {
    this.metrics.totalMessages++;

    // Update protocol stats
    const protocol = message.to.protocol;
    if (!this.metrics.protocolStats[protocol]) {
      this.metrics.protocolStats[protocol] = {
        sent: 0,
        received: 0,
        errors: 0,
        averageLatency: 0,
      };
    }

    const stats = this.metrics.protocolStats[protocol];
    stats.sent++;

    if (response.status === 'success') {
      stats.received++;
    } else {
      stats.errors++;
    }

    // Update average latency
    stats.averageLatency =
      (stats.averageLatency * (stats.sent - 1) + latency) / stats.sent;

    // Update overall average latency
    this.metrics.averageLatency =
      (this.metrics.averageLatency * (this.metrics.totalMessages - 1) + latency) /
      this.metrics.totalMessages;

    // Update success rate
    const totalSuccess = Object.values(this.metrics.protocolStats).reduce(
      (sum, s) => sum + s.received,
      0
    );
    this.metrics.successRate = totalSuccess / this.metrics.totalMessages;
  }
}
