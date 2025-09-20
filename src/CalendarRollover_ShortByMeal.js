// ============================================================================
// server__CalendarRollover_ShortByMeal.gs
// Main logic: find reference Meal, compute today's targets, move Meal & shorts
// Test comment
// ============================================================================

function rolloverToday() {
  return withLogging_("rolloverToday", function() {
    var breakfast = getBreakfastToday_();
    if (!breakfast) {
      log_("No breakfast time available for today; aborting.");
      return {ok:false, reason:"NO_BREAKFAST"};
    }
    return _rolloverCoreWithBreakfast_(breakfast);
  });
}

/**
 * Public helper — run rollover providing breakfast explicitly.
 * Returns { ok, moved, reason?, preview: [ {kind,title,from,to,durationMin,effect} ] }
 */
function rolloverTodayWithBreakfast_(breakfastDate) {
  return withLogging_("rolloverTodayWithBreakfast_", function() {
    if (!(breakfastDate instanceof Date)) {
      throw new Error("Invalid breakfastDate");
    }
    return _rolloverCoreWithBreakfast_(breakfastDate);
  });
}

function _rolloverCoreWithBreakfast_(breakfast) {
  var targetMeal = addHours_(breakfast, CFG.MEAL_OFFSET_HOURS);

  var ref = findReferenceDayAndMeal_();
  if (!ref) {
    log_("No reference Meal found within lookback window; nothing to do.");
    return {ok:true, moved:false, reason:"NO_REFERENCE_MEAL", preview: []};
    }

  var refDay = ref.day;
  var refMealEv = ref.meal;
  var originalMealStart = refMealEv.getStartTime();
  var originalMealEnd   = refMealEv.getEndTime();

  var preview = [];

  // Move the reference Meal to today's target time (no duplicate creation)
  moveEventIfNeeded_("Meal anchor", refMealEv, targetMeal, minutesBetween_(originalMealStart, originalMealEnd), preview);

  // Now process short tasks on reference day, preserving offset to Meal
  moveShortTasksByMealOffset_(refDay, originalMealStart, targetMeal, preview);

  var wrote = !RUNTIME.DRY_RUN && preview.some(function(p){ return p.effect === "MOVE"; });
  return {ok:true, moved:wrote, reason: wrote? undefined : (RUNTIME.DRY_RUN ? "DRY_RUN_ONLY" : undefined), preview: preview};
}

/**
 * Finds the most recent day within LOOKBACK_DAYS that contains a Meal.
 * Returns { day: DateOnly, meal: CalendarEvent } or null.
 */
function findReferenceDayAndMeal_() {
  var today = new Date();
  for (var d=1; d<=CFG.LOOKBACK_DAYS; d++) {
    var day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - d);
    var meals = getEventsForDayByTitle_(day, CFG.MEAL_TITLE);
    if (meals.length > 0) {
      meals.sort(function(a,b){ return a.getStartTime() - b.getStartTime(); });
      return { day: day, meal: meals[0] };
    }
  }
  return null;
}

function moveShortTasksByMealOffset_(refDay, originalMealStart, targetMeal, preview) {
  var evs = cal_().getEvents(startOfDay_(refDay), endOfDay_(refDay));
  for (var i=0; i<evs.length; i++) {
    var ev = evs[i];
    if (CFG.MEAL_TITLE.test((ev.getTitle()||"").trim())) continue; // skip Meal itself
    if (!isShortTask_(ev)) continue;

    var s = ev.getStartTime();
    var e = ev.getEndTime();
    var offsetMin = minutesBetween_(originalMealStart, s);
    var durMin = minutesBetween_(s, e);
    var targetStart = addMinutes_(targetMeal, offsetMin);
    moveEventIfNeeded_("Short task", ev, targetStart, durMin, preview);
  }
}

function moveEventIfNeeded_(label, ev, newStart, durationMin, preview) {
  var oldStart = ev.getStartTime();
  var oldEnd   = ev.getEndTime();
  var newEnd   = addMinutes_(newStart, durationMin);

  var already = nearlySameTime_(oldStart, newStart, CFG.TIME_TOLERANCE_MIN) &&
                nearlySameTime_(oldEnd,   newEnd,   CFG.TIME_TOLERANCE_MIN);

  var rec = {
    kind: label,
    title: ev.getTitle(),
    from: fmt_(oldStart) + " → " + fmt_(oldEnd),
    to:   fmt_(newStart) + " → " + fmt_(newEnd),
    durationMin: durationMin,
    effect: already ? "SKIP_ALREADY_IN_PLACE" : (RUNTIME.DRY_RUN ? "PLAN_ONLY" : "MOVE")
  };
  preview.push(rec);

  if (already) {
    log_(label + ": already in place", {title:ev.getTitle(), at:fmt_(oldStart)});
    return;
  }

  var msg = label + ": move '" + ev.getTitle() + "' from " + fmt_(oldStart) + " → " + fmt_(newStart);
  if (RUNTIME.DRY_RUN) {
    log_(msg);
    return;
  }

  ev.setTime(newStart, newEnd);
  log_(msg + " [DONE]");
}

function getBreakfastToday_() {
  var today = new Date();
  var breakfastRegex = /^Breakfast\s*$/i;
  var evs = getEventsForDayByTitle_(today, breakfastRegex);
  if (evs.length > 0) {
    return evs[0].getStartTime();
  }
  return new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0, 0);
}

function withLogging_(name, fn) {
  try {
    log_("BEGIN " + name + " @ " + fmt_(new Date()));
    var out = fn();
    log_("END " + name, out);
    return out;
  } catch (e) {
    console.error("ERROR in " + name + ": " + (e && e.stack ? e.stack : e));
    return {ok:false, error:String(e)};
  }
}
