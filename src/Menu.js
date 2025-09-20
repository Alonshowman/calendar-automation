// ============================================================================
// server__Menu.gs
// Adds a custom "Rollover" menu to Google Sheets
// ============================================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Rollover")
    .addItem("Ask for breakfast → Plan (dry-run)", "menu_RunPlanDryRun")
    .addItem("Ask for breakfast → Apply (write)", "menu_RunApplyWrite")
    .addSeparator()
    .addItem("Open prompt (choose mode)", "promptBreakfastAndRun")
    .addToUi();
}

function onInstall(e) { onOpen(e); }

function menu_RunPlanDryRun() { runWithPrompt_(true); }
function menu_RunApplyWrite() { runWithPrompt_(false); }
