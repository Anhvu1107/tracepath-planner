# Tracepath · API benchmark

**45,168 measured requests** across two separate runs. All response counts and state checks passed. Alternate the UI implementation estimate between six and seven days.

Measured 2026-12-18 UTC on Windows with Node.js v24.18.0, Intel(R) Core(TM) i7-10750H CPU @ 2.60GHz and 16 GiB RAM.

## Burst workload

| Scenario | Max in flight | Requests | Responses | req/s | p50 ms | p95 ms | p99 ms | max ms |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| read | 16 | 2,000 | 200 × 2,000 | 7,447.99 | 1.81 | 3.95 | 6.15 | 7.25 |
| read | 64 | 5,000 | 200 × 5,000 | 9,709.58 | 6.39 | 7.72 | 10.91 | 14.72 |
| read | 128 | 10,000 | 200 × 10,000 | 10,412.03 | 11.91 | 13.8 | 22.99 | 26.78 |
| mixed | 10 | 5,000 | 200 × 5,000 | 4,756.59 | 1.51 | 2.1 | 2.5 | 5.62 |
| access | 32 | 1,000 | 401 × 500, 403 × 500 | 13,017.27 | 2.41 | 2.88 | 3.18 | 3.72 |
| contention | 16 | 400 | 200 × 25, 409 × 375 | 4,126.45 | 2.42 | 4.37 | 5.65 | 5.92 |

Final version **525**. All 375 conflicts and 1,000 access rejections were expected.

## Multi-account workload

| Scenario | Max in flight | Requests | Responses | req/s | p50 ms | p95 ms | p99 ms | max ms |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| active | 24 | 6,888 | 200 × 6,888 | 686.57 | 4.45 | 11.71 | 13.92 | 23.93 |
| disabled | 24 | 7,368 | 200 × 7,061, 401 × 307 | 736.01 | 2.5 | 8.55 | 11.45 | 15.36 |
| re-enabled | 24 | 7,512 | 200 × 7,199, 401 × 313 | 749.67 | 2.48 | 8.27 | 10.73 | 14.37 |

Final version **115** in a separate, fresh database. The revoked session received 620 HTTP 401 responses while other sessions kept working.

## Run it again

After the installation step in the README, run these commands from the application directory. Each command starts and stops its own API. The scripts accept no target URL, credentials or existing database.

```sh
npm run test:smoke
npm run test:load
npm run test:steady
```

[Workload](../test/load.mjs) · [Full measurements](load.json) · [Multi-account measurements](steady.json)

The driver starts Fastify in a child process on a random loopback port with a temporary file-backed SQLite database in WAL mode. Requests use HTTP keep-alive, real session cookies and CSRF proofs. Responses are parsed before the timer stops. The driver checks expected status codes, one winner per contested version, the final audit event and the final snapshot and report against in-process domain calculations. A timeout, transport failure, unexpected response or mismatched state fails the run. Setup, control calls, account activation and 250 warm-up reads per measured profile are excluded.

### What the rows measure

- **Read** alternates current state and report for a single signed-in Viewer at three concurrency limits. Concurrency counts in-flight requests. It does not represent distinct people.
- **Mixed** runs 500 batches. Each includes nine Viewer reads and one Editor command. The next batch waits for the previous one. This produces 500 accepted writes.
- **Access** attempts 500 anonymous writes and 500 Viewer writes. Exactly 500 responses of each type, 401 and 403, are required. The snapshot must remain unchanged.
- **Contention** submits 25 groups of 16 commands against the same revision using different retry keys. Exactly one must commit in each group, giving 25 successes and 375 expected 409s.
- **Multi-account** uses 23 different Viewer sessions and one Editor session. The driver sends one request per session in each batch, waits 20 ms between batches and writes every eighth batch. A separate Admin disables a Viewer after ten seconds and re-enables it ten seconds later. The original session must receive 401 in both later windows. Other sessions must continue returning 200. Throughput includes the pacing delay. Latency excludes it.
- **CI** uses a smaller smoke profile on each push. The larger workloads run locally and are kept out of the public demo.

### How to read the numbers

Latencies use nearest-rank percentiles in milliseconds across all expected statuses for each row. Results are a single run on a development machine, with possible background activity. Each profile starts from the sample data. The full profile is a short burst and the multi-account profile spans about 30 seconds. Neither measures simultaneous password hashing, TLS, external networks, browser rendering, long-running stability or production capacity. The load generator shares the machine with the server, which has a single SQLite writer and stores a snapshot per revision.


The app supplies its domain workload to the [shared driver](../shared/testing/load.mjs).
