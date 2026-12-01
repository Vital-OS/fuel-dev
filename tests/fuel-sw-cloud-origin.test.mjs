import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../scripts/fuel-sw-extra.js', import.meta.url), 'utf8');
const config = code.slice(code.indexOf('const IS_CLOUD'), code.indexOf('const AUTH_DB'));
test('Fuel push actions use authenticated Firebase Functions on Firebase and Vercel, local API only locally', () => {
  for (const [hostname, expected] of [['vos-fuel.web.app', true], ['vos-fuel.firebaseapp.com', true], ['vos-fuel.vercel.app', true], ['vos-fuel-git-test-team.vercel.app', true], ['localhost', false], ['192.168.1.20', false], ['web.app.attacker.example', false]]) {
    const result = runInNewContext(config+';({cloud:IS_CLOUD,endpoint:CLOUD_FN_BASE})', {self:{location:{hostname}}});
    assert.equal(result.cloud, expected, hostname);
    assert.equal(result.endpoint, 'https://europe-west1-fitness-aos.cloudfunctions.net');
  }
});
