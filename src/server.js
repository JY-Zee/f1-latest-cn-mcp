/**
 * MCP 服务入口文件
 *
 * 【MCP 核心概念】
 * MCP（Model Context Protocol）是一种让 AI 模型（如 Claude、GPT）调用外部工具的协议。
 * 它定义了 AI 与工具服务之间的通信标准，使 AI 能够：
 *   1. 发现可用工具（discover tools）
 *   2. 理解工具参数（understand input schema）
 *   3. 调用工具并获取结果（invoke tool & receive result）
 *
 * 【本文件的职责】
 * 1. 创建 McpServer 实例 —— MCP 服务的核心对象，管理所有已注册的 Tool
 * 2. 注册所有工具（Tool）—— 通过自动扫描 src/tools/ 目录完成
 * 3. 创建传输层（Transport）并启动服务 —— 让 AI 客户端能与本服务通信
 * 4. 全局异常处理 —— 防止未捕获异常导致服务崩溃
 *
 * 【启动流程】
 * npm run start  →  node src/server.js  →  bootstrap()
 *   → createServer()        : 创建 McpServer
 *   → registerAllTools()    : 自动扫描并注册 tools
 *   → new StdioServerTransport() : 创建 stdio 传输层
 *   → server.connect()      : 连接传输层，服务就绪
 */

// McpServer: MCP SDK 提供的服务端核心类，用于注册工具、处理 AI 的调用请求
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// StdioServerTransport: 基于 stdin/stdout 的传输层实现
// 【为什么用 stdio？】
// MCP 支持多种传输方式（stdio、HTTP SSE 等）。
// stdio 是最简单的方式 —— AI 客户端（如 Cursor）通过子进程启动本服务，
// 用 stdin 发送请求、stdout 接收响应，无需网络端口，开箱即用。
// 注意：因为 stdout 被 MCP 协议占用，所以日志必须输出到 stderr（见 logger.js）。
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { SERVER_INFO } from "./config/constants.js";
import { registerAllTools } from "./tools/index.js";
import { logger } from "./utils/logger.js";

/**
 * 创建 MCP 服务实例
 * name 和 version 会在 AI 客户端连接时返回，用于标识本服务。
 * AI 客户端可以据此展示服务名称。
 */
const createServer = () =>
  new McpServer({
    name: SERVER_INFO.name,
    version: SERVER_INFO.version,
  });

/**
 * 启动引导函数
 * 按顺序完成：创建服务 → 注册工具 → 连接传输层
 */
const bootstrap = async () => {
  // 1. 创建 MCP 服务实例
  const server = createServer();

  // 2. 自动扫描 src/tools/ 目录，注册所有 Tool
  await registerAllTools(server);

  // 3. 创建 stdio 传输层并连接
  // 连接后，本进程会持续监听 stdin，等待 AI 客户端发送 JSON-RPC 请求
  const transport = new StdioServerTransport();
  await server.connect(transport);

  logger.info("MCP server started");
};

// 全局异常兜底，防止服务因未处理异常而意外退出
process.on("uncaughtException", (error) => {
  logger.error("uncaughtException", { message: error?.message, stack: error?.stack });
});

process.on("unhandledRejection", (reason) => {
  logger.error("unhandledRejection", { reason: String(reason) });
});

// 启动服务，启动失败则记录日志并退出
bootstrap().catch((error) => {
  logger.error("bootstrap failed", { message: error?.message, stack: error?.stack });
  process.exit(1);
});
