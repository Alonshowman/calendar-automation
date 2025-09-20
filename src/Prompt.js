// ============================================================================
// server__Prompt.gs
// Ask user for today's breakfast time via Spreadsheet UI, then run rollover
// Requires the script to be bound to a Google Spreadsheet (for UI).
// ============================================================================

function promptBreakfastAndRun() {
  return runWithPrompt_(null); // null => let the user choose Dry-run vs Apply
}

/**
 * Core runner used by menu entries.
 * @param {boolean|null} forceDryRun  true => dry-run, false => apply, null => ask
 */
function runWithPrompt_(forceDryRun) {
  var ui = _getUi_();
  var breakfast = _askBreakfastTime_(ui);
  if (!breakfast) return;

  var doDryRun = (forceDryRun === null)
    ? (ui.alert("Run mode", "Dry-run (no calendar writes)?", ui.ButtonSet.YES_NO) == ui.Button.YES)
    : !!forceDryRun;

  var prev = RUNTIME.DRY_RUN;
  RUNTIME.DRY_RUN = doDryRun;
  try {
    var out = rolloverTodayWithBreakfast_(breakfast);
    var summary = _summarizePreview_(out);
    ui.alert(doDryRun ? "Plan (dry-run)" : "Apply (write)", summary, ui.ButtonSet.OK);
    return out;
  } catch (err) {
    ui.alert("Error", String(err && err.message || err), ui.ButtonSet.OK);
    throw err;
  } finally {
    RUNTIME.DRY_RUN = prev;
  }
}

function _summarizePreview_(out) {
  try {
    var items = out && out.preview ? out.preview : [];
    if (!items.length) return JSON.stringify(out, null, 2);
    var moved = items.filter(function(r){return r.effect==="MOVE";}).length;
    var planned = items.filter(function(r){return r.effect==="PLAN_ONLY";}).length;
    var skipped = items.filter(function(r){return r.effect==="SKIP_ALREADY_IN_PLACE";}).length;
    var head = "# items: " + items.length + " | MOVE: " + moved + " | PLAN_ONLY: " + planned + " | SKIP: " + skipped;
    var lines = items.slice(0, 12).map(function(r){
      return "• ["+r.kind+"] " + r.title + "\n   " + r.from + "  →  " + r.to + "  ("+r.effect+")";
    });
    var tail = (items.length > 12) ? ("… +" + (items.length-12) + " more") : "";
    return head + "\n\n" + lines.join("\n") + (tail ? "\n\n" + tail : "");
  } catch(e) {
    return JSON.stringify(out, null, 2);
  }
}

function _getUi_() {
  try {
    return SpreadsheetApp.getUi();
  } catch (e) {
    throw new Error("This prompt requires a Spreadsheet-bound script. Open the editor from a Google Sheet.");
  }
}

function _askBreakfastTime_(ui) {
  var res = ui.prompt("Breakfast time", "Enter today's breakfast time (24h, e.g., 09:45 or 18:00):", ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() != ui.Button.OK) {
    ui.alert("Cancelled.");
    return null;
  }
  var t = (res.getResponseText() || "").trim();
  if (!/^\d{1,2}:\d{2}$/.test(t)) {
    ui.alert("Invalid time. Use HH:MM in 24-hour format.");
    return null;
  }
  var parts = t.split(":"), H = Number(parts[0]), M = Number(parts[1]);
  if (H<0 || H>23 || M<0 || M>59) {
    ui.alert("Invalid time. Hour must be 0–23 and minutes 0–59.");
    return null;
  }
  var today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate(), H, M, 0, 0);
}
