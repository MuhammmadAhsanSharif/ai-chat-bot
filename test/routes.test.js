import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

test('demo chat routes render, preserve isolated conversation history and clear it', async () => {
  process.env.NODE_ENV = 'test';
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = '';
  process.env.MONGO_URI = '';
  const { default: app } = await import('../index.js');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const root = 'http://127.0.0.1:' + server.address().port;
  try {
    const home = await fetch(root);
    assert.equal(home.status, 200);
    const cookie = home.headers.get('set-cookie').split(';')[0];
    assert.match(await home.text(), /What will you create today/);
    const post = (route, fields) => fetch(root + route, {
      method: 'POST', redirect: 'manual',
      headers: { cookie, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields)
    });
    const sent = await post('/new', { prompt: 'write a caption <script>x</script>', model: 'invalid-model' });
    assert.equal(sent.status, 302);
    const conversation = await fetch(root, { headers: { cookie } });
    const html = await conversation.text();
    assert.match(html, /sample caption/);
    assert.match(html, /Local demo reply/);
    assert.match(html, /&lt;script&gt;x&lt;\/script&gt;/);
    const sentAgain = await post('/new', { prompt: 'plan a weekly calendar', model: 'gemini-2.5-flash' });
    assert.equal(sentAgain.status, 302);
    const history = await fetch(root, { headers: { cookie } });
    assert.match(await history.text(), /earlier messages are saved/);
    const anotherBrowser = await fetch(root);
    assert.match(await anotherBrowser.text(), /What will you create today/);
    const invalid = await post('/new', {prompt:' '});
    assert.match(invalid.headers.get('location'), /error=/);
    const clear = await post('/clear', {});
    assert.equal(clear.status, 302);
    const cleared = await fetch(root, { headers: { cookie } });
    assert.match(await cleared.text(), /What will you create today/);
  } finally {
    server.close();
    await once(server, 'close');
  }
});
