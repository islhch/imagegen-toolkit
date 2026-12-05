# Project collaboration notes

## Overview

- This repository is an OpenAI-compatible image generation toolkit for AI agents. It ships a zero-dependency Node.js MCP stdio server, a CLI initialization entry point, and a reusable skill.
- The MCP server lives in `mcp/server.mjs`; the CLI in `bin/imagegen-toolkit.mjs`; configuration initialization in `setup.mjs`; skill docs and prompt references in `skills/generate-image/`.
- The project targets Node.js 20+. The MCP server must stay dependency-free and stdio-only.

## Change conventions

- Read the relevant implementation, `README.md`, `OTHER_AGENTS.md`, and `CONTRIBUTING.md` first, then follow existing behavior and naming.
- Keep changes minimal and focused. Preserve existing behavior, comments, and the user's uncommitted work. Do not overwrite or revert changes unrelated to the current task.
- Source, configuration, and documentation use UTF-8 without a BOM and LF line endings. Chinese content must remain readable; new comments should explain the reason and avoid restating what the code already says.
- Never commit API keys, private relay URLs, local configuration, or generated images. Do not weaken path restrictions, overwrite protection, size limits, HTTPS download checks, or secret redaction.
- When parameter behavior changes, update the MCP schema, `README.md`, `OTHER_AGENTS.md`, and the skill references together.
- Do not bump the version or `SERVER_VERSION` in ordinary changes; releases are handled by the maintainer.

## Verification

Run the checks appropriate to the change. Basic checks:

```sh
node --check mcp/server.mjs
node --check setup.mjs
node -e "for (const f of ['.zcode-plugin/plugin.json','package.json']) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('JSON OK')"
```

For MCP protocol changes, also run the initialization and `tools/list` smoke flow described in `CONTRIBUTING.md`. The repository has no npm test script; do not run unrelated or live image generation tests unless the change itself requires them.
