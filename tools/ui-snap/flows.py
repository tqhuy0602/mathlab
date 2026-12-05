"""Kiểm tra hồi quy các luồng chính qua UI thật. Dùng: python3 tools/ui-snap/flows.py
Cần API :3001 + web :5173, tài khoản 25125053/SinhVien2026 và admin/AdminPass123."""
import asyncio, sys
from playwright.async_api import async_playwright, expect
import os
BASE = os.environ.get('BASE_URL', 'http://localhost:5173'); results = []
def ok(name, cond, info=''):
    results.append((name, bool(cond), info)); print(('PASS ' if cond else 'FAIL ') + name + (f' — {info}' if info else ''))
async def login(pg, u, pw):
    await pg.goto(BASE + '/login'); await pg.wait_for_timeout(700)
    await pg.get_by_label('Tên đăng nhập').fill(u); await pg.get_by_label('Mật khẩu', exact=True).fill(pw)
    await pg.get_by_role('button', name='Đăng nhập').click(); await pg.wait_for_timeout(1500)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/problems'); await pg.wait_for_timeout(800)
        ok('unauth redirect to /login', '/login' in pg.url, pg.url)
        await pg.get_by_label('Tên đăng nhập').fill('25125053'); await pg.get_by_label('Mật khẩu', exact=True).fill('sai-mat-khau')
        await pg.get_by_role('button', name='Đăng nhập').click(); await pg.wait_for_timeout(1000)
        ok('wrong password message', await pg.get_by_text('Tên đăng nhập hoặc mật khẩu không đúng').count() > 0)
        await login(pg, '25125053', 'SinhVien2026')
        ok('login lands on /problems', pg.url.rstrip('/').endswith('/problems') or '/problems' in pg.url, pg.url)
        ok('problem rows visible', await pg.get_by_text('Tổng các số chẵn').count() > 0)
        await pg.goto(BASE + '/problems?topic=func'); await pg.wait_for_timeout(1200)
        ok('topic filter via URL hides other topics', await pg.get_by_text('Tổng các số chẵn').count() == 0 and await pg.get_by_text('Hàm Euclid').count() > 0)
        await pg.goto(BASE + '/problems?q=zzzzzz'); await pg.wait_for_timeout(1200)
        ok('empty state for no match', await pg.get_by_text('Không có bài nào khớp', exact=False).count() > 0)
        # keyboard focus visible
        await pg.goto(BASE + '/problems'); await pg.wait_for_timeout(1000)
        await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab')
        outline = await pg.evaluate("(()=>{const e=document.activeElement;const s=getComputedStyle(e);return s.outlineStyle+' '+s.outlineWidth+' '+s.boxShadow})()")
        ok('focus ring visible on Tab', ('none' not in outline.split(' ')[0]) or ('rgb' in outline), outline[:80])
        # workspace run + submit
        await pg.goto(BASE + '/problems/tong-chan'); await pg.wait_for_timeout(2500)
        ok('workspace editor present', await pg.locator('.cm-content').count() > 0)
        await pg.locator('.cm-content').first.click()
        await pg.keyboard.press('Meta+a'); await pg.keyboard.press('Backspace')
        await pg.locator('.cm-content').first.fill('S = 0;\nfor k = 2:2:98\n    S = S + k;\nend\nS')
        await pg.keyboard.press('Control+Enter'); await pg.wait_for_timeout(2000)
        ok('Run prints S = 2450 in Command Window', await pg.get_by_text('2450').count() > 0)
        await pg.keyboard.press('Control+Shift+Enter'); await pg.wait_for_timeout(3500)
        ok('Submit shows accepted verdict', await pg.get_by_text('10/10').count() > 0)
        # mobile overflow
        m = await b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True)
        await login(m, '25125053', 'SinhVien2026')
        for path in ['/problems', '/problems/tong-chan', '/me', '/exam', '/premium', '/analytics']:
            await m.goto(BASE + path); await m.wait_for_timeout(1500)
            w = await m.evaluate('document.documentElement.scrollWidth')
            ok(f'no horizontal scroll at 390px {path}', w <= 391, f'scrollWidth={w}')
        # admin
        a = await b.new_page(viewport={'width': 1440, 'height': 900}); a.on('pageerror', lambda e: errs.append(str(e)))
        await login(a, 'admin', 'AdminPass123'); await a.goto(BASE + '/admin/users'); await a.wait_for_timeout(1500)
        ok('admin users table lists student', await a.get_by_text('25125053').count() > 0)
        # premium: request -> admin approve (skipped if the student is already premium)
        await pg.goto(BASE + '/premium'); await pg.wait_for_timeout(1500)
        submit = pg.get_by_role('button', name='Gửi duyệt Premium')
        if await submit.count():
            await pg.get_by_role('checkbox').first.check(); await submit.click(); await pg.wait_for_timeout(1500)
            await a.get_by_role('tab', name='Mua Premium').click(); await a.wait_for_timeout(1200)
            await a.get_by_role('button', name='Xác nhận 50k').first.click(); await a.wait_for_timeout(800)
            if await a.get_by_role('dialog').count():
                await a.get_by_role('dialog').get_by_role('button').filter(has_text='Xác nhận').last.click()
            await a.wait_for_timeout(1500)
            ok('admin approves premium request', await a.get_by_text('Đã kích hoạt', exact=False).count() > 0)
        await pg.goto(BASE + '/premium'); await pg.wait_for_timeout(1500)
        ok('student premium active', await pg.get_by_text('Gia hạn', exact=False).count() > 0)
        # AI Tutor (builtin or local model)
        await pg.goto(BASE + '/problems/tong-chan'); await pg.wait_for_timeout(2500)
        await pg.get_by_role('tab', name='AI Tutor').first.click(); await pg.wait_for_timeout(800)
        await pg.get_by_label('Hỏi AI Tutor').fill('Vì sao dùng 2:2:98?'); await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(6000)
        ok('AI Tutor answers a question', await pg.get_by_text('không phản hồi').count() == 0 and await pg.get_by_text('Vì sao dùng 2:2:98?').count() > 0
           and await pg.locator('[class*=assistant], [class*=Assistant], [class*=reply]').count() + await pg.get_by_text('AI Tutor MATLAB').count() > 1)
        # Exam: create quick exam, run, submit, see score
        await pg.goto(BASE + '/exam'); await pg.wait_for_timeout(1500)
        await pg.get_by_role('radio', name='Thi thử nhanh').first.check()
        await pg.get_by_role('button', name='Bắt đầu thi ngay').last.click(); await pg.wait_for_timeout(1000)
        await pg.get_by_role('button', name='Bắt đầu làm bài').click(); await pg.wait_for_timeout(3000)
        ok('exam room opens', '/exam/' in pg.url, pg.url)
        await pg.locator('.cm-content').first.click(); await pg.keyboard.press('Control+End'); await pg.keyboard.type('\ndisp(4242)')
        await pg.get_by_role('button', name='Chạy thử').first.click(); await pg.wait_for_timeout(2500)
        ok('exam run prints output', await pg.get_by_text('4242').count() > 0)
        await pg.get_by_role('button', name='Nộp bài thi').first.click(); await pg.wait_for_timeout(800)
        await pg.get_by_role('dialog').get_by_role('button', name='Nộp bài & Chấm điểm').click(); await pg.wait_for_timeout(5000)
        ok('exam result shows score', await pg.get_by_text('điểm câu').count() > 0)
        await pg.goto(BASE + '/analytics'); await pg.wait_for_timeout(2500)
        ok('analytics renders for premium', await pg.get_by_text('Báo cáo năng lực', exact=False).count() > 0)
        ok('no page errors', not errs, '; '.join(errs)[:200])
        await b.close()
    failed = [r for r in results if not r[1]]
    print(f'\n{len(results)-len(failed)}/{len(results)} passed'); sys.exit(1 if failed else 0)
asyncio.run(main())
