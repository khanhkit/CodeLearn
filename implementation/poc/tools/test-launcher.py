"""Exercise the actual API runtime against one externally managed PostgreSQL server."""
from pathlib import Path
import json
import os
import socket
import subprocess
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
DATABASE_URL = os.environ.get('DATABASE_URL', '')
if not DATABASE_URL.startswith(('postgres://', 'postgresql://')):
    raise SystemExit('DATABASE_URL must point to the shared PostgreSQL test server')

def port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]

http_port = port()
admin_email = 'owner@test.invalid'
admin_password = 'temporary-runtime-test-password-2026'
url = f'http://127.0.0.1:{http_port}'
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
env = {
    **os.environ, 'CLAB_MODE': 'local-poc', 'DATABASE_URL': DATABASE_URL,
    'PORT': str(http_port), 'HOST': '127.0.0.1', 'APP_ORIGIN': url,
    'CLAB_ADMIN_EMAIL': admin_email, 'CLAB_ADMIN_PASSWORD': admin_password,
    'JUDGE0_URL': '', 'JUDGE0_TOKEN': '', 'JUDGE0_EXECUTION_ENABLED': 'false',
}
env.pop('DATABASE_ADMIN_URL', None)  # Admin credential is never inherited by the application process.

def stop(process):
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=15)
        except subprocess.TimeoutExpired:
            process.kill(); process.wait(timeout=5)
    return process.returncode

def launch():
    process = subprocess.Popen(
        ['node', 'build/apps/api/src/start.js'], cwd=ROOT, env=env,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    deadline = time.monotonic() + 40
    while time.monotonic() < deadline:
        if process.poll() is not None:
            output = process.stdout.read() if process.stdout else ''
            raise AssertionError(f'API exited before health check: {process.returncode}: {output}')
        try:
            with opener.open(url + '/api/health', timeout=2) as response:
                if response.status == 200:
                    return process
        except OSError:
            pass
        time.sleep(0.25)
    stop(process)
    raise AssertionError('API did not become healthy within 40 seconds')

# Local mode rejects remote database targets and unsafe listener/origin configurations.
invalid_cases = [
    ({'DATABASE_URL': 'postgresql://clab:secret@db.example:5432/codelearn'}, 'LOCAL_DATABASE_ONLY'),
    ({'DATABASE_URL': 'mysql://localhost/db'}, 'DATABASE_URL_MUST_BE_POSTGRESQL'),
    ({'HOST': '0.0.0.0'}, 'LOCAL_BIND_LOOPBACK_ONLY'),
    ({'APP_ORIGIN': f'http://127.0.0.1:{http_port + 1}'}, 'APP_ORIGIN_PORT_MISMATCH'),
    ({'APP_ORIGIN': f'http://example.invalid:{http_port}'}, 'LOCAL_ORIGIN_LOOPBACK_ONLY'),
    ({'PORT': '0'}, 'PORT_INVALID'),
]
for overrides, expected in invalid_cases:
    result = subprocess.run(
        ['node', 'build/apps/api/src/start.js'], cwd=ROOT,
        env={**env, **overrides}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=10,
    )
    assert result.returncode != 0 and expected in result.stdout, (expected, result.stdout)

process = None
try:
    process = launch()
    with opener.open(url + '/api/health', timeout=3) as response:
        health = json.load(response)
    assert health['postgres'] and health['fastify'] and not health['productionReady']
    assert health['execution'] is False and health['executionConfigured'] is False and health['executionOptIn'] is False

    login = urllib.request.Request(
        url + '/api/auth/login',
        data=json.dumps({'email': admin_email, 'password': admin_password}).encode(),
        headers={'Content-Type': 'application/json', 'Origin': url},
    )
    with opener.open(login, timeout=5) as response:
        login_body = json.load(response)
        cookie_header = response.headers['Set-Cookie']
    assert login_body['role'] == 'owner_admin' and 'HttpOnly' in cookie_header
    cookie = cookie_header.split(';', 1)[0]

    first_shutdown = stop(process); process = None
    assert first_shutdown == 0, f'First API shutdown was not graceful: {first_shutdown}'
    process = launch()
    with opener.open(url + '/api/health', timeout=3) as response:
        restarted_health = json.load(response)
    me = urllib.request.Request(url + '/api/me', headers={'Cookie': cookie})
    with opener.open(me, timeout=5) as response:
        identity = json.load(response)
    assert restarted_health['postgres'] and identity['role'] == 'owner_admin'
    assert identity['email'] == admin_email
    second_shutdown = stop(process); process = None
    assert second_shutdown == 0, f'Second API shutdown was not graceful: {second_shutdown}'

    evidence_dir = ROOT / 'evidence'; evidence_dir.mkdir(parents=True, exist_ok=True)
    (evidence_dir / 'launcher-tests.json').write_text(json.dumps({
        'status': 'passed',
        'scope': 'Actual Fastify production entrypoint connected to externally managed PostgreSQL; app restart preserves login session.',
        'health_before_restart': health, 'health_after_restart': restarted_health,
        'persisted_identity': identity, 'http_only_session_cookie': True,
        'graceful_shutdown_exit_codes': [first_shutdown, second_shutdown],
        'local_database_and_bind_guards': [item[1] for item in invalid_cases],
        'database': 'single PostgreSQL service; no embedded runtime database process',
    }, indent=2))
    print('Runtime passed: external PostgreSQL startup, migration, login, process restart and persisted session.')
finally:
    if process is not None:
        stop(process)
