/**
 * MCP Tool 响应构造器
 *
 * 【MCP Tool 返回值格式】
 * MCP 协议要求 Tool 的返回值必须是一个包含 content 数组的对象：
 *   { content: [{ type: "text", text: "..." }] }
 *
 * content 数组中的每个元素是一个"内容块"（Content Block），支持以下类型：
 *   - { type: "text", text: "..." }    —— 纯文本（最常用）
 *   - { type: "image", data: "base64...", mimeType: "image/png" } —— 图片
 *   - { type: "resource", resource: { uri, text, mimeType } }    —— 资源引用
 *
 * 本项目统一使用 text 类型返回 JSON 或 Markdown 字符串，
 * AI 模型会自动解析文本内容并理解其含义。
 *
 * 【三个构造函数的使用场景】
 * createTextResult     —— 最底层，传入纯文本
 * createSuccessResult  —— 成功结果，传入字符串或对象（自动 JSON 序列化）
 * createErrorResult    —— 失败结果，传入 { code, message, detail }，按统一格式返回
 */

/**
 * 构造纯文本响应
 * @param {string} text - 要返回给 AI 的文本内容
 * @returns {{ content: Array<{ type: string, text: string }> }}
 */
export const createTextResult = (text) => ({
  content: [{ type: "text", text }],
});

/**
 * 构造成功响应
 * @param {string|object} payload - 字符串直接返回，对象会被 JSON.stringify 格式化
 */
export const createSuccessResult = (payload) => {
  const text = typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
  return createTextResult(text);
};

/**
 * 构造错误响应（统一格式）
 * 返回结构示例：
 *   { "ok": false, "error": { "code": "NETWORK_ERROR", "message": "...", "detail": "..." } }
 *
 * @param {{ code: string, message: string, detail?: string }} params
 */
export const createErrorResult = ({ code, message, detail }) => {
  const payload = {
    ok: false,
    error: {
      code,
      message,
      detail: detail || null,
    },
  };

  return createTextResult(JSON.stringify(payload, null, 2));
};
