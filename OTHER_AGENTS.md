# 在其它 Agent 中使用

[返回 README](README.md) · [回到顶部](#在其它-agent-中使用)

> 优先用插件市场或 npm：ZCode、Claude Code 见 [README 的「安装」](README.md#安装)，Codex 和 Cursor 导入仓库里的 `.codex-plugin/`、`.cursor-plugin/`。
> 本文档写给**没有插件系统**的 MCP 客户端，以及需要手动排障的场景。

本仓库可以拆成两个可移植的部分：

- **[mcp/server.mjs](mcp/server.mjs)** —— 标准 stdio MCP 服务（Node.js，无 npm 依赖）。任何支持 stdio MCP 的客户端都能运行它。
- **[skills/generate-image/](skills/generate-image/)** —— 一个 Markdown 技能。`when_to_use` 是 ZCode 专用字段，其它客户端会忽略；可移植的部分是 `name` 和 `description`。

## 目录

- [注册 MCP 服务](#注册-mcp-服务)
- [安装技能](#安装技能)
- [共享配置](#共享配置)
- [注意事项](#注意事项)
- [需要复制哪些文件](#需要复制哪些文件)

## 注册 MCP 服务

支持 stdio 的客户端，本质只需要一条命令。推荐用 npm 包：

```text
command: npx
args:    ["-y", "imagegen-toolkit"]
```

不想用 npm 时，克隆仓库后换成：

```text
command: node
args:    ["<仓库路径>/mcp/server.mjs"]
```

大多数 JSON 配置的客户端形状如下，把 `command` / `args` 填进去即可：

```json
{
  "mcpServers": {
    "image_generation": {
      "command": "npx",
      "args": ["-y", "imagegen-toolkit"]
    }
  }
}
```

- 各客户端的配置文件格式不同（JSON、TOML、图形面板），字段也可能叫 `mcpServers`、`mcp_servers` 或 `mcp.servers`，按对应客户端的文档填写
- 服务端只走 stdin/stdout，不监听端口，也不支持 HTTP 或 SSE
- 需要固定工作区时设置 `ZCODE_PROJECT_DIR` 或 `CLAUDE_PROJECT_DIR`，见[注意事项](#注意事项)

## 安装技能

技能负责“何时用、怎么调用”，真正干活的是 MCP 服务，两者要一起装。

复制**整个文件夹**（不要只复制 `SKILL.md`），这样 `references/` 才能被解析：

```bash
cp -r skills/generate-image <客户端的技能目录>/generate-image
```

常见技能目录：`~/.claude/skills`、`~/.codex/skills`、`~/.agents/skills`。没有技能目录的客户端，可以把 [SKILL.md](skills/generate-image/SKILL.md) 的正文粘贴进系统提示词或 `AGENTS.md`。

技能的 `description` 告诉模型何时使用它；`when_to_use` 只有 ZCode 会读。

## 共享配置

```bash
npx imagegen-toolkit init
# 或克隆仓库后
node setup.mjs
```

两者都会写入 `~/.agents/image-generation.json`（多个 agent 共用这一份，不用分别配置）。首次调用时如果文件不存在，服务端会自动创建模板并提示填写。也可以用 `IMAGE_GENERATION_CONFIG` 换一个路径，或者完全不用配置文件，直接提供 `IMAGE_GENERATION_BASE_URL` 和 `IMAGE_GENERATION_API_KEY` 环境变量。

不要把配置提交到版本库：里面是中转站的 API Key。只使用你信任的中转站；提示词和参考图都会发给它。

## 注意事项

- **工作区**：服务端按 `ZCODE_PROJECT_DIR` → `CLAUDE_PROJECT_DIR` → `process.cwd()` 的顺序解析工作区。至少设置其中一个，或者让 MCP 服务以项目根目录为工作目录启动。输入文件和 `output_path` 都必须在这个工作区内，否则工具会拒绝。
- **代理**：代理自动检测读取的是 Windows 注册表。macOS/Linux 上在配置里写 `"proxy": "http://127.0.0.1:7890"`（或 `"off"`）。`--use-env-proxy` 自重启需要 Node 22.19+。
- **图片可能是 WebP**：中转站返回的格式可能和请求的不同；服务端按文件头识别格式并报告实际路径与格式。
- **传输方式**：仅 stdio。如果客户端只支持 HTTP/SSE 的 MCP 服务，需要在前面加一个桥接，或者换用支持 stdio 的客户端。
- **版本**：服务端报告 `0.2.1`。
- **许可**：Apache-2.0。本仓库自身的许可证见 [LICENSE](LICENSE)。技能中的提示词指导改编自 OpenAI 的 imagegen skill；见 [licenses/openai-imagegen-LICENSE.txt](licenses/openai-imagegen-LICENSE.txt)。

## 需要复制哪些文件

| 用途 | 路径 |
| --- | --- |
| MCP 工具 | [mcp/server.mjs](mcp/server.mjs) |
| 技能 | [skills/generate-image/](skills/generate-image/) |
| 交互式配置 | [setup.mjs](setup.mjs) |
| 各客户端插件清单（可选） | [.zcode-plugin/](.zcode-plugin/)、[.claude-plugin/](.claude-plugin/)、[.codex-plugin/](.codex-plugin/)、[.cursor-plugin/](.cursor-plugin/) |
