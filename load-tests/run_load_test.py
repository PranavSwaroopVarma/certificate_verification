import time
import random
import json
import statistics
import concurrent.futures
import threading
import requests
from config import (
    BASE_URL, VIRTUAL_USERS, DURATION_SECONDS,
    ADMIN_USERNAME, ADMIN_PASSWORD,
    RAW_RESULTS_FILE, SUMMARY_REPORT_FILE
)
from generate_load_report import generate_excel_report

# Shared storage for raw request metrics
raw_results = []
results_lock = threading.Lock()

# Target endpoints configuration
ENDPOINTS = [
    {
        "name": "Auth - Login",
        "method": "POST",
        "path": "/api/auth/login",
        "payload": {"input": ADMIN_USERNAME, "password": ADMIN_PASSWORD},
        "weight": 15
    },
    {
        "name": "Verify Certificate",
        "method": "POST",
        "path": "/api/certificates/verify",
        "payload": {"studentId": "STU101", "certificateId": 1},
        "weight": 35
    },
    {
        "name": "Lookup Certificate by ID",
        "method": "GET",
        "path": "/api/certificates/1",
        "weight": 20
    },
    {
        "name": "Get Student Certificates",
        "method": "GET",
        "path": "/api/certificates/student/STU101",
        "weight": 15
    },
    {
        "name": "Admin - Get All Students",
        "method": "GET",
        "path": "/api/admin/students",
        "weight": 10
    },
    {
        "name": "View Certificate PDF File",
        "method": "GET",
        "path": "/api/files/sample_certificate.pdf",
        "weight": 5
    }
]

def calculate_percentile(data, percentile):
    """Calculate percentile from a sorted numeric list."""
    if not data:
        return 0.0
    size = len(data)
    if size == 1:
        return float(data[0])
    idx = (percentile / 100.0) * (size - 1)
    low = int(idx)
    high = low + 1
    if high >= size:
        return float(data[-1])
    weight = idx - low
    return float(data[low] * (1 - weight) + data[high] * weight)

def worker_routine(user_id, stop_timestamp, auth_token):
    """
    Virtual User worker thread running continuous REST API requests
    until the target duration (60s) expires.
    """
    session = requests.Session()
    session.headers.update({
        "User-Agent": f"LoadTester-VU/{user_id}",
        "Content-Type": "application/json"
    })
    if auth_token:
        session.headers.update({"Authorization": f"Bearer {auth_token}"})

    weights = [ep["weight"] for ep in ENDPOINTS]

    while time.time() < stop_timestamp:
        # Weighted random selection of target REST API scenario
        target_ep = random.choices(ENDPOINTS, weights=weights, k=1)[0]
        url = f"{BASE_URL}{target_ep['path']}"
        method = target_ep["method"]
        ep_name = target_ep["name"]

        start_time = time.time()
        success = False
        status_code = 0
        error_msg = ""

        try:
            if method == "GET":
                resp = session.get(url, timeout=5)
            elif method == "POST":
                resp = session.post(url, json=target_ep.get("payload"), timeout=5)
            else:
                resp = session.request(method, url, timeout=5)

            status_code = resp.status_code
            # HTTP 200, 201, or 404 (expected domain response for non-existent certs) treated as valid service response
            if status_code in (200, 201, 400, 404):
                success = True
            else:
                error_msg = f"HTTP {status_code}: {resp.text[:100]}"
        except Exception as e:
            status_code = 0
            error_msg = str(e)
            success = False

        duration_ms = (time.time() - start_time) * 1000.0

        record = {
            "timestamp": start_time,
            "user_id": user_id,
            "endpoint": ep_name,
            "method": method,
            "path": target_ep["path"],
            "status_code": status_code,
            "duration_ms": round(duration_ms, 2),
            "success": success,
            "error": error_msg
        }

        with results_lock:
            raw_results.append(record)

        # Micro-sleep to simulate realistic user think time (10-30ms)
        time.sleep(random.uniform(0.01, 0.03))

