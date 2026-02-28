/**
 * 日志工具
 *
 * 【为什么用 console.error 而不是 console.log？】
 * MCP 使用 stdio 传输时，stdout 被 JSON-RPC 协议独占（AI 客户端从 stdout 读取响应）。
 * 如果日志输出到 stdout，会破坏 JSON-RPC 消息格式，导致通信失败。
 * 因此所有日志必须输出到 stderr（console.error），这样：
 *   - stdout 保持纯净，只传输 MCP 协议数据
 *   - stderr 用于调试日志，开发者可在终端看到
 *
 * 【日志格式】
 * [2026-02-28 10:00:00] [INFO] tool registered: health.js {"count":1}
 *  ^时间戳                ^级别  ^消息                     ^元数据（可选）
 */

import dayjs from "dayjs";
import { LOG_LEVEL } from "../config/constants.js";

/**
 * 格式化日志消息
 * @param {string} level - 日志级别
 * @param {string} message - 日志消息
 * @param {object} [meta] - 附加的元数据对象，JSON 序列化后追加
 */
const formatMessage = (level, message, meta) => {
  const timestamp = dayjs().format("YYYY-MM-DD HH:mm:ss");
  const base = `[${timestamp}] [${level.toUpperCase()}] ${message}`;

  if (!meta) {
    return base;
  }

  return `${base} ${JSON.stringify(meta)}`;
};

/** 日志实例，提供 info / warn / error 三个级别 */
export const logger = {
  info: (message, meta) => {
    console.error(formatMessage(LOG_LEVEL.INFO, message, meta));
  },
  warn: (message, meta) => {
    console.error(formatMessage(LOG_LEVEL.WARN, message, meta));
  },
  error: (message, meta) => {
    console.error(formatMessage(LOG_LEVEL.ERROR, message, meta));
  },
};
