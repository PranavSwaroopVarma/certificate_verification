import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

def generate_excel_report(summary_data, raw_results):
    """
    Generate professional Load-Test-Report.xlsx with 6 dedicated sheets:
    - SUMMARY
    - REQUEST METRICS
    - RESPONSE TIMES
    - STATUS CODES
    - ERRORS
    - ENDPOINT ANALYSIS
    """
    report_path = os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "reports",
        "Load-Test-Report.xlsx"
    )

    wb = openpyxl.Workbook()

    # Style Tokens
    title_font = Font(name="Calibri", size=16, bold=True, color="1F4E79")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="1F4E79", end_color="1F4E79", fill_type="solid")
    sub_header_fill = PatternFill(start_color="2F5597", end_color="2F5597", fill_type="solid")
    accent_fill = PatternFill(start_color="D9E1F2", end_color="D9E1F2", fill_type="solid")
    pass_fill = PatternFill(start_color="E2EFDA", end_color="E2EFDA", fill_type="solid")
    fail_fill = PatternFill(start_color="FCE4D6", end_color="FCE4D6", fill_type="solid")
    pass_font = Font(name="Calibri", size=11, bold=True, color="375623")
    fail_font = Font(name="Calibri", size=11, bold=True, color="C65911")
    bold_font = Font(name="Calibri", size=11, bold=True)
    regular_font = Font(name="Calibri", size=11)

    thin_border = Border(
        left=Side(style='thin', color='D9D9D9'),
        right=Side(style='thin', color='D9D9D9'),
        top=Side(style='thin', color='D9D9D9'),
        bottom=Side(style='thin', color='D9D9D9')
    )

    # =========================================================================
    # SHEET 1: SUMMARY
    # =========================================================================
    ws_summary = wb.active
    ws_summary.title = "SUMMARY"
    ws_summary.views.sheetView[0].showGridLines = True

    ws_summary["A1"] = "BASELINE LOAD TEST EXECUTIVE SUMMARY"
    ws_summary["A1"].font = title_font

    ws_summary["A3"] = "KPI Metric"
    ws_summary["B3"] = "Value"
    ws_summary["A3"].font = header_font
    ws_summary["B3"].font = header_font
    ws_summary["A3"].fill = header_fill
    ws_summary["B3"].fill = header_fill

    kpi_data = [
        ("Test Execution Status", summary_data.get("status", "N/A")),
        ("Target Virtual Users (VUs)", summary_data.get("virtual_users", 100)),
        ("Target Duration (sec)", summary_data.get("target_duration_sec", 60)),
        ("Actual Test Duration (sec)", summary_data.get("actual_duration_sec", 60)),
        ("Total Requests Executed", summary_data.get("total_requests", 0)),
        ("Requests Per Second (RPS)", summary_data.get("rps", 0.0)),
        ("Successful Requests", summary_data.get("successful_requests", 0)),
        ("Failed Requests", summary_data.get("failed_requests", 0)),
        ("Error Rate (%)", summary_data.get("error_rate_pct", 0.0)),
        ("Average Response Time (ms)", summary_data.get("avg_response_ms", 0.0)),
        ("P50 Median Response (ms)", summary_data.get("p50_ms", 0.0)),
        ("P90 Response Time (ms)", summary_data.get("p90_ms", 0.0)),
        ("P95 Response Time (ms)", summary_data.get("p95_ms", 0.0)),
        ("P99 Response Time (ms)", summary_data.get("p99_ms", 0.0)),
        ("Fastest Endpoint", summary_data.get("fastest_endpoint", "N/A")),
        ("Slowest Endpoint", summary_data.get("slowest_endpoint", "N/A")),
        ("Highest RPS Endpoint", summary_data.get("highest_rps_endpoint", "N/A")),
        ("Highest Error Endpoint", summary_data.get("highest_error_endpoint", "N/A")),
    ]

    for row_idx, (k, v) in enumerate(kpi_data, start=4):
        ws_summary.cell(row=row_idx, column=1, value=k).font = bold_font
        c_val = ws_summary.cell(row=row_idx, column=2, value=v)
        c_val.font = regular_font
        if k == "Test Execution Status":
            c_val.fill = pass_fill if v == "PASS" else fail_fill
            c_val.font = pass_font if v == "PASS" else fail_font
        elif isinstance(v, float):
            c_val.number_format = '0.00'
        elif isinstance(v, int):
            c_val.number_format = '#,##0'
        ws_summary.cell(row=row_idx, column=1).border = thin_border
        ws_summary.cell(row=row_idx, column=2).border = thin_border

    # =========================================================================
    # SHEET 2: REQUEST METRICS
    # =========================================================================
    ws_req = wb.create_sheet(title="REQUEST METRICS")
    ws_req.views.sheetView[0].showGridLines = True
    ws_req["A1"] = "REQUEST THROUGHPUT & VOLUME ANALYSIS"
    ws_req["A1"].font = title_font

    headers_req = ["Metric Parameter", "Count / Value", "Percentage / Rate"]
    for col_idx, h in enumerate(headers_req, start=1):
        c = ws_req.cell(row=3, column=col_idx, value=h)
        c.font = header_font
        c.fill = header_fill

    req_rows = [
        ("Total Requests Sent", summary_data.get("total_requests", 0), "100.0%"),
        ("Successful Requests (2xx / expected)", summary_data.get("successful_requests", 0), f"{100.0 - summary_data.get('error_rate_pct', 0.0):.2f}%"),
        ("Failed Requests (Errors / 5xx)", summary_data.get("failed_requests", 0), f"{summary_data.get('error_rate_pct', 0.0):.2f}%"),
        ("Overall Throughput (RPS)", summary_data.get("rps", 0.0), "Requests / sec")
    ]

    for row_idx, r in enumerate(req_rows, start=4):
        for col_idx, val in enumerate(r, start=1):
            c = ws_req.cell(row=row_idx, column=col_idx, value=val)
            c.font = regular_font
            c.border = thin_border
            if col_idx == 2 and isinstance(val, (int, float)):
                c.number_format = '#,##0.00' if isinstance(val, float) else '#,##0'

    # =========================================================================
    # SHEET 3: RESPONSE TIMES
    # =========================================================================
    ws_resp = wb.create_sheet(title="RESPONSE TIMES")
    ws_resp.views.sheetView[0].showGridLines = True
    ws_resp["A1"] = "LATENCY & RESPONSE TIME PERCENTILES (MS)"
    ws_resp["A1"].font = title_font

    headers_resp = ["Latency Metric", "Duration (ms)", "Description"]
    for col_idx, h in enumerate(headers_resp, start=1):
        c = ws_resp.cell(row=3, column=col_idx, value=h)
        c.font = header_font
        c.fill = header_fill

    resp_rows = [
        ("Minimum Response Time", summary_data.get("min_response_ms", 0.0), "Fastest single request turnaround time"),
        ("Average / Mean Response", summary_data.get("avg_response_ms", 0.0), "Arithmetic mean response duration"),
        ("P50 Median Response Time", summary_data.get("p50_ms", 0.0), "50% of requests responded faster than this"),
        ("P90 Percentile Response", summary_data.get("p90_ms", 0.0), "90% of requests responded faster than this"),
        ("P95 Percentile Response", summary_data.get("p95_ms", 0.0), "95% of requests responded faster than this"),
        ("P99 Percentile Response", summary_data.get("p99_ms", 0.0), "99% of requests responded faster than this"),
        ("Maximum Response Time", summary_data.get("max_response_ms", 0.0), "Slowest single request turnaround time")
    ]

    for row_idx, r in enumerate(resp_rows, start=4):
        for col_idx, val in enumerate(r, start=1):
            c = ws_resp.cell(row=row_idx, column=col_idx, value=val)
            c.font = regular_font
            c.border = thin_border
            if col_idx == 2 and isinstance(val, (int, float)):
                c.number_format = '#,##0.00'

    # =========================================================================
    # SHEET 4: STATUS CODES
    # =========================================================================
    ws_sc = wb.create_sheet(title="STATUS CODES")
    ws_sc.views.sheetView[0].showGridLines = True
    ws_sc["A1"] = "HTTP STATUS CODE DISTRIBUTION"
    ws_sc["A1"].font = title_font

    headers_sc = ["HTTP Status Code", "Request Count", "Share (%)", "Classification"]
    for col_idx, h in enumerate(headers_sc, start=1):
        c = ws_sc.cell(row=3, column=col_idx, value=h)
        c.font = header_font
        c.fill = header_fill

    st_codes = summary_data.get("status_code_distribution", {})
    tot_reqs = summary_data.get("total_requests", 1)

    row_idx = 4
    for code, count in sorted(st_codes.items()):
        share_pct = round((count / tot_reqs) * 100.0, 2)
        classification = "Success" if code.startswith("2") or code in ("400", "404") else "Client/Server Error"
        for col_idx, val in enumerate([f"HTTP {code}", count, f"{share_pct}%", classification], start=1):
            c = ws_sc.cell(row=row_idx, column=col_idx, value=val)
            c.font = regular_font
            c.border = thin_border
            if col_idx == 2:
                c.number_format = '#,##0'
        row_idx += 1

    # =========================================================================
    # SHEET 5: ERRORS
    # =========================================================================
    ws_err = wb.create_sheet(title="ERRORS")
    ws_err.views.sheetView[0].showGridLines = True
    ws_err["A1"] = "LOAD TEST FAILED REQUESTS & EXCEPTIONS"
    ws_err["A1"].font = title_font

    headers_err = ["User ID", "Endpoint", "Method", "HTTP Code", "Duration (ms)", "Error Details"]
    for col_idx, h in enumerate(headers_err, start=1):
        c = ws_err.cell(row=3, column=col_idx, value=h)
        c.font = header_font
        c.fill = header_fill

    failed_records = [r for r in raw_results if not r["success"]]
    if not failed_records:
        c = ws_err.cell(row=4, column=1, value="No request failures or exceptions occurred during execution.")
        c.font = pass_font
    else:
        for row_idx, r in enumerate(failed_records, start=4):
            vals = [r["user_id"], r["endpoint"], r["method"], r["status_code"], r["duration_ms"], r["error"]]
            for col_idx, val in enumerate(vals, start=1):
                c = ws_err.cell(row=row_idx, column=col_idx, value=val)
                c.font = regular_font
                c.border = thin_border
                if col_idx == 5:
                    c.number_format = '#,##0.00'

    # =========================================================================
    # SHEET 6: ENDPOINT ANALYSIS
    # =========================================================================
    ws_ep = wb.create_sheet(title="ENDPOINT ANALYSIS")
    ws_ep.views.sheetView[0].showGridLines = True
    ws_ep["A1"] = "PER-ENDPOINT DETAILED PERFORMANCE MATRIX"
    ws_ep["A1"].font = title_font

    headers_ep = [
        "Endpoint", "Requests", "Success", "Failures", "RPS",
        "Average (ms)", "Min (ms)", "Max (ms)", "P50 (ms)", "P90 (ms)", "P95 (ms)", "P99 (ms)", "Error %"
    ]

    for col_idx, h in enumerate(headers_ep, start=1):
        c = ws_ep.cell(row=3, column=col_idx, value=h)
        c.font = header_font
        c.fill = header_fill

    ep_analysis_list = summary_data.get("endpoint_analysis", [])
    for row_idx, item in enumerate(ep_analysis_list, start=4):
        vals = [
            item["endpoint"],
            item["requests"],
            item["success"],
            item["failures"],
            item["rps"],
            item["avg_ms"],
            item["min_ms"],
            item["max_ms"],
            item["p50_ms"],
            item["p90_ms"],
            item["p95_ms"],
            item["p99_ms"],
            item["error_pct"]
        ]
        for col_idx, val in enumerate(vals, start=1):
            c = ws_ep.cell(row=row_idx, column=col_idx, value=val)
            c.font = regular_font
            c.border = thin_border
            if col_idx in (2, 3, 4):
                c.number_format = '#,##0'
            elif col_idx in (5, 6, 7, 8, 9, 10, 11, 12, 13):
                c.number_format = '#,##0.00'

    # Auto-fit Column Widths across all sheets
    for ws in wb.worksheets:
        for col in ws.columns:
            max_len = 0
            col_letter = get_column_letter(col[0].column)
            for cell in col:
                val_str = str(cell.value or '')
                if cell.row == 1:
                    continue  # Ignore long title row for column width calc
                max_len = max(max_len, len(val_str))
            ws.column_dimensions[col_letter].width = max(max_len + 4, 14)

    wb.save(report_path)
    print(f"\n[REPORT GENERATED] Excel analysis report successfully written to:")
    print(f"{report_path}\n")
