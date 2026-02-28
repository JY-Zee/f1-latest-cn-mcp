/**
 * 健康检查 Tool
 *
 * 【MCP Tool 注册三要素】
 * server.registerTool() 需要三个参数：
 *
 *   1. toolName (string)
 *      工具的唯一标识符。AI 模型通过这个名称来调用工具。
 *      命名建议：snake_case，简短且语义清晰，如 "health_check"、"f1_latest_news"。
 *
 *   2. toolConfig (object)
 *      工具的元信息，用于告诉 AI "这个工具是做什么的、需要什么参数"：
 *      - title: 工具的展示名称（给人看的）
 *      - description: 工具的功能描述（给 AI 看的，AI 据此决定何时调用此工具）
 *        ★ description 非常重要！它直接影响 AI 能否正确理解和调用你的工具。
 *        写得越清楚，AI 调用得越准确。
 *      - inputSchema: 参数定义（使用 Zod schema 或空对象 {}）
 *        - 空对象 {} 表示无参数
 *        - 使用 Zod 时，每个字段的 .describe() 也会被 AI 读取
 *
 *   3. handler (async function)
 *      实际执行逻辑的异步函数。
 *      - 接收参数对象（由 AI 传入，已经过 inputSchema 校验）
 *      - 必须返回 MCP 标准格式：{ content: [{ type: "text", text: "..." }] }
 *      - 建议用 createSafeToolHandler 包裹，实现统一异常处理
 *
 * 【本 Tool 功能】
 * 最简单的 Tool 示例：无参数，返回服务状态和当前时间。
 * 适合用于验证 MCP 服务是否正常运行。
 */

import { createSafeToolHandler } from "../utils/safe-tool.js";
import { createSuccessResult } from "../utils/response.js";

export const registerHealthTool = (server) => {
  server.registerTool(
    // 参数 1：工具名称，AI 通过此名称调用
    "health_check",
    // 参数 2：工具元信息
    {
      title: "Health Check",
      description: "检查 MCP 服务是否正常运行",
      // 无输入参数
      inputSchema: {},
    },
    // 参数 3：用 createSafeToolHandler 包裹的处理函数
    createSafeToolHandler("health_check", async () =>
      createSuccessResult({
        ok: true,
        message: "MCP server is healthy",
        timestamp: new Date().toISOString(),
      }),
    ),
  );
};
