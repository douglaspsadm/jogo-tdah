/* global document, window, Event */
import { createStaticServer } from './serve.mjs';

/**
 * Smoke Test E2E reproduzível (Etapa 13).
 * Inicia scripts/serve.mjs em porta efêmera e valida 1280x800, 390x844 e 844x390 via Playwright.
 */
async function run() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    const strict = process.env.CI === 'true' || process.argv.includes('--strict');
    const msg =
      'Playwright (pacote npm) não está instalado neste ambiente. Para executar o E2E localmente, instale playwright ou execute via ambiente com Playwright disponível.';
    if (strict) {
      console.error(`ERRO (modo estrito/CI): ${msg}`);
      process.exit(1);
    }
    console.warn(`AVISO: ${msg}`);
    process.exit(0);
  }

  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;

  const browser = await playwright.chromium.launch({ headless: true });
  const errors = [];

  try {
    const viewports = [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile-portrait', width: 390, height: 844 },
      { name: 'mobile-landscape', width: 844, height: 390 },
    ];

    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => errors.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`[${vp.name}] console.error: ${msg.text()}`);
      });
      page.on('response', (resp) => {
        if (resp.status() >= 400) errors.push(`[${vp.name}] HTTP ${resp.status()}: ${resp.url()}`);
      });

      await page.goto(url, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      if (overflow) errors.push(`[${vp.name}] Overflow horizontal detectado na tela inicial`);

      if (vp.name === 'mobile-portrait') {
        await page.fill('#input-crew-alias', 'TesteE2E');
        await page.click('.age-card[data-age-id="adults"]');
        await page.click('#btn-create-crew');
        await page.click('.energy-btn');
        await page.click('#btn-start-mission');
        await page.waitForTimeout(300);
        await page.click('#btn-pause');
        await page.click('#btn-finish-early');
        await page.click('#btn-celebration-summary');
        await page.click('#btn-open-progress');
        await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      }
      await ctx.close();
    }

    if (errors.length > 0) {
      console.error('Smoke E2E falhou:\n' + errors.join('\n'));
      process.exit(1);
    }
    console.log('Smoke E2E concluído com 0 erros em 1280x800, 390x844 e 844x390.');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run();
