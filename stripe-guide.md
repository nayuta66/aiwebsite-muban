# Stripe 配置指南

## 1. API key

注册账号后，在https://dashboard.stripe.com/acct_1SXYBOPb3KIXbb97/test/apikeys这个页面找到公钥私钥

或者直接在主页搜索框搜索 API 密钥 就可以进入这个页面

复制后分别替换为项目里的 STRIPE_PUBLISHABLE_KEY 和 STRIPE_SECRET_KEY

## 2. Webhook

点击左下角开发人员->Webhook->添加接收端

事件 -> 以下事件打上勾

1. checkout.session.completed
2. checkout.session.expired
3. customer.subscription.created
4. customer.subscription.deleted
5. customer.subscription.updated
6. invoice.payment_failed
7. invoice.payment_succeeded
8. payment_intent.payment_failed
9. payment_intent.succeeded

API 版本默认即可，不用选

接收端类型 -> Webhook 端点

接收端名称 -> aimakesong

端点 URL -> https://www.sass-ai-template.ai/api/webhooks/stripe

描述（可选） -> 随意

保存接收端

这个时候能看到这个 webhook 的签名密钥，复制替换到项目内的 STRIPE_WEBHOOK_SECRET

## 3. 添加产品

左侧找到产品目录菜单 -> 添加产品

产品名称、图片、描述按实际的来，一共需要添加 6 个产品：

- **Basic** - 基础方案
- **Advanced** - 高级方案
- **Unlimited** - 无限方案

**月付&年付**

## 4. 查询价格 ID

产品和价格都手动创建完成后，使用脚本查询价格 ID 并生成代码：

```bash
# 进入 apps/web 目录
cd apps/web

# 运行脚本（使用 dotenv-cli 加载环境变量）
pnpm exec dotenv -e .env.local -- node scripts/create-stripe-prices.js
```

脚本功能：

1. 自动从 `.env.local` 加载 STRIPE_SECRET_KEY
2. 查询你 Stripe 账号下所有的订阅产品和价格
3. 根据产品名称（Basic、Advanced、Unlimited）自动匹配
4. 识别每个产品的月付和年付价格
5. 输出格式化的 `STRIPE_PRICE_MAPPING` 代码

脚本会列出所有找到的产品和价格，并自动生成映射代码。

复制输出的代码替换到 `modules/shared/components/PricingCard-beta.tsx:427` 的 `STRIPE_PRICE_MAPPING` 常量中。

## 5. 门户设置

进入设置 -> 计费 -> 客户门户

激活门户链接

取消订阅 -> 允许客户取消订阅

** 以上步骤完成后流程即可正常运行，第 6 步非必须 **

## 6. 个性化样式

设置 -> 商家 -> 品牌

可以自定义 logo，主题色等等
