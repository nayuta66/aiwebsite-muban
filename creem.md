# Creem 支付集成文档

## 📋 概述

Creem 作为第四种支付渠道，与 Stripe、Payssion、PayPro 并行使用。

### 优势

- ✅ 内置订阅管理（自动续费、升级/降级、取消）
- ✅ 简化的 Webhook 事件处理
- ✅ 托管支付页面（无需 PCI 合规）
- ✅ 客户门户（用户自助管理订阅）

---

## 🗂️ 文件结构

```
apps/web/
├── app/lib/creem-service.ts                    # Creem SDK 封装
├── app/api/creem/
│   ├── checkout/route.ts                        # 创建支付会话
│   └── portal/route.ts                          # 客户门户
├── app/api/webhooks/creem/route.ts              # Webhook 处理
└── app/api/user/subscription-info/route.ts      # 订阅信息查询
```

---

## ⚙️ 环境变量配置

```bash
# ==================== Creem 支付配置 ====================
# 开发/测试环境（.env.local）：使用测试API Key（creem_test_xxx）和测试Product IDs
# 生产环境（部署平台环境变量）：使用生产API Key（creem_live_xxx）和生产Product IDs
CREEM_API_KEY=creem_test_xxxxxxxxxxxxxxxxxxxxxxxxxx
CREEM_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_CREEM_ENABLE=true

# ==================== Creem Product IDs ====================
CREEM_PRODUCT_BASIC_MONTHLY=prod_xxxxxxxxxxxxxxxxxx
CREEM_PRODUCT_BASIC_YEARLY=prod_xxxxxxxxxxxxxxxxxx
CREEM_PRODUCT_ADVANCED_MONTHLY=prod_xxxxxxxxxxxxxxxxxx
CREEM_PRODUCT_ADVANCED_YEARLY=prod_xxxxxxxxxxxxxxxxxx
CREEM_PRODUCT_UNLIMITED_MONTHLY=prod_xxxxxxxxxxxxxxxxxx
CREEM_PRODUCT_UNLIMITED_YEARLY=prod_xxxxxxxxxxxxxxxxxx
```

---

## 📊 Webhook 事件处理

### 事件对照表

| 事件类型                | 触发时机     | 处理动作                                  | 备注                 |
| ----------------------- | ------------ | ----------------------------------------- | -------------------- |
| `checkout.completed`    | 结账完成     | 更新订单为 paid + 授予权限                | 首次支付主入口       |
| `subscription.paid`     | 订阅支付成功 | 首次：激活权限<br/>续费：创建新订单并激活 | **推荐用于激活服务** |
| `subscription.trialing` | 试用期开始   | 激活试用权限                              | 试用期也应有访问权限 |
| `subscription.active`   | 订阅激活     | 仅记录日志                                | ⚠️ 不用于权限激活    |
| `subscription.update`   | 订阅条款变更 | 仅记录日志                                | ⚠️ 不代表支付        |
| `subscription.canceled` | 订阅取消     | 记录日志                                  | 保留到期末           |
| `subscription.expired`  | 订阅过期     | 标记会员为 expired                        | 立即撤销权限         |
| `subscription.paused`   | 订阅暂停     | 记录日志                                  | 保留当前周期         |
| `refund.created`        | 退款创建     | 标记会员为 refunded                       | 撤销权限             |
| `dispute.created`       | 争议/拒付    | 标记会员为 refunded                       | 撤销权限             |

### 关键逻辑

**防重复支付**：

- `checkout.completed` 和 `subscription.paid` 几乎同时到达
- 两个处理器都检查订单状态，如果已是 `paid` 则跳过

**续费逻辑**：

- 续费时 `subscription.paid` 创建**新订单**（而非更新旧订单）
- 订单号格式：`CREEM-RENEW-{timestamp}-{random}`

---

## 🚀 核心 API

### 1. 创建支付会话

```typescript
POST /api/creem/checkout

Body:
{
  "membershipLevelId": 1,
  "isYearly": false,
  "isMobile": false
}

Response:
{
  "checkoutUrl": "https://checkout.creem.io/...",
  "orderId": "CREEM-1234567890-123-P",
  "checkoutId": "ch_xxx"
}
```

### 2. 获取客户门户

```typescript
POST /api/creem/portal

Response:
{
  "portalUrl": "https://portal.creem.io/..."
}
```

### 3. 查询订阅信息

