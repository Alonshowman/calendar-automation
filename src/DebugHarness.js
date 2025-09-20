// ============================================================================
// server__DebugHarness.gs
// Safe testing entry points (no external dependencies)
// ============================================================================

function debug_PlanToday() {
  var prev = RUNTIME.DRY_RUN;
  RUNTIME.DRY_RUN = true;
  try {
    return rolloverToday();
  } finally {
    RUNTIME.DRY_RUN = prev;
  }
}

function debug_RunToday() {
  var prev = RUNTIME.DRY_RUN;
  RUNTIME.DRY_RUN = false;
  try {
    return rolloverToday();
  } finally {
    RUNTIME.DRY_RUN = prev;
  }
}