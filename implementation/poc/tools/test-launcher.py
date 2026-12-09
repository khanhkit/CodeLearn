"""Exercise the real local launcher and verify PostgreSQL-backed sessions survive a process restart."""
from pathlib import Path
import json
import os
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]

def port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]

http_port = port()
pg_port = port()
while pg_port == http_port:
    pg_port = port()
data_dir = tempfile.mkdtemp(prefix='clab-launcher-test-')
admin_email = 'owner@test.invalid'
admin_password = 'temporary-launcher-test-password'
url = f'http://127.0.0.1:{http_port}'
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
env = {
    **os.environ,
    'CLAB_MODE': 'local-poc',
    'PORT': str(http_port),
    'HOST': '127.0.0.1',
    'APP_ORIGIN': url,
    'CLAB_PG_PORT': str(pg_port),
    'CLAB_DATA_DIR': data_dir,
    'CLAB_ADMIN_EMAIL': admin_email,
    'CLAB_ADMIN_PASSWORD': admin_password,
    'JUDGE0_URL': '',
    'JUDGE0_TOKEN': '',
    'JUDGE0_EXECUTION_ENABLED': 'false',
}

def stop(process):
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=15)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)
    return process.returncode

def launch():
    process = subprocess.Popen(
        ['node', 'build/tools/local.js'],
        cwd=ROOT,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    deadline = time.monotonic() + 40
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise AssertionError(f'Launcher exited before health check: {process.returncode}')
        try:
            with opener.open(url + '/api/health', timeout=2) as response:
                if response.status == 200:
                    return process
        except OSError:
            pass
        time.sleep(0.5)
    stop(process)
    raise AssertionError('Launcher did not become healthy within 40 seconds')

# Direct API startup must fail closed before opening a DB connection in local-poc mode.
start_env = {**env, 'DATABASE_URL': 'postgres://local-test:local-test@127.0.0.1:1/clab'}
mismatched_origin_port = port()
while mismatched_origin_port == http_port:
    mismatched_origin_port = port()
database_http_collision_port = port()
start_config_cases = [
    ({'DATABASE_URL': 'postgres://local-test:local-test@db.example:5432/clab'}, 'LOCAL_DATABASE_ONLY'),
    ({'HOST': '0.0.0.0'}, 'LOCAL_BIND_LOOPBACK_ONLY'),
    ({'APP_ORIGIN': f'http://127.0.0.1:{mismatched_origin_port}'}, 'APP_ORIGIN_PORT_MISMATCH'),
    ({'APP_ORIGIN': f'http://example.invalid:{http_port}'}, 'LOCAL_ORIGIN_LOOPBACK_ONLY'),
    ({'PORT': '0'}, 'PORT_INVALID'),
    ({'DATABASE_URL': f'postgres://local-test:local-test@127.0.0.1:{database_http_collision_port}/clab', 'PORT': str(database_http_collision_port)}, 'LOCAL_PORT_COLLISION'),
]
for overrides, expected_error in start_config_cases:
    result = subprocess.run(
        ['node', 'build/apps/api/src/start.js'],
        cwd=ROOT, env={**start_env, **overrides}, stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT, text=True, timeout=10,
    )
    assert result.returncode != 0 and expected_error in result.stdout, (expected_error, result.stdout)

process = None
try:
    process = launch()
    with opener.open(url + '/api/health', timeout=3) as response:
        health = json.load(response)
    assert health['postgres'] and health['fastify'] and not health['productionReady']
    assert health['execution'] is False and health['executionConfigured'] is False and health['executionOptIn'] is False
    data_mode = os.stat(data_dir).st_mode & 0o777
    password_mode = os.stat(os.path.join(data_dir, 'pg-password')).st_mode & 0o777
    postgres_mode = os.stat(os.path.join(data_dir, 'pg')).st_mode & 0o777
    assert data_mode & 0o077 == 0 and password_mode & 0o077 == 0 and postgres_mode & 0o077 == 0
    with open(os.path.join(data_dir, 'pg-password'), encoding='ascii') as password_file:
        assert len(password_file.read()) == 64
    assert os.stat(data_dir).st_uid == os.getuid() and os.stat(os.path.join(data_dir, 'pg-password')).st_uid == os.getuid() and os.stat(os.path.join(data_dir, 'pg')).st_uid == os.getuid()
    assert health['executionProviderHealth'] == 'not-probed'

    login = urllib.request.Request(
        url + '/api/auth/login',
        data=json.dumps({'email': admin_email, 'password': admin_password}).encode(),
        headers={'Content-Type': 'application/json', 'Origin': url},
    )
    with opener.open(login, timeout=5) as response:
        login_body = json.load(response)
        cookie_header = response.headers['Set-Cookie']
    assert login_body['role'] == 'owner_admin'
    assert 'HttpOnly' in cookie_header
    cookie = cookie_header.split(';', 1)[0]

    first_shutdown = stop(process)
    process = None
    assert first_shutdown == 0, f'First launcher did not shut down cleanly: {first_shutdown}'
    process = launch()
    with opener.open(url + '/api/health', timeout=3) as response:
        restarted_health = json.load(response)
    me = urllib.request.Request(url + '/api/me', headers={'Cookie': cookie})
    with opener.open(me, timeout=5) as response:
        identity = json.load(response)
    assert restarted_health['postgres'] and identity['role'] == 'owner_admin'
    assert identity['email'] == admin_email
    second_shutdown = stop(process)
    process = None
    assert second_shutdown == 0, f'Second launcher did not shut down cleanly: {second_shutdown}'

    insecure_dir = tempfile.mkdtemp(prefix='clab-insecure-data-')
    os.chmod(insecure_dir, 0o755)
    insecure_env = {**env, 'CLAB_DATA_DIR': insecure_dir, 'CLAB_PG_PORT': str(port())}
    rejected = subprocess.run(
        ['node', 'build/tools/local.js'],
        cwd=ROOT, env=insecure_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=20,
    )
    assert rejected.returncode != 0 and 'CLAB_DATA_DIR_PERMISSIONS' in rejected.stdout
    assert os.stat(insecure_dir).st_mode & 0o777 == 0o755
    assert not os.path.exists(os.path.join(insecure_dir, 'pg-password'))
    shutil.rmtree(insecure_dir)

    for overrides, expected_error in [
        ({'PORT': 'not-a-port'}, 'PORT_INVALID'),
        ({'CLAB_ADMIN_PASSWORD': 'short'}, 'ADMIN_BOOTSTRAP_INVALID'),
        ({'CLAB_ADMIN_EMAIL': 'not-an-email'}, 'ADMIN_BOOTSTRAP_INVALID'),
        ({'CLAB_PG_PORT': '65536'}, 'CLAB_PG_PORT_INVALID'),
        ({'PORT': env['CLAB_PG_PORT']}, 'CLAB_PORT_COLLISION'),
        ({'HOST': '0.0.0.0'}, 'LOCAL_HOST_NOT_LOOPBACK'),
        ({'HOST': '::1'}, 'LOCAL_ORIGIN_NOT_LOOPBACK'),
        ({'APP_ORIGIN': 'http://example.invalid:8788'}, 'LOCAL_ORIGIN_NOT_LOOPBACK'),
        ({'APP_ORIGIN': 'http://127.0.0.1:8789'}, 'APP_ORIGIN_PORT_MISMATCH'),
        ({'APP_ORIGIN': 'https://127.0.0.1:8788'}, 'APP_ORIGIN_INVALID'),
    ]:
        config_dir = tempfile.mkdtemp(prefix='clab-invalid-port-')
        config_env = {**env, **overrides, 'CLAB_DATA_DIR': config_dir}
        rejected_config = subprocess.run(
            ['node', 'build/tools/local.js'],
            cwd=ROOT, env=config_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, timeout=20,
        )
        assert rejected_config.returncode != 0 and expected_error in rejected_config.stdout
        assert os.listdir(config_dir) == [], f'Invalid port config created data in {config_dir}'
        shutil.rmtree(config_dir)

    data_symlink_target = tempfile.mkdtemp(prefix='clab-data-target-')
    data_symlink_parent = tempfile.mkdtemp(prefix='clab-data-link-parent-')
    data_symlink_root = os.path.join(data_symlink_parent, 'link')
    os.symlink(data_symlink_target, data_symlink_root)
    data_symlink_env = {**env, 'CLAB_DATA_DIR': data_symlink_root, 'CLAB_PG_PORT': str(port())}
    data_symlink_rejected = subprocess.run(
        ['node', 'build/tools/local.js'],
        cwd=ROOT, env=data_symlink_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=20,
    )
    assert data_symlink_rejected.returncode != 0 and 'CLAB_DATA_PATH_SYMLINK' in data_symlink_rejected.stdout
    assert os.listdir(data_symlink_target) == []
    os.unlink(data_symlink_root)
    shutil.rmtree(data_symlink_parent)
    shutil.rmtree(data_symlink_target)

    parent_link_target = tempfile.mkdtemp(prefix='clab-parent-link-target-')
    parent_link_root = tempfile.mkdtemp(prefix='clab-parent-link-root-')
    parent_link = os.path.join(parent_link_root, 'link')
    os.symlink(parent_link_target, parent_link)
    nested_data_env = {**env, 'CLAB_DATA_DIR': os.path.join(parent_link, 'nested-data'), 'CLAB_PG_PORT': str(port())}
    nested_data_rejected = subprocess.run(
        ['node', 'build/tools/local.js'],
        cwd=ROOT, env=nested_data_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=20,
    )
    assert nested_data_rejected.returncode != 0 and 'CLAB_DATA_PATH_SYMLINK' in nested_data_rejected.stdout
    assert os.listdir(parent_link_target) == []
    shutil.rmtree(parent_link_root)
    shutil.rmtree(parent_link_target)

    symlink_dir = tempfile.mkdtemp(prefix='clab-symlink-data-')
    secret_dir = tempfile.mkdtemp(prefix='clab-password-target-')
    secret_path = os.path.join(secret_dir, 'secret')
    with open(secret_path, 'w', encoding='utf-8') as secret:
        secret.write('must-not-be-read-by-launcher')
    os.symlink(secret_path, os.path.join(symlink_dir, 'pg-password'))
    symlink_env = {**env, 'CLAB_DATA_DIR': symlink_dir, 'CLAB_PG_PORT': str(port())}
    symlink_rejected = subprocess.run(
        ['node', 'build/tools/local.js'],
        cwd=ROOT, env=symlink_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=20,
    )
    assert symlink_rejected.returncode != 0 and 'CLAB_PASSWORD_FILE_PERMISSIONS' in symlink_rejected.stdout
    with open(secret_path, encoding='utf-8') as secret:
        assert secret.read() == 'must-not-be-read-by-launcher'
    shutil.rmtree(symlink_dir)
    shutil.rmtree(secret_dir)

    postgres_symlink_root = tempfile.mkdtemp(prefix='clab-pg-symlink-root-')
    postgres_target = tempfile.mkdtemp(prefix='clab-pg-symlink-target-')
    os.symlink(postgres_target, os.path.join(postgres_symlink_root, 'pg'))
    pg_symlink_env = {**env, 'CLAB_DATA_DIR': postgres_symlink_root, 'CLAB_PG_PORT': str(port())}
    pg_symlink_rejected = subprocess.run(
        ['node', 'build/tools/local.js'],
        cwd=ROOT, env=pg_symlink_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=20,
    )
    assert pg_symlink_rejected.returncode != 0 and 'CLAB_POSTGRES_DIR_PERMISSIONS' in pg_symlink_rejected.stdout
    assert os.listdir(postgres_target) == []
    assert not os.path.exists(os.path.join(postgres_symlink_root, 'pg-password'))
    shutil.rmtree(postgres_symlink_root)
    shutil.rmtree(postgres_target)

    pg_version_root = tempfile.mkdtemp(prefix='clab-pg-version-root-')
    pg_version_dir = os.path.join(pg_version_root, 'pg')
    os.mkdir(pg_version_dir, 0o700)
    pg_version_target = tempfile.mkdtemp(prefix='clab-pg-version-target-')
    pg_version_secret = os.path.join(pg_version_target, 'version')
    with open(pg_version_secret, 'w', encoding='ascii') as version_file:
        version_file.write('18')
    os.symlink(pg_version_secret, os.path.join(pg_version_dir, 'PG_VERSION'))
    pg_version_env = {**env, 'CLAB_DATA_DIR': pg_version_root, 'CLAB_PG_PORT': str(port())}
    pg_version_rejected = subprocess.run(
        ['node', 'build/tools/local.js'],
        cwd=ROOT, env=pg_version_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=20,
    )
    assert pg_version_rejected.returncode != 0 and 'CLAB_POSTGRES_VERSION_FILE_INVALID' in pg_version_rejected.stdout
    with open(pg_version_secret, encoding='ascii') as version_file:
        assert version_file.read() == '18'
    assert not os.path.exists(os.path.join(pg_version_root, 'pg-password'))
    shutil.rmtree(pg_version_root)
    shutil.rmtree(pg_version_target)

    insecure_pg_root = tempfile.mkdtemp(prefix='clab-insecure-pg-root-')
    insecure_pg = os.path.join(insecure_pg_root, 'pg')
    os.mkdir(insecure_pg)
    os.chmod(insecure_pg, 0o755)
    insecure_pg_env = {**env, 'CLAB_DATA_DIR': insecure_pg_root, 'CLAB_PG_PORT': str(port())}
    insecure_pg_rejected = subprocess.run(
        ['node', 'build/tools/local.js'],
        cwd=ROOT, env=insecure_pg_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=20,
    )
    assert insecure_pg_rejected.returncode != 0 and 'CLAB_POSTGRES_DIR_PERMISSIONS' in insecure_pg_rejected.stdout
    assert os.stat(insecure_pg).st_mode & 0o777 == 0o755
    assert not os.path.exists(os.path.join(insecure_pg_root, 'pg-password'))
    shutil.rmtree(insecure_pg_root)

    evidence_dir = ROOT / 'evidence'
    evidence_dir.mkdir(parents=True, exist_ok=True)
    (evidence_dir / 'launcher-tests.json').write_text(json.dumps({
        'status': 'passed',
        'scope': 'Actual local.ts launcher on native PostgreSQL; session persistence across process restart.',
        'health_before_restart': health,
        'health_after_restart': restarted_health,
        'persisted_identity': identity,
        'http_only_session_cookie': True,
        'data_dir_mode': oct(data_mode),
        'password_file_mode': oct(password_mode),
        'graceful_shutdown_exit_codes': [first_shutdown, second_shutdown],
        'insecure_existing_data_dir_rejected_without_chmod': True,
        'symlinked_data_directory_rejected_without_writing_target': True,
        'symlinked_database_password_rejected_without_reading_target': True,
        'symlinked_postgres_directory_rejected_without_writing_target': True,
        'symlinked_postgres_version_file_rejected_without_reading_target': True,
        'insecure_existing_postgres_directory_rejected_without_chmod': True,
        'direct_local_start_config_guards': [error for _, error in start_config_cases],
        'cleanup': 'Both launcher processes stopped; temporary PostgreSQL data directory removed.',
    }, indent=2))
    print('Launcher passed: startup, HttpOnly login, PostgreSQL session persistence across restart')
finally:
    if process is not None:
        stop(process)
    shutil.rmtree(data_dir, ignore_errors=True)