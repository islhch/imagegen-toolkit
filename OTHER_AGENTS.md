# 与其它 Agent 一起使用

[返回 README](README.md) · [回到顶部](#与其它-agent-一起使用)

本仓库包含两个可移植的部分：

- **[mcp/server.mjs](mcp/server.mjs)** —— 标准 stdio MCP 服务（Node.js，无 npm 依赖）。任何支持 stdio MCP 的客户端都能运行它。
- **[skills/generate-image/](skills/generate-image/)** —— 一个 Markdown 技能。Claude Code、Codex 及同类 agent 都能加载。`when_to_use` 是 ZCode 专用字段，其它客户端会忽略；可移植的部分是 `name` 和 `description`。

[`.zcode-plugin/plugin.json`](.zcode-plugin/plugin.json) 清单、`agents/openai.yaml` 界面元数据和 `assets/` 图标是针对特定客户端的打包内容，在 ZCode 之外不是必需的。

## 目录

- [注册 MCP 服务](#注册-mcp-服务)
- [安装技能](#安装技能)
- [共享配置](#共享配置)
- [注意事项](#注意事项)
- [需要复制哪些文件](#需要复制哪些文件)

## 注册 MCP 服务

在 `args` 里使用本仓库的绝对路径；替换下面的 `<path-to-imagegen-toolkit>`。Windows 上 JSON 里可以用正斜杠（`D:/Code/imagegen-toolkit`）。

### Claude Code

项目根目录的 `.mcp.json`：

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

Claude Code 会设置 `CLAUDE_PROJECT_DIR`，服务端用它作为工作区。如果你的客户端不设置它，补上：

```json
"env": { "ZCODE_PROJECT_DIR": "<path-to-project>" }
```

### Codex

`~/.codex/config.toml`（按你的 Codex 版本调整）：

```toml
[mcp_servers.image_generation]
command = "node"
args = ["<path-to-imagegen-toolkit>/mcp/server.mjs"]

[mcp_servers.image_generation.env]
ZCODE_PROJECT_DIR = "<path-to-project>"
```

### Cursor / Cline / 其它 JSON 客户端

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

### 任意 stdio MCP 客户端

服务端通过 stdin/stdout 收发按行分隔的 JSON-RPC。按下面配置：

```text
command: node
args:    ["<path-to-imagegen-toolkit>/mcp/server.mjs"]
env:     ZCODE_PROJECT_DIR=<path-to-project>   （或让启动时的工作目录等于项目根目录）
```

服务端不监听端口，也不支持 HTTP 或 SSE。

## 安装技能

复制**整个文件夹**（不要只复制 `SKILL.md`），这样 `references/` 才能被解析：

```bash
# Claude Code（用户级）
mkdir -p ~/.claude/skills
cp -r skills/generate-image ~/.claude/skills/generate-image

# Codex（用户级；$CODEX_HOME 默认是 ~/.codex）
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -r skills/generate-image "${CODEX_HOME:-$HOME/.codex}/skills/generate-image"
```

- **Claude Code** 也支持项目级技能，放在 `.claude/skills/` 下。
- **Codex** 可以使用随附的 `agents/openai.yaml` 和图标；其它客户端是可选的。
- **没有技能目录的 agent** 可以把 [skills/generate-image/SKILL.md](skills/generate-image/SKILL.md) 的正文粘贴进系统提示词、`AGENTS.md` 或自定义指令文件。如果 agent 能读项目文件，把 `references/` 放在旁边。

技能的 `description` 告诉模型何时使用它。`when_to_use` 是 ZCode 使用的额外元数据，其它地方会忽略。

## 共享配置

所有客户端都可以读同一个文件：

```bash
node setup.mjs
```

这会写入 `~/.zcode/image-generation.json`。如果想放在一个中立的、多个 agent 共用的位置：

```bash
IMAGE_GENERATION_CONFIG=~/.config/image-generation.json node setup.mjs
```

然后在每个 MCP 客户端的 `env` 里把 `IMAGE_GENERATION_CONFIG` 设为同一路径。服务端也可以在没有配置文件的情况下使用 `IMAGE_GENERATION_BASE_URL` 和 `IMAGE_GENERATION_API_KEY`。

不要把配置提交到版本库：里面是中转站的 API Key。只使用你信任的中转站；提示词和参考图都会发给你配置的中转站。

## 注意事项

- **工作区**：服务端按 `ZCODE_PROJECT_DIR` → `CLAUDE_PROJECT_DIR` → `process.cwd()` 的顺序解析工作区。至少设置其中一个（或者让 MCP 服务以项目根目录为工作目录启动）。输入文件和 `output_path` 都必须在这个工作区内，否则工具会拒绝。
- **代理**：代理自动检测读取的是 Windows 注册表。macOS/Linux 上在配置里写 `"proxy": "http://127.0.0.1:7890"`（或 `"off"`）。`--use-env-proxy` 自重启需要 Node 22.19+。
- **图片可能是 WebP**：中转站返回的格式可能和请求的不同；服务端按文件头识别格式并报告实际路径与格式。
- **传输方式**：仅 stdio。如果客户端只支持 HTTP/SSE 的 MCP 服务，需要在前面加一个桥接，或者换用支持 stdio 的客户端。
- **版本**：服务端报告 `0.1.1`。
- **许可**：Apache-2.0。本仓库自身的许可证见 [LICENSE](LICENSE)。技能中的提示词指导改编自 OpenAI 的 imagegen skill；见 [licenses/openai-imagegen-LICENSE.txt](licenses/openai-imagegen-LICENSE.txt)。

## 需要复制哪些文件

| 用途 | 路径 |
| --- | --- |
| MCP 工具 | [mcp/server.mjs](mcp/server.mjs) |
| 技能 | [skills/generate-image/](skills/generate-image/) |
| 交互式配置 | [setup.mjs](setup.mjs) |
| ZCode 打包（ZCode 之外可选） | [.zcode-plugin/plugin.json](.zcode-plugin/plugin.json) |