```typescript
GET /api/user/subscription-info

Response:
{
  "success": true,
  "data": {
    "payment_methods": ["stripe", "creem"],
    "subscriptions": [...],
    "has_active_subscription": true
  }
}
```

---

## 🎯 Creem Dashboard 配置

### 第一步：创建产品

在 [Creem Dashboard](https://dashboard.creem.io/products) 创建以下产品：

| 产品名称          | 价格   | 类型                  | 环境变量                          |
| ----------------- | ------ | --------------------- | --------------------------------- |
| Basic Monthly     | $9.9   | recurring/every-month | `CREEM_PRODUCT_BASIC_MONTHLY`     |
| Advanced Monthly  | $19.9  | recurring/every-month | `CREEM_PRODUCT_ADVANCED_MONTHLY`  |
| Unlimited Monthly | $49.9  | recurring/every-month | `CREEM_PRODUCT_UNLIMITED_MONTHLY` |
| Basic Yearly      | $87.6  | recurring/every-year  | `CREEM_PRODUCT_BASIC_YEARLY`      |
| Advanced Yearly   | $143.1 | recurring/every-year  | `CREEM_PRODUCT_ADVANCED_YEARLY`   |
| Unlimited Yearly  | $379.2 | recurring/every-year  | `CREEM_PRODUCT_UNLIMITED_YEARLY`  |

### 第二步：配置 Webhook

1. 导航到 **Settings → Webhooks**
2. 添加 Webhook 端点：
   - URL: `https://your-domain.com/api/webhooks/creem`
   - 选择事件：
     - ✅ `checkout.completed`
     - ✅ `subscription.paid`
     - ✅ `subscription.trialing`
     - ✅ `subscription.canceled`
     - ✅ `subscription.expired`
     - ✅ `subscription.paused`
     - ✅ `refund.created`
     - ✅ `dispute.created`
3. 复制 Webhook Secret 到 `CREEM_WEBHOOK_SECRET`

### 第三步：获取 API Key

1. 导航到 **Settings → API Keys**
2. 复制 Live API Key 到 `CREEM_API_KEY`
3. 复制 Test API Key 到 `CREEM_TEST_API_KEY`（可选）

---

## 🧪 测试流程

### 测试环境配置（.env.local）

```bash
CREEM_API_KEY=creem_test_xxxxx
CREEM_WEBHOOK_SECRET=whsec_test_xxxxx
NEXT_PUBLIC_CREEM_ENABLE=true
# 使用测试环境的Product IDs
CREEM_PRODUCT_BASIC_MONTHLY=prod_test_xxxxxxxxxx
# ...其他测试Product IDs
```

### 测试卡号

- 成功支付：`4242 4242 4242 4242`
- 卡片被拒：`4000 0000 0000 0002`

### 本地测试 Webhook

```bash
# 启动 ngrok
ngrok http 3000

# 在 Creem Dashboard 更新 Webhook URL
https://xxx.ngrok-free.dev/api/webhooks/creem
```

---

## ✅ 上线前检查清单

### 配置检查

- [ ] 所有 Product ID 已配置且正确（生产环境 Product IDs）
- [ ] `CREEM_API_KEY` 为生产环境密钥 (`creem_live_xxx`)
- [ ] Webhook URL 指向生产域名
- [ ] `successUrl` 使用生产域名

### 功能测试

- [ ] 首次支付成功，订单状态更新为 `paid`
- [ ] 用户会员权限正确授予
- [ ] 积分正确设置
- [ ] 续费创建新订单（而非更新旧订单）
- [ ] 订阅取消后会员状态正确更新
- [ ] 客户门户可以访问

### 监控准备

- [ ] 配置日志监控（Vercel Logs 或 Sentry）
- [ ] 设置 Webhook 失败告警
- [ ] 准备回滚方案

---

## 🐛 故障排查

### Webhook 收不到事件

1. 检查 Creem Dashboard → Webhooks → Logs
2. 确认 Webhook URL 可以公网访问
3. 验证 `CREEM_WEBHOOK_SECRET` 是否正确

### 订单创建失败

- Product ID 不存在或配置错误
- API Key 过期或权限不足
- 用户邮箱格式不正确

### 会员权限未授予

- 检查 `song_membership_level` 表的 `price` 字段是否与支付金额匹配
- 确认 `grantUserAccess` 函数执行成功
- 查看 `song_membership_log` 是否有记录
