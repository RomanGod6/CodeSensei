# CodeSensei

### Your AI Coding Mentor — Right Inside Your Editor

A free, open-source VS Code/Cursor extension that passively observes your coding, infers what you're trying to build, and teaches you through subtle inline hints — like having a patient senior dev looking over your shoulder.

## Features

- **Passive Mentoring** — CodeSensei watches you code and offers teaching hints at natural breakpoints (save, pause, function complete, error)
- **Intent-Aware** — Infers what you're building from file names, imports, comments, and code patterns
- **Adaptive Difficulty** — Automatically detects your skill level and adjusts lesson depth
- **Inline Hints** — Subtle decorations with hover explanations and deep dives
- **Stuck Detection** — Notices when you're struggling and offers contextual nudges
- **Progress Tracking** — Optional gamified mode with XP, skill trees, and badges
- **BYOK (Bring Your Own Key)** — Works with Anthropic, OpenAI, Ollama (local), or any OpenAI-compatible API
- **Local Pattern Cache** — Instant feedback for common anti-patterns without API calls
- **Privacy First** — No accounts, no telemetry by default, API keys stored securely

## Supported Languages

Deep mentoring support with curated concept maps:
- **Python** — 50+ concepts covering Pythonic idioms, performance, typing, OOP, async
- **Go** — 40+ concepts covering error handling, concurrency, interfaces, packages
- **JavaScript/TypeScript** — 55+ concepts covering async patterns, types, closures, modules

All other languages get AI-powered mentoring using the model's knowledge.

## Quick Start

1. Install from VS Code Marketplace
2. Open Command Palette → `CodeSensei: Set API Key`
3. Enter your API key (Anthropic recommended)
4. Start coding — hints appear automatically!

## Commands

| Command | Description |
|---------|-------------|
| `CodeSensei: Toggle Active` | Pause/resume mentoring |
| `CodeSensei: Set API Key` | Configure your AI provider API key |
| `CodeSensei: Set Project Goal` | Tell CodeSensei what you're building |
| `CodeSensei: Analyze Current File` | Manually trigger analysis |
| `CodeSensei: Show Progress` | View your learning stats |
| `CodeSensei: Clear All Hints` | Remove all current hints |
| `CodeSensei: Toggle Quiet Mode` | Suppress hints temporarily |
| `CodeSensei: Export Progress` | Export learning data to JSON |
| `CodeSensei: Import Progress` | Import learning data from JSON |

## Configuration

```jsonc
{
  "codeSensei.provider": "anthropic",        // "openai" | "anthropic" | "ollama" | "custom"
  "codeSensei.model": "",                    // Leave empty for provider default
  "codeSensei.skillLevel": "auto",           // "beginner" | "intermediate" | "advanced" | "auto"
  "codeSensei.trackingMode": "minimal",      // "minimal" | "gamified"
  "codeSensei.triggers.onSave": true,
  "codeSensei.triggers.onPause": true,
  "codeSensei.triggers.onPauseDuration": 8000,
  "codeSensei.triggers.onFunctionComplete": true,
  "codeSensei.triggers.onError": true,
  "codeSensei.maxHintsPerFile": 5,
  "codeSensei.maxHintsPerSession": 20,
  "codeSensei.quietMode": false
}
```

## Hint Categories

| Icon | Category | Example |
|------|----------|---------|
| 💡 | Performance | "This is O(n²), here's O(n)" |
| 📚 | Concept | "This is called a closure" |
| ⚠️ | Anti-pattern | "Mutable default arguments are a Python gotcha" |
| 🎯 | Idiomatic | "In Go, use short variable declaration here" |
| 🔍 | Intent nudge | "Looks like you're building a linked list" |

## Architecture

```
src/
├── extension.ts          # Entry point
├── types.ts              # Shared type definitions
├── triggers/             # Event detection (save, pause, function, error)
├── context/              # Code analysis (diff, intent, skill, stuck detection)
├── engine/               # Core orchestration (analysis, dedup, rate limiting)
├── providers/            # AI provider adapters (Anthropic, OpenAI, Ollama)
├── prompts/              # AI prompt templates
├── rendering/            # VS Code UI (decorations, hover, CodeLens, status bar)
├── progress/             # Gamification (XP, badges, skill tree)
├── storage/              # Persistence (VS Code globalState, SecretStorage)
└── utils/                # Utilities (debouncing, language detection, logging)
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run watch

# Run tests
npm test

# Type check
npx tsc --noEmit
```

## Contributing

Contributions are welcome! Easy areas to contribute:

- **Concept maps** — Add JSON concept maps for new languages in `resources/language-data/`
- **Local patterns** — Add regex-based pattern rules in `src/engine/LocalPatternCache.ts`
- **Provider adapters** — Add support for new AI providers

## License

MIT
