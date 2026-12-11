"""Live browser E2E against the real Fastify app and CI Room sandbox; no API routes are mocked."""
import os
from playwright.sync_api import sync_playwright, expect

origin = os.environ['E2E_ORIGIN']
email = 'ci-learner@example.invalid'
password = 'ci-only-learner-password-2026'
source = '#include <stdio.h>\nint main(void){int m;if(scanf("%d",&m)!=1)return 1;printf("%d\\n",(m-1)/3+1);return 0;}'
errors = []

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        page.goto(origin, wait_until='networkidle')
        page.get_by_label('Email').fill(email)
        page.get_by_label('Mật khẩu').fill(password)
        page.locator('.login').get_by_role('button', name='Đăng nhập', exact=True).last.click()
        expect(page.locator('.account-bar')).to_contain_text('learner', timeout=15000)
        page.locator('.task').filter(has_text='bt-9998').click()
        expect(page.locator('#editor')).to_be_enabled(timeout=15000)
        page.locator('#editor').fill(source)
        page.locator('#stdin').fill('6\n')
        page.get_by_role('button', name='Run', exact=True).click()
        expect(page.locator('.job-panel')).to_contain_text('FINISHED', timeout=45000)
        expect(page.locator('.job-panel .output').first).to_contain_text('2')
        page.get_by_role('button', name='Submit', exact=True).click()
        expect(page.locator('.job-panel')).to_contain_text('ACCEPTED', timeout=45000)
        expect(page.locator('.progress-panel')).to_contain_text('CI-only month quarter fixture')
        page.reload(wait_until='networkidle')
        expect(page.locator('.progress-panel')).to_contain_text('CI-only month quarter fixture', timeout=15000)
        page.locator('.task').filter(has_text='bt-9998').click()
        expect(page.locator('#editor')).to_have_value(source, timeout=15000)
        assert not errors, f'Browser page errors: {errors}'
        print('PASS: real browser login -> catalogue -> draft -> Run -> Submit/Accepted -> progress -> reload/resume')
    finally:
        browser.close()