/* global document, window, Event, localStorage, getComputedStyle */
import { createStaticServer } from './serve.mjs';

/**
 * Smoke Test E2E reproduzível (Etapa 13 + Plano de Correção P0/P1).
 * Inicia scripts/serve.mjs em porta efêmera e valida:
 * - 1280x800, 390x844 e 844x390 sem overflow horizontal, pageerror, console.error ou HTTP >= 400
 * - Fluxo completo de missão, pausa, celebração, painel de evolução e impressão
 * - C-01: exclusão persistente de perfil entre dois tripulantes após reload
 * - M-03: token --primary-hover ativo nos 4 temas (kids, teens, teens_plus, adults)
 * - M-04: diálogo gentil de meta diária alcançada (pausar vs. continuar sem repetição)
 * - M-08: semântica do HUD (role="progressbar", aria-valuenow, toggle Silenciar/Ativar som)
 */
async function run() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error(
      'ERRO: Playwright (pacote npm) não está instalado neste ambiente. Execute `npm ci` e `npx playwright install chromium` antes de rodar `npm run test:e2e`.'
    );
    process.exit(1);
  }

  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;

  const browser = await playwright.chromium.launch({ headless: true });
  const errors = [];

  const attachErrorListeners = (page, tag) => {
    page.on('pageerror', (err) => errors.push(`[${tag}] pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`[${tag}] console.error: ${msg.text()}`);
    });
    page.on('response', (resp) => {
      if (resp.status() >= 400) errors.push(`[${tag}] HTTP ${resp.status()}: ${resp.url()}`);
    });
  };

  try {
    const viewports = [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile-portrait', width: 390, height: 844 },
      { name: 'mobile-landscape', width: 844, height: 390 },
    ];

    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      attachErrorListeners(page, vp.name);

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

        // M-08: validar semântica do HUD durante a missão
        const hudMeta = await page.evaluate(() => {
          const bar = document.getElementById('hud-progress-bar');
          const muteBtn = document.getElementById('btn-mute-toggle');
          return {
            role: bar?.getAttribute('role'),
            min: bar?.getAttribute('aria-valuemin'),
            max: bar?.getAttribute('aria-valuemax'),
            now: bar?.getAttribute('aria-valuenow'),
            muteLabelBefore: muteBtn?.getAttribute('aria-label'),
            mutePressedBefore: muteBtn?.getAttribute('aria-pressed'),
          };
        });
        if (hudMeta.role !== 'progressbar' || hudMeta.min !== '0' || hudMeta.max !== '100') {
          errors.push(`[M-08] Barra de progresso do HUD sem semântica ARIA válida: ${JSON.stringify(hudMeta)}`);
        }
        if (hudMeta.muteLabelBefore !== 'Silenciar som' || hudMeta.mutePressedBefore !== 'false') {
          errors.push(`[M-08] Estado inicial do botão de som inválido: ${JSON.stringify(hudMeta)}`);
        }
        await page.click('#btn-mute-toggle');
        const muteAfter = await page.evaluate(() => {
          const muteBtn = document.getElementById('btn-mute-toggle');
          return {
            label: muteBtn?.getAttribute('aria-label'),
            pressed: muteBtn?.getAttribute('aria-pressed'),
          };
        });
        if (muteAfter.label !== 'Ativar som' || muteAfter.pressed !== 'true') {
          errors.push(`[M-08] Botão de som não atualizou para Ativar som / true: ${JSON.stringify(muteAfter)}`);
        }

        await page.click('#btn-pause');
        await page.click('#btn-finish-early');
        await page.click('#btn-celebration-summary');
        await page.click('#btn-open-progress');
        await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      }
      await ctx.close();
    }

    // Cenário dedicado: C-01 (exclusão persistente), M-03 (4 temas --primary-hover) e M-04 (aviso de meta diária)
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      attachErrorListeners(page, 'scenarios');

      await page.goto(url, { waitUntil: 'networkidle' });

      // M-03: validar --primary-hover em todos os 4 temas
      const hoverTokens = await page.evaluate(() => {
        const themes = ['kids', 'teens', 'teens_plus', 'adults'];
        const out = {};
        for (const t of themes) {
          document.body.dataset.ageTheme = t;
          out[t] = getComputedStyle(document.body).getPropertyValue('--primary-hover').trim();
        }
        return out;
      });
      for (const [theme, val] of Object.entries(hoverTokens)) {
        if (!val) {
          errors.push(`[M-03] --primary-hover ausente no tema ${theme}`);
        }
      }

      // C-01: criar 2 tripulantes, excluir 1, recarregar e confirmar persistência
      await page.fill('#input-crew-alias', 'AnaLocal');
      await page.click('.age-card[data-age-id="kids"]');
      await page.click('#btn-create-crew');
      await page.click('.energy-btn');

      await page.click('#btn-change-age');
      await page.click('#btn-new-crew-from-modal');
      await page.fill('#input-crew-alias', 'BetoLocal');
      await page.click('.age-card[data-age-id="adults"]');
      await page.click('#btn-create-crew');
      await page.click('.energy-btn');

      // Abrir modal de tripulação e excluir BetoLocal
      await page.click('#btn-change-age');
      await page.click('#crew-list-modal button[aria-label*="Excluir tripulante BetoLocal"]');
      await page.waitForSelector('.modal-backdrop--confirm[role="alertdialog"]');
      await page.click('.modal-backdrop--confirm .confirm-modal-actions .btn--primary');
      await page.waitForTimeout(150);

      // Recarregar e verificar que apenas AnaLocal existe no storage e na UI
      await page.reload({ waitUntil: 'networkidle' });
      const storageCheck = await page.evaluate(() => {
        const main = localStorage.getItem('trilha_do_foco_crew_v2') || '';
        const bak = localStorage.getItem('trilha_do_foco_crew_v2_bak') || '';
        return {
          hasAna: main.includes('AnaLocal'),
          hasBetoMain: main.includes('BetoLocal'),
          hasBetoBak: bak.includes('BetoLocal'),
        };
      });
      if (!storageCheck.hasAna || storageCheck.hasBetoMain || storageCheck.hasBetoBak) {
        errors.push(`[C-01] Falha na exclusão persistente após reload: ${JSON.stringify(storageCheck)}`);
      }

      // M-04: simular meta diária alcançada e testar diálogo gentil ("Fazer uma pausa agora" vs "Continuar no meu ritmo")
      await page.evaluate(() => {
        const raw = JSON.parse(localStorage.getItem('trilha_do_foco_crew_v2'));
        const now = new Date();
        const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        raw.list[0].data.preferences.dailyLimitMin = 15;
        raw.list[0].data.dailySeconds[key] = 15 * 60;
        localStorage.setItem('trilha_do_foco_crew_v2', JSON.stringify(raw));
      });
      const page2 = await ctx.newPage();
      attachErrorListeners(page2, 'scenarios-m04');
      await page2.goto(url, { waitUntil: 'networkidle' });
      await page2.click('.energy-btn');
      await page2.click('#btn-start-mission');
      await page2.waitForSelector('.modal-backdrop--confirm[role="alertdialog"]');
      // Clicar em "Fazer uma pausa agora" mantém na tela de preparação
      await page2.click('.modal-backdrop--confirm .confirm-modal-actions .btn--ghost');
      const stayedOnPrep = await page2.evaluate(() =>
        document.getElementById('screen-prep')?.classList.contains('screen--active')
      );
      if (!stayedOnPrep) {
        errors.push('[M-04] Cancelar aviso de dosagem deveria manter o usuário no mapa');
      }

      // Tentar novamente e escolher "Continuar no meu ritmo" -> inicia missão
      await page2.click('#btn-start-mission');
      await page2.waitForSelector('.modal-backdrop--confirm[role="alertdialog"]');
      await page2.click('.modal-backdrop--confirm .confirm-modal-actions .btn--primary');
      await page2.waitForTimeout(200);
      const enteredGame = await page2.evaluate(() =>
        document.getElementById('screen-game')?.classList.contains('screen--active')
      );
      if (!enteredGame) {
        errors.push('[M-04] Escolher "Continuar no meu ritmo" deveria iniciar a missão');
      }

      await ctx.close();
    }

    if (errors.length > 0) {
      console.error('Smoke E2E falhou:\n' + errors.join('\n'));
      process.exit(1);
    }
    console.log(
      'Smoke E2E concluído com 0 erros em 1280x800, 390x844, 844x390 e cenários C-01/M-03/M-04/M-08.'
    );
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run();
