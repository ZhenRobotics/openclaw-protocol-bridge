# Quick Start - Protocol Bridge

Get started with Protocol Bridge in 5 minutes.

---

## Installation

```bash
# Install globally via npm
npm install -g openclaw-protocol-bridge

# Or clone and build from GitHub
git clone https://github.com/ZhenRobotics/openclaw-protocol-bridge.git
cd openclaw-protocol-bridge
npm install
npm run build
```

---

## 1. Initialize Configuration

```bash
protocol-bridge init
```

This creates `bridge.config.json` with default settings.

---

## 2. Start the Bridge Server

```bash
protocol-bridge serve --port 8080 --metrics
```

Output:
```
🌉 Starting Protocol Bridge...
Initializing Protocol Bridge...
MCP adapter initialized
A2A adapter initialized
Protocol Bridge initialized successfully

✓ Protocol Bridge server started
  Address: http://0.0.0.0:8080
  Health: http://localhost:8080/health
  Metrics: http://localhost:8080/metrics

🌉 Bridge is ready to route messages!
```

---

## 3. Register Agents

### Register an MCP Agent

```bash
protocol-bridge register \
  --id research-agent \
  --protocol mcp \
  --endpoint http://localhost:3001 \
  --name "Research Agent"
```

### Register an A2A Agent

```bash
protocol-bridge register \
  --id assistant-agent \
  --protocol a2a \
  --endpoint http://localhost:3002 \
  --name "Assistant Agent"
```

---

## 4. List Registered Agents

```bash
protocol-bridge list
```

Output:
```
📋 Registered Agents (2):

● research-agent
  Protocol: mcp
  Endpoint: http://localhost:3001
  Status: active
  Capabilities: 0

● assistant-agent
  Protocol: a2a
  Endpoint: http://localhost:3002
  Status: active
  Capabilities: 0
```

---

## 5. Send Cross-Protocol Messages

### Using HTTP API

```bash
curl -X POST http://localhost:8080/messages/send \
  -H "Content-Type: application/json" \
  -d '{
    "from": {
      "id": "assistant-agent",
      "protocol": "a2a"
    },
    "to": {
      "id": "research-agent",
      "protocol": "mcp"
    },
    "action": "search",
    "params": {
      "query": "AI agent protocols 2026"
    }
  }'
```

### Using TypeScript SDK

```typescript
import { ProtocolBridge } from 'openclaw-protocol-bridge';

const bridge = new ProtocolBridge(config);
await bridge.initialize();

const result = await bridge.send({
  from: { id: 'assistant-agent', protocol: 'a2a' },
  to: { id: 'research-agent', protocol: 'mcp' },
  action: 'search',
  params: { query: 'AI agent protocols 2026' }
});

console.log(result);
```

---

## 6. Check Health & Metrics

### Health Check

```bash
curl http://localhost:8080/health
```

Response:
```json
{
  "status": "healthy",
  "uptime": 120,
  "protocols": {
    "mcp": "active",
    "a2a": "active"
  },
  "agents": {
    "registered": 2,
    "active": 2,
    "inactive": 0
  },
  "lastCheck": "2026-03-13T10:00:00.000Z"
}
```

### Metrics

```bash
curl http://localhost:8080/metrics
```

Response:
```json
{
  "totalMessages": 42,
  "successRate": 0.95,
  "averageLatency": 125,
  "protocolStats": {
    "mcp": {
      "sent": 20,
      "received": 19,
      "errors": 1,
      "averageLatency": 110
    },
    "a2a": {
      "sent": 22,
      "received": 21,
      "errors": 1,
      "averageLatency": 140
    }
  },
  "agentStats": {
    "registered": 2,
    "active": 2,
    "inactive": 0
  },
  "uptime": 120
}
```

---

## Configuration Options

### bridge.config.json

```json
{
  "server": {
    "port": 8080,
    "host": "0.0.0.0"
  },
  "protocols": {
    "mcp": {
      "enabled": true,
      "version": "2025-11-25"
    },
    "a2a": {
      "enabled": true,
      "version": "1.0"
    }
  },
  "routing": {
    "strategy": "capability-based",
    "fallback": true,
    "timeout": 30000
  },
  "discovery": {
    "enabled": true,
    "interval": 30000,
    "ttl": 60000
  },
  "security": {
    "authentication": "none",
    "encryption": {
      "enabled": false
    }
  },
  "monitoring": {
    "metrics": true,
    "logging": "info",
    "healthCheck": true
  }
}
```

---

## Next Steps

1. **Read the full documentation**: [README.md](README.md)
2. **Check examples**: [examples/](examples/)
3. **Add custom protocol adapters**: See [docs/custom-adapters.md](docs/custom-adapters.md)
4. **Deploy to production**: See [docs/deployment.md](docs/deployment.md)

---

## Troubleshooting

### Bridge won't start

```bash
# Check if port is already in use
lsof -i :8080

# Use a different port
protocol-bridge serve --port 8081
```

### Agent registration fails

```bash
# Verify agent endpoint is accessible
curl http://localhost:3001/tools/list

# Check bridge logs
protocol-bridge serve --logging debug
```

### Messages not routing

```bash
# Check agent status
protocol-bridge list

# Verify protocols are enabled
cat bridge.config.json | grep enabled

# Check bridge health
curl http://localhost:8080/health
```

---

**You're now ready to bridge AI agents across protocols!** 🌉🤖

For more details, see the [full README](README.md).
