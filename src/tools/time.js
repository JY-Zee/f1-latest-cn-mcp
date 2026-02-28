/**
 * 时间格式化 Tool
 *
 * 【inputSchema 参数定义详解】
 * MCP SDK 支持使用 Zod（一个 TypeScript-first 的 schema 校验库）来定义参数。
 * SDK 内部会自动将 Zod schema 转换为 JSON Schema，供 AI 客户端理解参数结构。
 *
 * 常用 Zod 类型：
 *   z.string()             —— 字符串
 *   z.number()             —— 数字
 *   z.boolean()            —— 布尔值
 *   z.number().int()       —— 整数
 *   z.number().min(1)      —— 最小值
 *   z.string().optional()  —— 可选参数（不传时为 undefined）
 *   z.enum(["a", "b"])     —— 枚举值
 *   z.array(z.string())    —— 字符串数组
 *
 * ★ .describe("说明文字") 非常重要！
 *   AI 会读取这段文字来理解参数的含义和用法。
 *   写得越清楚，AI 传参越准确。
 *
 * 【本 Tool 功能】
 * 格式化时间，支持自定义输入时间和输出格式。
 * 展示了如何定义可选参数、参数校验、以及返回业务错误。
 */

import dayjs from "dayjs";
import * as z from "zod/v4";
import { ERROR_CODES } from "../config/error-codes.js";
import { createSafeToolHandler } from "../utils/safe-tool.js";
import { createErrorResult, createSuccessResult } from "../utils/response.js";

export const registerTimeTool = (server) => {
  server.registerTool(
    "format_time",
    {
      title: "Format Time",
      description: "格式化时间，支持自定义输入时间和格式",
      inputSchema: {
        // 可选参数：输入的时间字符串，不传则使用当前时间
        input: z.string().optional().describe("可选，默认当前时间"),
        // 可选参数：输出格式，dayjs 格式化语法
        format: z.string().optional().describe("可选，默认 YYYY-MM-DD HH:mm:ss"),
      },
    },
    createSafeToolHandler("format_time", async ({ input, format }) => {
      const target = input ? dayjs(input) : dayjs();

      // 业务校验失败时，返回标准错误响应（而非 throw）
      // 这样 AI 能拿到结构化的错误信息，可据此调整参数重试
      if (!target.isValid()) {
        return createErrorResult({
          code: ERROR_CODES.INVALID_PARAMS,
          message: "input 不是合法日期",
        });
      }

      const outputFormat = format || "YYYY-MM-DD HH:mm:ss";
      return createSuccessResult({
        ok: true,
        value: target.format(outputFormat),
      });
    }),
  );
};
