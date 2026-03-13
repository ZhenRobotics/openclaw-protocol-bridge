/**
 * Protocol Bridge - Main Entry Point
 * The TCP/IP of Agent Standards
 */

export { ProtocolBridge } from './core/bridge';
export { BaseAdapter } from './adapters/base';
export { MCPAdapter } from './adapters/mcp';
export { A2AAdapter } from './adapters/a2a';

export * from './core/types';

// Default export
export { ProtocolBridge as default } from './core/bridge';
