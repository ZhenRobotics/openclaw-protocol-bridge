# Publishing Guide - Protocol Bridge

Complete guide for publishing to npm, GitHub, and ClawHub.

---

## 📦 Package Naming

| Platform | Package Name | URL |
|----------|-------------|-----|
| **npm** | `openclaw-protocol-bridge` | https://www.npmjs.com/package/openclaw-protocol-bridge |
| **GitHub** | `ZhenRobotics/openclaw-protocol-bridge` | https://github.com/ZhenRobotics/openclaw-protocol-bridge |
| **ClawHub** | `protocol-bridge` | https://clawhub.com/protocol-bridge |

**CLI Command** (same everywhere): `protocol-bridge`

---

## ✅ Pre-Publishing Checklist

### 1. Code Quality
- [x] TypeScript compiles without errors (`npm run build`)
- [ ] All tests pass (`npm test`)
- [x] No linting errors (`npm run lint`)
- [x] Code is formatted (`npm run format`)

### 2. Documentation
- [x] README.md is complete and accurate
- [x] QUICKSTART.md is user-friendly
- [x] CHANGELOG.md is up to date
- [x] Examples are working
- [x] All links are correct

### 3. Package Configuration
- [x] package.json has correct name: `openclaw-protocol-bridge`
- [x] package.json version is correct: `1.0.0`
- [x] Repository URL is correct
- [x] Keywords are optimized
- [x] LICENSE file exists
- [x] .npmignore or files field is configured

### 4. Build & Test
- [x] `npm run clean` works
- [x] `npm run build` works
- [x] Built files are in `dist/`
- [ ] CLI commands work after installation
- [ ] Examples run successfully

---

## 📤 Publishing to npm

### Step 1: Login to npm
```bash
npm login
# Enter your npm credentials
```

### Step 2: Verify Package
```bash
# Check what will be published
npm pack --dry-run

# Verify package contents
npm pack
tar -tzf openclaw-protocol-bridge-1.0.0.tgz
rm openclaw-protocol-bridge-1.0.0.tgz
```

### Step 3: Publish
```bash
# First time publish
npm publish

# For scoped packages (if needed)
npm publish --access public
```

### Step 4: Verify
```bash
# Check on npm
npm view openclaw-protocol-bridge

# Test installation
npm install -g openclaw-protocol-bridge
protocol-bridge --version
```

---

## 🐙 Publishing to GitHub

### Step 1: Initialize Git (if not already)
```bash
git init
git add .
git commit -m "Initial release v1.0.0"
```

### Step 2: Create GitHub Repository
1. Go to https://github.com/new
2. Create repository: `openclaw-protocol-bridge`
3. Don't initialize with README (already have one)

### Step 3: Push to GitHub
```bash
git remote add origin https://github.com/ZhenRobotics/openclaw-protocol-bridge.git
git branch -M main
git push -u origin main
```

### Step 4: Create Release
```bash
# Tag the release
git tag -a v1.0.0 -m "Release v1.0.0 - The TCP/IP of Agent Standards"
git push origin v1.0.0
```

Or via GitHub web interface:
1. Go to https://github.com/ZhenRobotics/openclaw-protocol-bridge/releases/new
2. Tag: `v1.0.0`
3. Title: `v1.0.0 - The TCP/IP of Agent Standards`
4. Description: Copy from CHANGELOG.md
5. Publish release

### Step 5: Configure GitHub Repository
- Add description: "The TCP/IP of Agent Standards - Universal protocol translation layer for AI Agents"
- Add topics: `ai-agents`, `protocol-bridge`, `mcp`, `a2a`, `agent-interoperability`
- Add website: https://protocol-bridge.dev (if available)
- Enable Issues
- Enable Discussions (optional)

---

## 🦾 Publishing to ClawHub

### Package Name on ClawHub
**Use**: `protocol-bridge` (shorter, cleaner for ClawHub)

### Step 1: Prepare ClawHub Package
```bash
# Create ClawHub-specific metadata (if required)
# Check ClawHub documentation for exact requirements
```

### Step 2: Upload to ClawHub
Follow ClawHub's publishing process:
1. Login to ClawHub
2. Navigate to publish/upload
3. Package name: `protocol-bridge`
4. Link to GitHub: `https://github.com/ZhenRobotics/openclaw-protocol-bridge`
5. Link to npm: `https://www.npmjs.com/package/openclaw-protocol-bridge`
6. Upload package or link repository

### Step 3: Configure ClawHub Listing
- Title: "Protocol Bridge"
- Tagline: "The TCP/IP of Agent Standards"
- Description: Use README.md summary
- Category: AI / Developer Tools / Agent Infrastructure
- Tags: protocol, bridge, mcp, a2a, agents, interoperability

---

## 📋 Post-Publishing Tasks

### 1. Verify All Platforms
- [ ] npm package installs correctly
- [ ] GitHub repository is accessible
- [ ] ClawHub listing is live
- [ ] All links work

### 2. Update Documentation
- [ ] Add badges to README.md
- [ ] Update links in all docs
- [ ] Announce on social media (optional)

### 3. Monitor
- [ ] Watch for issues on GitHub
- [ ] Monitor npm download stats
- [ ] Check ClawHub analytics

---

## 🏷️ Version Management

### Semantic Versioning
- **MAJOR** (1.x.x): Breaking changes
- **MINOR** (x.1.x): New features, backward compatible
- **PATCH** (x.x.1): Bug fixes, backward compatible

### Update Version
```bash
# Patch release (1.0.0 → 1.0.1)
npm version patch

# Minor release (1.0.0 → 1.1.0)
npm version minor

# Major release (1.0.0 → 2.0.0)
npm version major
```

### Publish New Version
```bash
# Update CHANGELOG.md first!

# Build and test
npm run build
npm test

# Commit changes
git add .
git commit -m "Release v1.0.1"

# Publish to npm
npm publish

# Push to GitHub
git push origin main
git tag -a v1.0.1 -m "Release v1.0.1"
git push origin v1.0.1

# Update ClawHub (manual)
```

---

## 📊 npm Package Badges

Add these to README.md:

```markdown
[![npm version](https://badge.fury.io/js/openclaw-protocol-bridge.svg)](https://www.npmjs.com/package/openclaw-protocol-bridge)
[![npm downloads](https://img.shields.io/npm/dm/openclaw-protocol-bridge.svg)](https://www.npmjs.com/package/openclaw-protocol-bridge)
[![GitHub stars](https://img.shields.io/github/stars/ZhenRobotics/openclaw-protocol-bridge.svg)](https://github.com/ZhenRobotics/openclaw-protocol-bridge)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
```

---

## 🚨 Troubleshooting

### npm publish fails with "package already exists"
```bash
# Change version in package.json
npm version patch
npm publish
```

### GitHub push rejected
```bash
# Pull latest changes first
git pull origin main --rebase
git push origin main
```

### Build fails
```bash
# Clean and rebuild
npm run clean
npm install
npm run build
```

---

## 📞 Support

- **GitHub Issues**: https://github.com/ZhenRobotics/openclaw-protocol-bridge/issues
- **npm Support**: https://www.npmjs.com/support
- **ClawHub Support**: Check ClawHub documentation

---

## ✅ Quick Publishing Commands

```bash
# Complete publishing workflow
npm run clean
npm run build
npm test
npm publish
git add .
git commit -m "Release v1.0.0"
git push origin main
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
```

---

**Ready to publish!** Follow the steps above in order. 🚀
