# Pi Agent

A simple interactive agent built with the Pi framework (@mariozechner/pi-agent-core + @mariozechner/pi-ai) using Claude as the LLM provider.

## Project Structure

- `src/index.ts` — Main entry point: agent setup, tool definitions, and interactive REPL
- `package.json` — Dependencies and scripts
- `tsconfig.json` — TypeScript configuration

## Setup

1. Install dependencies: `npm install`
2. Set your Anthropic API key: `export ANTHROPIC_API_KEY=sk-ant-...`
3. Build: `npm run build`
4. Run: `npm start`

## Tools

The agent has three built-in tools:

- **get_time** — Returns the current date/time in a given timezone
- **calculate** — Evaluates mathematical expressions
- **random_number** — Generates a random integer in a range

## Development

- `npm run dev` — Build and run in one step
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run the compiled agent
