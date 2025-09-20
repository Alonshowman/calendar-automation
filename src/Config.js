// ============================================================================
// server__Config.gs
// Central configuration & toggles
// ============================================================================

var CFG = Object.freeze({
  LOOKBACK_DAYS: 7,
  MEAL_OFFSET_HOURS: 6,
  MEAL_TITLE: /^Meal\s*\(lunch\/dinner\)\s*$/i,
  MAX_SHORT_MINUTES: 45,
  TIME_TOLERANCE_MIN: 10,
  CALENDAR_ID: null
});

// Mutable runtime flags
var RUNTIME = { DRY_RUN: false };

function isShortTask_(ev) {
  if (ev.isAllDayEvent && ev.isAllDayEvent()) return false;
  var minutes = (ev.getEndTime().getTime() - ev.getStartTime().getTime()) / 60000;
  return minutes <= CFG.MAX_SHORT_MINUTES;
}