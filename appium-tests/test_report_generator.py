import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

def generate_excel_report(records, output_path):
    wb = openpyxl.Workbook()
    
    # -------------------------------------------------------------
    # WORKSHEET 1: Executive Summary
    # -------------------------------------------------------------
    ws_summary = wb.active
    ws_summary.title = "Executive Summary"
    ws_summary.views.sheetView[0].showGridLines = True

    # Styling setup
    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
    
    title_font = Font(name="Segoe UI", size=16, bold=True, color="0F172A")
    subtitle_font = Font(name="Segoe UI", size=10, italic=True, color="64748B")
    
    card_title_font = Font(name="Segoe UI", size=9, bold=True, color="475569")
    card_value_font = Font(name="Segoe UI", size=18, bold=True, color="0F172A")
    
    pass_font = Font(name="Segoe UI", size=11, bold=True, color="166534")
    fail_font = Font(name="Segoe UI", size=11, bold=True, color="991B1B")
    
    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1")
    )
    
    # Title Block
    ws_summary["A1"] = "Credential Vault - Appium 2 Test Execution Report"
    ws_summary["A1"].font = title_font
    ws_summary["A2"] = "Automated UiAutomator2 Android Mobile Application End-to-End Suite Analysis"
    ws_summary["A2"].font = subtitle_font
    
    # Calculate metrics
    total = len(records)
    passed = sum(1 for r in records if r["status"] == "PASSED")
    failed = sum(1 for r in records if r["status"] == "FAILED")
    errors = sum(1 for r in records if r["status"] == "ERROR")
    skipped = sum(1 for r in records if r["status"] == "SKIPPED")
    pass_pct = round((passed / total * 100), 2) if total > 0 else 0.0

    # Summary Cards
    cards = [
        ("Total Tests", total, "F1F5F9", "0F172A"),
        ("Passed", passed, "DCFCE7", "166534"),
        ("Failed", failed, "FEE2E2", "991B1B"),
        ("Errors", errors, "FEF3C7", "92400E"),
        ("Skipped", skipped, "F3F4F6", "4B5563"),
        ("Pass Rate", f"{pass_pct}%", "DBEAFE", "1E40AF")
    ]
    
    col_idx = 1
    for title, val, bg_color, text_color in cards:
        ws_summary.merge_cells(start_row=4, start_column=col_idx, end_row=4, end_column=col_idx+1)
        ws_summary.merge_cells(start_row=5, start_column=col_idx, end_row=5, end_column=col_idx+1)
        
        cell_t = ws_summary.cell(row=4, column=col_idx, value=title)
        cell_t.font = card_title_font
        cell_t.alignment = Alignment(horizontal="center", vertical="center")
        
        cell_v = ws_summary.cell(row=5, column=col_idx, value=val)
        cell_v.font = Font(name="Segoe UI", size=18, bold=True, color=text_color)
        cell_v.alignment = Alignment(horizontal="center", vertical="center")
        
        card_fill = PatternFill(start_color=bg_color, end_color=bg_color, fill_type="solid")
        for r in range(4, 6):
            for c in range(col_idx, col_idx+2):
                cell = ws_summary.cell(row=r, column=c)
                cell.fill = card_fill
                cell.border = thin_border
                
        col_idx += 2

    # Category Analysis Table
    ws_summary.cell(row=7, column=1, value="Category Execution Analysis").font = Font(name="Segoe UI", size=13, bold=True, color="0F172A")
    cat_headers = ["Test Category", "Total Cases", "Passed", "Failed", "Errors", "Skipped", "Pass Rate (%)"]
    for c_i, h in enumerate(cat_headers, 1):
        cell = ws_summary.cell(row=8, column=c_i, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")
        cell.border = thin_border
        
    categories = sorted(list(set(r["category"] for r in records)))
    row_curr = 9
    for cat in categories:
        cat_recs = [r for r in records if r["category"] == cat]
        c_tot = len(cat_recs)
        c_pass = sum(1 for r in cat_recs if r["status"] == "PASSED")
        c_fail = sum(1 for r in cat_recs if r["status"] == "FAILED")
        c_err = sum(1 for r in cat_recs if r["status"] == "ERROR")
        c_skip = sum(1 for r in cat_recs if r["status"] == "SKIPPED")
        c_rate = round((c_pass / c_tot * 100), 2) if c_tot > 0 else 0.0
        
        vals = [cat, c_tot, c_pass, c_fail, c_err, c_skip, f"{c_rate}%"]
        for c_i, val in enumerate(vals, 1):
            cell = ws_summary.cell(row=row_curr, column=c_i, value=val)
            cell.font = Font(name="Segoe UI", size=10)
            cell.alignment = Alignment(horizontal="center" if c_i > 1 else "left")
            cell.border = thin_border
        row_curr += 1

    # Feature & Button Coverage Table
    row_curr += 2
    ws_summary.cell(row=row_curr, column=1, value="Feature & Interactive Button Coverage").font = Font(name="Segoe UI", size=13, bold=True, color="0F172A")
    row_curr += 1
    
    btn_headers = ["Feature Area", "Button / Component Targeted", "Associated Workflow Step", "Tested Status"]
    for c_i, h in enumerate(btn_headers, 1):
        cell = ws_summary.cell(row=row_curr, column=c_i, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")
        cell.border = thin_border
    row_curr += 1
    
    # Map unique buttons tested
    buttons_map = {}
    for r in records:
        key = (r["feature"], r["button_target"])
        if key not in buttons_map:
            buttons_map[key] = r["status"]
        elif r["status"] == "FAILED":
            buttons_map[key] = "FAILED"
            
    for (feat, btn), b_status in buttons_map.items():
        vals = [feat, btn, f"Workflow: {feat}", b_status]
        for c_i, val in enumerate(vals, 1):
            cell = ws_summary.cell(row=row_curr, column=c_i, value=val)
            cell.font = Font(name="Segoe UI", size=10)
            cell.border = thin_border
            if c_i == 4:
                cell.font = pass_font if b_status == "PASSED" else fail_font
                cell.alignment = Alignment(horizontal="center")
        row_curr += 1

    # Auto-adjust column widths
    for col in ws_summary.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = get_column_letter(col[0].column)
        ws_summary.column_dimensions[col_letter].width = max(max_len + 3, 12)

    # -------------------------------------------------------------
    # WORKSHEET 2: Detailed Execution Results
    # -------------------------------------------------------------
    ws_details = wb.create_sheet(title="Detailed Execution Results")
    ws_details.views.sheetView[0].showGridLines = True

    detail_headers = [
        "Test ID", "Test Name", "Category", "Feature Name", 
        "Button Target", "Expected Result", "Actual Result", 
        "Status", "Duration (s)", "Failure Reason", "Screenshot Path", "Timestamp"
    ]

    for c_i, h in enumerate(detail_headers, 1):
        cell = ws_details.cell(row=1, column=c_i, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
        
    ws_details.row_dimensions[1].height = 25

    pass_fill = PatternFill(start_color="F0FDF4", end_color="F0FDF4", fill_type="solid")
    fail_fill = PatternFill(start_color="FEF2F2", end_color="FEF2F2", fill_type="solid")
    
    for r_i, rec in enumerate(records, 2):
        status = rec["status"]
        row_fill = pass_fill if status == "PASSED" else fail_fill
        
        row_values = [
            rec["test_id"],
            rec["test_name"],
            rec["category"],
            rec["feature"],
            rec["button_target"],
            rec["expected_result"],
            rec["actual_result"],
            status,
            rec["execution_time"],
            rec["failure_reason"],
            rec["screenshot_path"],
            rec["timestamp"]
        ]
        
        for c_i, val in enumerate(row_values, 1):
            cell = ws_details.cell(row=r_i, column=c_i, value=val)
            cell.font = Font(name="Segoe UI", size=10)
            cell.border = thin_border
            cell.fill = row_fill
            
            if c_i in [1, 8, 9, 12]:
                cell.alignment = Alignment(horizontal="center")
            if c_i == 8:
                cell.font = pass_font if status == "PASSED" else fail_font

    # Adjust details column widths
    for col in ws_details.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = get_column_letter(col[0].column)
        ws_details.column_dimensions[col_letter].width = min(max(max_len + 3, 12), 60)

    # Save Excel workbook
    wb.save(output_path)
    print(f"Report saved to {output_path}")

if __name__ == "__main__":
    # Test script standalone verification
    dummy_records = [
        {
            "test_id": "TC_NAV_001",
            "test_name": "test_header_title_visible",
            "category": "Navigation & Header",
            "feature": "Header Layout",
            "button_target": "Credential Vault Header",
            "expected_result": "Header title 'Credential Vault' is visible.",
            "actual_result": "Test completed successfully with expected UI assertions.",
            "status": "PASSED",
            "execution_time": 0.42,
            "failure_reason": "",
            "screenshot_path": "",
            "timestamp": "2026-08-17 19:20:00"
        }
    ]
    generate_excel_report(dummy_records, "test_report.xlsx")
