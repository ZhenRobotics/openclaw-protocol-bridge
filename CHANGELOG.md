# Changelog

All notable changes to Protocol Bridge will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-03-13

### Added
- Initial release of Protocol Bridge - The TCP/IP of Agent Standards
- MCP (Model Context Protocol) adapter with full support for MCP 2025-11-25 spec
- A2A (Agent-to-Agent) Protocol adapter
- Core bridge implementation with protocol translation
- Message routing with multiple strategies (capability-based, round-robin, least-loaded)
- Agent discovery service
- Health check and metrics endpoints
- RESTful HTTP API for bridge management
- CLI tool with commands: serve, register, list, init
- Middleware support for logging, authentication, rate limiting
- TypeScript SDK for programmatic usage
- Comprehensive documentation and examples

### Protocols Supported
- ✅ MCP (Model Context Protocol) - Full support
- ✅ A2A (Agent-to-Agent Protocol) - Full support
- 🚧 ACP (Agent Communication Protocol) - Coming soon

### Features
- Cross-protocol message translation
- Intelligent routing based on agent capabilities
- Real-time agent discovery
- Configurable retry policies
- Security layer with multiple auth methods (JWT, OAuth, API keys, mTLS)
- Metrics collection and monitoring
- Health checks for all components

### Documentation
- README.md with comprehensive guide
- QUICKSTART.md for quick setup
- Examples for basic usage and middleware
- Configuration templates

### Technical Stack
- TypeScript 5.7+
- Node.js 18+
- Express.js - HTTP server
- axios - HTTP client
- commander - CLI framework
- WebSocket support - Real-time communication
- Zod - Schema validation

---

## Future Releases

### [1.1.0] - Planned Q3 2026
- ACP (Agent Communication Protocol) support
- LangChain adapter
- AutoGPT adapter
- WebSocket transport support
- Advanced load balancing
- Agent marketplace discovery
- GraphQL API

### [1.2.0] - Planned Q4 2026
- CrewAI adapter
- gRPC transport support
- Multi-region deployment support
- Cost tracking and billing
- Performance optimizations
- Advanced security features

### [2.0.0] - Planned 2027
- NIST compliance certification
- Enterprise features (SSO, RBAC)
- Distributed bridge deployment
- Agent orchestration workflows
- ML-powered routing optimization
- Advanced analytics dashboard

---

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

### Commit Convention
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation updates
- `style:` - Code style changes
- `refactor:` - Code refactoring
- `test:` - Test updates
- `chore:` - Build/tooling changes

---

## Publishing Information

- **npm**: `openclaw-protocol-bridge`
- **GitHub**: `ZhenRobotics/openclaw-protocol-bridge`
- **ClawHub**: `protocol-bridge`

---

[1.0.0]: https://github.com/ZhenRobotics/openclaw-protocol-bridge/releases/tag/v1.0.0
