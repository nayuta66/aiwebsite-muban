/**
 * Stripe 价格查询脚本
 * 用途:查询 Stripe 账号下的所有订阅产品和价格,自动生成 STRIPE_PRICE_MAPPING 代码
 *
 * 使用方式:
 * cd apps/web
 * pnpm exec dotenv -e .env.local -- node scripts/create-stripe-prices.js
 */

const Stripe = require('stripe');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRODUCT_NAME_MAPPING = {
  'Basic': 1,
  'Advanced': 2,
  'Unlimited': 3
};

const INTERVAL_MAPPING = {
  'month': 'monthly',
  'year': 'yearly'
};

function getTierFromProductName(productName) {
  for (const [key, value] of Object.entries(PRODUCT_NAME_MAPPING)) {
    if (productName.includes(key)) {
      return { tier: value, planName: key };
    }
  }
  return null;
}

async function fetchStripePrices() {
  const products = await stripe.products.list({
    active: true,
    limit: 100
  });

  const priceMapping = {
    1: {},
    2: {},
    3: {}
  };

  const productDetails = [];

  for (const product of products.data) {
    const productName = product.name;
    const matchResult = getTierFromProductName(productName);

    if (!matchResult) {
      continue;
    }

    const { tier, planName } = matchResult;

    const prices = await stripe.prices.list({
      product: product.id,
      active: true
    });

    const productInfo = {
      name: productName,
      planName,
      tier,
      prices: []
    };

    for (const price of prices.data) {
      const interval = price.recurring?.interval;
      const intervalKey = INTERVAL_MAPPING[interval];

      if (intervalKey) {
        const amount = price.unit_amount / 100;
        const currency = price.currency.toUpperCase();

        priceMapping[tier][intervalKey] = price.id;

        productInfo.prices.push({
          type: intervalKey === 'monthly' ? '月付' : '年付',
          priceId: price.id,
          amount,
          currency,
          interval
        });
      }
    }

    productDetails.push(productInfo);
  }

  console.log('const STRIPE_PRICE_MAPPING = {');

  for (const tier of [1, 2, 3]) {
    const product = productDetails.find(p => p.tier === tier);

    if (!product) {
      console.log(`  ${tier}: {},`);
      continue;
    }

    console.log(`  ${tier}: {`);

    if (priceMapping[tier].monthly) {
      const monthlyPrice = product.prices.find(p => p.type === '月付');
      const monthlyAmount = monthlyPrice ? `$${monthlyPrice.amount}` : '';
      console.log(`    monthly: '${priceMapping[tier].monthly}', // ${product.planName}月付订阅 ${monthlyAmount}`);
    }

    if (priceMapping[tier].yearly) {
      const yearlyPrice = product.prices.find(p => p.type === '年付');
      const yearlyAmount = yearlyPrice ? `$${yearlyPrice.amount}` : '';
      console.log(`    yearly: '${priceMapping[tier].yearly}', // ${product.planName}年付订阅 ${yearlyAmount}`);
    }

    console.log(`  },`);
  }

  console.log('} as const\n');
}

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('❌ 错误: 未找到 STRIPE_SECRET_KEY 环境变量');
  console.error('请确保在 .env.local 文件中配置了 STRIPE_SECRET_KEY');
  process.exit(1);
}

fetchStripePrices().catch((error) => {
  console.error('\n❌ 执行出错:', error.message);
  process.exit(1);
});
