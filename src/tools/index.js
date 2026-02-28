/**
 * Tool 自动注册模块
 *
 * 【MCP Tool 注册机制】
 * MCP 服务启动后，AI 客户端会请求"列出所有可用 Tool"。
 * Tool 必须在服务启动时通过 server.registerTool() 注册，之后才能被 AI 发现和调用。
 *
 * 【本模块的自动注册策略】
 * 无需手动 import 每个 Tool 文件，只需：
 *   1. 在 src/tools/ 下新建 xxx.js
 *   2. 导出名为 registerXxxTool(server) 的函数
 *   3. 重启服务后自动注册
 *
 * 【实现原理】
 * 1. 读取 src/tools/ 目录下所有 .js 文件（排除 index.js 自身）
 * 2. 动态 import() 每个文件
 * 3. 扫描模块导出，找到所有以 "register" 开头的函数
 * 4. 依次调用这些函数，传入 server 实例完成注册
 *
 * 这样做的好处：新增 Tool 时不需要修改任何已有文件，实现零耦合扩展。
 */

import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { logger } from "../utils/logger.js";

// ESM 中没有 __dirname，需要手动从 import.meta.url 推导
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** 判断是否为 Tool 文件（排除 index.js 自身） */
const isToolFile = (fileName) => fileName.endsWith(".js") && fileName !== "index.js";

/**
 * 从模块导出中提取所有注册函数
 * 约定：导出名以 "register" 开头且类型为 function 的，视为注册函数。
 * 一个文件可以导出多个注册函数（即注册多个 Tool）。
 */
const resolveRegisterFunctions = (moduleObject) =>
  Object.entries(moduleObject)
    .filter(([key, value]) => key.startsWith("register") && typeof value === "function")
    .map(([, value]) => value);

/**
 * 自动扫描并注册所有 Tool
 * @param {McpServer} server - MCP 服务实例
 */
export const registerAllTools = async (server) => {
  const fileNames = await readdir(__dirname);
  const toolFiles = fileNames.filter(isToolFile);

  for (const fileName of toolFiles) {
    const filePath = path.join(__dirname, fileName);
    // 动态导入 Tool 文件（ESM 中需要转为 file:// URL）
    const moduleObject = await import(pathToFileURL(filePath).href);
    const registerFunctions = resolveRegisterFunctions(moduleObject);

    if (!registerFunctions.length) {
      logger.warn(`tool file has no register function: ${fileName}`);
      continue;
    }

    // 调用每个注册函数，将 Tool 注册到 server 上
    registerFunctions.forEach((registerFn) => registerFn(server));
    logger.info(`tool registered: ${fileName}`, { count: registerFunctions.length });
  }
};
