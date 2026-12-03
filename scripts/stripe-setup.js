'use strict';

/**
 * Cria (ou reutiliza) produtos e preços de teste na Stripe e imprime os IDs
 * para colar no `.env`. Idempotente: reutiliza produto por metadata
 * `praxis_plan` e preço por valor/ciclo.
 *
 * Uso: STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup
 */

const { config } = require('../src/config/env');

const PRODUCTS = [
  {
    plan: 'pro',
    name: 'PRAXIS Pro',
    amount: 2700,
    currency: 'brl',
    interval: 'month',
    envKey: 'STRIPE_PRICE_PRO_MONTHLY',
    configKey: 'priceProMonthly'
  },
  {
    plan: 'pro_annual',
    name: 'PRAXIS Pro Anual',
    amount: 19700,
    currency: 'brl',
    interval: 'year',
    envKey: 'STRIPE_PRICE_PRO_ANNUAL',
    configKey: 'priceProAnnual'
  }
];

async function ensureProduct(stripe, spec) {
  const found = await stripe.products.search({
    query: `metadata['praxis_plan']:'${spec.plan}'`,
    limit: 1
  });
  if (found.data.length) {
    console.log(`• Produto existente para ${spec.plan}: ${found.data[0].id}`);
    return found.data[0];
  }
  const product = await stripe.products.create({
    name: spec.name,
    metadata: { praxis_plan: spec.plan }
  });
  console.log(`+ Produto criado para ${spec.plan}: ${product.id}`);
  return product;
}

async function ensurePrice(stripe, product, spec) {
  const prices = await stripe.prices.list({ product: product.id, active: true, limit: 100 });
  const existing = prices.data.find(
    (price) =>
      price.unit_amount === spec.amount &&
      price.currency === spec.currency &&
      price.recurring &&
      price.recurring.interval === spec.interval
  );
  if (existing) {
    return existing;
  }
  return stripe.prices.create({
    product: product.id,
    unit_amount: spec.amount,
    currency: spec.currency,
    recurring: { interval: spec.interval },
    metadata: { praxis_plan: spec.plan }
  });
}

/**
 * Cria/atualiza a configuração do Portal do cliente com troca de plano,
 * cancelamento e atualização de cartão. Sem isso, o Portal usa o padrão da
 * conta e pode não oferecer cancelamento/troca de plano.
 */
async function ensurePortalConfig(stripe, entries) {
  const base = String(config.appUrl || '').replace(/\/+$/, '');
  const params = {
    business_profile: {
      headline: 'PRAXIS — transforme aprendizado em ação',
      privacy_policy_url: `${base}/privacidade`,
      terms_of_service_url: `${base}/termos`
    },
    default_return_url: `${base}/app#/account`,
    features: {
      customer_update: {
        enabled: true,
        allowed_updates: ['email', 'address', 'name', 'tax_id']
      },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: {
        enabled: true,
        mode: 'at_period_end',
        cancellation_reason: {
          enabled: true,
          options: ['too_expensive', 'missing_features', 'switched_service', 'unused', 'other']
        }
      },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ['price'],
        proration_behavior: 'create_prorations',
        products: entries.map((entry) => ({
          product: entry.product.id,
          prices: [entry.price.id]
        }))
      }
    },
    metadata: { praxis_portal: 'true' }
  };

  const list = await stripe.billingPortal.configurations.list({ limit: 100, active: true });
  const existing = list.data.find(
    (item) => item.metadata && item.metadata.praxis_portal === 'true'
  );
  if (existing) {
    return stripe.billingPortal.configurations.update(existing.id, params);
  }
  return stripe.billingPortal.configurations.create(params);
}

async function main() {
  if (!config.stripe.secretKey) {
    console.error('Defina STRIPE_SECRET_KEY (modo teste: sk_test_...) antes de rodar.');
    process.exit(1);
  }

  const isLive = config.stripe.secretKey.startsWith('sk_live_');
  if (isLive && !process.argv.includes('--live')) {
    console.error(
      'Chave LIVE detectada. Este comando cria produtos/preços de verdade.\n' +
        'Confirme rodando: npm run stripe:setup -- --live'
    );
    process.exit(1);
  }

  // eslint-disable-next-line global-require
  const Stripe = require('stripe');
  const stripe = new Stripe(config.stripe.secretKey);
  console.log(`Stripe em modo ${isLive ? 'LIVE (cobrança real)' : 'TESTE'}.`);

  const entries = [];
  const lines = [];
  for (const spec of PRODUCTS) {
    const product = await ensureProduct(stripe, spec);
    const price = await ensurePrice(stripe, product, spec);
    entries.push({ spec, product, price });
    lines.push(`${spec.envKey}=${price.id}`);
  }

  let portalId = null;
  try {
    const portal = await ensurePortalConfig(stripe, entries);
    portalId = portal.id;
  } catch (error) {
    console.error(`\n! Não foi possível configurar o Portal do cliente: ${error.message}`);
    console.error('  Configure-o manualmente no Dashboard (cancelamento e troca de plano).');
  }

  console.log('\nCole no .env (e nas variáveis do host):\n');
  lines.forEach((line) => console.log(line));
  if (portalId) {
    console.log(`STRIPE_PORTAL_CONFIG_ID=${portalId}`);
  }
  console.log(
    '\nWebhook: aponte para <APP_URL>/webhooks/stripe, selecione os eventos de assinatura ' +
      '(checkout.session.completed, customer.subscription.*, invoice.paid, invoice.payment_failed) ' +
      'e copie o signing secret para STRIPE_WEBHOOK_SECRET.'
  );
  console.log('Depois, valide tudo com: npm run stripe:check');
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { PRODUCTS };
