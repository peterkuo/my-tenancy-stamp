import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class MY-only ms + en languages, complete labels and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'ms']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(detectLanguage(['ms-MY', 'en-US']), 'ms');
  assert.equal(detectLanguage(['en-GB', 'ms']), 'en');
  assert.equal(detectLanguage(['zh-TW', 'ms']), 'en');
  assert.equal(detectLanguage(['id-ID', 'ms']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'ms']), 'en');
  assert.equal(detectLanguage([], 'ms-MY'), 'ms');
});

test('LAW_META, Stamp Act Item 49(a) calculation accuracy, sen conservation & Date.UTC deadline', () => {
  assert.equal(calc.LAW_META.region, 'MY');
  assert.equal(calc.LAW_META.taxYear, '2025-2026');
  assert.match(calc.LAW_META.effectiveFrom, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(calc.LAW_META.reviewDue, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(calc.LAW_META.authority.includes('LHDN'));
  assert.match(calc.LAW_META.officialUrl, /^https:\/\//);

  assert.equal(calc.isReviewOverdue(new Date('2026-12-27T00:00:00Z')), false);
  assert.equal(calc.isReviewOverdue(new Date('2027-01-01T00:00:00Z')), false);
  assert.equal(calc.isReviewOverdue(new Date('2027-01-02T00:00:00Z')), true);

  // Current 2025-2026 Finance Act 2024 schedule: RM 2,000/mo -> RM 24,000/yr -> 96 RM250 blocks
  const le1 = calc.calculateStampDuty(200_000, 'le1', 1, 'current');
  assert.equal(le1.annualRentSen, 2_400_000);
  assert.equal(le1.blocks, 96);
  assert.equal(le1.baseDutySen, 9_600);
  assert.equal(le1.duplicateDutySen, 1_000);
  assert.equal(le1.totalStampDutySen, 10_600);

  assert.equal(calc.calculateStampDuty(200_000, '1to3', 0, 'current').baseDutySen, 28_800);
  assert.equal(calc.calculateStampDuty(200_000, '3to5', 0, 'current').baseDutySen, 48_000);
  assert.equal(calc.calculateStampDuty(200_000, 'gt5', 0, 'current').baseDutySen, 67_200);

  // Ceiling to RM 250 block: RM 1,550/mo = RM 18,600/yr -> ceil(18600 / 250) = 75 blocks
  const ceilCase = calc.calculateStampDuty(155_000, 'le1', 0, 'current');
  assert.equal(ceilCase.blocks, 75);
  assert.equal(ceilCase.baseDutySen, 7_500);

  // Section 36CB minimum RM 10 duty when annual rent > 0
  const minCase = calc.calculateStampDuty(10_000, 'le1', 0, 'current'); // RM 100/mo = RM 1,200/yr = 5 blocks * RM1 = RM5 -> RM10 min
  assert.equal(minCase.blocks, 5);
  assert.equal(minCase.rawBaseDutySen, 500);
  assert.equal(minCase.minDutyApplied, true);
  assert.equal(minCase.baseDutySen, 1_000);

  // Zero rent yields 0 duty
  const zeroCase = calc.calculateStampDuty(0, 'le1', 2, 'current');
  assert.equal(zeroCase.totalStampDutySen, 0);

  // Legacy pre-2025 schedule: RM 2,400 exemption + RM 1 / RM 2 / RM 4
  const legZero = calc.calculateStampDuty(20_000, 'le1', 0, 'legacy'); // RM 200/mo = RM 2,400/yr -> RM 0
  assert.equal(legZero.dutiableSen, 0);
  assert.equal(legZero.baseDutySen, 0);
  const leg2k = calc.calculateStampDuty(200_000, '1to3', 0, 'legacy'); // (24,000 - 2,400) / 250 = 86.4 -> 87 * RM 2 = RM 174
  assert.equal(leg2k.blocks, 87);
  assert.equal(leg2k.baseDutySen, 17_400);

  // Integer sen conservation invariant: refundable + non-refundable === totalMoveInCash
  const res = calc.calculateTenancy({
    monthlyRentSen: 175_555, // RM 1,755.55
    termKey: '1to3',
    duplicateCopies: 2,
    securityMonths: 2,
    advanceMonths: 1,
    utilityMonths: 0.5,
    extraFeesSen: 15_000
  });
  assert.equal(res.refundableTotalSen + res.nonRefundableTotalSen, res.totalMoveInCashSen);

  // Date.UTC 30-day LHDN stamping deadline (leap year Feb 29 -> Mar 30)
  const leap = calc.computeStampingDeadlineUtc('2024-02-29', new Date('2024-03-10T12:00:00Z'));
  assert.equal(leap.valid, true);
  assert.equal(leap.deadlineIso, '2024-03-30');
  assert.equal(leap.daysRemaining, 20);
  assert.equal(leap.isOverdue, false);

  const overdue = calc.computeStampingDeadlineUtc('2025-01-01', new Date('2025-02-05T00:00:00Z'));
  assert.equal(overdue.deadlineIso, '2025-01-31');
  assert.equal(overdue.daysRemaining, -5);
  assert.equal(overdue.isOverdue, true);
  assert.equal(calc.computeStampingDeadlineUtc('2025-02-30').valid, false);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  // Tag-aware HTML attribute check (R136/R147): ignores JS comments, strings, variable names (src) & Blob a.href = url.
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages.ms.checkUpdate, 'Semak kemas kini dan pasang');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages.ms.fixedVersion, /tidak mengemas kini dirinya sendiri/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:true} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', count:busy ? 1 : 0,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names', t => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.equal(Object.keys(names).length, 18);
  if (Object.values(names).every(name => name === '')) {
    return t.skip('Starter only. Fill all 18 names in tools/directory-names.json before publishing.');
  }
  validateDirectoryNames(names);
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/my-tenancy-stamp/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/my-tenancy-stamp/');
    assert.equal(u.searchParams.get('t'),'my-tenancy-stamp');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///my-tenancy-stamp/index.html','http://localhost/my-tenancy-stamp/',
    'https://example.org/my-tenancy-stamp/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:my-tenancy-stamp:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>fetch(url)</script></body>'),version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>localStorage.clear()</script></body>'),version,license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('qr.js helper must be called directly instead of QrEncode.encodeQR', () => {
  if (!existsSync('qr.js')) return;
  const targets = ['index.html', ...readdirSync('.').filter(f => f.endsWith('.js') && f !== 'qr.js')];
  for (const file of targets) {
    assert.doesNotMatch(read(file), /\bQrEncode\.encodeQR\b/, file + ' must call QrEncode(url, ...) directly');
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('calculator-kit migration: legacy baseline parity, MY-TENANCY-STAMP-P2-001, 2024 ruleSet, Sec. 47A penalty & float-free toSen', () => {
  const legacy = createRequire(import.meta.url)('./legacy-calc-baseline.cjs');
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  const kit = createRequire(import.meta.url)('../calc-kit.js');
  const desc = createRequire(import.meta.url)('../calc-descriptor.js');
  const engine = kit.createCalculatorEngine(desc);

  // Verify every independent Oracle case directly against the self-contained calculator-kit engine
  for (const oc of oracleDoc.cases) {
    const res = engine.evaluate(oc.input, { evaluationDate: oc.evaluationDate });
    assert.equal(res.actionsAllowed, true, oc.id + ' blocked: ' + res.reason);
    for (const [k, want] of Object.entries(oc.expected)) {
      const gotVal = res.snapshot.outputs[k];
      const got = typeof gotVal === 'bigint' ? gotVal.toString() : gotVal;
      assert.deepEqual(got, want, `${oc.id}.${k}`);
    }
  }

  // Half-open ruleSet rejects 2027-01-01 instead of silently reusing 2026 rates
  const futureRes = engine.evaluate(oracleDoc.cases[0].input, { evaluationDate: '2027-01-01' });
  assert.equal(futureRes.actionsAllowed, false);
  assert.equal(futureRes.status, 'notApplicable');

  // Exact HALF_UP toSen avoids IEEE-754 Math.round(1.005 * 100) === 100 defect
  assert.equal(calc.toSen(1.005), 101);
  assert.equal(calc.toSen('2000.01'), 200001);

  // Differential parity across legacy baseline and calculator-kit adapter on representative + boundary matrix
  const rents = [0, 1, 10000, 15000, 20000, 20833, 20834, 155000, 175555, 200000, 200001, 202084, 300000, 500000, 100000000];
  const terms = ['le1', '1to3', '3to5', 'gt5'];
  const regimes = ['current', 'legacy'];
  const now = new Date('2026-06-01T00:00:00Z');
  for (const r of rents) {
    for (const termKey of terms) {
      for (const regime of regimes) {
        const inp = { monthlyRentSen: r, termKey, regime, duplicateCopies: r % 6, securityMonths: 2, advanceMonths: 1, utilityMonths: 0.5, extraFeesSen: r === 0 ? 0 : 1500 };
        const a = legacy.calculateTenancy(inp, now);
        const b = calc.calculateTenancy(inp, now);
        for (const k of ['annualRentSen', 'exemptSen', 'dutiableSen', 'blocks', 'ratePerBlockSen', 'rawBaseDutySen', 'minDutyApplied', 'baseDutySen', 'duplicateDutySen', 'totalStampDutySen']) {
          assert.equal(b.stamp[k], a.stamp[k], `${r}/${termKey}/${regime}.${k}`);
        }
        assert.equal(b.refundableTotalSen, a.refundableTotalSen);
        assert.equal(b.nonRefundableTotalSen, a.nonRefundableTotalSen);
        assert.equal(b.totalMoveInCashSen, a.totalMoveInCashSen);
        assert.equal(b.refundableTotalSen + b.nonRefundableTotalSen, b.totalMoveInCashSen);
      }
    }
  }

  // MY-TENANCY-STAMP-P2-001: zero rent hides duplicate copies row (0, 1, 2 copies); positive rent shows only when copies > 0
  const appSrc = read('app.js');
  assert.match(appSrc, /el\('rowDupWrap'\)\.hidden\s*=\s*stamp\.duplicateCopies === 0 \|\| stamp\.duplicateDutySen === 0;/);
  for (const copies of [0, 1, 2]) {
    const z = calc.calculateStampDuty(0, 'le1', copies, 'current');
    assert.equal(z.duplicateDutySen, 0);
    assert.equal(z.totalStampDutySen, 0);
    const p = calc.calculateStampDuty(200_001, 'le1', copies, 'current');
    assert.equal(p.duplicateDutySen, copies * 1000);
    assert.equal(p.totalStampDutySen, 9700 + copies * 1000);
  }
});

test('non-destructive state v1 -> v2 migration preserves corrupt/future v2 and mirrors v1 for safe rollback', () => {
  const appSrc = read('app.js');
  assert.match(appSrc, /my-tenancy-stamp\.state\.v2/);
  assert.match(appSrc, /parsedV2\.schemaVersion > STATE_SCHEMA_VERSION/);
  // Extract loadState/saveState behavior in an isolated VM
  function runStorage(initial) {
    const data = new Map(Object.entries(initial));
    const localStorage = {
      getItem: k => data.has(k) ? data.get(k) : null,
      setItem: (k, v) => data.set(String(k), String(v)),
      removeItem: k => data.delete(k)
    };
    const snippet = [
      'const stateStorageKey = "my-tenancy-stamp.state";',
      'const stateV2StorageKey = "my-tenancy-stamp.state.v2";',
      'const STATE_SCHEMA_VERSION = 2;',
      'let stateRevision = 0;',
      'let canWriteV2 = true;',
      'const DEFAULT_STATE = Object.freeze({ monthlyRentSen: 200000, termKey: "le1", regime: "current", duplicateCopies: 1, securityMonths: 2, advanceMonths: 1, utilityMonths: 0.5, extraFeesSen: 0, signDate: "" });',
      appSrc.slice(appSrc.indexOf('function isValidV2Record'), appSrc.indexOf('let state = loadState();')),
      'globalThis.__api = { loadState, saveState, canWrite: () => canWriteV2 };'
    ].join('\n');
    const ctx = { localStorage, normalizeConfig: calc.normalizeConfig, DEFAULT_STATE: null, globalThis: {} };
    ctx.globalThis = ctx;
    runInNewContext(snippet, ctx);
    return { data, api: ctx.__api };
  }

  // Case A: migrate v1 -> v2, keep v1, save edits to both v2 and lossless v1 mirror
  const a = runStorage({ 'my-tenancy-stamp.state': JSON.stringify({ monthlyRentSen: 250000, termKey: '1to3', duplicateCopies: 2 }) });
  const loadedA = a.api.loadState();
  assert.equal(loadedA.monthlyRentSen, 250000);
  assert.equal(JSON.parse(a.data.get('my-tenancy-stamp.state.v2')).schemaVersion, 2);
  a.api.saveState({ ...loadedA, monthlyRentSen: 320000 });
  assert.equal(JSON.parse(a.data.get('my-tenancy-stamp.state')).monthlyRentSen, 320000);
  assert.equal(JSON.parse(a.data.get('my-tenancy-stamp.state.v2')).config.monthlyRentSen, 320000);

  // Case B: corrupt v2 preserved untouched (canWriteV2 = false)
  const b = runStorage({ 'my-tenancy-stamp.state.v2': '{corrupt' });
  const loadedB = b.api.loadState();
  assert.equal(loadedB.monthlyRentSen, 200000);
  assert.equal(b.api.canWrite(), false);
  b.api.saveState({ ...loadedB, monthlyRentSen: 150000 });
  assert.equal(b.data.get('my-tenancy-stamp.state.v2'), '{corrupt');

  // Case C: future schemaVersion v2 preserved untouched
  const futurePayload = JSON.stringify({ schemaVersion: 99, config: { monthlyRentSen: 999900 } });
  const c = runStorage({ 'my-tenancy-stamp.state.v2': futurePayload });
  c.api.loadState();
  assert.equal(c.api.canWrite(), false);
  c.api.saveState({ ...calc.normalizeConfig({ monthlyRentSen: 180000 }) });
  assert.equal(c.data.get('my-tenancy-stamp.state.v2'), futurePayload);
});
