"""Serve the two local-only pages through the real handler with an empty, temporary journal.

Run with the edge Python dependencies, Chrome and playwright-core. No private
database, video, model or webcam is opened. Only the loopback port is used.
"""
import sys
import tempfile
import threading
import subprocess
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import edge

CHECK = """
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const p = await browser.newPage({viewport:{width:1280,height:940}});
    const errors = [];
    const host = 'http://127.0.0.1:8765';
    await p.route('**/*', r => {
      const url = new URL(r.request().url());
      if (url.origin === host && r.request().method() === 'GET') return r.continue();
      errors.push([url.origin, r.request().method()]);
      return r.abort();
    });
    p.on('pageerror', e => errors.push(e.message));
    p.on('response', r => {if(r.status() >= 400) errors.push([new URL(r.url()).pathname,r.status()])});
    for (const [file,api] of [['/','/api/state'], ['/journal.html','/api/events'], ['/wall.html','/api/state'], ['/operations.html','/api/operations']]) {
      const [resp,call] = await Promise.all([
        p.goto(host+file),
        p.waitForResponse(r => new URL(r.url()).pathname === api, {timeout:6500})
      ]);
      assert.equal(resp.status(),200);
      assert.equal(call.status(),200);
      await p.waitForTimeout(380);
      if(file === '/') assert.equal(await p.locator('main canvas').count(),1);
      if(file === '/journal.html') assert.equal(await p.locator('a[href="/"]').count(),1);
      console.log(file,api,'OK');
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close() }
})().catch(e => {console.error(e);process.exitCode=1})
"""


def check():
    with tempfile.TemporaryDirectory() as temp:
        directory = Path(temp)
        edge.args = SimpleNamespace(preview=False, record_events=[])
        edge.journal = edge.Journal(directory / "events.sqlite3")
        edge.operations = edge.Operations(edge.journal)
        edge.archive = edge.Archive(directory / "evidence")
        edge.channels[1] = dict(status="ended", poses=[], flags=[], boxes=[])
        with edge.ThreadingHTTPServer(("127.0.0.1", 8765), edge.Handler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                subprocess.run(["node", "-e", CHECK], cwd=ROOT, timeout=60, check=True)
            finally:
                server.shutdown()
                thread.join()


if __name__ == "__main__":
    check()
