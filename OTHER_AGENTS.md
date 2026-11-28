# Using with other agents

[中文 README](README_CN.md) · [English README](README.md) · [Back to top](#using-with-other-agents)

This repository contains two portable pieces:

- **[mcp/server.mjs](mcp/server.mjs)** — a standard stdio MCP server (Node.js, no npm dependencies). Any client that supports stdio MCP can run it.
- **[skills/generate-image/](skills/generate-image/)** — a Markdown skill. Claude Code, Codex, and similar agents can load it. The `when_to_use` frontmatter field is ZCode-specific and is ignored by other clients; `name` and `description` are the portable parts.

The [`.zcode-plugin/plugin.json`](.zcode-plugin/plugin.json) manifest, the `agents/openai.yaml` UI metadata, and the `assets/` icons are packaging for specific clients. They are not required outside ZCode.

## Contents

- [Register the MCP server](#register-the-mcp-server)
- [Install the skill](#install-the-skill)
- [Share the configuration](#share-the-configuration)
- [Caveats](#caveats)
- [What to copy](#what-to-copy)

## Register the MCP server

Use an absolute path to this repository in `args`; replace `<path-to-imagegen-toolkit>` below. On Windows, forward slashes work in JSON (`D:/Code/imagegen-toolkit`).

### Claude Code

Project `.mcp.json`:

```json
{
  "mcpServers": {
    "image_generation": {
      "type": "stdio",
      "command": "node",
      "args": ["<path-to-imagegen-toolkit>/mcp/server.mjs"]
    }
  }
}
```

Claude Code sets `CLAUDE_PROJECT_DIR`, which the server uses as the workspace. If your client does not set it, add:

```json
"env": { "ZCODE_PROJECT_DIR": "<path-to-project>" }
```

### Codex

`~/.codex/config.toml` (adapt to your Codex version):

```toml
[mcp_servers.image_generation]
command = "node"
args = ["<path-to-imagegen-toolkit>/mcp/server.mjs"]

[mcp_servers.image_generation.env]
ZCODE_PROJECT_DIR = "<path-to-project>"
```

### Cursor / Cline / other JSON clients

```json
{
  "mcpServers": {
    "image_generation": {
      "command": "node",
      "args": ["<path-to-imagegen-toolkit>/mcp/server.mjs"],
      "env": { "ZCODE_PROJECT_DIR": "<path-to-project>" }
    }
  }
}
```

### Any stdio MCP client

The server speaks line-delimited JSON-RPC over stdin/stdout. Configure:

```text
command: node
args:    ["<path-to-imagegen-toolkit>/mcp/server.mjs"]
env:     ZCODE_PROJECT_DIR=<path-to-project>   (or launch with cwd = project root)
```

The server does not listen on a port and does not support HTTP or SSE.

## Install the skill

Copy the **whole folder** (not just `SKILL.md`) so `references/` resolves:

```bash
# Claude Code (user scope)
mkdir -p ~/.claude/skills
cp -r skills/generate-image ~/.claude/skills/generate-image

# Codex (user scope; $CODEX_HOME defaults to ~/.codex)
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -r skills/generate-image "${CODEX_HOME:-$HOME/.codex}/skills/generate-image"
```

- **Claude Code** also supports project-scoped skills under `.claude/skills/`.
- **Codex** can use the bundled `agents/openai.yaml` and icons; they are optional for other clients.
- **Agents without a skills directory** can paste the body of [skills/generate-image/SKILL.md](skills/generate-image/SKILL.md) into their system prompt, `AGENTS.md`, or custom instruction file. Keep `references/` next to it if the agent can read project files.

The skill's `description` tells the model when to use it. `when_to_use` is extra metadata used by ZCode and ignored elsewhere.

## Share the configuration

All clients can read the same file:

```bash
node setup.mjs
```

This writes `~/.zcode/image-generation.json`. For a neutral location shared by several agents:

```bash
IMAGE_GENERATION_CONFIG=~/.config/image-generation.json node setup.mjs
```

Then set `IMAGE_GENERATION_CONFIG` in each MCP client's `env` to the same path. The server also accepts `IMAGE_GENERATION_BASE_URL` and `IMAGE_GENERATION_API_KEY` without a config file.

Do not commit the config: it contains the relay API key. Only use a relay you trust; prompts and reference images are sent to it.

## Caveats

- **Workspace**: the server resolves the workspace as `ZCODE_PROJECT_DIR` → `CLAUDE_PROJECT_DIR` → `process.cwd()`. Set one of them (or launch the MCP server with the project root as cwd). Input files and `output_path` must stay inside that workspace; otherwise the tool rejects them.
- **Proxy**: proxy auto-detection reads the Windows registry. On macOS/Linux set `"proxy": "http://127.0.0.1:7890"` (or `"off"`) in the config. The `--use-env-proxy` re-exec requires Node 22.19+.
- **Images may be WebP**: the relay can return a format different from the requested one; the server saves by magic bytes and reports the actual path/format.
- **Transport**: stdio only. If a client supports only HTTP/SSE MCP servers, put a bridge in front or use a client with stdio support.
- **Version**: the server reports `0.1.1`.
- **License**: Apache-2.0. The repository's own license is in [LICENSE](LICENSE). The skill's prompting guidance is adapted from OpenAI's imagegen skill; see [licenses/openai-imagegen-LICENSE.txt](licenses/openai-imagegen-LICENSE.txt).

## What to copy

| Need | Path |
| --- | --- |
| MCP tool | [mcp/server.mjs](mcp/server.mjs) |
| Skill | [skills/generate-image/](skills/generate-image/) |
| Interactive config | [setup.mjs](setup.mjs) |
| ZCode packaging (optional outside ZCode) | [.zcode-plugin/plugin.json](.zcode-plugin/plugin.json) |
