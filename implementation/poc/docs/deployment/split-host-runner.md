# Split-host PostgreSQL + Isolate deployment

Status: deployment design/runbook; **not executed or approved on a target host**. This keeps one PostgreSQL cluster and moves the privileged execution boundary onto a separate disposable VM.

## Topology

- **Data/app host:** Compose `postgres` + `app`; one PostgreSQL 18.7 cluster and one named volume. The app uses `clab_app` over the private Compose network.
- **Execution host:** dedicated disposable Linux VM with cgroup v2, pinned Isolate 2.7 and the non-root `codelearn-isolate` adapter service. It has no app container, Docker socket, app secret, PostgreSQL superuser password, backup key or unrelated workload.
- **Network:** WireGuard point-to-point/private subnet. PostgreSQL host port binds only to the data host's WireGuard interface address. Host firewall allows TCP 5432 only from the execution host's WireGuard `/32`. No public port, tunnel or public DNS.
- **Database:** both app and adapter use the same PostgreSQL database. App role `clab_app`; runner role `codelearn_runner`. No second database engine, embedded DB, local SQLite or Redis.
- **Transport:** PostgreSQL TLS with a certificate whose SAN matches the DNS name in `DATABASE_URL`. The worker uses `PGSSLMODE=verify-full`, `PGSSLROOTCERT` and `PGGSSENCMODE=disable`; disabling GSS encryption ensures libpq cannot prefer a GSS-encrypted connection and bypass the SSL certificate/hostname verification path, as described in the [PostgreSQL 18 libpq connection documentation](https://www.postgresql.org/docs/18/libpq-connect.html) and [libpq environment-variable documentation](https://www.postgresql.org/docs/18/libpq-envars.html).

## Data host setup

1. Install and configure WireGuard. Record the data host's stable tunnel address (example `10.77.0.1`) and the worker's `/32` (example `10.77.0.2`). These are examples only; choose a non-overlapping subnet for the actual network.
2. Issue a PostgreSQL server certificate from a private CA. Include the exact database hostname used by the worker in the certificate SAN (example `codelearn-db.internal`). Keep the CA private key offline. Install `server.crt` and `server.key` in a root-controlled directory; the server key must be readable only by PostgreSQL. PostgreSQL accepts a private key owned by its server user at mode `0600`, or a root-owned key with group read at mode `0640`; the CI fixture uses `root:postgres 0640`.
3. In `implementation/poc/.env`, set:

   ```dotenv
   CLAB_PG_BIND_ADDRESS=10.77.0.1
   CLAB_PG_HOST_PORT=55439
   CLAB_PG_TLS_DIR=/etc/codelearn/postgres-tls
   ```

   The TLS directory must contain `server.crt` and `server.key`, readable by PostgreSQL. Do not put these private keys in the repository or application environment.
4. Start with both Compose files:

   ```sh
   docker compose -f compose.yaml -f compose.split-host.yaml config --quiet
   docker compose -f compose.yaml -f compose.split-host.yaml up -d postgres app
   docker compose -f compose.yaml -f compose.split-host.yaml ps
   ```

5. Apply host and cloud firewall rules before allowing the worker peer. Permit TCP 55439 only from `10.77.0.2` arriving on `wg0` and destined to `10.77.0.1`; deny the same destination/port from every other source/interface. Docker publishes ports through NAT/forwarding, so enforce the rule in the Docker-aware forwarding path (for example the existing `DOCKER-USER` chain or the host's nftables forward chain), not only the ordinary host INPUT chain. Also restrict the cloud security group to the worker WireGuard peer. Do not flush or replace the host's existing firewall rules. The PostgreSQL container port must not be reachable from the public interface. Verify from a third, non-WireGuard host that the port is unreachable.
6. Verify the server presents the expected certificate from the worker peer before starting the adapter:

   ```sh
   openssl s_client -starttls postgres -connect 10.77.0.1:55439 \
     -servername codelearn-db.internal -CAfile /etc/codelearn/ca/ca.crt -verify_return_error
   ```

   The command must validate the chain and hostname. The Compose override enables PostgreSQL TLS, while `isolate-host-runner.sh start` requires `PGSSLMODE=verify-full`, readable `PGSSLROOTCERT` and `PGGSSENCMODE=disable` whenever the URL host is not loopback. Also verify that the worker's `codelearn_runner` credentials can access only the intended runner table and cannot read learner accounts, submissions, hidden tests, schema ownership or administrative tables.

## Execution host setup

1. Provision a separate disposable VM; enable cgroup v2 and install WireGuard. Restrict inbound adapter HTTP to the app host's WireGuard address and port. Deny all other inbound access.
2. Install the private CA certificate at `/etc/codelearn/ca/ca.crt`, owned by root and readable by `codelearn-isolate` (for example `root:root 0644`). The CA certificate is public material; never copy the CA private key to this host. The runner script checks readability as the service user before creating its systemd unit.
3. Build the runner URL with the worker DNS name and runner role. Use a 64-character hex password so the runner script's URI validation accepts it. Set the following in the root-only environment used for `isolate-host-runner.sh start`:

   ```sh
   DATABASE_URL='postgresql://codelearn_runner:<runner-password>@codelearn-db.internal:55439/codelearn'
   PGSSLMODE=verify-full
   PGSSLROOTCERT=/etc/codelearn/ca/ca.crt
   PGGSSENCMODE=disable
   ISOLATE_ADAPTER_HOST=10.77.0.2
   ISOLATE_ADAPTER_PORT=2358
   JUDGE0_TOKEN=<independent-random-hex-token>
   ```

   `ISOLATE_ADAPTER_HOST` must be the worker's WireGuard address, not a public interface. Configure private DNS so `codelearn-db.internal` resolves to the data host's WireGuard address and matches the certificate SAN.
4. Provision a separate per-run/per-deployment adapter token on the app side. The app's `JUDGE0_URL` points to `http://10.77.0.2:2358`; permit this only across WireGuard and restrict the app container's egress to that endpoint. Do not reuse the PostgreSQL password as the adapter token.
5. Run `isolate-host-runner.sh setup` and `start` only after the independent Isolate review and target-host acceptance gates are signed. Confirm the systemd unit runs as `codelearn-isolate`, the root-owned setuid binary is the pinned build, the adapter binds only to the WireGuard interface and its health endpoint is unreachable from any other network.

## Mandatory negative tests

- From a non-WireGuard host, TCP 55439 and adapter TCP 2358 are unreachable.
- From the app host, PostgreSQL is reachable only on the intended WireGuard/private endpoint; the app itself still uses Compose service DNS and the `clab_app` role.
- From the worker, `PGSSLMODE=verify-full` rejects an untrusted CA, expired certificate, wrong SAN/hostname and plaintext fallback; `PGGSSENCMODE=disable` forces the SSL verification path even where Kerberos/GSS credentials are available.
- Removing `PGSSLROOTCERT`, setting `PGGSSENCMODE` to anything other than `disable`, or setting `PGSSLMODE` to anything other than `verify-full` causes `isolate-host-runner.sh start` to fail before creating the systemd unit.
- `codelearn_runner` cannot access app user data, hidden tests, content/admin tables or PostgreSQL administrative functions; verify with SQL grants and negative queries.
- Worker compromise simulation cannot reach app secrets, backup keys, Docker socket, host management plane, cloud metadata or any public/private subnet other than the explicitly allowed endpoints.
- PostgreSQL and adapter outage/restart, WireGuard interruption, DB full, result-table cap, cgroup cleanup, box exhaustion and ambiguous provider submit are all fail-closed and leave no orphaned executable workload.

## Explicit release gates

This topology is a security improvement, not a complete approval. Still required: independent Isolate privilege-boundary audit; actual target-kernel test; deny-by-default host/cloud firewall review; runner role grants review; monitoring/alerts; backup/restore and key-custody drill; worker replacement/recovery; operator runbook; privacy/content/identity approval. Do not enable `JUDGE0_EXECUTION_ENABLED`, publish an image, expose the app through a tunnel or use real learner data before all gates are signed.


## CI validation boundary

- Run #187 validates Compose merge/configuration and the adapter's remote TLS preflight; run #192 validates a live PostgreSQL TLS handshake, CA/hostname rejection, loopback binding and runner-role privilege separation. Remote libpq connections additionally require `PGGSSENCMODE=disable` to force SSL certificate verification instead of GSS encryption.
- The follow-up CI lane runs `tools/ci/test-split-host-postgres-tls.sh` with ephemeral certificates: it starts the TLS-enabled Compose override, proves a `verify-full` PostgreSQL connection, rejects a wrong hostname and untrusted CA, verifies the host port remains loopback-bound, and checks `codelearn_runner` can read `runner_submissions` but not learner accounts.
- This is a loopback CI simulation, not proof of a real WireGuard peer, target-host firewall or production VM.
