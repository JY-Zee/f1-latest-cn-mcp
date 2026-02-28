/**
 * HTTP 请求工具层
 *
 * 基于 axios 封装，提供统一的超时配置和便捷方法。
 * Tool 中需要发起 HTTP 请求时，优先使用本模块，而非直接 import axios。
 *
 * 【使用方式】
 * 1. import httpClient from "./utils/http.js"
 *    httpClient.get(url, { headers, params, timeout })  // 完整控制
 *
 * 2. import { getJson } from "./utils/http.js"
 *    const data = await getJson(url)  // 快捷方法，直接返回 response.data
 */

import axios from "axios";
import { TIMEOUT } from "../config/constants.js";

/** 全局 axios 实例，预配置超时时间 */
const httpClient = axios.create({
  timeout: TIMEOUT.HTTP_MS,
});

/**
 * GET 请求快捷方法，直接返回响应体数据
 * @param {string} url - 请求地址
 * @param {object} [config] - axios 请求配置（headers, params 等）
 * @returns {Promise<any>} 响应体数据（response.data）
 */
export const getJson = async (url, config = {}) => {
  if (!url) {
    throw new Error("Missing required param: url");
  }

  const response = await httpClient.get(url, config);
  return response?.data;
};

export default httpClient;
