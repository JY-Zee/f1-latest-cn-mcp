/**
 * 统一错误码定义
 *
 * 【设计目的】
 * MCP Tool 执行失败时，通过统一的错误码让 AI 客户端理解错误类型，
 * 而不仅仅依赖 error.message 文本。AI 可以根据错误码决定是否重试、换参数等。
 *
 * 【扩展方式】
 * 新增业务错误时，在 ERROR_CODES 中添加新常量，并在 mapErrorToCode 中补充匹配规则。
 */

/** 错误码枚举 */
export const ERROR_CODES = {
  /** 参数校验失败（缺失、格式错误等） */
  INVALID_PARAMS: "INVALID_PARAMS",
  /** 网络异常（超时、DNS 解析失败、连接拒绝等） */
  NETWORK_ERROR: "NETWORK_ERROR",
  /** 工具执行失败（通用兜底） */
  TOOL_EXECUTION_FAILED: "TOOL_EXECUTION_FAILED",
  /** 未知错误 */
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
};

/**
 * 根据 error 对象自动映射为错误码
 * 在 safe-tool.js 的 catch 中调用，无需每个 Tool 手动判断错误类型。
 *
 * @param {Error} error - 捕获的异常对象
 * @returns {string} 匹配的错误码
 */
export const mapErrorToCode = (error) => {
  const message = error?.message || "";

  if (/timeout|network|socket|ECONN|ENOTFOUND/i.test(message)) {
    return ERROR_CODES.NETWORK_ERROR;
  }

  if (/invalid|missing|required|参数/i.test(message)) {
    return ERROR_CODES.INVALID_PARAMS;
  }

  return ERROR_CODES.UNKNOWN_ERROR;
};
