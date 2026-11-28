"""End-to-end tests. Fixtures and screenshots stay outside the public project."""
import functools
import io
import os
from pathlib import Path
import threading
import tempfile
import shutil
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = Path(os.environ.get('NQ_ARTIFACTS', str(Path(tempfile.gettempdir()) / 'nature-quest-2-artifacts')))
ENGINE = os.environ.get('NQ_BROWSER', 'chromium')

class Handler(SimpleHTTPRequestHandler):
    fail_asset = False
    def do_GET(self):
        if type(self).fail_asset and self.path.endswith('/icons/icon-512.png'):
            self.send_error(503, 'Intentional offline-install failure fixture')
        else:
            super().do_GET()
    def translate_path(self, path):
        self.path = self.path.removeprefix('/nature-quest-2')
        return super().translate_path(self.path)
    def log_message(self, *args): pass

class NatureQuest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ARTIFACTS.mkdir(parents=True, exist_ok=True)
        cls.server = None
        cls.url = os.environ.get('NQ_BASE_URL')
        if cls.url:
            cls.url = cls.url.rstrip('/') + '/'
        else:
            cls.server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
            threading.Thread(target=cls.server.serve_forever, daemon=True).start()
            cls.url = f'http://127.0.0.1:{cls.server.server_port}/nature-quest-2/'
        cls.pw = sync_playwright().start()
        executable = os.environ.get('NQ_WEBKIT_EXECUTABLE') if ENGINE == 'webkit' else None
        cls.browser = getattr(cls.pw, ENGINE).launch(executable_path=executable)
    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop()
        if cls.server: cls.server.shutdown(); cls.server.server_close()
    def setUp(self):
        self.profile_dir = None
        if ENGINE == 'webkit':
            # WebKit WPE ephemeral contexts cannot save IDB Blobs. Exercise a normal
            # persistent website data store, isolated per test, not private browsing.
            self.profile_dir = tempfile.mkdtemp(prefix='nature-quest-2-webkit-', dir=str(ARTIFACTS))
            self.ctx = self.pw.webkit.launch_persistent_context(self.profile_dir, executable_path=os.environ.get('NQ_WEBKIT_EXECUTABLE'), headless=True, viewport={'width':820,'height':1180}, has_touch=True)
        else:
            self.ctx = self.browser.new_context(viewport={'width': 820, 'height': 1180}, has_touch=True)
        self.page = self.ctx.new_page()
        self.errors = []
        self.requests = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.ctx.on('request', lambda req: self.requests.append((req.url, req.method)))
        Handler.fail_asset = bool(self.server) and self._testMethodName == 'test_failed_initial_caching_never_reports_ready'
        self.page.goto(self.url)
    def tearDown(self):
        from urllib.parse import urlsplit
        origin = urlsplit(self.url)
        unexpected = [(url, method) for url,method in self.requests if method != 'GET' or (not url.startswith('blob:') and (urlsplit(url).scheme, urlsplit(url).netloc) != (origin.scheme,origin.netloc))]
        self.ctx.close()
        Handler.fail_asset = False
        self.assertEqual(unexpected, [], 'App must never upload or contact third parties')
        if self.profile_dir: shutil.rmtree(self.profile_dir, ignore_errors=True)
    def start(self):
        self.page.get_by_label('Explorer nickname').fill('Test Explorer')
        self.page.get_by_role('radio', name='Fox').check()
        self.page.get_by_label('I will follow the safety rules').check()
        self.page.get_by_role('button', name='Start Adventure').click()
        expect(self.page.locator('#dashboard')).to_be_visible()
    def photo(self, mission='cloud-shape', content=None, mime='image/png', name='fixture.png'):
        if content is None:
            out = io.BytesIO(); Image.new('RGB', (1800, 1200), '#32794c').save(out, format='PNG'); content = out.getvalue()
        self.page.locator(f'#photo-{mission}').set_input_files({'name': name, 'mimeType': mime, 'buffer': content})
    def test_photo_submission_is_compressed_local_and_persistent(self):
        self.start()
        self.photo()
        expect(self.page.locator('#completed')).to_have_text('1 / 20')
        expect(self.page.locator('#score')).to_have_text('10')
        expect(self.page.locator('#mission-list [data-id="cloud-shape"] .status')).to_have_text('Pending review')
        expect(self.page.locator('#mission-list [data-id="cloud-shape"] img')).to_be_visible()
        saved = self.page.evaluate("""async () => {const {loadRecords}=await import('./storage.js'); const r=(await loadRecords())[0]; const bitmap=await createImageBitmap(r.blob);return {id:r.id, blob:r.blob instanceof Blob, type:r.blob.type, size:r.blob.size, width:bitmap.width, height:bitmap.height, status:r.status};}""")
        self.assertEqual(saved['id'], 'cloud-shape'); self.assertTrue(saved['blob']); self.assertEqual(saved['type'], 'image/jpeg')
        self.assertLessEqual(saved['size'], 500 * 1024); self.assertLessEqual(saved['width'], 1600)
        self.assertEqual(saved['status'], 'pending')
        self.page.reload()
        expect(self.page.locator('#score')).to_have_text('10')
        expect(self.page.locator('#mission-list [data-id="cloud-shape"] img')).to_be_visible()
        self.assertTrue(all(method=='GET' and (url.startswith(self.url.split('/nature-quest-2/')[0]) or url.startswith('blob:')) for url,method in self.requests))
        self.assertEqual(self.errors, [])

    def test_parent_review_adjust_reject_retry_and_replacement(self):
        self.start(); self.photo()
        expect(self.page.locator('#score')).to_have_text('10')
        self.page.locator('[data-view=review]').click()
        card = self.page.locator('#review-list [data-id=cloud-shape]')
        card.get_by_role('button', name='Approve', exact=True).click()
        expect(self.page.locator('#approved-score')).to_have_text('10')
        card.get_by_label('Points for Cloud Shape').fill('17')
        card.get_by_role('button', name='Save points').click()
        expect(self.page.locator('#approved-score')).to_have_text('17')
        expect(self.page.locator('#score')).to_have_text('10')
        self.page.reload()
        expect(self.page.locator('#approved-score')).to_have_text('17')
        self.photo()
        expect(self.page.locator('#approved-score')).to_have_text('0')
        expect(self.page.locator('#score')).to_have_text('10')
        expect(self.page.locator('#completed')).to_have_text('1 / 20')
        self.page.locator('[data-view=review]').click()
        expect(card.locator('.status')).to_have_text('Pending review')
        card.get_by_role('button', name='Reject', exact=True).click()
        expect(self.page.locator('#score')).to_have_text('0')
        expect(self.page.locator('#completed')).to_have_text('0 / 20')
        self.page.locator('[data-view=missions]').click()
        self.photo()
        expect(self.page.locator('#score')).to_have_text('10')
        self.page.locator('[data-view=review]').click()
        expect(card.locator('.status')).to_have_text('Pending review')
        card.get_by_role('button', name='Approve', exact=True).click()
        expect(self.page.locator('#approved-score')).to_have_text('10')
        count = self.page.evaluate("async()=>{const {loadRecords}=await import('./storage.js');return (await loadRecords()).length}")
        self.assertEqual(count, 1)
        self.assertEqual(self.errors, [])

    def test_gallery_filters_enlarge_and_remove(self):
        self.start(); self.photo('seed-pod')
        expect(self.page.locator('#score')).to_have_text('20')
        self.page.get_by_role('button', name='Completed', exact=True).click()
        expect(self.page.locator('#mission-list .mission-card:visible')).to_have_count(1)
        self.page.get_by_role('button', name='Incomplete', exact=True).click()
        expect(self.page.locator('#mission-list .mission-card:visible')).to_have_count(19)
        self.page.locator('[data-view=gallery]').click()
        expect(self.page.locator('#gallery-list .mission-card')).to_have_count(1)
        expect(self.page.locator('#gallery-list')).to_contain_text('Seed Pod')
        expect(self.page.locator('#gallery-list')).to_contain_text('20 base points')
        self.page.locator('#gallery-list').get_by_role('button', name='View Seed Pod photo').click()
        expect(self.page.locator('#photo-dialog')).to_be_visible()
        expect(self.page.locator('#full-photo')).to_have_attribute('alt', 'Your Seed Pod discovery')
        self.page.get_by_role('button', name='Close photo').click()
        expect(self.page.locator('#photo-dialog')).not_to_be_visible()
        self.page.locator('[data-view=missions]').click()
        self.page.get_by_role('button', name='All missions', exact=True).click()
        self.page.once('dialog', lambda dialog: dialog.dismiss())
        self.page.locator('#mission-list [data-id=seed-pod]').get_by_role('button', name='Remove photo').click()
        expect(self.page.locator('#score')).to_have_text('20')
        self.page.once('dialog', lambda dialog: dialog.accept())
        self.page.locator('#mission-list [data-id=seed-pod]').get_by_role('button', name='Remove photo').click()
        expect(self.page.locator('#score')).to_have_text('0')
        self.page.reload()
        expect(self.page.locator('#completed')).to_have_text('0 / 20')
        self.assertEqual(self.errors, [])

    def test_all_missions_badges_exact_score_and_results(self):
        self.start()
        definitions = self.page.evaluate("async()=>{const {missions}=await import('./missions.js');return missions}")
        self.assertEqual(len(definitions), 20)
        self.assertEqual([m['points'] for m in definitions], [10]*6+[20]*6+[30]*4+[40]*4)
        total = 0
        for i,m in enumerate(definitions, 1):
            self.photo(m['id']); total += m['points']
            expect(self.page.locator('#completed')).to_have_text(f'{i} / 20')
            expect(self.page.locator('#score')).to_have_text(str(total))
            expect(self.page.locator('#badges .earned')).to_have_count(i // 5)
        self.assertEqual(total, 460)
        expect(self.page.locator('#message')).to_contain_text('All 20 discoveries')
        expect(self.page.locator('#approved-score')).to_have_text('0')
        self.page.locator('[data-view=review]').click()
        for m in definitions:
            card = self.page.locator(f'#review-list [data-id="{m["id"]}"]')
            card.get_by_role('button',name='Approve',exact=True).click()
            expect(card.locator('.status')).to_have_text('Approved')
        expect(self.page.locator('#approved-score')).to_have_text('460')
        self.page.locator('[data-view=results]').click()
        expect(self.page.locator('#results-content')).to_contain_text('Test Explorer')
        expect(self.page.locator('#result-submitted')).to_have_text('20')
        expect(self.page.locator('#result-approved')).to_have_text('20')
        expect(self.page.locator('#result-score')).to_have_text('460')
        expect(self.page.locator('#results .badge.earned')).to_have_count(4)
        self.page.screenshot(path=str(ARTIFACTS / f'{ENGINE}-results.png'), full_page=True)
        self.assertEqual(self.errors, [])

    def test_reset_requires_confirmation_then_deletes_all_local_data(self):
        self.start(); self.photo()
        expect(self.page.locator('#completed')).to_have_text('1 / 20')
        self.page.locator('#reset-button').click()
        expect(self.page.locator('#reset-dialog')).to_be_visible()
        self.page.get_by_role('button', name='Keep exploring').click()
        expect(self.page.locator('#score')).to_have_text('10')
        self.page.locator('#reset-button').click()
        self.page.get_by_role('button', name='Delete adventure').click()
        expect(self.page.locator('#setup')).to_be_visible()
        self.page.reload()
        expect(self.page.locator('#setup')).to_be_visible()
        data = self.page.evaluate("async()=>{const s=await import('./storage.js'); return {profile:await s.loadProfile()||null,records:await s.loadRecords()}}")
        self.assertEqual(data, {'profile':None,'records':[]})
        self.assertEqual(self.errors, [])

    def test_offline_ready_then_reload_attach_review_results_offline(self):
        self.start(); self.photo()
        expect(self.page.locator('#score')).to_have_text('10')
        expect(self.page.locator('#offline-status')).to_contain_text('Offline ready', timeout=15000)
        resources = self.page.evaluate("async()=>{const keys=await caches.keys(); let urls=[];for(const k of keys){const c=await caches.open(k);urls.push(...(await c.keys()).map(r=>r.url));}return urls}")
        for resource in ['index.html','styles.css','app.js','storage.js','photos.js','missions.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png']:
            self.assertTrue(any(url.endswith('/'+resource) for url in resources), resource)
        self.ctx.set_offline(True)
        self.page.reload()
        expect(self.page.locator('#player-name')).to_have_text('Test Explorer')
        expect(self.page.locator('#offline-status')).to_contain_text('Offline ready', timeout=15000)
        self.photo('dragonfly')
        expect(self.page.locator('#score')).to_have_text('40')
        self.page.locator('[data-view=review]').click()
        self.page.locator('#review-list [data-id=dragonfly]').get_by_role('button', name='Approve', exact=True).click()
        expect(self.page.locator('#approved-score')).to_have_text('30')
        self.page.locator('[data-view=results]').click()
        expect(self.page.locator('#result-score')).to_have_text('30')
        self.page.reload()
        expect(self.page.locator('#score')).to_have_text('40')
        expect(self.page.locator('#approved-score')).to_have_text('30')
        self.page.close()
        self.page = self.ctx.new_page()
        self.page.on('pageerror',lambda error:self.errors.append(str(error)))
        self.page.goto(self.url)
        expect(self.page.locator('#score')).to_have_text('40')
        expect(self.page.locator('#approved-score')).to_have_text('30')
        expect(self.page.locator('#offline-status')).to_contain_text('Offline ready',timeout=15000)
        self.assertEqual(self.errors, [])

    def test_invalid_photo_and_cancel_preserve_existing_discovery(self):
        self.start(); self.photo()
        expect(self.page.locator('#score')).to_have_text('10')
        for content,mime,name in [(b'not a photo','text/plain','note.txt'), (b'not a photo','image/jpeg','broken.jpg'), (b'<svg/>','image/svg+xml','vector.svg'), (b'GIF89a','image/gif','animated.gif')]:
            self.photo(content=content,mime=mime,name=name)
            expect(self.page.locator('#message')).to_have_class('message error')
            expect(self.page.locator('#score')).to_have_text('10')
            expect(self.page.locator('#completed')).to_have_text('1 / 20')
        self.page.locator('#photo-cloud-shape').set_input_files([])
        expect(self.page.locator('#completed')).to_have_text('1 / 20')
        self.assertEqual(self.errors, [])

    def test_aborted_blob_transaction_never_awards_or_replaces(self):
        self.start()
        self.page.evaluate("""() => {window.realPut=IDBObjectStore.prototype.put; IDBObjectStore.prototype.put=function(...args){const req=window.realPut.apply(this,args);req.addEventListener('success',()=>this.transaction.abort());return req;};}""")
        self.photo()
        expect(self.page.locator('#message')).to_contain_text('Could not save')
        expect(self.page.locator('#completed')).to_have_text('0 / 20')
        expect(self.page.locator('#score')).to_have_text('0')
        self.page.evaluate('() => {IDBObjectStore.prototype.put=window.realPut;}')
        self.photo()
        expect(self.page.locator('#score')).to_have_text('10')
        self.page.locator('[data-view=review]').click()
        self.page.locator('#review-list [data-id=cloud-shape]').get_by_role('button',name='Approve',exact=True).click()
        expect(self.page.locator('#approved-score')).to_have_text('10')
        self.page.locator('[data-view=missions]').click()
        self.page.evaluate("""() => {IDBObjectStore.prototype.put=function(...args){const req=window.realPut.apply(this,args);req.addEventListener('success',()=>this.transaction.abort());return req;};}""")
        self.photo()
        expect(self.page.locator('#message')).to_contain_text('Could not save')
        expect(self.page.locator('#approved-score')).to_have_text('10')
        self.page.reload()
        expect(self.page.locator('#approved-score')).to_have_text('10')
        expect(self.page.locator('#completed')).to_have_text('1 / 20')
        self.assertEqual(self.errors, [])

    def test_unavailable_indexeddb_explains_failure_without_false_start(self):
        self.ctx.add_init_script("Object.defineProperty(window,'indexedDB',{value:{open(){throw new DOMException('blocked','SecurityError')}}});")
        self.page.reload()
        expect(self.page.locator('#setup')).to_be_visible()
        expect(self.page.locator('#message')).to_contain_text('Could not save')
        expect(self.page.get_by_role('button',name='Start Adventure')).to_be_disabled()
        expect(self.page.locator('#dashboard')).not_to_be_visible()
        self.assertEqual(self.errors, [])

    def test_incomplete_cache_never_reports_ready(self):
        expect(self.page.locator('#offline-status')).to_contain_text('Offline ready',timeout=15000)
        self.page.evaluate("""async()=>{for(const name of await caches.keys()){const c=await caches.open(name);await c.delete(new URL('./photos.js',location.href).href);}window.dispatchEvent(new Event('offline'));}""")
        expect(self.page.locator('#offline-status')).to_contain_text('Offline not ready')
        self.page.reload()
        expect(self.page.locator('#offline-status')).to_contain_text('Offline ready',timeout=15000)
        self.assertEqual(self.errors, [])

    def test_manual_adjustment_validation(self):
        self.start(); self.photo()
        expect(self.page.locator('#score')).to_have_text('10')
        self.page.locator('[data-view=review]').click()
        card=self.page.locator('#review-list [data-id=cloud-shape]')
        card.get_by_role('button',name='Approve',exact=True).click()
        expect(card.locator('.status')).to_have_text('Approved')
        for value in ['', '-1', '1.5', '1000']:
            card.get_by_label('Points for Cloud Shape').fill(value)
            card.get_by_role('button',name='Save points').click()
            expect(self.page.locator('#message')).to_contain_text('whole number')
            expect(self.page.locator('#approved-score')).to_have_text('10')
        card.get_by_label('Points for Cloud Shape').fill('0')
        card.get_by_role('button',name='Save points').click()
        expect(self.page.locator('#approved-score')).to_have_text('0')
        expect(card.locator('.status')).to_have_text('Approved')
        self.assertEqual(self.errors, [])

    def test_touch_layout_and_screenshots(self):
        expect(self.page.locator('#setup')).to_be_visible()
        expect(self.page.locator('#offline-status')).to_contain_text('Offline ready', timeout=15000)
        self.page.screenshot(path=str(ARTIFACTS / f'{ENGINE}-setup.png'),full_page=True)
        self.start()
        for width,height,name in [(820,1180,'ipad-portrait'),(1180,820,'ipad-landscape'),(390,844,'phone')]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.assertTrue(self.page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            sizes=self.page.locator('.camera-button').evaluate_all('(els)=>els.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}))')
            self.assertTrue(all(s['w']>=44 and s['h']>=44 for s in sizes))
            self.page.screenshot(path=str(ARTIFACTS / f'{ENGINE}-{name}.png'),full_page=True)
        self.assertEqual(self.errors, [])

    def test_failed_initial_caching_never_reports_ready(self):
        if not self.server: self.skipTest('Local-only intentional HTTP 503 fixture; no server mutation against public site')
        # The HTTP 503 fixture is enabled BEFORE the first navigation in setUp.
        expect(self.page.locator('#setup')).to_be_visible()
        expect(self.page.locator('#offline-status')).to_contain_text('Offline not ready',timeout=15000)
        self.assertNotIn('Offline ready',self.page.locator('#offline-status').inner_text())
        self.assertIsNone(self.page.evaluate('navigator.serviceWorker.controller'))
        self.assertEqual(self.errors, [])

    def test_manifest_and_png_install_icons(self):
        response = self.ctx.request.get(self.url+'manifest.webmanifest')
        self.assertTrue(response.ok)
        manifest=response.json()
        self.assertEqual(manifest['start_url'],'./');self.assertEqual(manifest['scope'],'./')
        self.assertEqual(manifest['display'],'standalone')
        for icon in manifest['icons']:
            response=self.ctx.request.get(self.url+icon['src'].removeprefix('./'))
            self.assertTrue(response.ok)
            image=Image.open(io.BytesIO(response.body()))
            self.assertEqual(image.format,'PNG')
            self.assertEqual(f'{image.width}x{image.height}',icon['sizes'])
        apple=self.ctx.request.get(self.url+'icons/apple-touch-icon.png')
        self.assertEqual(Image.open(io.BytesIO(apple.body())).size,(180,180))
        self.assertEqual(self.page.locator('link[rel=apple-touch-icon]').get_attribute('href'),'./icons/apple-touch-icon.png')
        self.assertEqual(self.errors, [])

    def test_round_two_has_twenty_new_missions(self):
        expected = ['cloud-shape', 'tree-shadow', 'grass-closeup', 'bark-texture', 'tiny-stone', 'yellow-in-nature', 'seed-pod', 'curled-leaf', 'roots-above-ground', 'climbing-vine', 'holes-in-leaf', 'new-growth', 'dragonfly', 'two-tone-leaf', 'animal-tracks', 'natural-spiral', 'camouflage', 'miniature-landscape', 'three-textures', 'nature-pattern']
        definitions = self.page.evaluate("async()=>{const {missions}=await import('./missions.js');return missions}")
        self.assertEqual([m['id'] for m in definitions], expected)
        self.assertEqual(len(set(m['title'] for m in definitions)), 20)
        self.assertEqual(sum(m['points'] for m in definitions), 460)
        expect(self.page.get_by_role('heading',name='Nature Quest 2',exact=True)).to_be_visible()

    def test_round_two_storage_is_separate_and_reset_preserves_original(self):
        # WebKit can finish navigation before the asynchronous IndexedDB boot.
        expect(self.page.locator('#setup')).to_be_visible()
        names = self.page.evaluate('async()=> (await indexedDB.databases()).map(db=>db.name)')
        self.assertIn('nature-quest-2', names)
        self.assertNotIn('nature-quest', names)
        # Synthetic original-game data in this isolated test browser only.
        self.page.evaluate("""async()=>{await new Promise((resolve,reject)=>{const r=indexedDB.open('nature-quest',1);r.onupgradeneeded=()=>{r.result.createObjectStore('profile');r.result.createObjectStore('missions',{keyPath:'id'});};r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result;const tx=db.transaction(['profile','missions'],'readwrite');tx.objectStore('profile').put({nickname:'Original Test',avatar:'🦊'},'player');tx.objectStore('missions').put({id:'big-tree',status:'approved',blob:new Blob(['original-test'],{type:'image/jpeg'})});tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>reject(tx.error);};});}""")
        self.page.reload()
        expect(self.page.locator('#setup')).to_be_visible()
        self.start(); self.photo()
        expect(self.page.locator('#score')).to_have_text('10')
        self.page.locator('#reset-button').click()
        self.page.get_by_role('button',name='Delete adventure').click()
        expect(self.page.locator('#setup')).to_be_visible()
        original = self.page.evaluate("""async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('nature-quest',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});const tx=db.transaction(['profile','missions'],'readonly');const p=tx.objectStore('profile').get('player');const r=tx.objectStore('missions').get('big-tree');await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});const result={nickname:p.result.nickname,status:r.result.status,blob:await r.result.blob.text()};db.close();return result;}""")
        self.assertEqual(original, {'nickname':'Original Test','status':'approved','blob':'original-test'})
        fresh = self.page.evaluate("async()=>{const s=await import('./storage.js');return {profile:await s.loadProfile()||null,records:await s.loadRecords()}}")
        self.assertEqual(fresh, {'profile':None,'records':[]})
        self.assertEqual(self.errors, [])

    def test_setup_and_mission_catalog(self):
        expect(self.page.get_by_role('heading', name='Nature Quest 2')).to_be_visible()
        expect(self.page.get_by_text('Stay close to parents.', exact=True)).to_be_visible()
        self.start()
        expect(self.page.locator('#mission-list .mission-card')).to_have_count(20)
        expect(self.page.locator('#score')).to_have_text('0')
        expect(self.page.locator('#max-score')).to_have_text('460')
        expect(self.page.locator('#completed')).to_have_text('0 / 20')
        self.assertEqual(self.page.locator('input[type=file][accept="image/*"][capture=environment]').count(), 20)
        self.page.reload()
        expect(self.page.locator('#player-name')).to_have_text('Test Explorer')
        self.assertEqual(self.errors, [])

if __name__ == '__main__': unittest.main(verbosity=2)
