#!/usr/bin/env node
// 交互式初始化 ~/.agents/image-generation.json。零依赖，运行：node setup.mjs
import { chmod, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";

const DEFAULT_MODELS = {
  flare: "gpt-image-2.6-flare",
  sunburst: "gpt-image-2.6-sunburst",
  base: "gpt-image-2.6",
};

const USAGE = `用法：node setup.mjs

交互式创建或更新生图配置。
默认写入 ~/.agents/image-generation.json（多个 agent 共用同一份）；
设置 IMAGE_GENERATION_CONFIG 可以指定其它路径。`;

function defaultConfigPath() {
  return join(homedir(), ".agents", "image-generation.json");
}

function configPath() {
  const raw = process.env.IMAGE_GENERATION_CONFIG?.trim();
  return raw ? resolve(raw) : defaultConfigPath();
}

/** 把回调式 readline.question 包成 Promise；回调式 Interface 才有 _writeToOutput，可用来隐藏 Key。 */
function ask(rl, prompt) {
  return new Promise((resolve, reject) => {
    try {
      rl.question(prompt, resolve);
    } catch (error) {
      reject(error);
    }
  });
}

function normalizeBaseUrlInput(value) {
  if (!value) throw new Error("baseUrl 不能为空");
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  let url;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("baseUrl 无法解析");
  }
  if (url.username || url.password) throw new Error("baseUrl 不能包含账号密码");
  if (url.search || url.hash) throw new Error("baseUrl 不能带查询参数或锚点");
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) {
    throw new Error("baseUrl 必须是 https（本机回环可用 http）");
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

function normalizeProxyInput(value) {
  const text = value.trim();
  if (!text) return "auto";
  const lower = text.toLowerCase();
  if (lower === "auto") return "auto";
  if (["off", "none", "false"].includes(lower)) return "off";
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`;
  let url;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("proxy 无法解析");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("proxy 只支持 http / https");
  }
  return url.href.replace(/\/$/, "");
}

function validateDefaultModel(value) {
  if (!value) throw new Error("defaultModel 不能为空");
  if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/.test(value)) {
    throw new Error("defaultModel 只能是别名或合法的模型 ID");
  }
  return value;
}

/** 密码类输入：隐藏终端回显；不支持隐藏时退回可见输入并提示。 */
async function hiddenQuestion(rl, prompt) {
  if (typeof rl._writeToOutput !== "function") {
    process.stdout.write("（当前环境无法隐藏输入，API Key 会显示在终端）\n");
    return ask(rl, prompt);
  }
  const original = rl._writeToOutput;
  rl._writeToOutput = () => {};
  process.stdout.write(prompt);
  try {
    const answer = await ask(rl, "");
    process.stdout.write("\n");
    return answer;
  } finally {
    rl._writeToOutput = original;
  }
}

async function askValidated(rl, label, { defaultValue = "", validate }) {
  for (;;) {
    const hint = defaultValue ? ` [${defaultValue}]` : "";
    const answer = (await ask(rl, `${label}${hint}: `)).trim();
    const value = answer || defaultValue;
    try {
      return validate ? validate(value) : value;
    } catch (error) {
      console.log(`  ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

async function askApiKey(rl, existingKey) {
  for (;;) {
    const prompt = existingKey ? "API Key（直接回车保留现有）: " : "API Key: ";
    const answer = (await hiddenQuestion(rl, prompt)).trim();
    const value = answer || existingKey;
    if (!value) {
      console.log("  API Key 不能为空");
      continue;
    }
    if (/[\s\p{Cc}]/u.test(value) || value.length > 512) {
      console.log("  API Key 不能包含空白或控制字符");
      continue;
    }
    return value;
  }
}

async function main() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(USAGE);
    return;
  }

  const path = configPath();
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    let info;
    try {
      info = await stat(path);
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }

    let existing = {};
    let parseError = false;
    if (info) {
      if (!info.isFile()) throw new Error(`配置路径不是普通文件：${path}`);
      try {
        const parsed = JSON.parse(await readFile(path, "utf8"));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) existing = parsed;
        else parseError = true;
      } catch {
        parseError = true;
      }
      console.log(`配置文件已存在：${path}`);
      if (parseError) {
        console.log("  现有文件无法解析，将按新配置覆盖。");
      } else {
        console.log(`  baseUrl: ${existing.baseUrl ?? "(未设置)"}`);
        console.log(`  proxy: ${existing.proxy ?? "(未设置)"}`);
        console.log(`  defaultModel: ${existing.defaultModel ?? "(未设置)"}`);
        console.log(`  apiKey: ${existing.apiKey ? `已设置（${String(existing.apiKey).length} 字符）` : "(未设置)"}`);
      }
      const answer = (await ask(rl, "覆盖？(y/N): ")).trim().toLowerCase();
      if (answer !== "y" && answer !== "yes") {
        console.log("未修改。");
        return;
      }
    }

    const existingBaseUrl = typeof existing.baseUrl === "string" ? existing.baseUrl : "";
    const existingProxy =
      typeof existing.proxy === "string" ? existing.proxy : existing.proxy === false ? "off" : "auto";
    const existingDefaultModel = typeof existing.defaultModel === "string" ? existing.defaultModel : "base";
    const existingApiKey = typeof existing.apiKey === "string" ? existing.apiKey : "";

    const baseUrl = await askValidated(rl, "baseUrl（如 https://your-relay.example.com）", {
      defaultValue: existingBaseUrl,
      validate: normalizeBaseUrlInput,
    });
    const apiKey = await askApiKey(rl, existingApiKey);
    const proxy = await askValidated(rl, "proxy（auto / off / http://127.0.0.1:7897）", {
      defaultValue: existingProxy,
      validate: normalizeProxyInput,
    });
    const defaultModel = await askValidated(rl, "defaultModel（base / flare / sunburst）", {
      defaultValue: existingDefaultModel,
      validate: validateDefaultModel,
    });

    const models =
      existing.models &&
      typeof existing.models === "object" &&
      !Array.isArray(existing.models) &&
      Object.keys(existing.models).length
        ? existing.models
        : DEFAULT_MODELS;

    const config = { baseUrl, apiKey, proxy, defaultModel, models };
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
    // Windows 上 chmod 可能不生效；用户目录本身已经是按用户隔离的。
    try {
      await chmod(path, 0o600);
    } catch {}

    console.log(`\n已写入：${path}`);
    console.log(`  baseUrl: ${baseUrl}`);
    console.log(`  proxy: ${proxy}`);
    console.log(`  defaultModel: ${defaultModel}`);
    console.log(`  API Key: ${apiKey === existingApiKey && existingApiKey ? "保留现有（不回显）" : "已保存（不回显）"}`);
    console.log("\n下一步：重启或新建 agent 会话，然后直接说「生图」。");
  } finally {
    rl.close();
  }
}

process.on("SIGINT", () => {
  console.log("\n已取消。");
  process.exit(130);
});

main().catch((error) => {
  console.error(`\n初始化失败：${error?.message ?? error}`);
  process.exitCode = 1;
});
