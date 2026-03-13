/**
 * Protocol Bridge - Core Type Definitions
 * The TCP/IP of Agent Standards
 */

/**
 * Supported protocol types
 */
export type ProtocolType = 'mcp' | 'a2a' | 'acp' | 'langchain' | 'autogpt' | 'crewai' | 'custom';

/**
 * Message types
 */
export type MessageType = 'request' | 'response' | 'event' | 'error' | 'heartbeat';

/**
 * Routing strategies
 */
export type RoutingStrategy = 'capability-based' | 'round-robin' | 'least-loaded' | 'priority' | 'custom';

/**
 * Authentication methods
 */
export type AuthMethod = 'none' | 'jwt' | 'oauth' | 'apikey' | 'mtls';

/**
 * Agent identity
 */
export interface AgentIdentity {
  id: string;
  protocol: ProtocolType;
  name?: string;
  version?: string;
}

/**
 * Agent capabilities
 */
export interface AgentCapability {
  name: string;
  description?: string;
  inputSchema?: any;
  outputSchema?: any;
  cost?: number;
  latency?: number;
}

/**
 * Agent registration info
 */
export interface AgentInfo extends AgentIdentity {
  capabilities: AgentCapability[];
  endpoint: string;
  transport: 'http' | 'websocket' | 'grpc';
  metadata?: Record<string, any>;
  status: 'active' | 'inactive' | 'degraded';
  lastSeen?: Date;
}

/**
 * Universal message format
 * All protocols are translated to/from this format
 */
export interface UniversalMessage {
  id: string;
  timestamp: Date;
  from: AgentIdentity;
  to: AgentIdentity;
  type: MessageType;
  action: string;
  payload: any;
  metadata?: MessageMetadata;
}

/**
 * Message metadata
 */
export interface MessageMetadata {
  correlationId?: string;
  priority?: 'low' | 'normal' | 'high' | 'critical';
  timeout?: number;
  retry?: boolean;
  maxRetries?: number;
  ttl?: number;
  headers?: Record<string, string>;
  [key: string]: any;
}

/**
 * Message response
 */
export interface MessageResponse {
  messageId: string;
  status: 'success' | 'error' | 'timeout' | 'rejected';
  data?: any;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: Record<string, any>;
}

/**
 * Protocol adapter configuration
 */
export interface ProtocolConfig {
  enabled: boolean;
  version?: string;
  adapters?: string[];
  options?: Record<string, any>;
}

/**
 * Bridge configuration
 */
export interface BridgeConfig {
  server?: {
    port: number;
    host: string;
    cors?: {
      enabled: boolean;
      origins: string[];
    };
  };
  protocols: {
    [key in ProtocolType]?: ProtocolConfig;
  };
  routing: {
    strategy: RoutingStrategy;
    fallback: boolean;
    timeout: number;
    retryPolicy?: RetryPolicy;
  };
  discovery: {
    enabled: boolean;
    interval?: number;
    ttl?: number;
  };
  security: {
    authentication: AuthMethod;
    encryption?: {
      enabled: boolean;
      algorithm?: string;
    };
    allowedOrigins?: string[];
    jwtSecret?: string;
    apiKeys?: string[];
  };
  monitoring: {
    metrics: boolean;
    logging: LogLevel;
    healthCheck: boolean;
  };
}

/**
 * Retry policy
 */
export interface RetryPolicy {
  maxRetries: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

/**
 * Log levels
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Discovery query
 */
export interface DiscoveryQuery {
  capabilities?: string[];
  protocols?: ProtocolType[];
  maxCost?: number;
  maxLatency?: number;
  metadata?: Record<string, any>;
}

/**
 * Metrics data
 */
export interface BridgeMetrics {
  totalMessages: number;
  successRate: number;
  averageLatency: number;
  protocolStats: {
    [protocol: string]: {
      sent: number;
      received: number;
      errors: number;
      averageLatency: number;
    };
  };
  agentStats: {
    registered: number;
    active: number;
    inactive: number;
  };
  uptime: number;
}

/**
 * Health status
 */
export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptime: number;
  protocols: {
    [protocol: string]: 'active' | 'degraded' | 'inactive';
  };
  agents: {
    registered: number;
    active: number;
    inactive: number;
  };
  lastCheck: Date;
}

/**
 * Route information
 */
export interface RouteInfo {
  from: AgentIdentity;
  to: AgentIdentity;
  via?: AgentIdentity[];
  strategy: RoutingStrategy;
  estimatedLatency?: number;
  cost?: number;
}

/**
 * Translation context
 */
export interface TranslationContext {
  sourceProtocol: ProtocolType;
  targetProtocol: ProtocolType;
  message: UniversalMessage;
  options?: Record<string, any>;
}

/**
 * Middleware function
 */
export type MiddlewareFunction = (
  message: UniversalMessage,
  next: (message: UniversalMessage) => Promise<MessageResponse>
) => Promise<MessageResponse>;

/**
 * Event types
 */
export type BridgeEvent =
  | 'agent:registered'
  | 'agent:unregistered'
  | 'agent:status_changed'
  | 'message:sent'
  | 'message:received'
  | 'message:routed'
  | 'message:failed'
  | 'protocol:connected'
  | 'protocol:disconnected'
  | 'bridge:started'
  | 'bridge:stopped';

/**
 * Event handler
 */
export type EventHandler = (event: BridgeEvent, data: any) => void | Promise<void>;

/**
 * Error types
 */
export class BridgeError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'BridgeError';
  }
}

export class ProtocolError extends BridgeError {
  constructor(protocol: ProtocolType, message: string, details?: any) {
    super(`PROTOCOL_ERROR_${protocol.toUpperCase()}`, message, details);
    this.name = 'ProtocolError';
  }
}

export class RoutingError extends BridgeError {
  constructor(message: string, details?: any) {
    super('ROUTING_ERROR', message, details);
    this.name = 'RoutingError';
  }
}

export class TranslationError extends BridgeError {
  constructor(message: string, details?: any) {
    super('TRANSLATION_ERROR', message, details);
    this.name = 'TranslationError';
  }
}

export class AuthenticationError extends BridgeError {
  constructor(message: string, details?: any) {
    super('AUTH_ERROR', message, details);
    this.name = 'AuthenticationError';
  }
}