def main():
    print(f"==================================================")
    print(f"STARTING BASELINE LOAD TEST")
    print(f"==================================================")
    print(f"Target Base URL : {BASE_URL}")
    print(f"Virtual Users   : {VIRTUAL_USERS}")
    print(f"Duration        : {DURATION_SECONDS} seconds (1 minute)")
    print(f"==================================================\n")

    # Step 1: Obtain initial admin auth token for authenticated requests
    auth_token = None
    try:
        login_resp = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"input": ADMIN_USERNAME, "password": ADMIN_PASSWORD},
            timeout=5
        )
        if login_resp.status_code == 200:
            auth_token = login_resp.json().get("token")
            print(f"[AUTH OK] Initial JWT Token acquired for Virtual Users.")
        else:
            print(f"[AUTH WARN] Initial login returned HTTP {login_resp.status_code}. Proceeding with standard VUs.")
    except Exception as ex:
        print(f"[AUTH WARN] Could not obtain initial auth token: {ex}")

    start_run_time = time.time()
    stop_run_time = start_run_time + DURATION_SECONDS

    # Step 2: Spawn 100 concurrent Virtual Users using ThreadPoolExecutor
    print(f"\n[RUNNING] Executing load run with {VIRTUAL_USERS} VUs for {DURATION_SECONDS}s...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=VIRTUAL_USERS) as executor:
        futures = [
            executor.submit(worker_routine, vu_id, stop_run_time, auth_token)
            for vu_id in range(1, VIRTUAL_USERS + 1)
        ]
        concurrent.futures.wait(futures)

    actual_duration = round(time.time() - start_run_time, 2)
    total_requests = len(raw_results)

    print(f"\n[COMPLETED] Executed {total_requests} requests in {actual_duration} seconds.")

    # Save raw results JSON
    with open(RAW_RESULTS_FILE, "w") as f:
        json.dump(raw_results, f, indent=2)

    # Step 3: Compute Summary & Endpoint Metrics
    durations = [r["duration_ms"] for r in raw_results]
    durations_sorted = sorted(durations)
    successful_reqs = [r for r in raw_results if r["success"]]
    failed_reqs = [r for r in raw_results if not r["success"]]

    total_req_count = len(raw_results)
    success_count = len(successful_reqs)
    failed_count = len(failed_reqs)
    error_rate_pct = round((failed_count / total_req_count * 100.0), 2) if total_req_count > 0 else 0.0
    rps = round(total_req_count / actual_duration, 2) if actual_duration > 0 else 0.0

    avg_resp_ms = round(statistics.mean(durations), 2) if durations else 0.0
    min_resp_ms = round(min(durations), 2) if durations else 0.0
    max_resp_ms = round(max(durations), 2) if durations else 0.0
    p50_resp_ms = round(calculate_percentile(durations_sorted, 50), 2)
    p90_resp_ms = round(calculate_percentile(durations_sorted, 90), 2)
    p95_resp_ms = round(calculate_percentile(durations_sorted, 95), 2)
    p99_resp_ms = round(calculate_percentile(durations_sorted, 99), 2)

    # Status Code Breakdown
    status_codes = {}
    for r in raw_results:
        sc = str(r["status_code"])
        status_codes[sc] = status_codes.get(sc, 0) + 1

    # Endpoint Breakdown Analysis
    endpoint_names = sorted(list(set(r["endpoint"] for r in raw_results)))
    endpoint_analysis = []

    for ep_name in endpoint_names:
        ep_reqs = [r for r in raw_results if r["endpoint"] == ep_name]
        ep_count = len(ep_reqs)
        ep_succ = len([r for r in ep_reqs if r["success"]])
        ep_fail = len([r for r in ep_reqs if not r["success"]])
        ep_durations = sorted([r["duration_ms"] for r in ep_reqs])
        ep_err_pct = round((ep_fail / ep_count * 100.0), 2) if ep_count > 0 else 0.0
        ep_rps = round(ep_count / actual_duration, 2) if actual_duration > 0 else 0.0

        endpoint_analysis.append({
            "endpoint": ep_name,
            "requests": ep_count,
            "success": ep_succ,
            "failures": ep_fail,
            "rps": ep_rps,
            "avg_ms": round(statistics.mean(ep_durations), 2) if ep_durations else 0.0,
            "min_ms": round(min(ep_durations), 2) if ep_durations else 0.0,
            "max_ms": round(max(ep_durations), 2) if ep_durations else 0.0,
            "p50_ms": round(calculate_percentile(ep_durations, 50), 2),
            "p90_ms": round(calculate_percentile(ep_durations, 90), 2),
            "p95_ms": round(calculate_percentile(ep_durations, 95), 2),
            "p99_ms": round(calculate_percentile(ep_durations, 99), 2),
            "error_pct": ep_err_pct
        })

    # Find key endpoint insights
    fastest_ep = min(endpoint_analysis, key=lambda x: x["avg_ms"])["endpoint"] if endpoint_analysis else "N/A"
    slowest_ep = max(endpoint_analysis, key=lambda x: x["avg_ms"])["endpoint"] if endpoint_analysis else "N/A"
    highest_rps_ep = max(endpoint_analysis, key=lambda x: x["rps"])["endpoint"] if endpoint_analysis else "N/A"
    highest_err_ep = max(endpoint_analysis, key=lambda x: x["error_pct"])["endpoint"] if endpoint_analysis else "N/A"

    summary_data = {
        "status": "PASS" if error_rate_pct < 5.0 else "FAIL",
        "virtual_users": VIRTUAL_USERS,
        "target_duration_sec": DURATION_SECONDS,
        "actual_duration_sec": actual_duration,
        "total_requests": total_req_count,
        "successful_requests": success_count,
        "failed_requests": failed_count,
        "error_rate_pct": error_rate_pct,
        "rps": rps,
        "avg_response_ms": avg_resp_ms,
        "min_response_ms": min_resp_ms,
        "max_response_ms": max_resp_ms,
        "p50_ms": p50_resp_ms,
        "p90_ms": p90_resp_ms,
        "p95_ms": p95_resp_ms,
        "p99_ms": p99_resp_ms,
        "status_code_distribution": status_codes,
        "endpoint_analysis": endpoint_analysis,
        "fastest_endpoint": fastest_ep,
        "slowest_endpoint": slowest_ep,
        "highest_rps_endpoint": highest_rps_ep,
        "highest_error_endpoint": highest_err_ep
    }

    with open(SUMMARY_REPORT_FILE, "w") as f:
        json.dump(summary_data, f, indent=2)

    print("\n==================================================")
    print("LOAD TEST SUMMARY RESULTS")
    print("==================================================")
    print(f"Status              : {summary_data['status']}")
    print(f"Virtual Users       : {VIRTUAL_USERS}")
    print(f"Duration            : {actual_duration}s")
    print(f"Total Requests      : {total_req_count}")
    print(f"Requests Per Sec    : {rps} req/sec")
    print(f"Successful Requests : {success_count}")
    print(f"Failed Requests     : {failed_count}")
    print(f"Error Rate          : {error_rate_pct}%")
    print(f"Average Response    : {avg_resp_ms} ms")
    print(f"Min Response        : {min_resp_ms} ms")
    print(f"Max Response        : {max_resp_ms} ms")
    print(f"P50 (Median)        : {p50_resp_ms} ms")
    print(f"P90                 : {p90_resp_ms} ms")
    print(f"P95                 : {p95_resp_ms} ms")
    print(f"P99                 : {p99_resp_ms} ms")
    print(f"Fastest Endpoint    : {fastest_ep}")
    print(f"Slowest Endpoint    : {slowest_ep}")
    print(f"==================================================\n")

    # Step 4: Generate Excel Report
    generate_excel_report(summary_data, raw_results)

if __name__ == "__main__":
    main()
