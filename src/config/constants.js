/**
 * 全局常量配置
 *
 * 集中管理服务名称、超时时间、日志级别等可调参数，
 * 避免在代码中硬编码 magic number / magic string。
 */

/**
 * MCP 服务元信息
 * name    —— AI 客户端连接后可见的服务名称（建议与 package.json 中的 name 保持语义一致）
 * version —— 服务版本号，AI 客户端可据此做兼容性判断
 */
export const SERVER_INFO = {
  name: "f1-latest-cn-mcp",
  version: "1.0.0",
};

/**
 * 超时配置
 * HTTP_MS —— axios 默认请求超时时间（毫秒），可在单个请求中覆盖
 */
export const TIMEOUT = {
  HTTP_MS: 15000,
};

/**
 * 日志级别枚举
 * 用于 logger.js 中格式化日志输出
 */
export const LOG_LEVEL = {
  INFO: "info",
  WARN: "warn",
  ERROR: "error",
};
