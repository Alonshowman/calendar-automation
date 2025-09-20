// ============================================================================
// server__Utils.gs
// Helpers: calendar access, time math, logging, comparisons
// ============================================================================

function cal_() {
  return CFG.CALENDAR_ID ? CalendarApp.getCalendarById(CFG.CALENDAR_ID) : CalendarApp.getDefaultCalendar();
}

function startOfDay_(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function endOfDay_(d)   { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999); }

function addMinutes_(d, m) { return new Date(d.getTime() + m*60000); }
function addHours_(d, h) { return addMinutes_(d, h*60); }

function minutesBetween_(a, b) { return Math.round((b.getTime() - a.getTime())/60000); }

function nearlySameTime_(a, b, tolMin) {
  return Math.abs(minutesBetween_(a, b)) <= tolMin;
}

function fmt_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
}

function log_(msg, obj) {
  if (obj !== undefined) {
    console.log(msg + " " + JSON.stringify(obj));
  } else {
    console.log(msg);
  }
}

function getEventsForDayByTitle_(day, regex) {
  var evs = cal_().getEvents(startOfDay_(day), endOfDay_(day));
  var res = [];
  for (var i=0; i<evs.length; i++) {
    var t = (evs[i].getTitle() || "").trim();
    if (regex.test(t)) res.push(evs[i]);
  }
  return res;
}
