'use strict';

/**
 * Diagnóstico da configuração de cobrança (Stripe) para produção.
 *
 * Uso:
 *   STRIPE_SECRET_KEY=sk_live_... APP_URL=https://praxis.example.com npm run stripe:check
 *
 * Verifica: chave, preços, webhook e Portal do cliente. Também avisa sobre
 * e-mail transacional e IA — os outros dois bloqueios comuns para a primeira venda.
 * Sai com código 1 se houver falha (não apenas aviso).
 */

const { config } = require('../src/config/env');
const { PRODUCTS } = require('./stripe-setup');

const REQUIRED_WEBHOOK_EVENTS = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed'
];

const results = [];

function record(status, label, detail = '') {
  results.push({ status, label, detail });
  const suffix = detail ? ` — ${detail}` : '';
  console.log(`${status.padEnd(5)} ${label}${suffix}`);
}

function ok(label, detail) {
  record('OK', label, detail);
}

function warn(label, detail) {
  record('AVISO', label, detail);
}

function fail(label, detail) {
  record('FALHA', label, detail);
}

function normalizeBaseUrl(url) {
  return String(url || '').replace(/\/+$/, '');
}

async function checkKey(client, mode) {
  try {
    await client.balance.retrieve();
    ok('Chave da Stripe válida', `modo ${mode}`);
  } catch (error) {
    fail('Chave da Stripe inválida', error.message);
  }
}

async function checkPrice(client, spec) {
  const priceId = config.stripe[spec.configKey];
  if (!priceId) {
    fail(`${spec.envKey} não definido`);
    return;
  }

  let price;
  try {
    price = await client.prices.retrieve(priceId);
  } catch (error) {
    fail(`${spec.envKey} inválido`, error.message);
    return;
  }

  const problems = [];
  if (!price.active) problems.push('preço inativo');
  if (price.currency !== spec.currency) problems.push(`moeda ${price.currency}`);
  if (price.unit_amount !== spec.amount) problems.push(`valor ${price.unit_amount}`);
  if (!price.recurring || price.recurring.interval !== spec.interval) {
    problems.push(`intervalo ${price.recurring ? price.recurring.interval : 'único'}`);
  }

  if (problems.length) {
    fail(`${spec.envKey} não confere`, problems.join(', '));
  } else {
    ok(`${spec.envKey} ok`, `${price.id} (${spec.amount / 100} ${spec.currency}/${spec.interval})`);
  }

  const productId = typeof price.product === 'string' ? price.product : price.product?.id;
  if (productId) {
    try {
      const product = await client.products.retrieve(productId);
      if (!product.active) {
        fail(`Produto de ${spec.plan} inativo`, productId);
      }
    } catch (error) {
      fail(`Produto de ${spec.plan} inválido`, error.message);
    }
  }
}

async function checkWebhook(client, baseUrl) {
  if (!config.stripe.webhookSecret) {
    fail('STRIPE_WEBHOOK_SECRET não definido', 'checkout fica bloqueado sem ele');
  } else {
    ok('STRIPE_WEBHOOK_SECRET definido');
  }

  const expectedUrl = `${baseUrl}/webhooks/stripe`;
  let endpoints;
  try {
    endpoints = await client.webhookEndpoints.list({ limit: 100 });
  } catch (error) {
    fail('Não foi possível listar webhooks', error.message);
    return;
  }

  const endpoint = endpoints.data.find((item) => item.url === expectedUrl);
  if (!endpoint) {
    fail('Webhook de produção não encontrado', expectedUrl);
    return;
  }
  if (endpoint.status !== 'enabled') {
    fail('Webhook desabilitado', `${expectedUrl} (${endpoint.status})`);
    return;
  }

  const allEvents = endpoint.enabled_events.includes('*');
  const missing = REQUIRED_WEBHOOK_EVENTS.filter(
    (event) => !allEvents && !endpoint.enabled_events.includes(event)
  );
  if (missing.length) {
    fail('Webhook sem eventos obrigatórios', missing.join(', '));
  } else {
    ok('Webhook de produção ok', expectedUrl);
  }
}

async function checkPortal(client) {
  if (!config.stripe.portalConfigId) {
    warn(
      'STRIPE_PORTAL_CONFIG_ID não definido',
      'o Portal usa o padrão da conta; rode `npm run stripe:setup` para criar um'
    );
    return;
  }

  try {
    const portal = await client.billingPortal.configurations.retrieve(config.stripe.portalConfigId);
    const missing = [];
    if (!portal.features?.subscription_cancel?.enabled) missing.push('cancelamento');
    if (!portal.features?.subscription_update?.enabled) missing.push('troca de plano');
    if (!portal.features?.payment_method_update?.enabled) missing.push('atualização de cartão');
    if (missing.length) {
      fail('Portal do cliente incompleto', missing.join(', '));
    } else {
      ok('Portal do cliente ok', config.stripe.portalConfigId);
    }
  } catch (error) {
    fail('STRIPE_PORTAL_CONFIG_ID inválido', error.message);
  }
}

function checkAppReadiness() {
  if (!/^https:\/\//i.test(config.appUrl) || /localhost|127\.0\.0\.1/i.test(config.appUrl)) {
    fail('APP_URL não é pública', config.appUrl);
  } else {
    ok('APP_URL pública', config.appUrl);
  }

  if (!config.email.provider || !config.email.apiKey) {
    warn(
      'E-mail transacional não configurado',
      'verificação de conta, reset de senha e avisos de cobrança ficam no log'
    );
  } else {
    ok('E-mail transacional configurado', config.email.provider);
  }

  if (!config.ai.managedOpenaiKey && !config.ai.openaiApiKey) {
    warn(
      'IA gerenciada sem chave',
      'o passo a passo não funciona sem chave da plataforma (ou o usuário precisa usar BYOK)'
    );
  } else {
    ok('IA gerenciada configurada');
  }
}

async function main() {
  console.log('Diagnóstico de cobrança do PRAXIS\n');

  if (!config.stripe.secretKey) {
    fail('STRIPE_SECRET_KEY não definida');
    summarize();
    process.exitCode = 1;
    return;
  }

  const mode = config.stripe.secretKey.startsWith('sk_live_') ? 'live' : 'teste';
  console.log(`Modo: ${mode.toUpperCase()}\n`);

  // eslint-disable-next-line global-require
  const Stripe = require('stripe');
  const client = new Stripe(config.stripe.secretKey);
  const baseUrl = normalizeBaseUrl(config.appUrl);

  await checkKey(client, mode);
  for (const spec of PRODUCTS) {
    await checkPrice(client, spec);
  }
  await checkWebhook(client, baseUrl);
  await checkPortal(client);
  checkAppReadiness();

  summarize();
  if (results.some((result) => result.status === 'FALHA')) {
    process.exitCode = 1;
  }
}

function summarize() {
  const count = (status) => results.filter((result) => result.status === status).length;
  console.log(
    `\nResumo: ${count('OK')} ok, ${count('AVISO')} aviso(s), ${count('FALHA')} falha(s).`
  );
}

main().catch((error) => {
  console.error(`\nErro inesperado: ${error.message}`);
  process.exit(1);
});
