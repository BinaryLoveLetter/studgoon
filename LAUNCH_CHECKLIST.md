# StudGoon 上线清单

> 本文档记录代码之外需要你手动完成的事项，按优先级排列。

---

## 🔴 必须完成（否则无法上线）

### 1. 购买域名
- 推荐：腾讯云/DNSPod、阿里云/万网、Namecheap
- 费用：约 ¥50-100/年（`.com` 约 ¥70/年）
- 记下你的域名：`____________________`

### 2. 部署服务器

#### 方案A：Vercel（推荐，最简单）
1. 注册 https://vercel.com（GitHub 登录即可，免费额度够用）
2. 导入 GitHub 仓库 → 自动构建部署
3. 在 Vercel 项目设置里添加环境变量（见下方）
4. 绑定域名：Vercel → Settings → Domains
5. **后端不能部署在 Vercel**（Vercel 是 Serverless，不支持 WebSocket 长连接）
   - 后端需单独部署到云服务器（见方案B）

#### 方案B：云服务器（跑后端 + 前端）
1. 购买云服务器（推荐阿里云/腾讯云轻量应用服务器，¥68/月起）
   - 配置：2核2G、CentOS 7+ 或 Ubuntu 20.04+
2. 安装环境：
   ```bash
   # 安装 Node.js 20
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # 安装 Git
   sudo apt-get install -y git

   # 安装 Nginx（用于 HTTPS + 反向代理）
   sudo apt-get install -y nginx

   # 安装 Docker（推荐）
   curl -fsSL https://get.docker.com | sudo bash
   ```
3. 克隆项目：`git clone https://github.com/你的用户名/studgoon.git`
4. 配置环境变量后启动（见下方）

#### 方案C：Docker 一键部署
```bash
# 在服务器上
git clone https://github.com/你的用户名/studgoon.git
cd studgoon
cp .env.production.example .env.production
# 编辑 .env.production 填入真实值
nano .env.production
docker-compose up -d
```

### 3. 配置 HTTPS
- 如果用了 Nginx：安装 Certbot 自动获取免费 SSL 证书
  ```bash
  sudo apt-get install -y certbot python3-certbot-nginx
  sudo certbot --nginx -d 你的域名.com
  ```
- 如果用 Vercel：自动提供 HTTPS，无需操作

### 4. 修改以下文件的域名

上线前需要把代码里的 `studgoon.com` 替换为你的真实域名：

| 文件 | 需要改的地方 |
|------|-------------|
| `index.html` | `canonical`、`og:url`、`og:image`、`twitter:image` |
| `public/robots.txt` | `Sitemap:` URL |
| `public/sitemap.xml` | `<loc>` URL |
| `public/terms.html` | `support@studgoon.com` 邮箱 |
| `public/privacy.html` | `privacy@studgoon.com` 邮箱 |
| `.env.production` | `CORS_ORIGIN`（你的域名） |

```bash
# 快速替换（把 yourdomain.com 换成你的域名）
grep -r "studgoon.com" --include="*.html" --include="*.txt" --include="*.xml" --include="*.json" public/ index.html
```

---

## 🟡 强烈建议（提升用户体验）

### 5. 生成 JWT 密钥
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
把输出填入 `.env.production` 的 `JWT_SECRET`

### 6. 配置 Stripe 支付（可选）
1. 注册 https://stripe.com（支持中国商户）
2. 创建产品 → 获取 Price ID
3. 获取 API 密钥：Developers → API keys
4. 设置 Webhook：Developers → Webhooks → 添加 `https://你的域名.com/api/billing/webhook/stripe`
5. 填入 `.env.production`：
   - `STRIPE_SECRET_KEY`：填入 Stripe 后台提供的 live secret key
   - `STRIPE_PRICE_ID`：填入 Stripe Price ID
   - `STRIPE_WEBHOOK_SECRET`：填入 Stripe Webhook signing secret

### 7. 配置 API 代理密钥（可选）
如果你的用户使用你提供的 AI API 代理，在 `.env.production` 配置：
```
STUDGOON_LLM_DEEPSEEK_API_KEY               # DeepSeek
STUDGOON_LLM_OPENAI_API_KEY                 # OpenAI
STUDGOON_IMAGE_RUNNINGHUB_API_KEY           # RunningHub
STUDGOON_ALLOW_CLIENT_PROXY_SECRETS=false   # 禁止客户端自带密钥
```

### 8. 设置邮件服务（可选，用于密码重置）
1. 注册邮件发送服务（SendGrid 免费 100封/天，或 Resend、阿里云邮件推送）
2. 安装 nodemailer：`npm install nodemailer`
3. 修改 `backend/services/auth.js` 的 `forgotPassword` 函数发送真实邮件

---

## 🟢 锦上添花

### 9. 配置 CDN 加速
- 如果用 Vercel：自带全球 CDN，无需额外操作
- 如果自托管：Cloudflare 免费 CDN（注册 → 改 DNS → 开启代理）

### 10. 设置监控
- [ ] Uptime monitoring：https://uptimerobot.com（免费，50个监控项）
- [ ] 错误查看：后端 JSON 错误日志在 `backend/data/db.json` 的 `errors` 字段
- [ ] Google Analytics（可选，了解用户行为）

### 11. App 图标
已提供 `public/icon-192.png` 和 `public/icon-512.png`，`manifest.json` 可直接引用。
如上线前需要替换品牌视觉，请保持同名文件和 PNG 格式。

### 12. 注册搜索引擎
- Google Search Console：https://search.google.com/search-console
- 百度站长平台：https://ziyuan.baidu.com
- 提交 `sitemap.xml`

### 13. 社交媒体预览测试
上线后验证 Open Graph 标签生效：
- https://www.opengraph.xyz/
- https://cards-dev.twitter.com/validator

---

## 📋 上线前自检

```
[ ] 域名已购买并解析到服务器
[ ] HTTPS 已配置（浏览器显示锁图标）
[ ] .env.production 已配置所有必填变量
[ ] JWT_SECRET 已替换为随机密钥
[ ] CORS_ORIGIN 已改为真实域名
[ ] 代码中的 studgoon.com 已替换为真实域名
[ ] 法律页面可访问（/terms.html + /privacy.html）
[ ] robots.txt 可访问
[ ] 注册/登录功能正常
[ ] 创建项目、生成角色功能正常
[ ] 移动端访问正常（手机浏览器测试）
[ ] 构建通过（npm run build）
[ ] 测试通过（npm test, 529 tests）
```

---

## 📞 需要帮助？

- GitHub Issues：提交 bug 或功能建议
- 后端错误日志：`backend/data/db.json` → `errors` 字段
- 常用命令：
  ```bash
  npm run build          # 前端构建
  npm run start          # 生产启动
  npm test               # 529 单元测试
  npx playwright test    # 18 E2E 测试
  docker-compose up -d   # Docker 启动
  docker-compose logs -f # 查看日志
  ```
