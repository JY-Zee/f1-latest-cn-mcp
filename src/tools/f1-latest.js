/**
 * F1 最新新闻 Tool
 *
 * 【功能】
 * 爬取 F1 官网 (formula1.com/en/latest) 的最新文章列表，
 * 解析标题、发布时间、链接，以 Markdown 格式返回给 AI。
 * 支持分页查询（?page=N）。
 *
 * 【实现思路】
 * 1. 用 axios 发送 HTTP 请求获取页面 HTML（携带浏览器 UA 模拟正常访问）
 * 2. 用 cheerio（服务端 jQuery）解析 HTML DOM，提取文章数据
 * 3. 基于文章链接去重（页面 featured 区域和列表区域会有重复）
 * 4. 格式化为 Markdown 返回，AI 在回复用户时翻译标题为中文
 *
 * 【description 中的 AI 指令】
 * description 不仅描述功能，还可以包含对 AI 的行为指令，例如：
 *   - "标题为英文，请在回复用户时翻译为中文" → AI 会自动翻译
 *   - "用户说【下一页】时 page 加 1" → AI 会自动递增 page 参数
 * 这是一种巧妙的"prompt 注入"技巧，让 Tool 间接控制 AI 的后续行为。
 */

import { load } from "cheerio";
import * as z from "zod/v4";
import httpClient from "../utils/http.js";
import { createSafeToolHandler } from "../utils/safe-tool.js";
import { createSuccessResult } from "../utils/response.js";
import { logger } from "../utils/logger.js";

// ============= 常量配置 =============

const F1_LATEST_URL = "https://www.formula1.com/en/latest";
const F1_BASE_URL = "https://www.formula1.com";

// CSS 选择器（对应 F1 官网的文章卡片组件 class）
const ARTICLE_CONTENT_SELECTOR = "span.ArticleListCard-module_content__Pn3D-";
const ARTICLE_TIME_SELECTOR = "span.ArticleListCard-module_time__AETqA";

// 模拟浏览器请求头，避免被目标网站拒绝
const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8,zh;q=0.7",
  "Accept-Encoding": "gzip, deflate, br",
  Connection: "keep-alive",
  "Cache-Control": "max-age=0",
};

// ============= 业务逻辑函数 =============

/**
 * 从 HTML 中解析文章列表
 * 使用 cheerio（类 jQuery API）遍历 DOM 节点，提取文章信息。
 * 用 Set 基于文章链接去重，解决页面 featured 区域与列表区域的数据重复问题。
 *
 * @param {CheerioAPI} $ - cheerio 加载后的实例
 * @returns {Array<{ title: string, publishedTime: string, link: string }>}
 */
const parseArticles = ($) => {
  const seen = new Set();
  const articles = [];

  $(ARTICLE_CONTENT_SELECTOR).each((_, el) => {
    const $el = $(el);
    const $link = $el.find("a");
    const $time = $el.find(ARTICLE_TIME_SELECTOR);

    const title = $link.text().trim();
    if (!title) return;

    const href = $link.attr("href") || "";
    const link = href.startsWith("http") ? href : `${F1_BASE_URL}${href}`;

    // 去重：同一链接的文章只保留第一次出现
    if (seen.has(link)) return;
    seen.add(link);

    const publishedTime = $time.text().trim() || "未知时间";
    articles.push({ title, publishedTime, link });
  });

  return articles;
};

/**
 * 将文章数组格式化为 Markdown
 * 返回的 Markdown 中包含 AI 指令（翻译提示和分页提示），
 * AI 会读取这些文字并据此调整回复行为。
 *
 * @param {Array} articles - 文章数组
 * @param {number} page - 当前页码
 * @returns {string} Markdown 格式的文章列表
 */
const formatToMarkdown = (articles, page) => {
  if (!articles.length) return "暂无最新 F1 新闻。";

  const rows = articles.map(
    (a, i) =>
      `### ${i + 1}. ${a.title}\n` +
      `- **发布时间**: ${a.publishedTime}\n` +
      `- **链接**: [查看原文](${a.link})\n`,
  );

  return (
    `# F1 Latest News (Page ${page})\n\n` +
    `> 注意：标题为英文原文，请在回复用户时将标题翻译为中文。\n\n` +
    `${rows.join("\n")}\n---\n` +
    `当前第 ${page} 页，如需查看下一页请传入 page=${page + 1}`
  );
};

/** 构建带分页参数的请求 URL */
const buildPageUrl = (page) =>
  page > 1 ? `${F1_LATEST_URL}?page=${page}` : F1_LATEST_URL;

// ============= Tool 注册 =============

export const registerF1LatestTool = (server) => {
  server.registerTool(
    "f1_latest_news",
    {
      title: "F1 Latest News",
      // description 中嵌入 AI 行为指令：翻译标题、分页递增
      description:
        "获取 F1 官网最新新闻列表（标题、发布时间、链接），支持分页。标题为英文，请在回复用户时翻译为中文。用户说【下一页】时 page 加 1。",
      inputSchema: {
        page: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe("页码，默认 1。用户说【下一页】时递增此值"),
      },
    },
    createSafeToolHandler("f1_latest_news", async ({ page }) => {
      const currentPage = page || 1;
      const url = buildPageUrl(currentPage);

      logger.info("请求 F1 最新新闻", { url, page: currentPage });

      // 请求 F1 官网页面 HTML
      const { data: html } = await httpClient.get(url, {
        headers: BROWSER_HEADERS,
        timeout: 20000,
      });

      // 使用 cheerio 加载 HTML 并解析文章列表
      const $ = load(html);
      const articles = parseArticles($);

      if (!articles.length) {
        return createSuccessResult(
          `第 ${currentPage} 页未找到任何 F1 新闻文章，可能已是最后一页。`,
        );
      }

      const markdown = formatToMarkdown(articles, currentPage);
      return createSuccessResult(markdown);
    }),
  );
};
