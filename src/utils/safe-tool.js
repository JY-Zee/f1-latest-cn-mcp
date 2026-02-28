/**
 * Tool 安全执行包装器
 *
 * 【设计目的】
 * 每个 Tool 的 handler 都可能抛异常（网络超时、参数错误、解析失败等）。
 * 如果不做统一 try-catch，异常会导致 MCP 协议层返回一个不友好的错误给 AI 客户端。
 *
 * createSafeToolHandler 做了两件事：
 *   1. 统一 try-catch —— 捕获所有异常，转为标准错误响应格式
 *   2. 统一日志记录 —— 自动记录 Tool 的执行开始、成功、失败
 *
 * 【使用方式】
 * 在注册 Tool 时，将 handler 用 createSafeToolHandler 包裹：
 *
 *   server.registerTool(
 *     "tool_name",
 *     { title, description, inputSchema },
 *     createSafeToolHandler("tool_name", async (params) => {
 *       // 你的业务逻辑，直接 throw 即可，无需手动 catch
 *       return createSuccessResult(...);
 *     })
 *   );
 *
 * 【执行流程】
 * AI 调用 Tool → MCP SDK 解析参数 → createSafeToolHandler 包装的函数被调用
 *   → try: 执行 handler(params)，记录成功日志，返回结果
 *   → catch: 映射错误码，记录失败日志，返回标准错误响应
 */

import { ERROR_CODES, mapErrorToCode } from "../config/error-codes.js";
import { logger } from "./logger.js";
import { createErrorResult } from "./response.js";

/**
 * 创建安全的 Tool 处理函数
 * @param {string} toolName - 工具名称，用于日志标识
 * @param {(params: object) => Promise<object>} handler - 实际的业务处理函数
 * @returns {(params: object) => Promise<object>} 包装后的安全处理函数
 */
export const createSafeToolHandler = (toolName, handler) => async (params = {}) => {
  try {
    logger.info(`tool execute start: ${toolName}`, { params });
    const result = await handler(params);
    logger.info(`tool execute success: ${toolName}`);
    return result;
  } catch (error) {
    // 自动将异常映射为标准错误码
    const code = mapErrorToCode(error) || ERROR_CODES.TOOL_EXECUTION_FAILED;
    const message = error?.message || "Tool execution failed";

    logger.error(`tool execute failed: ${toolName}`, {
      code,
      message,
      stack: error?.stack,
    });

    // 返回标准格式的错误响应，AI 可以据此理解失败原因
    return createErrorResult({
      code,
      message,
      detail: `tool=${toolName}`,
    });
  }
};
