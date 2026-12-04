#!/usr/bin/env node
// npm 包入口：无参数或 `mcp` 时以 stdio MCP 服务运行，`init` 进入交互式配置。
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const command = process.argv[2];

function printHelp() {
  console.log(`用法：imagegen-toolkit [命令]

  无参数 / mcp   以 stdio MCP 服务运行，供 MCP 客户端拉起
  init           交互式创建或更新 ~/.agents/image-generation.json
  --version      输出版本号
  --help         显示本帮助

环境变量：
  IMAGE_GENERATION_CONFIG     配置文件路径
  IMAGE_GENERATION_BASE_URL   中转站地址（可替代配置文件）
  IMAGE_GENERATION_API_KEY    中转站 API Key（可替代配置文件）
  IMAGE_GENERATION_PROXY      代理设置：auto / off / http://...
`);
}

if (command === "--help" || command === "-h" || command === "help") {
  printHelp();
  process.exit(0);
}

if (command === "--version" || command === "-v") {
  const pkg = JSON.parse(readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"));
  console.log(pkg.version);
  process.exit(0);
}

if (command === "init") {
  const setup = fileURLToPath(new URL("../setup.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [setup], { stdio: "inherit" });
  process.exit(result.status ?? 1);
}

if (command !== undefined && command !== "mcp") {
  console.error(`未知命令：${command}`);
  printHelp();
  process.exit(2);
}

// 交互式终端里直接运行，大概率是误触：打印帮助而不是挂起等 stdin。
if (command === undefined && process.stdin.isTTY && process.stdout.isTTY) {
  printHelp();
  process.exit(0);
}

const { main } = await import("../mcp/server.mjs");
main();
