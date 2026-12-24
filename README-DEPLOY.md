# ROCCA 官网部署与维护说明

## 项目概览

ROCCA 官网属于 Chengdu Rocca Co., Ltd.，面向国际采购商，展示肥料与农业化学品供应信息。本站是静态站点，包含 9 个页面及 Market Information 模块；无框架、无数据库、线上无构建依赖，使用纯 HTML/CSS/JavaScript 与 JSON/Markdown 内容。

## 文件结构

- `index.html`：首页
- `about.html`：公司介绍
- `products.html`：产品目录与筛选
- `solutions.html`：应用方案
- `quality.html`：质量与文件说明
- `market.html`：Market Information 列表
- `market-detail.html`：Market 文章详情模板
- `contact.html`：联系表单
- `privacy.html`：隐私声明
- `assets/css/style.css`、`assets/css/market.css`：全站与 Market 样式
- `assets/js/main.js`、`assets/js/products.js`、`assets/js/market.js`、`assets/js/contact.js`：导航/通用交互、产品、Market、表单逻辑
- `assets/images/`、`assets/icons/`：图片与图标
- `assets/contact.php`：联系表单服务器端处理
- `data/products.json`、`data/market-data.json`、`data/categories.json`：产品、文章索引与分类数据
- `content/market/*.md`：Market 文章 Markdown 正文
- `robots.txt`、`sitemap.xml`、`favicon.svg`：爬虫规则、站点地图与图标

## 本地测试

在解压后的站点根目录启动 HTTP 服务：

```bash
cd "解压后的站点根目录"
python -m http.server 8080
```

访问 <http://127.0.0.1:8080/>。必须通过 HTTP 测试：浏览器在 `file://` 下会拦截页面对 JSON/Markdown 的 fetch 请求。

测试清单：

1. 打开全部页面：首页、About、Products、Solutions、Quality、Market、文章详情、Contact、Privacy。
2. 在 Products 检查产品加载、分类筛选、搜索，以及加载/错误状态。
3. 在 Market 检查文章列表、分类、标签、搜索、文章详情、上一篇/下一篇；用不存在的文章 ID 确认 404 状态。
4. 检查联系表单必填项、邮箱格式、同意勾选及错误提示。
5. 检查窄屏移动端导航、布局与表单可用性。
6. 刷新任意内页，确认静态路由与资源正常加载。

## Hostinger 部署

1. 在 Hostinger hPanel 先备份现有站点文件，确保需要时可回滚。
2. 打开文件管理器并进入 `public_html`。
3. 上传 `roccafert-production.zip`，在 `public_html` 中解压。
4. 确认 `public_html/index.html` 位于根目录，不要让文件落在额外的第二层子目录。
5. 保留并确认 `robots.txt`、`sitemap.xml`、`favicon.svg` 已部署。
6. 确认 `public_html/assets/contact.php` 存在，PHP 文件权限正常。
7. 清除 Hostinger 缓存/CDN 缓存。
8. 访问 <https://roccafert.com/>，检查全部页面、表单和 HTTPS 资源。
9. 在 Google Search Console 提交 `https://roccafert.com/sitemap.xml`。

回滚时，在 hPanel 文件管理器中将备份还原到 `public_html`，再清理缓存并复核首页及关键页面。

## 换站与替换注意

- 若旧站遗留旧版 `index.html`、`assets/` 子目录或其他文件，先备份，再清理冲突文件，避免新旧资源混用。
- 表单收件人可在 `assets/contact.php` 中修改；当前地址为 `info@roccafert.com`。
- Hostinger 的 PHP `mail()` 必须启用并实际测试。若不可用，前端会提示用户直接发邮件联系。
- 不要在前端代码中写 SMTP 密码或 API Key。

## 发布 Market 新文章

管理员无需登录后台。为每篇文章创建唯一 ID，并新增 UTF-8 Markdown 文件 `content/market/<id>.md`。然后在 `data/market-data.json` 的 `articles` 数组中增加对象，字段如下：

```json
{
  "id": "unique-article-id",
  "date": "2026-12-24",
  "category": "Market Analysis",
  "title": "Article title",
  "summary": "Short article summary",
  "content": "content/market/unique-article-id.md",
  "tags": ["fertilizer", "market"],
  "author": "ROCCA",
  "featured": false,
  "pinned": false,
  "coverImage": "assets/images/og-cover.jpg",
  "coverWidth": 1200,
  "coverHeight": 630,
  "language": "en",
  "translations": {}
}
```

`translations` 可选，用于预留其他语言版本；不要填入未经人工核实的翻译。保存后将 Markdown 文件与 `market-data.json` 上传到服务器对应目录即可，无需修改 HTML/CSS/JS。日期倒序、精选/置顶、分类、标签和全文搜索会自动生效；更新 `sitemap.xml` 为可选步骤。列表会加载 Markdown 用于全文搜索，单篇正文加载失败时保留文章列表并显示提示；详情页提供独立错误与重试状态。

## 安全与保密

发布包不含 API Key、密码或 `.env`，前端不硬编码密钥。PHP 端只处理表单字段，并向固定邮箱发送邮件。部署时不要上传 `src/`、`.git/` 或缓存目录。

## 已知限制与发布前确认

- 真实电话、地址、社交链接、认证、产能等未核实信息没有展示；业务确认后再补充。
- 隐私声明目前为模板，发布前需法务审核。
- Hostinger 表单邮件投递需在目标主机上实际测试。
- 图片素材来源记录见 `src/asset-sources.json`。
- 本包不含自动部署脚本。
- `assets/images/rocca-logo.png` 与需求指定的官方 PNG 已通过 SHA-256 一致性检查；页头保留原图比例，并搭配文字品牌名。
- Market 详情在浏览器中动态更新 title/canonical/OG/Twitter。若要求所有社交爬虫都读取文章级分享卡片，后续应增加静态文章页预生成步骤。

## 本次验收结果

- 静态检查：**8,104 项通过**，覆盖页面、链接、资源、JSON、Markdown、SEO、敏感信息和 zip 结构。
- 本地 HTTP：部署包内 **36 个页面/资源全部返回 200**。
- Playwright：**18 张**桌面/手机全页截图，无控制台错误、无外部浏览器资源、无横向溢出。
- 产品筛选、搜索、空状态、弹窗、产品带入询盘通过。
- 表单验证、模拟发送成功、模拟 503 与直接邮件回退通过；**未发送真实邮件**。
- Market JSON/Markdown 全文搜索、分类、标签、精选/最新/置顶、详情、上一篇/下一篇、404、JSON/MD 失败处理通过。
- Markdown 防 XSS 测试通过：原始 HTML 作为文本，危险链接被拒绝，测试载荷未执行。
- 本机无 PHP CLI：`assets/contact.php` 已做静态安全检查，但未运行 `php -l`；真实 Hostinger `mail()` 投递仍须在目标主机验证。
- 本次只生成本地交付物，**未部署到线上**。

可在项目根目录重复执行：

```bash
python src/build_content.py
python src/build_site.py
python src/package_site.py
python src/check_site.py
python src/browser_smoke.py
```
