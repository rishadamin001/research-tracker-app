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
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let challenge;
  const user = { id:'00000000-0000-4000-8000-000000000001', aud:'authenticated', role:'authenticated', email:'fixture@example.test', email_confirmed_at:new Date().toISOString(), user_metadata:{full_name:'Test Researcher'}, app_metadata:{provider:'google'}, created_at:new Date().toISOString() };
  let profile;
  await page.route('https://tnoeriblyzotelwizlgz.supabase.co/rest/v1/atlas_profiles?**', async route => {
    assert.equal(route.request().headers().authorization, 'Bearer fixture-token');
    if (route.request().method() === 'POST') {
      profile = route.request().postDataJSON();
      assert.equal(profile.user_id, user.id);
      await route.fulfill({ json: profile });
    } else if (route.request().method() === 'PATCH') {
      assert.equal(new URL(route.request().url()).searchParams.get('user_id'), 'eq.' + user.id);
      profile = { ...profile, ...route.request().postDataJSON() };
      await route.fulfill({ json: profile });
    } else await route.fulfill({ json: profile ? [profile] : [] });
  });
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
  await page.addInitScript(() => localStorage.setItem('atlas-tutorial-activation-v1', 'seen'));
  await page.goto('http://127.0.0.1:4173/');
  await page.evaluate(() => localStorage.setItem('atlas-auth-research-sentinel','keep'));
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByRole('button',{name:'Sign in with Google',exact:true}).click();
  await page.waitForURL('**/auth/v1/authorize?**');
  assert.ok(challenge);
  await page.goto('http://127.0.0.1:4173/?code=fixture-code');
  await page.getByRole('button',{name:'Your account',exact:true}).waitFor();
  await page.reload();
  await page.goto('http://127.0.0.1:4173/#overview');
  const homeCards = page.getByRole('region',{name:'Choose a starting point'}).getByRole('button');
  await homeCards.first().waitFor();
  assert.equal(await homeCards.count(),1);
  await page.getByRole('button',{name:'Start guided research',exact:false}).waitFor();
  const options=page.getByRole('button',{name:'Other ways to start'});
  assert.equal(await options.getAttribute('aria-expanded'),'false');
  await options.click();
  for(const name of [/I have an idea/,/Find papers/,/Start writing in Manuscript Studio/])
    await page.locator('#home-options').getByRole('button',{name}).waitFor();
  await options.click();
  await page.getByRole('button',{name:'Your account',exact:true}).click();
  const menu = page.locator('.atlas-account-dropdown');
  await menu.waitFor();
  const menuBounds = await menu.boundingBox();
  assert.ok(menuBounds && menuBounds.x >= 0 && menuBounds.x + menuBounds.width <= 390, 'Mobile account menu fits the viewport');
  // A phone in landscape can use the compact desktop header with enlarged text.
  await page.setViewportSize({width: 768, height: 360});
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize), '32px');
  const landscapeBounds = await menu.boundingBox();
  assert.ok(landscapeBounds && landscapeBounds.x >= 0 &&
    landscapeBounds.x + landscapeBounds.width <= 768 && landscapeBounds.y + landscapeBounds.height <= 360,
  'The authenticated menu stays reachable with large text in landscape');
  assert.equal(await menu.getByRole('button', { name: 'My Profile' }).evaluate(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(x + 16, y + height / 2)) &&
      button.contains(document.elementFromPoint(x + width - 16, y + height / 2));
  }), true, 'The sidebar must not cover account actions');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
  await page.setViewportSize({width: 390, height: 844});
  await page.getByRole('button',{name:'My Profile',exact:true}).click();
  await page.getByText('fixture@example.test',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Edit profile',exact:true}).click();
  await page.getByLabel('Display name',{exact:true}).fill('Campus Researcher');
  await page.getByLabel('Research interests',{exact:true}).fill('student housing');
  await page.getByRole('button',{name:'Add interest',exact:true}).click();
  await page.getByRole('button',{name:'Save profile',exact:true}).click();
  await page.getByRole('heading',{name:'Campus Researcher',exact:true}).waitFor();
  await page.reload();
  await page.getByRole('heading',{name:'Campus Researcher',exact:true}).waitFor();
  await page.getByRole('list',{name:'Research interests'}).getByText('student housing',{exact:true}).waitFor();
  await page.getByRole('heading',{name:'Research on this device',exact:true}).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  const exported = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export profile',exact:true}).click();
  assert.equal((await exported).suggestedFilename(), 'research-atlas-profile.json');
  await page.getByRole('button',{name:'Edit profile',exact:true}).click();
  await page.getByLabel('Show device activity on My Profile').uncheck();
  await page.getByRole('button',{name:'Save profile',exact:true}).click();
  await page.getByRole('dialog',{name:'Edit profile',exact:true}).waitFor({state:'hidden'});
  assert.equal(await page.getByRole('heading',{name:'Research on this device',exact:true}).count(), 0);
  assert.equal(await page.getByRole('button',{name:'Enable online storage',exact:true}).count(),0);
  await page.getByRole('button',{name:'Your account',exact:true}).click();
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await page.getByRole('button',{name:'Sign in to view profile',exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:'Sign in',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('atlas-auth-research-sentinel')),'keep');
  assert.deepEqual(errors,[]);
  console.log('PKCE, profile editing and reload, logout and local data preservation passed with isolated fixtures.');
} finally {
  await browser?.close();
  server.kill();
}
