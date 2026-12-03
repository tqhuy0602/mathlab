"""Chụp màn hình mọi trang ở 3 viewport x 2 theme. Dùng: python3 tools/ui-snap/snap.py <thư-mục-ra>
Cần API :3001 và web :5173 đang chạy, có tài khoản 25125053/SinhVien2026 và admin/AdminPass123."""
import asyncio, sys, os, json
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
BASE = 'http://localhost:5173'
VIEWS = {'desktop': (1440, 900), 'tablet': (900, 1100), 'mobile': (390, 844)}
PAGES = [('login', '/login', None), ('problems', '/problems', 'student'), ('workspace', '/problems/tong-chan', 'student'),
         ('workspace-run', '/problems/ucln', 'student'), ('profile', '/me', 'student'), ('exam', '/exam', 'student'),
         ('admin', '/admin/users', 'admin')]
CREDS = {'student': ('25125053', 'SinhVien2026'), 'admin': ('admin', 'AdminPass123')}
async def ctx_for(b, who, vp, theme):
    c = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, is_mobile=vp[0] < 500, color_scheme=theme)
    await c.add_init_script(f"localStorage.setItem('{THEME_KEY}', '{theme}')")
    if who:
        p = await c.new_page(); await p.goto(BASE + '/login'); await p.wait_for_timeout(600)
        await p.get_by_label('Tên đăng nhập').fill(CREDS[who][0]); await p.get_by_label('Mật khẩu', exact=True).fill(CREDS[who][1])
        await p.get_by_role('button', name='Đăng nhập').click(); await p.wait_for_timeout(1200); await p.close()
    return c
async def main():
    errors = {}
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for theme in ('light', 'dark'):
            for vname, vp in VIEWS.items():
                ctxs = {w: await ctx_for(b, w, vp, theme) for w in (None, 'student', 'admin')}
                for name, path, who in PAGES:
                    p = await ctxs[who].new_page(); errs = []
                    p.on('pageerror', lambda e, errs=errs: errs.append(str(e)))
                    await p.goto(BASE + path); await p.wait_for_timeout(1800)
                    if name == 'workspace-run':
                        await p.keyboard.press('Control+Enter'); await p.wait_for_timeout(1500)
                    await p.screenshot(path=f'{OUT}/{name}-{vname}-{theme}.png')
                    if errs: errors[f'{name}-{vname}-{theme}'] = errs
                    await p.close()
                for c in ctxs.values(): await c.close()
        await b.close()
    print(json.dumps(errors, ensure_ascii=False, indent=1) if errors else 'no page errors')
THEME_KEY = os.environ.get('THEME_KEY', 'mlab-theme')
asyncio.run(main())
