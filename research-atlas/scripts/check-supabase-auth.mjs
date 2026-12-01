import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const server = spawn(process.execPath, ['scripts/preview.mjs']);
let browser;
try {
  for (let i=0;i<40;i++) {
    try { if ((await fetch('http://127.0.0.1:4173')).ok) break; } catch { /* starting */ }
    await delay(250);
  }
  browser = await chromium.launch({ executablePath: process.env.ATLAS_BROWSER_EXECUTABLE });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let challenge;
  const user = { id:'00000000-0000-4000-8000-000000000001', aud:'authenticated', role:'authenticated', email:'fixture@example.test', user_metadata:{full_name:'Test Researcher'}, app_metadata:{provider:'google'}, created_at:new Date().toISOString() };
  await page.route('https://tnoeriblyzotelwizlgz.supabase.co/auth/v1/**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/authorize')) {
      assert.equal(url.searchParams.get('code_challenge_method'), 's256');
      challenge = url.searchParams.get('code_challenge');
      assert.equal(new URL(url.searchParams.get('redirect_to')).pathname, '/');
      await route.fulfill({ contentType:'text/html', body:'Authorization test fixture' });
    } else if (url.pathname.endsWith('/token')) {
      const body = route.request().postDataJSON();
      assert.equal(createHash('sha256').update(body.code_verifier).digest('base64url'), challenge);
      await route.fulfill({ json:{access_token:'fixture-token',refresh_token:'fixture-refresh',token_type:'bearer',expires_in:3600,user} });
    } else if (url.pathname.endsWith('/logout')) await route.fulfill({status:204});
    else await route.fulfill({json:user});
  });
  await page.goto('http://127.0.0.1:4173/');
  await page.evaluate(() => localStorage.setItem('atlas-auth-research-sentinel','keep'));
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByRole('button',{name:'Sign in with Google',exact:true}).click();
  await page.waitForURL('**/auth/v1/authorize?**');
  assert.ok(challenge);
  await page.goto('http://127.0.0.1:4173/?code=fixture-code');
  await page.getByRole('button',{name:'Your account',exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:'Your account',exact:true}).click();
  await page.getByText('fixture@example.test',{exact:false}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Enable online storage',exact:true}).count(),0);
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await page.getByRole('button',{name:'Sign in with Google',exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:'Sign in',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('atlas-auth-research-sentinel')),'keep');
  assert.deepEqual(errors,[]);
  console.log('PKCE verifier, callback, reload persistence, logout and local data preservation passed with isolated auth fixtures.');
} finally {
  await browser?.close();
  server.kill();
}
