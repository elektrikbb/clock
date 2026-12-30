import { createChime } from "./chime.js";
import { createBoard } from "./board.js";
import { openStorage } from "./storage.js";
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import Sun from "suncalc";
import Moon from "mooncalc";
import { places, timesFor } from "mihrab-methods/morocco";
import {
  createIcons,
  Layers,
  Palette,
  MapPin,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  Clock,
  ChevronLeft,
  StickyNote,
  Pin,
  GripVertical,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Maximize,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Trash2,
  SlidersHorizontal,
  Download,
  Pencil,
  X,
  Sun as Solar,
  Moon as Lunar,
  Activity,
  Undo2,
  Redo2,
  Settings2,
} from "lucide";
const $ = (s) => document.querySelector(s),
  face = $("#face"),
  panel = $("aside"),
  dialog = $("dialog"),
  icons = (root = document) =>
    createIcons({
      root,
      icons: {
        Layers,
        Palette,
        MapPin,
        ChevronDown,
        ChevronRight,
        CalendarDays,
        Clock,
        ChevronLeft,
        StickyNote,
        Pin,
        GripVertical,
        Eye,
        EyeOff,

        Plus,
        Minus,
        Maximize,
        ArrowLeft,
        ArrowUp,
        ArrowDown,
        Trash2,
        SlidersHorizontal,
        Download,
        Pencil,
        X,
        Sun: Solar,
        Moon: Lunar,
        Activity,
        Undo2,
        Redo2,
        Settings2,
      },
    });
const esc = (v) =>
    String(v)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;"),
  icon = (n) => '<i data-lucide="' + n + '"></i>',
  btn = (id, n, t = "", cl = "", title = id) =>
    '<button data-do="' +
    id +
    '" title="' +
    esc(title) +
    '" class="' +
    cl +
    '">' +
    (n ? icon(n) : "") +
    t +
    "</button>",
  dot = (c) => '<i class="dot" style="background:' + c + '"></i>',
  row = (a, b) =>
    '<div class="row"><div class="grow">' + a + "</div>" + b + "</div>";
const names = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
  types = [
    "Day & night",
    "Daylight forecast",
    "Prayer forecast",
    "Manual segments",
  ],
  range = (n) => Array.from({ length: n }, (_, i) => i),
  mod = (x) => ((x % 1440) + 1440) % 1440,
  pad = (x) => String(x).padStart(2, "0"),
  fmt = (m) =>
    pad(Math.floor(mod(m) / 60)) + ":" + pad(Math.floor(mod(m) % 60));
function ring(name, type, w, n = 24, marks = "None") {
  return {
    name,
    type,
    w,
    n,
    marks,
    stroke: "#ffffff",
    size: 1,
    paint: Array(n).fill(unplanned),
  };
}
const builtIns = ["Daylight", "Night", ...names, "Unplanned"],
  unplanned = builtIns.indexOf("Unplanned"),
  firstCustom = builtIns.length;
const { data: stored, write, supportsBlobs } = await openStorage();
const chime = createChime(stored.orbitChime, write, supportsBlobs);
let s = JSON.parse(stored.orbit1 || "null") || {
  paletteVersion: 2,
  title: "My schedule",
  zone: "Africa/Casablanca",
  city: "58",
  days: 90,
  rules: names.map(() => ({
    base: "Prayer",
    value: 0,
    offset: 0,
    time: "12:00",
  })),
  palette: builtIns.map((name, i) => ({
    name,
    color: [
      "#ffda76",
      "#5379dc",
      "#9270eb",
      "#eea52c",
      "#19b99a",
      "#f27555",
      "#5365cc",
      "#e9eef6",
    ][i],
  })),
  rings: [
    ring("Day & night", 0, 42, 24, "Sun & moon"),
    ring("Daylight forecast", 1, 18),
    ring("Prayer forecast", 2, 20),
    ring("Hourly schedule", 3, 37, 24, "None"),
    ring("Quarter hours", 3, 24, 96, "Prayers"),
  ],
};
// Retire the old sample schedule without losing custom colors or painted edits.
if (!s.paletteVersion) {
  const sampleNames = [
      "Sleep",
      "Morning",
      "Focus",
      "Break",
      "Exercise",
      "Personal",
      "Reading",
    ],
    sampleColors = [
      "#aebcf6",
      "#ffce80",
      "#81d8c5",
      "#ffe496",
      "#f59e89",
      "#c8acf4",
      "#98c9ff",
    ];
  const previous = s.palette;
  const samples = [
    7, 7, 7, 7, 7, 7, 8, 8, 9, 9, 9, 9, 10, 10, 9, 9, 11, 11, 12, 12, 12, 13, 7,
    7,
  ];
  s.palette = [...previous.slice(0, 7), previous[14], ...previous.slice(15)];
  const keep = new Map();
  sampleNames.forEach((name, j) => {
    const index = j + 7,
      item = previous[index];
    if (
      item.name !== name ||
      item.color !== sampleColors[j] ||
      s.rings.some(
        (l) =>
          l.type === 3 &&
          l.paint.some(
            (v, k) => v === index && samples[Math.floor((k * 24) / l.n)] !== v,
          ),
      )
    ) {
      keep.set(index, s.palette.push(item) - 1);
    }
  });
  for (const l of s.rings)
    l.paint = l.paint.map((v) =>
      v < 7 ? v : v >= 14 ? v - 7 : (keep.get(v) ?? unplanned),
    );
  s.paletteVersion = 2;
}
// Preserve renamed colors used by older schedules as editable copies.
builtIns.forEach((name, i) => {
  const old = s.palette[i];
  if (old.name === name) return;
  const copy = s.palette.push({ ...old }) - 1;
  old.name = name;
  for (const l of s.rings) l.paint = l.paint.map((p) => (p === i ? copy : p));
});
let edit = -1,
  tab = 0,
  brush = firstCustom,
  z = 1,
  history = [],
  future = [],
  days,
  clock,
  dateKey,
  moon,
  place,
  now,
  geometry = [],
  cached = "";
const color = (i) => s.palette[i].color,
  label = (i) => esc(s.palette[i].name);
const hourOptions = ["−1 hour", "Automatic", "+1 hour"];
function shiftHours() {
  return s.hourAdjustment === hourOptions[0]
    ? -1
    : s.hourAdjustment === hourOptions[2]
      ? 1
      : 0;
}
// Apply the correction after resolving the zone's offset at the original instant.
function wallDate(d, zone = s.zone) {
  const date = d.toLocaleDateString("sv-SE", { timeZone: zone });
  if (!shiftHours()) return date;
  const hour = Number(
    d.toLocaleTimeString("en-GB", {
      timeZone: zone,
      hourCycle: "h23",
      hour: "2-digit",
    }),
  );
  return dayOffset(date, Math.floor((hour + shiftHours()) / 24));
}
function minute(d) {
  if (!isFinite(+d)) return NaN;
  let [h, m] = clock.format(d).split(":");
  return mod(+h * 60 + +m + 60 * shiftHours());
}
function crossing(noon, body, up, angle) {
  let fn = body === "Sun" ? Sun.getPosition : Sun.getMoonPosition;
  const alt = (t) =>
    (fn(new Date(t), place.lat, place.lon).altitude * 180) / Math.PI - angle;
  let start = +noon - 43200000,
    prev = alt(start);
  for (let t = start + 600000; t <= start + 86400000; t += 600000) {
    let a = alt(t);
    if (up ? prev <= 0 && a > 0 : prev >= 0 && a < 0) {
      let l = t - 600000,
        h = t;
      for (let i = 0; i < 16; i++) {
        let m = (l + h) / 2;
        if (alt(m) > 0 === up) h = m;
        else l = m;
      }
      return new Date(h);
    }
    prev = a;
  }
}
// Only the date survives a reload. Local ephemerides and prayer data are shared
// across overlapping forecast windows, independently of display and rule edits.
for (const layer of s.rings) {
  if (layer.snapshot) {
    layer.startDate = layer.snapshot.date;
    delete layer.snapshot;
  }
}
const rawDays = new Map(),
  windows = new Map();
const habous = "Moroccan Habous";
const methods = {
  [habous]: null,
  "Muslim World League": CalculationMethod.MuslimWorldLeague,
  "Egyptian General Authority of Survey": CalculationMethod.Egyptian,
  "University of Islamic Sciences, Karachi": CalculationMethod.Karachi,
  "Umm al-Qura, Makkah": CalculationMethod.UmmAlQura,
  "North America (ISNA)": CalculationMethod.NorthAmerica,
  "Moonsighting Committee": CalculationMethod.MoonsightingCommittee,
  Dubai: CalculationMethod.Dubai,
  Kuwait: CalculationMethod.Kuwait,
  Qatar: CalculationMethod.Qatar,
  Singapore: CalculationMethod.Singapore,
  Tehran: CalculationMethod.Tehran,
  Turkey: CalculationMethod.Turkey,
};
const standardAsr = "Standard (one shadow length)";
function prayerMethod() {
  return s.method ?? habous;
}
const angleMode = "Solar angle",
  intervalMode = "Minutes after sunset";
function defaultsForMethod() {
  const preset =
    prayerMethod() === habous
      ? { fajrAngle: 19, ishaAngle: 17 }
      : methods[prayerMethod()]();
  return {
    fajr: preset.fajrAngle,
    maghrib: preset.maghribAngle || 0,
    isha: preset.ishaAngle || 17,
    interval: preset.ishaInterval || 90,
    mode: preset.ishaInterval ? intervalMode : angleMode,
  };
}
function customKeys() {
  const defaults = defaultsForMethod(),
    values = { ...defaults, ...s.angles };
  const keys = ["fajr", "maghrib"];
  if (
    values.mode !== defaults.mode ||
    (values.mode === intervalMode
      ? values.interval !== defaults.interval
      : values.isha !== defaults.isha)
  )
    keys.push("isha");
  return keys.filter((k) => k === "isha" || values[k] !== defaults[k]);
}
function presetEditor() {
  const values = { ...defaultsForMethod(), ...s.angles };
  const angle = (title, key) =>
    field(
      title + " (°)",
      "angles." + key,
      values[key],
      "number",
      'min="0" max="30" step="any"',
    );
  return (
    '<div class="angles">' +
    row(
      '<b id="presetState">' +
        (customKeys().length ? "Custom settings" : "Preset defaults") +
        "</b>",
      btn("resetAngles", "undo-2", "Reset preset"),
    ) +
    "<small>Degrees below the horizon. Maghrib at 0 uses sunset.</small>" +
    '<div class="row">' +
    angle("Fajr", "fajr") +
    angle("Maghrib", "maghrib") +
    "</div>" +
    select("Isha calculation", "angles.mode", values.mode, [
      angleMode,
      intervalMode,
    ]) +
    (values.mode === intervalMode
      ? field(
          "Isha after sunset (min)",
          "angles.interval",
          values.interval,
          "number",
          'min="1" max="360"',
        )
      : angle("Isha", "isha")) +
    "<small>Changing presets loads new defaults. Edited angles use the sun’s position. Individual anchors override these settings.</small></div>"
  );
}
function prayerTimesForDay(noon) {
  const method = prayerMethod();
  if (method === habous)
    return timesFor(place, noon.toISOString().slice(0, 10)).times;
  const params = methods[method]();
  params.madhab =
    s.asrMethod === "Hanafi (two shadow lengths)"
      ? Madhab.Hanafi
      : Madhab.Shafi;
  // Adhan reads the host's calendar fields, even when displaying a different zone.
  const date = new Date(
    noon.getUTCFullYear(),
    noon.getUTCMonth(),
    noon.getUTCDate(),
    12,
  );
  const times = new PrayerTimes(
    new Coordinates(place.lat, place.lon),
    date,
    params,
  );
  return Object.fromEntries(
    names.map((name) => {
      const key = name.toLowerCase();
      return [key, { instant: times[key] }];
    }),
  );
}
function rawDay(timestamp) {
  const key = JSON.stringify([s.city, timestamp, prayerMethod(), s.asrMethod]);
  if (!rawDays.has(key)) {
    if (rawDays.size >= 1200) rawDays.delete(rawDays.keys().next().value);
    const noon = new Date(timestamp);
    rawDays.set(key, {
      noon,
      solar: Sun.getTimes(noon, place.lat, place.lon),
      times: prayerTimesForDay(noon),
      crossings: new Map(),
    });
  }
  return rawDays.get(key);
}
function compute() {
  clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: s.zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  place = places.find((p) => p.key === s.city);
  dateKey = wallDate(new Date(), "Africa/Casablanca");
  moon = Moon.datasForDay(new Date()).phase.replaceAll("_", " ").toLowerCase();
  const starts = [
    ...new Set(
      s.rings
        .filter((l) => !l.hide && (l.type === 1 || l.type === 2))
        .map((l) => l.startDate ?? dateKey),
    ),
  ];
  const key = JSON.stringify([
    dateKey,
    s.city,
    s.zone,
    shiftHours(),
    s.days,
    s.rules,
    s.angles,
    prayerMethod(),
    s.asrMethod,
    starts,
  ]);
  if (key === cached) return;
  const calculated = new Map();
  function dayAt(timestamp) {
    if (!calculated.has(timestamp))
      calculated.set(timestamp, adjustDay(rawDay(timestamp)));
    return calculated.get(timestamp);
  }
  days = range(4).map((i) =>
    dayAt(Date.parse(dateKey + "T12:00Z") + (i - 1) * 86400000),
  );
  windows.clear();
  for (const start of starts) {
    const first = Date.parse(start + "T12:00Z");
    windows.set(
      start,
      range(s.days).map((i) => dayAt(first + i * 86400000)),
    );
  }
  cached = key;
}
function adjustDay({ noon, solar, times, crossings }) {
  const edited = customKeys();
  let prayers = s.rules.map(
    ({ base, value, offset, time, percent = 50 }, j) => {
      const adhanAt = times[names[j].toLowerCase()].instant;
      let d = adhanAt,
        missing = false;
      const key = names[j].toLowerCase();
      if (
        (base === "Prayer" || base === "Clock degrees") &&
        edited.includes(key)
      ) {
        const values = { ...defaultsForMethod(), ...s.angles };
        if (key === "isha" && values.mode === intervalMode)
          d = new Date(+solar.sunset + values.interval * 60000);
        else if (key === "maghrib" && values.maghrib === 0) d = solar.sunset;
        else {
          const id = key + values[key];
          if (!crossings.has(id)) {
            if (crossings.size >= 32) crossings.clear();
            crossings.set(
              id,
              crossing(noon, "Sun", key === "fajr", -values[key]),
            );
          }
          const event = crossings.get(id);
          missing = !event;
          if (event) d = event;
        }
      }
      if (base === "Daytime %" || base === "Nighttime %") {
        let { sunrise: start, sunset: end } = solar;
        if (base === "Nighttime %") {
          const beforeDawn = names[j] === "Fajr";
          const adjacent = rawDay(
            +noon + (beforeDawn ? -1 : 1) * 86400000,
          ).solar;
          start = beforeDawn ? adjacent.sunset : solar.sunset;
          end = beforeDawn ? solar.sunrise : adjacent.sunrise;
        }
        d = new Date(+start + ((end - start) * percent) / 100);
      }
      if (base === "Sunrise") d = solar.sunrise;
      if (base === "Sunset") d = solar.sunset;
      if (base.includes("°")) {
        const id = base + value;
        if (!crossings.has(id)) {
          if (crossings.size >= 32) crossings.clear();
          crossings.set(
            id,
            crossing(noon, base.split(" ")[0], base.includes("rising"), value),
          );
        }
        const cross = crossings.get(id);
        missing = !cross;
        if (cross) d = cross;
      }
      if (base === "Fixed time") {
        let [h, m] = time.split(":");
        d = new Date(+noon + (+h * 60 + +m - minute(noon)) * 60000);
      }
      let at = new Date(
        +d + (offset + (base === "Clock degrees" ? value * 4 : 0)) * 60000,
      );
      return { adhanAt, at, m: minute(at), j, missing };
    },
  );
  return {
    sunset: solar.sunset,
    sunrise: solar.sunrise,
    solarNoon: solar.solarNoon,
    evenings: new Map(),
    noon: minute(solar.solarNoon),
    rise: minute(solar.sunrise),
    set: minute(solar.sunset),
    prayers,
  };
}
const point = (t, r) => [
  Math.sin((t * Math.PI) / 720) * r,
  -Math.cos((t * Math.PI) / 720) * r,
];
function arc(a, b, r, w, c, extra = "") {
  if (!isFinite(a + b)) return "";
  let len = mod(b - a) || 1440;
  return (
    '<path d="M' +
    point(a, r) +
    " A" +
    r +
    " " +
    r +
    " 0 " +
    +(len > 720) +
    " 1 " +
    point(a + Math.min(len, 1439.999), r) +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" fill="none" ' +
    extra +
    "/>"
  );
}
const line = (t, a, b, c, w = 1) => {
  let [x, y] = point(t, a),
    [u, v] = point(t, b);
  return (
    '<line x1="' +
    x +
    '" y1="' +
    y +
    '" x2="' +
    u +
    '" y2="' +
    v +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '"/>'
  );
};
const group = (t, r, html) =>
    '<g transform="translate(' + point(t, r) + ')">' + html + "</g>",
  circle = (r, c) => '<circle r="' + r + '" fill="' + c + '"/>',
  txt = (a, size, c = "#344058", y = 0) =>
    '<text text-anchor="middle" y="' +
    (y + size * 0.34) +
    '" font-size="' +
    size +
    '" fill="' +
    c +
    '" font-weight="600">' +
    a +
    "</text>";
function orderedLayers() {
  return [...s.rings].sort(
    (a, b) => (a.priority ?? Infinity) - (b.priority ?? Infinity),
  );
}
function mixColor(layer) {
  return layer.mixColor ?? "#a9aaab";
}
const intervals = ["Off", "60 min", "30 min", "15 min", "10 min", "5 min"];
function phases(day, l) {
  const dawn = day.prayers[0].m;
  const events = [
    { at: day.rise, text: "Morning", title: "Sunrise", fill: color(0) },
    {
      at: day.noon,
      text: "Afternoon",
      title: "Solar noon",
      fill: l.afternoon ?? "#ffa653",
    },
    { at: day.set, text: label(1), title: "Sunset", fill: color(1) },
  ];
  const angle = l.eveningAngle ?? 6;
  if (!day.evenings.has(angle)) {
    const at = crossing(day.solarNoon, "Sun", false, angle);
    day.evenings.set(angle, at ? minute(at) : null);
  }
  const at = day.evenings.get(angle);
  if (
    at !== null &&
    mod(at - day.noon) < mod(day.set - day.noon) &&
    at !== day.noon
  )
    events.push({
      at,
      title: "Evening",
      text: "Evening",
      fill: l.evening ?? "#ef8070",
    });
  // A custom Fajr anchor may fall outside the night preceding sunrise.
  if (mod(dawn - day.set) < mod(day.rise - day.set) && dawn !== day.set)
    events.push({
      at: dawn,
      text: "Dawn",
      title: "Fajr",
      fill: l.dawn ?? "#bb9adc",
    });
  return events.sort((a, b) => a.at - b.at);
}
const decorationNames = {
  hours: "Hours",
  sky: "Sun & moon",
  points: "Prayer points",
  labels: "Prayer labels",
};
function decorations(l) {
  if (!l.decorations) {
    l.decorations = {};
    for (const [key, name] of Object.entries(decorationNames)) {
      const enabled =
        l.marks === name ||
        (l.marks === "Prayers" && ["labels", "points"].includes(key));
      l.decorations[key] = { enabled, size: 100 };
    }
  }
  return l.decorations;
}
function prayerMarkers(layer, day) {
  return layer.prayerTiming === "Unadjusted adhan"
    ? day.prayers.map(({ j, adhanAt }) => ({ j, m: minute(adhanAt) }))
    : day.prayers;
}
function decorationEditor(l, k) {
  const { points, labels } = decorations(l);
  return (
    "<h3>Decorations</h3><small>Enable any combination. Sizes are percentages.</small>" +
    Object.entries(decorations(l))
      .map(([key, d]) => {
        const path = k + "decorations." + key + ".";
        return (
          '<div class="decoration"><label class="row"><input type="checkbox" data-key="' +
          path +
          'enabled" ' +
          (d.enabled ? "checked" : "") +
          ">" +
          decorationNames[key] +
          "</label>" +
          (d.enabled
            ? field(
                "Size (%)",
                path + "size",
                d.size,
                "number",
                'min="25" max="200"',
              )
            : "") +
          "</div>"
        );
      })
      .join("") +
    (points.enabled || labels.enabled
      ? select(
          "Prayer points & labels",
          k + "prayerTiming",
          l.prayerTiming ?? "Adjusted",
          ["Adjusted", "Unadjusted adhan"],
        )
      : "")
  );
}
function scaled(html, scale) {
  return '<g transform="scale(' + scale + ')">' + html + "</g>";
}
function skyMarker(event, r, scale) {
  const glyph = {
    Evening:
      '<path d="M-10 5H10M-6 2A6 6 0 0 1 6 2M-3 -10L0 -7L3 -10M-5 9H5" stroke="#ea7149" stroke-width="2" fill="none"/>',
    Fajr: '<path d="M0 -10L2 -3L9 0L2 3L0 10L-2 3L-9 0L-2 -3Z" fill="#9861d9"/>',
    Sunrise:
      '<path d="M-10 4H10M-6 1A6 6 0 0 1 6 1M0 -9V-7M-7 -6L-6 -5M7 -6L6 -5M-5 8H5" stroke="#e69a10" stroke-width="2" fill="none"/>',
    "Solar noon":
      circle(5, "#ffb529") +
      range(8)
        .map((i) => line(i * 180, 7, 11, "#ec950b", 2))
        .join(""),
    Sunset: '<path d="M8 4A9 9 0 0 1 -4 -8A9 9 0 1 0 8 4" fill="#5379dc"/>',
  };
  return group(
    event.at,
    r,
    "<title>" +
      event.title +
      " " +
      fmt(event.at) +
      "</title>" +
      scaled(circle(15, "white") + glyph[event.title], scale),
  );
}
let outerRadius, fitZoom;
function nightLines(layer, r, w) {
  const mode = layer.nightLines;
  if (!mode || mode === "Off") return "";
  const parts =
    mode === "Both"
      ? [1 / 3, 1 / 2, 2 / 3]
      : mode === "Half"
        ? [1 / 2]
        : [1 / 3, 2 / 3];
  const start = +days[1].sunset;
  const end =
    layer.nightEnd === "Fajr" ? days[2].prayers[0].adhanAt : days[2].sunrise;
  return parts
    .map((f) => {
      const at = minute(new Date(start + (end - start) * f));
      const middle = f === 0.5;
      return (
        '<g class="nightLine" opacity=".68" stroke-dasharray="3 2.5"><title>' +
        (middle
          ? "Half night"
          : f < 0.5
            ? "First third ends"
            : "Last third starts") +
        " · " +
        fmt(at) +
        "</title>" +
        line(at, r, r + w, "#132348", middle ? 2.4 : 1.8) +
        line(at, r, r + w, middle ? "#ffce51" : "#ffffff", middle ? 1.6 : 1) +
        "</g>"
      );
    })
    .join("");
}
function compactCenter(rows, entries, now, date, next) {
  const future = nextQuarters(entries, now).map(({ id, name, at, wait }) => ({
    fill: color(id),
    text: label(id),
    name,
    at,
    seconds: wait * 60 - date.getSeconds(),
    quarter: true,
  }));
  if (next)
    future.push({
      fill: color(next.j + 2),
      text: names[next.j],
      name: "Adhan",
      at: minute(next.adhanAt),
      seconds: Math.ceil((next.adhanAt - date) / 1000),
    });
  const heading = (title, y) =>
    `<g transform="translate(0 ${y})"><path d="M-80 0H-40 M40 0H80" stroke="#dce4f5"/>${txt(title, 12, "#315ff5")}</g>`;
  const cell = (text, x, size, limit, anchor = "start", fill = "#273c57") =>
    txt(text, size, fill).replace(
      'text-anchor="middle"',
      `text-anchor="${anchor}" x="${x}" data-limit="${limit}"`,
    );
  const row = (item, y, step, upcoming) => {
    const size = Math.min(item.size ?? 13, step * 0.78);
    const text = upcoming ? item.text + " " + fmt(item.at) : item.text;
    const right = upcoming
      ? [
          Math.floor(item.seconds / 3600),
          Math.floor(item.seconds / 60) % 60,
          item.seconds % 60,
        ]
          .map(pad)
          .join(":")
      : esc(item.name);
    const kind = upcoming
      ? item.quarter
        ? 'class="nextQuarter"'
        : 'id="compactNext"'
      : 'class="compactActive"';
    return `<g ${kind} transform="translate(0 ${y})"><title>${esc(item.name)} · ${text}</title><circle cx="-81" r="${Math.min(4, step * 0.22)}" fill="${item.fill}"/>${cell(text, -72, size, upcoming ? 90 : 74)}${cell(right, 85, Math.max(1, size - 1.5), upcoming ? 62 : 78, "end", upcoming ? "#315ff5" : "#63718a")}</g>`;
  };
  const count = Math.max(rows.length, 1);
  const step = Math.min(20, 128 / (count + future.length));
  const top = -45 + (128 - step * (count + future.length)) / 2;
  const divider = top + count * step + 11;
  const center = $("#activeCenter");
  center.innerHTML =
    '<g style="font-variant-numeric:tabular-nums">' +
    txt(fmt(now) + ":" + pad(date.getSeconds()), 29, "#172136", -84) +
    heading("Active now", top - 12) +
    (rows.length
      ? rows
          .map((item, i) => row(item, top + (i + 0.5) * step, step, false))
          .join("")
      : txt("No active layers", 12, "#60708a", top + step / 2)) +
    heading("Next", divider) +
    future
      .map((item, i) => row(item, divider + 11 + (i + 0.5) * step, step, true))
      .join("") +
    "</g>";
  for (const el of center.querySelectorAll("[data-limit]")) {
    const limit = +el.dataset.limit;
    if (el.getComputedTextLength() <= limit) continue;
    if (el.closest(".nextQuarter,#compactNext")) {
      el.setAttribute("textLength", limit);
      el.setAttribute("lengthAdjust", "spacingAndGlyphs");
      continue;
    }
    const original = el.textContent;
    let n = Math.min(40, original.length);
    while (n > 0 && el.getComputedTextLength() > limit)
      el.textContent = original.slice(0, --n) + "…";
  }
}
function nextQuarters(entries, now) {
  const current = Math.floor(now / 15);
  const changes = [];
  for (const { l } of entries) {
    if (l.muted || l.type !== 3 || l.n !== 96) continue;
    for (let offset = 1; offset < 96; offset++) {
      const index = (current + offset) % 96;
      const id = l.paint[index];
      if (id === l.paint[current]) continue;
      changes.push({
        id,
        name: l.name,
        at: index * 15,
        wait: (current + offset) * 15 - now,
      });
      break;
    }
  }
  return changes.sort((a, b) => a.wait - b.wait);
}
function forecastFor(layer) {
  return layer.type === 1 || layer.type === 2
    ? windows.get(layer.startDate ?? dateKey)
    : [days[1]];
}
function minuteDistance(a, b) {
  return Math.abs(mod(a - b + 720) - 720);
}
function forecastDates(layer, key) {
  const start = layer.startDate ?? dateKey;
  const end = new Date(Date.parse(start + "T12:00Z") + (s.days - 1) * 86400000)
    .toISOString()
    .slice(0, 10);
  return (
    field(
      "Forecast start date",
      key + "startDate",
      layer.startDate ?? "",
      "date",
      'min="1000-01-01" max="9998-12-31"',
    ) +
    "<small>" +
    (layer.startDate ? "Selected start" : "Rolling from today") +
    " · " +
    s.days +
    " days<br>" +
    start +
    " → " +
    end +
    "</small>" +
    (layer.startDate
      ? btn("rolling", "", "Always start today", "box")
      : "<p>Leave blank to start from today each day.</p>")
  );
}
function draw() {
  compute();
  let list = s.rings.filter((r) => !r.hide),
    inner = s.center === "None" ? 0 : 132,
    rad = inner,
    gap = 5;
  outerRadius =
    132 +
    list.reduce((sum, l) => sum + l.w, 0) +
    gap * Math.max(0, list.length - 1);
  fitZoom = Math.min(1, 372 / (outerRadius + 79));
  let out =
      '<defs><filter id="shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="11" flood-color="#263e76" flood-opacity=".11"/></filter></defs><circle r="' +
      (outerRadius + (s.scale === "Off" ? 3 : 41)) +
      '" fill="white" filter="url(#shadow)"/>',
    decor = "";
  geometry = [];
  let badges = [];
  for (let l of list) {
    const forecast = forecastFor(l),
      today = forecast[0];
    let i = s.rings.indexOf(l),
      w = l.w + (l === list[0] ? 132 - inner : 0),
      r = rad + w / 2;
    const { sky, hours, points, labels } = decorations(l);
    const skySize = sky.size / 100,
      pointSize = points.size / 100,
      badgeSize = labels.size / 100;
    const skyRadius =
      rad +
      w -
      (points.enabled ? Math.min(l.w, 16 * skySize + 7 * pointSize) : 0);
    geometry.push({ i, lo: rad, hi: rad + w });
    out += '<g data-ring="' + i + '">';
    if (l.type < 2) {
      out += arc(0, 1440, r, w, color(1));
      if (!l.type && l.dayMode === "Advanced") {
        const events = phases(today, l);
        events.forEach((e, k) => {
          out += arc(e.at, events[(k + 1) % events.length].at, r, w, e.fill);
          if (sky.enabled) {
            const next = events[(k + 1) % events.length];
            const separation =
              2 * skyRadius * Math.sin((mod(next.at - e.at) * Math.PI) / 1440);
            const stagger =
              (e.title === "Evening" || e.title === "Fajr") &&
              separation < 32 * skySize;
            const markerRadius = stagger ? skyRadius + 32 * skySize : skyRadius;
            if (stagger)
              decor += line(e.at, skyRadius, markerRadius, e.fill, 2);
            decor += skyMarker(e, markerRadius, skySize);
          }
        });
      } else if (!l.type) out += arc(today.rise, today.set, r, w, color(0));
      else {
        // Only sunrise and sunset can change the number of daylight days.
        const boundaries = [
          ...new Set([0, 1440, ...forecast.flatMap((d) => [d.rise, d.set])]),
        ].sort((a, b) => a - b);
        for (let k = 1; k < boundaries.length; k++) {
          const t = boundaries[k - 1],
            end = boundaries[k];
          const p =
            forecast.filter((d) => mod(t - d.rise) < mod(d.set - d.rise))
              .length / forecast.length;
          if (!p) continue;
          const solid = l.transition === "Hard mix" && p < 1;
          out += arc(
            t,
            end,
            r,
            w,
            solid ? mixColor(l) : color(0),
            'opacity="' + (solid ? 1 : p) + '"',
          );
        }
      }
    } else if (l.type === 2) {
      out += arc(0, 1440, r, w, "#edf0f6");
      names.forEach((_, j) => {
        // Draw only observed times. A seasonal clock change can leave real gaps.
        const tolerance = l.tolerance ?? 2;
        for (const day of forecast) {
          const v = day.prayers[j].m;
          out +=
            tolerance === 0
              ? line(v, rad, rad + w, color(j + 2), 1)
              : arc(
                  v - tolerance,
                  v + tolerance,
                  r,
                  w,
                  color(j + 2),
                  'opacity=".42"',
                );
        }
        out += line(today.prayers[j].m, rad, rad + w, color(j + 2), 3);
      });
    } else
      l.paint.forEach((p, k) => {
        out += arc((k * 1440) / l.n, ((k + 1) * 1440) / l.n, r, w, color(p));
      });
    if (l.size) {
      for (let a of [rad, rad + w]) out += arc(0, 1440, a, l.size, l.stroke);
      if (l.type === 3)
        for (let k = 0; k < l.n; k++)
          out += line((k * 1440) / l.n, rad, rad + w, l.stroke, l.size);
    }
    if (l.type === 0) out += nightLines(l, rad, w);
    out += "</g>";
    rad += w;
    if (hours.enabled)
      for (let h = 0; h < 24; h++)
        decor += group(
          (h + 0.5) * 60,
          rad - l.w / 2,
          txt(pad(h), (14 * hours.size) / 100, "#1c3455"),
        );
    if (sky.enabled && !(l.type === 0 && l.dayMode === "Advanced"))
      [today.rise, today.set].forEach(
        (t, j) =>
          (decor += group(
            t,
            skyRadius,
            scaled(
              circle(16, "white") +
                '<svg x="-11" y="-11" width="22" height="22" viewBox="0 0 24 24" stroke="' +
                (j ? "#4767d1" : "#efa40d") +
                '" fill="' +
                (j ? "#809df5" : "#ffd65d") +
                '" stroke-width="2" stroke-linecap="round">' +
                (j
                  ? '<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>'
                  : '<circle cx="12" cy="12" r="5"/>' +
                    range(8)
                      .map(
                        (k) =>
                          '<path transform="rotate(' +
                          k * 45 +
                          ' 12 12)" d="M12 1v2"/>',
                      )
                      .join("")) +
                "</svg>",
              skySize,
            ),
          )),
      );
    const markers = prayerMarkers(l, today);
    if (labels.enabled)
      markers.forEach(({ m, j }) => {
        let c = color(j + 2),
          [x, y] = point(m, outerRadius + 50 + 17 * badgeSize);
        x = Math.max(-outerRadius - 54, Math.min(outerRadius + 54, x));
        y = Math.max(-outerRadius - 55, Math.min(outerRadius + 55, y));
        let shift = (y < 0 ? 32 : -32) * badgeSize;
        while (
          badges.some(
            ([a, b, size]) =>
              Math.abs(a - x) < 53 * (size + badgeSize) &&
              Math.abs(b - y) < 16 * (size + badgeSize),
          )
        )
          y += shift;
        badges.push([x, y, badgeSize]);
        decor +=
          '<path d="M' +
          point(m, rad) +
          " L" +
          x +
          " " +
          y +
          '" stroke="' +
          c +
          '" stroke-width="1.6"/>' +
          '<g transform="translate(' +
          x +
          "," +
          y +
          ") scale(" +
          badgeSize +
          ')"><rect x="-52" y="-15" width="104" height="30" rx="15" fill="white" stroke="' +
          c +
          '" stroke-opacity=".5"/><circle cx="-40" r="4" fill="' +
          c +
          '"/>' +
          txt(names[j] + " " + fmt(m), 12.4).replace(
            "text-anchor",
            'x="5" text-anchor',
          ) +
          "</g>";
      });
    if (points.enabled)
      for (const { m, j } of markers)
        decor += group(
          m,
          rad,
          '<circle class="prayerPoint" r="' +
            6 * pointSize +
            '" fill="' +
            color(j + 2) +
            '" stroke="white" stroke-width="2"/>',
        );
    rad += gap;
  }
  if (s.scale !== "Off") {
    out += '<g id="scale">';
    const step = parseInt(s.scale ?? "15 min");
    for (let t = 0; t < 1440; t += step) {
      const major = t % 60 === 0,
        quarter = t % 15 === 0;
      out += line(
        t,
        outerRadius + 5,
        outerRadius + (major ? 15 : quarter ? 11 : 8),
        major ? "#526078" : "#94a1b7",
        major ? 1.7 : 1,
      );
    }
    for (let k = 0; k < 24; k++)
      out += group(
        k * 60,
        outerRadius + 28,
        txt(pad(k), k % 6 ? 12 : 15, k % 6 ? "#71809a" : "#121f39"),
      );
    out += "</g>";
  }
  if (s.grid && s.grid !== "Off" && list.length) {
    out +=
      '<g id="grid" pointer-events="none" opacity="' +
      (s.gridOpacity ?? 22) / 100 +
      '">';
    for (let t = 0; t < 1440; t += parseInt(s.grid))
      out += line(
        t,
        inner,
        outerRadius,
        s.gridColor ?? "#182640",
        t % 60 ? 0.8 : 1.7,
      );
    out += "</g>";
  }
  for (const [x, y, size] of badges)
    fitZoom = Math.min(
      fitZoom,
      400 / (Math.abs(x) + 53 * size),
      372 / (Math.abs(y) + 16 * size),
    );
  face.innerHTML =
    out +
    '<g pointer-events="none">' +
    decor +
    '<g id="activeCenter"></g><g id="needle"></g></g>';
  tick();
}
function tick() {
  if (!calendarOpen && clockDay !== todayInZone()) {
    useClock();
    render();
    return;
  }
  if (calendarOpen) {
    if (calendarToday !== todayInZone()) renderCalendar();
    return;
  }
  let d = new Date();
  if (dateKey !== wallDate(d, "Africa/Casablanca")) {
    render();
    return;
  }
  now = minute(d);
  let t = now + d.getSeconds() / 60,
    next = days
      .flatMap((day) => day.prayers)
      .filter((p) => p.adhanAt > d)
      .sort((a, b) => a.adhanAt - b.adhanAt)[0];
  const start = s.center === "None" ? 0 : 116;
  const tip = outerRadius + (s.scale === "Off" ? 0 : 16);
  $("#needle").innerHTML =
    line(t, start, tip, "white", 5) +
    line(t, start, tip, "#192539", 2.6) +
    [start, tip]
      .map((r) =>
        group(
          t,
          r,
          '<circle r="5.8" fill="#192539" stroke="white" stroke-width="2"/>',
        ),
      )
      .join("");
  const compact = s.center === "Advanced compact";
  $("#center").innerHTML =
    s.center === "None" || s.center === "Active now" || compact
      ? ""
      : '<div class="live">LIVE</div><time>' +
        fmt(now) +
        "</time>" +
        new Date(wallDate(d) + "T12:00Z").toLocaleDateString("en-US", {
          timeZone: "UTC",
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        }) +
        (next
          ? '<div class="pill">' +
            dot(color(next.j + 2)) +
            "Next · " +
            names[next.j] +
            " " +
            fmt(minute(next.adhanAt)) +
            "</div>"
          : "");
  const rows = [];
  const entries = orderedLayers()
    .filter((l) => !l.hide)
    .map((l) => {
      let hits = [],
        forecast = forecastFor(l);
      if (l.type === 3) hits.push(l.paint[Math.floor((now * l.n) / 1440)]);
      else if (l.type < 2)
        hits = [
          ...new Set(
            (l.type ? forecast : [days[1]]).map((d) =>
              mod(now - d.rise) < mod(d.set - d.rise) ? 0 : 1,
            ),
          ),
        ];
      else
        names.forEach((_, j) => {
          if (
            forecast.some(
              (day) =>
                minuteDistance(now, day.prayers[j].m) <= (l.tolerance ?? 2),
            )
          )
            hits.push(j + 2);
        });
      const d = decorations(l),
        markers = [];
      if (d.points.enabled || d.labels.enabled) {
        const edge = geometry.find((g) => s.rings[g.i] === l).hi;
        // Test the visible hand against the painted point at its actual radius.
        const radius = d.points.enabled ? (6 * d.points.size) / 100 + 1 : 0.8;
        const reach =
          (Math.asin(Math.min(1, (radius + 1.3) / edge)) * 720) / Math.PI;
        for (const { j, m } of prayerMarkers(l, forecast[0]))
          if (minuteDistance(t, m) <= reach || now === m)
            markers.push({
              fill: color(j + 2),
              text: label(j + 2) + " " + fmt(m),
            });
      }
      if (!hits.length && !markers.length) return null;
      const size = l.textSize ?? 13;
      const items =
        l.type === 0 && l.dayMode === "Advanced"
          ? [
              phases(days[1], l).sort(
                (a, b) => mod(now - a.at) - mod(now - b.at),
              )[0],
            ]
          : l.type === 1 && l.transition === "Hard mix" && hits.length === 2
            ? [{ fill: mixColor(l), text: "Day / night" }]
            : hits.map((p) => ({ fill: color(p), text: label(p) }));
      for (const marker of markers) {
        const duplicate = items.findIndex(
          (item) => item.text === marker.text.slice(0, -6),
        );
        if (duplicate >= 0) items.splice(duplicate, 1);
      }
      items.unshift(...markers);
      if (!l.muted)
        for (const item of items) rows.push({ ...item, name: l.name, size });
      return { l, items, size };
    })
    .filter(Boolean);
  if ($("#active")) {
    const active =
      entries
        .map(({ l, items, size }, pos) => {
          const i = s.rings.indexOf(l);
          const control = (action, text, title, disabled) =>
            '<button data-do="' +
            action +
            i +
            '" aria-label="' +
            title +
            " " +
            esc(l.name) +
            '" title="' +
            title +
            '" ' +
            (disabled ? "disabled" : "") +
            ">" +
            text +
            "</button>";
          const action = l.muted ? "Unmute" : "Mute";
          return (
            '<div class="active" data-layer="' +
            i +
            '"><button class="activityLabel" data-do="mute' +
            i +
            '" aria-pressed="' +
            !!l.muted +
            '" title="' +
            action +
            ' in Active now" style="font-size:' +
            size +
            'px">' +
            items
              .map((item) => "<b>" + dot(item.fill) + item.text + "</b>")
              .join("") +
            "<span>" +
            esc(l.name) +
            '</span></button><div class="tools">' +
            control("smaller", "A−", "Decrease text size", size <= 11) +
            control("larger", "A+", "Increase text size", size >= 21) +
            control("raise", "↑", "Move up", pos === 0) +
            control("lower", "↓", "Move down", pos === entries.length - 1) +
            "</div></div>"
          );
        })
        .join("") || "<small>No active layers</small>";
    if ($("#active").dataset.content !== active) {
      $("#active").innerHTML = active;
      $("#active").dataset.content = active;
    }
  }
  if (compact) return compactCenter(rows, entries, now, d, next);
  if (s.center === "Active now") {
    const step = Math.min(30, 138 / Math.max(1, rows.length)),
      top = (-step * rows.length) / 2;
    $("#activeCenter").innerHTML =
      txt("Active now", 17, "#315ff5", top - 15) +
      (rows.length
        ? rows
            .map(({ fill, text, name, size }, i) => {
              const y = top + (i + 0.5) * step;
              return (
                '<g transform="translate(0 ' +
                y +
                ')"><title>' +
                text +
                " · " +
                esc(name) +
                '</title><g transform="translate(-88 0)">' +
                circle(Math.min(5, step * 0.26), fill) +
                "</g>" +
                txt(text, size * Math.min(1, step / 26)).replace(
                  'text-anchor="middle"',
                  'text-anchor="start" x="-77"',
                ) +
                txt(
                  esc(name),
                  (size - 2) * Math.min(1, step / 26),
                  "#60708a",
                ).replace('text-anchor="middle"', 'text-anchor="end" x="92"') +
                "</g>"
              );
            })
            .join("")
        : txt("No active layers", 13, "#60708a", 14));
    for (const node of document.querySelectorAll("#activeCenter text[x]")) {
      const limit = node.getAttribute("x") === "-77" ? 65 : 97;
      const original = node.textContent;
      let n = Math.min(40, original.length);
      while (n > 0 && node.getComputedTextLength() > limit)
        node.textContent = original.slice(0, --n) + "…";
    }
  }
}
const field = (title, k, val, type = "text", attrs = "") =>
    "<label>" +
    title +
    '<input data-key="' +
    k +
    '" type="' +
    type +
    '" value="' +
    esc(val) +
    '" ' +
    attrs +
    "></label>",
  select = (title, k, val, options) =>
    "<label>" +
    title +
    '<select data-key="' +
    k +
    '">' +
    options
      .map(
        (o) =>
          "<option " +
          (o === val ? "selected" : "") +
          ">" +
          esc(o) +
          "</option>",
      )
      .join("") +
    "</select>";
function locationName(p) {
  return (
    {
      58: "Casablanca",
      1: "Rabat",
      104: "Marrakech",
      99: "Meknes",
      14: "Tangier",
      81: "Fez",
      117: "Agadir",
    }[p.key] || p.name
  );
}
const calendar = $("#calendar");
let calendarOpen = false,
  calendarYear,
  calendarToday,
  selectedDate;
const pins = JSON.parse(stored.orbitPins || "{}");
const todayInZone = () => wallDate(new Date());
const longDate = (date) =>
  new Date(date + "T12:00Z").toLocaleDateString("en-US", {
    timeZone: "UTC",
    dateStyle: "full",
  });
const library = JSON.parse(stored.orbitCalendar || '{"clocks":{},"dates":{}}');
let fallback = s,
  activeId = "base",
  clockDay = todayInZone();
function defaultSchedule() {
  return library.clocks[library.defaultId] ? library.defaultId : "base";
}
function scheduleFor(date) {
  return library.dates[date] ?? defaultSchedule();
}
function clockById(id) {
  return library.clocks[id]?.data ?? fallback;
}
function clockColor(id) {
  return clockById(id).scheduleColor ?? library.clocks[id]?.color ?? "#315ff5";
}
function storeLibrary() {
  write({ orbitCalendar: library });
}
function useClock(id) {
  clockDay = todayInZone();
  id = id ?? scheduleFor(clockDay);
  if (activeId === id) return;
  activeId = id;
  s = clockById(id);
  s.zone = fallback.zone;
  s.hourAdjustment = fallback.hourAdjustment;
  s.city = fallback.city;
  history = [];
  future = [];
  edit = -1;
  tab = 0;
  brush = firstCustom;
  cached = "";
}
function dayOffset(date, n) {
  return new Date(Date.parse(date) + 86400000 * n).toISOString().split("T")[0];
}
let pinsOpen = false,
  boardOpen = false;
const mountBoard = createBoard(stored.orbitBoard, write, supportsBlobs);
const tasks = JSON.parse(stored.orbitTasks || "{}");
function taskSummary(date, compact = false) {
  const list = tasks[date] || [];
  if (!list.length) return "";
  const remaining = list.filter((t) => !t.done);
  return `<small class="taskSummary">${list.length - remaining.length}/${list.length} done · ${remaining.length ? (compact ? "" : "Next · ") + esc(remaining[0].text) : "All complete"}</small>`;
}
function taskRows(date) {
  return (tasks[date] || [])
    .map(
      (t, i) =>
        `<div class="taskRow"><button class="taskGrip" data-move="${i}" title="Drag or use arrow keys to reorder" aria-label="Move task ${i + 1} up or down">⠿</button><input type="checkbox" aria-label="${esc(t.text)}" data-index="${i}" ${t.done ? "checked" : ""}><span class="taskText" tabindex="0" title="Double-click or press Enter to edit">${esc(t.text)}</span><button data-remove="${i}" aria-label="Remove task">×</button></div>`,
    )
    .join("");
}
function moveTask(handle, to) {
  const card = handle.closest(".taskCard"),
    from = +handle.dataset.move;
  if (from === to || to < 0 || to >= tasks[card.dataset.date].length) return;
  updateTasks(card, (list) => list.splice(to, 0, list.splice(from, 1)[0]));
  card.querySelectorAll(".taskGrip")[to].focus({ preventScroll: true });
}
calendar.addEventListener("keydown", (e) => {
  if (
    !e.target.matches(".taskGrip") ||
    !["ArrowUp", "ArrowDown"].includes(e.key)
  )
    return;
  e.preventDefault();
  moveTask(e.target, +e.target.dataset.move + (e.key === "ArrowUp" ? -1 : 1));
});
calendar.addEventListener("pointerdown", (e) => {
  const grip = e.target.closest(".taskGrip");
  if (!grip || e.button !== 0 || !e.isPrimary) return;
  const row = grip.parentElement,
    rows = [...row.parentElement.children],
    from = +grip.dataset.move;
  let target = row;
  grip.setPointerCapture(e.pointerId);
  row.classList.add("dragging");
  grip.onpointermove = (event) => {
    target.classList.remove("insertBefore", "insertAfter");
    const y = event.clientY;
    target =
      rows.find((item) => item.getBoundingClientRect().bottom > y) ||
      rows.at(-1);
    if (target !== row)
      target.classList.add(
        rows.indexOf(target) < from ? "insertBefore" : "insertAfter",
      );
  };
  grip.onlostpointercapture = () => {
    row.classList.remove("dragging");
    target.classList.remove("insertBefore", "insertAfter");
    grip.onpointermove = grip.onpointerup = grip.onlostpointercapture = null;
  };
  grip.onpointerup = () => moveTask(grip, rows.indexOf(target));
});
function renderPins() {
  const dates = Object.keys(pins).sort();
  const card = (d) => `<article class="taskCard" data-date="${d}">
 <div class="row"><strong>${longDate(d)}</strong><div class="grow"></div>${btn("pin-" + d, "", "Edit pin", "box")}</div>
 <h3>${esc(pins[d])}</h3><div class="progressText" aria-live="polite">${taskSummary(d)}</div>
 <div class="tasks">${taskRows(d)}</div>
 <form class="taskForm"><input required aria-label="New task" placeholder="Add a task…" autocomplete="off"><button class="box">Add</button></form></article>`;
  const past = dates.filter((d) => d < calendarToday).reverse();
  calendar.innerHTML = `<div class="pinsView"><div class="row"><h2>Pins</h2><div class="grow"></div><input type="date" id="pinDate" aria-label="Pin date" value="${calendarToday}" min="1000-01-01" max="9999-12-31">${btn("newPin", "", "Add pin", "box")}</div>
 ${dates.length ? "" : "<p>Choose a date and add a pin to start a checklist.</p>"}
 ${dates
   .filter((d) => d >= calendarToday)
   .map(card)
   .join("")}
 ${past.length ? "<h3>Past pins</h3>" + past.map(card).join("") : ""}</div>`;
}
function updateTasks(card, change, refreshRows = true) {
  const date = card.dataset.date;
  change((tasks[date] ??= []));
  write({ orbitTasks: tasks });
  card.querySelector(".progressText").innerHTML = taskSummary(date);
  if (refreshRows) card.querySelector(".tasks").innerHTML = taskRows(date);
  refreshCountdown();
}
function editTask(span) {
  const card = span.closest(".taskCard"),
    box = span.previousElementSibling;
  const editor = document.createElement("input");
  editor.className = "taskEditor";
  editor.setAttribute("aria-label", "Edit task");
  editor.value = span.textContent;
  span.replaceWith(editor);
  editor.onkeydown = (e) => {
    if (e.isComposing || !["Enter", "Escape"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "Escape") editor.value = span.textContent;
    editor.blur();
    span.focus();
  };
  editor.onblur = () => {
    const text = editor.value.trim();
    editor.replaceWith(span);
    if (!text || text === span.textContent) return;
    span.textContent = text;
    box.setAttribute("aria-label", text);
    // Keep neighboring controls mounted so a click that saves the edit still reaches them.
    updateTasks(card, (list) => (list[box.dataset.index].text = text), false);
  };
  editor.select();
}
calendar.addEventListener("dblclick", (e) => {
  if (e.target.matches(".taskText")) editTask(e.target);
});
calendar.addEventListener("keydown", (e) => {
  if (e.target.matches(".taskText") && e.key === "Enter") {
    e.preventDefault();
    editTask(e.target);
  }
});
calendar.addEventListener("submit", (e) => {
  if (!e.target.matches(".taskForm")) return;
  e.preventDefault();
  const input = e.target.querySelector("input"),
    text = input.value.trim();
  if (text)
    updateTasks(input.closest(".taskCard"), (list) =>
      list.push({ text, done: false }),
    );
  input.value = "";
  input.focus();
});
calendar.addEventListener("change", (e) => {
  const el = e.target;
  if (!el.matches("[data-index]")) return;
  const card = el.closest(".taskCard");
  updateTasks(card, (list) => (list[el.dataset.index].done = el.checked));
  card
    .querySelectorAll("input[type=checkbox]")
    [el.dataset.index].focus({ preventScroll: true });
});
calendar.addEventListener("click", (e) => {
  const el = e.target.closest("[data-remove]");
  if (el)
    updateTasks(el.closest(".taskCard"), (list) =>
      list.splice(+el.dataset.remove, 1),
    );
});
function refreshCountdown() {
  const header = $("#headerPin");
  if (!header) return;
  header.innerHTML = headerCountdown();
  icons(header);
}
function headerCountdown() {
  const today = todayInZone();
  const upcoming = Object.keys(pins)
    .sort()
    .filter((d) => d >= today);
  const overdue = Object.keys(pins)
    .filter((d) => d < today && tasks[d]?.some((t) => !t.done))
    .sort()
    .reverse();
  const dates = upcoming.concat(overdue);
  if (!dates.length) return "";
  return (
    '<details id="pinPicker"><summary class="pinCountdown" aria-label="Upcoming pins">' +
    icon("pin") +
    "<span>" +
    (upcoming.length ? countdown(upcoming[0], today) : "Unfinished") +
    taskSummary(dates[0], true) +
    "</span>" +
    icon("chevron-down") +
    '</summary><div class="pinMenu"><small>Pins &amp; tasks</small>' +
    dates
      .map((date) =>
        btn(
          "jump-" + date,
          "",
          "<b>" +
            (date < today ? "Overdue" : countdown(date, today)) +
            " · " +
            longDate(date) +
            "</b><span>" +
            esc(pins[date]) +
            "</span>" +
            taskSummary(date),
          "",
          "Open " + date,
        ),
      )
      .join("") +
    "</div></details>"
  );
}
function countdown(date, today = calendarToday) {
  const n = (Date.parse(date) - Date.parse(today)) / 86400000;
  if (!n) return "Today";
  const weeks = Math.floor(n / 7),
    days = n % 7;
  return [
    weeks && (weeks === 1 ? "1 week" : weeks + " weeks"),
    days && (days === 1 ? "1 day" : days + " days"),
  ]
    .filter(Boolean)
    .join(" ");
}
function clockList() {
  return ["base", ...Object.keys(library.clocks)];
}
function clockTools(date) {
  const assigned = library.dates[date];
  return (
    '<hr><label>Clock for this day<select id="assignment"><option value="">No assignment</option>' +
    clockList()
      .map(
        (id) =>
          '<option value="' +
          id +
          '" ' +
          (id === assigned ? "selected" : "") +
          ">" +
          esc(clockById(id).title) +
          (id === defaultSchedule() ? " (default)" : "") +
          "</option>",
      )
      .join("") +
    '<option value="new">New copy of current clock…</option></select></label>' +
    '<label id="newName" hidden>New clock name<input id="clockName" placeholder="Weekend"></label>' +
    '<div class="row">' +
    btn("assignDay", "", "Assign clock", "box") +
    (assigned ? btn("openDay", "pencil", "Edit clock") : "") +
    "</div>" +
    (assigned
      ? '<details class="copyPanel"><summary>Copy clock to other dates</summary><p>Link these dates to ' +
        esc(clockById(assigned).title) +
        '. This replaces clock assignments and keeps all pins.</p><label>From<input type="date" id="copyFrom" min="1000-01-01" max="9999-12-31" required></label><label>Through (optional)<input type="date" id="copyTo" min="1000-01-01" max="9999-12-31"></label>' +
        btn("copyDays", "", "Copy clock", "primary") +
        "</details>"
      : "")
  );
}
function pauseBoard() {
  if (boardOpen)
    calendar.querySelectorAll("video").forEach((video) => video.pause());
}
function openClock(id) {
  useClock(id);
  pauseBoard();
  boardOpen = false;
  pinsOpen = false;
  calendarOpen = false;
  document.body.classList.remove("showCalendar");
  calendar.hidden = true;
  render();
}
useClock();
function renderCalendar() {
  calendarToday = todayInZone();
  refreshCountdown();
  if (boardOpen) return mountBoard(calendar);
  if (pinsOpen) return renderPins();
  calendarYear ??= Number(calendarToday.slice(0, 4));
  const next = Object.keys(pins)
    .sort()
    .find((d) => d >= calendarToday);
  const months = range(12)
    .map((m) => {
      const first = new Date(Date.UTC(calendarYear, m, 1));
      const count = new Date(Date.UTC(calendarYear, m + 1, 0)).getUTCDate();
      const month = first.toLocaleDateString("en-US", {
        month: "long",
        timeZone: "UTC",
      });
      const dates = range(count)
        .map((i) => {
          const date = calendarYear + "-" + pad(m + 1) + "-" + pad(i + 1);
          const note = pins[date],
            id = library.dates[date];
          const link = id
            ? '<i class="clockLine ' +
              (library.dates[dayOffset(date, -1)] === id ? "joinsLeft " : "") +
              (library.dates[dayOffset(date, 1)] === id ? "joinsRight" : "") +
              '" style="background:' +
              clockColor(id) +
              '"></i>'
            : "";

          return (
            '<button data-do="pin-' +
            date +
            '" aria-label="' +
            longDate(date) +
            (note ? ", pinned" : "") +
            '" title="' +
            esc(
              [note || longDate(date), id ? clockById(id).title : ""]
                .filter(Boolean)
                .join(" · "),
            ) +
            '" ' +
            (date === calendarToday ? 'aria-current="date"' : "") +
            ' class="' +
            (note ? "pinned" : "") +
            '">' +
            (i + 1) +
            link +
            "</button>"
          );
        })
        .join("");
      return (
        '<article id="month' +
        m +
        '"><h3>' +
        month +
        '</h3><div class="dates">' +
        ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
          .map((d) => "<span>" + d + "</span>")
          .join("") +
        "<i></i>".repeat((first.getUTCDay() + 6) % 7) +
        dates +
        "</div></article>"
      );
    })
    .join("");
  calendar.innerHTML =
    '<div class="yearView"><div class="row yearNav"><h2>' +
    calendarYear +
    "</h2>" +
    btn("prevYear", "chevron-left", "", "box", "Previous year") +
    btn("nextYear", "chevron-right", "", "box", "Next year") +
    '<div class="grow"></div>' +
    btn("thisYear", "", "Today", "box") +
    "</div>" +
    (next
      ? btn(
          "pin-" + next,
          "pin",
          "<div><b>Next pin · " +
            (countdown(next) + " · ") +
            longDate(next) +
            "</b><div>" +
            esc(pins[next]) +
            "</div></div>",
          "nextPin",
          "Edit next pin",
        )
      : '<div class="nextPin row">' +
        icon("pin") +
        "<div><b>No upcoming pins</b><div>Select a day to add a note.</div></div></div>") +
    '<div class="clockList"><b>Clocks</b>' +
    clockList()
      .map((id) =>
        btn(
          "openClock-" + id,
          "",
          dot(clockColor(id)) +
            esc(clockById(id).title) +
            (id === defaultSchedule() ? " · Default" : ""),
          "box",
          "Edit this clock",
        ),
      )
      .join("") +
    "</div>" +
    '<div class="months">' +
    months +
    "</div></div>";
  icons();
}
function editPin(date) {
  selectedDate = date;
  dialog.innerHTML =
    row("<h3>" + longDate(date) + "</h3>", btn("close", "x")) +
    '<label>Pin note<textarea id="pinNote" rows="3" placeholder="What do you want to remember?">' +
    esc(pins[date] || "") +
    '</textarea></label><div class="row">' +
    (pins[date] ? btn("deletePin", "trash-2", "Delete") : "") +
    '<div class="grow"></div>' +
    btn("close", "", "Cancel") +
    btn("savePin", "pin", "Save pin", "primary") +
    "</div>" +
    clockTools(date);
  $("#assignment").onchange = () => {
    $("#newName").hidden = $("#assignment").value !== "new";
  };
  icons();
  dialog.showModal();
  $("#pinNote").focus();
}
function calendarAction(action) {
  if (action.startsWith("jump-")) {
    const date = action.slice(5);
    calendarYear = Number(date.slice(0, 4));
    calendarAction("calendarToggle");
    renderCalendar();
    $('.dates [data-do="pin-' + date + '"]').scrollIntoView({
      block: "center",
    });
    editPin(date);
    return true;
  }
  if (action === "clockView") {
    if (calendarOpen || activeId !== scheduleFor(todayInZone())) openClock();
    return true;
  }
  if (action === "newPin") {
    const date = $("#pinDate");
    if (date.value && date.reportValidity()) editPin(date.value);
    return true;
  }
  if (["calendarToggle", "pinsView", "boardView"].includes(action)) {
    if (
      !calendarOpen ||
      pinsOpen !== (action === "pinsView") ||
      boardOpen !== (action === "boardView")
    ) {
      pauseBoard();
      boardOpen = action === "boardView";
      pinsOpen = action === "pinsView";
      calendar.scrollTop = 0;
      calendarOpen = true;
      document.body.classList.add("showCalendar");
      calendar.hidden = false;
      render();
    }
    return true;
  }
  if (!calendarOpen) return false;
  if (action.startsWith("openClock-") || action === "openDay") {
    dialog.close();
    openClock(
      action === "openDay" ? library.dates[selectedDate] : action.slice(10),
    );
    return true;
  }
  if (action === "assignDay" || action === "copyDays") {
    if (action === "assignDay") {
      let id = $("#assignment").value;
      if (id === "new") {
        const title = $("#clockName").value.trim();
        if (!title) {
          $("#clockName").focus();
          return true;
        }
        id = "c" + Date.now();
        library.clocks[id] = {
          color:
            "hsl(" +
            ((Object.keys(library.clocks).length * 137 + 165) % 360) +
            " 65% 42%)",
          data: { ...structuredClone(s), title, scheduleColor: undefined },
        };
      }
      if (id) library.dates[selectedDate] = id;
      else delete library.dates[selectedDate];
    } else {
      const from = $("#copyFrom"),
        to = $("#copyTo");
      if (!from.reportValidity()) return true;
      to.min = from.value;
      if (!to.reportValidity()) return true;
      const end = to.value || from.value;
      const n = (Date.parse(end) - Date.parse(from.value)) / 86400000 + 1;
      if (n > 3660) {
        to.setCustomValidity("Choose up to 3,660 days per copy.");
        to.reportValidity();
        to.setCustomValidity("");
        return true;
      }
      for (let i = 0; i < n; i++)
        library.dates[dayOffset(from.value, i)] = library.dates[selectedDate];
    }
    storeLibrary();
    const draft = $("#pinNote").value;
    dialog.close();
    renderCalendar();
    if (draft !== (pins[selectedDate] || "")) {
      editPin(selectedDate);
      $("#pinNote").value = draft;
    }
    return true;
  }
  if (action.startsWith("pin-")) {
    editPin(action.slice(4));
    return true;
  }
  if (["prevYear", "nextYear", "thisYear"].includes(action)) {
    calendarYear =
      action === "thisYear"
        ? Number(calendarToday.slice(0, 4))
        : Math.min(
            9999,
            Math.max(1000, calendarYear + (action === "prevYear" ? -1 : 1)),
          );
    renderCalendar();
    if (action === "thisYear")
      $('[aria-current="date"]').scrollIntoView({ block: "center" });
    return true;
  }
  if (action === "savePin" || action === "deletePin") {
    const input = $("#pinNote");
    if (action === "savePin") {
      if (!input.value.trim()) {
        input.focus();
        input.placeholder = "Enter a note before saving";
        return true;
      }
      pins[selectedDate] = input.value.trim();
    } else {
      if (
        tasks[selectedDate]?.length &&
        !confirm("Delete this pin and its checklist?")
      )
        return true;
      delete tasks[selectedDate];

      delete pins[selectedDate];
    }
    write(
      action === "deletePin"
        ? { orbitPins: pins, orbitTasks: tasks }
        : { orbitPins: pins },
    );
    dialog.close();
    renderCalendar();
    return true;
  }
  return false;
}
function render() {
  hideSegment();
  draw();
  $("header").innerHTML =
    '<svg width="36" height="36" viewBox="-20 -20 40 40">' +
    [17, 11, 5]
      .map((r, i) =>
        arc(
          90 + i * 230,
          1380 + i * 230,
          r,
          4.2,
          "#315ff5",
          'stroke-linecap="round"',
        ),
      )
      .join("") +
    '</svg><strong>Orbit</strong><i class="divider"></i>' +
    '<div class="schedulePicker">' +
    btn(
      "rename",
      "",
      dot(clockColor(activeId)) +
        "<span>" +
        esc(s.title) +
        "</span>" +
        icon("pencil"),
      "",
      "Rename or recolor schedule",
    ) +
    btn("schedules", "chevron-down", "", "", "Schedules") +
    '<div id="scheduleMenu" hidden></div></div>' +
    '<div id="headerPin">' +
    headerCountdown() +
    "</div>" +
    '<div class="grow"></div>' +
    '<nav class="viewSwitch">' +
    btn(
      "clockView",
      "clock",
      "<span>Clock</span>",
      calendarOpen ? "" : "selected",
      "Clock for today",
    ) +
    btn(
      "calendarToggle",
      "calendar-days",
      "<span>Calendar</span>",
      calendarOpen && !pinsOpen && !boardOpen ? "selected" : "",
      "Calendar editor",
    ) +
    btn(
      "pinsView",
      "pin",
      "<span>Pins</span>",
      pinsOpen ? "selected" : "",
      "Pins",
    ) +
    btn(
      "boardView",
      "sticky-note",
      "<span>Whiteboard</span>",
      boardOpen ? "selected" : "",
      "Whiteboard",
    ) +
    "</nav>" +
    btn(
      "location",
      "map-pin",
      esc(locationName(place)) +
        '<span class="hide"> · ' +
        esc(
          new Intl.DateTimeFormat("en", {
            timeZone: s.zone,
            timeZoneName: "shortOffset",
          })
            .formatToParts()
            .find((p) => p.type === "timeZoneName").value,
        ) +
        (shiftHours() ? " " + s.hourAdjustment : "") +
        "</span>" +
        icon("chevron-down"),
      "box",
    ) +
    btn("settings", "settings-2", "", "box", "Prayer and chime settings") +
    btn("export", "download", '<span class="hide">Export</span>', "primary");
  if (calendarOpen) renderCalendar();
  $("#zoom").innerHTML =
    btn("minus", "minus") +
    '<span id="zoomValue" title="Scroll to zoom · Middle-drag to pan">' +
    Math.round(z * 100) +
    "%</span>" +
    btn("plus", "plus") +
    '<i class="divider"></i>' +
    btn("fit", "maximize", "", "", "Fit clock") +
    '<i class="divider"></i>' +
    btn("undo", "undo-2") +
    btn("redo", "redo-2");
  $("[data-do=undo]").disabled = !history.length;
  $("[data-do=redo]").disabled = !future.length;
  let html =
    (activeId !== scheduleFor(todayInZone())
      ? btn("clockView", "arrow-left", "Return to today", "box") +
        "<p>Editing " +
        esc(s.title) +
        " for all linked dates.</p>"
      : "") +
    '<div class="tabs">' +
    btn("layers", "layers", "Layers", !tab ? "on" : "") +
    btn("legend", "palette", "Legend", tab ? "on" : "") +
    "</div>";
  if (tab) {
    function swatch(i) {
      const picker =
        '<input type="color" aria-label="Change ' +
        label(i) +
        ' color" data-key="palette.' +
        i +
        '.color" value="' +
        color(i) +
        '">';
      return (
        '<div class="row" style="margin:8px 0">' +
        picker +
        (i < firstCustom
          ? "<span>" + label(i) + "</span>"
          : '<input aria-label="Custom color name" data-key="palette.' +
            i +
            '.name" value="' +
            label(i) +
            '">' +
            btn(
              "deleteColor" + i,
              "trash-2",
              "",
              "",
              "Delete " + s.palette[i].name,
            )) +
        "</div>"
      );
    }
    html +=
      (edit >= 0 ? btn("edit" + edit, "arrow-left", "Back to layer") : "") +
      row("<h3>Custom</h3>", btn("newcolor", "plus", "Add color", "box")) +
      (s.palette.length === firstCustom
        ? "<p>Add a color to paint your schedule.</p>"
        : "<p>Deleting a color resets its segments to Unplanned.</p>" +
          s.palette
            .slice(firstCustom)
            .map((_, i) => swatch(firstCustom + i))
            .join("")) +
      "<hr><h3>Built-in</h3><p>Choose a swatch to change its color across all layers.</p>" +
      builtIns.map((_, i) => swatch(i)).join("");
  } else if (edit < 0) {
    html +=
      row(
        "<h3>Clock layers</h3>",
        btn("settings", "sliders-horizontal", "", "", "Forecast and prayers"),
      ) +
      select("Center circle", "center", s.center ?? "Default clock", [
        "Default clock",
        "Active now",
        "Advanced compact",
        "None",
      ]) +
      btn("dial", "sliders-horizontal", "Outer scale & overlay", "box") +
      s.rings
        .map((l, i) => {
          let colors = (
            l.type < 2 ? [1, 0] : l.type === 2 ? [2, 3, 4, 5, 6] : l.paint
          ).map(
            (p, k, a) =>
              color(p) +
              " " +
              (k * 100) / a.length +
              "% " +
              ((k + 1) * 100) / a.length +
              "%",
          );
          return (
            '<div class="layer" draggable="true" data-index="' +
            i +
            '" data-do="edit' +
            i +
            '" style="opacity:' +
            (l.hide ? 0.55 : 1) +
            '">' +
            icon("grip-vertical") +
            '<div class="ring" style="background:conic-gradient(' +
            colors.join(",") +
            ')"></div><div class="grow"><b>' +
            esc(l.name) +
            "</b><small>" +
            (!l.type
              ? l.dayMode === "Advanced"
                ? "Today · Advanced"
                : "Today · Sun & moon"
              : l.type < 3
                ? s.days + " days · " + (l.startDate ?? "Today")
                : l.n +
                  " segments" +
                  (decorations(l).labels.enabled
                    ? " · Prayers"
                    : decorations(l).points.enabled
                      ? " · Prayer points"
                      : "")) +
            "</small></div>" +
            btn(
              "hide" + i,
              l.hide ? "eye-off" : "eye",
              "",
              "",
              "Toggle visibility",
            ) +
            btn("edit" + i, "chevron-right", "", "", "Edit layer") +
            "</div>"
          );
        })
        .join("") +
      btn("add", "plus", "Add layer", "add") +
      '<hr><div class="row" style="color:#315ff5">' +
      icon("activity") +
      '<h3 style="color:#172136">Active now</h3></div><small>Click a label to mute or restore it here and in the clock center.</small><div id="active"></div><hr>' +
      row(
        icon("sun") + " " + fmt(days[1].rise) + "  ·  " + fmt(days[1].set),
        '<small style="text-transform:capitalize">' +
          esc(moon) +
          " moon</small>",
      ) +
      "<small>" +
      esc(prayerMethod()) +
      (customKeys().length ? " · Custom" : "") +
      " · Calculated prayers</small>";
  } else {
    let l = s.rings[edit],
      k = "rings." + edit + ".";
    html +=
      row(
        btn("back", "arrow-left", "All layers"),
        btn("in", "arrow-up", "", "", "Move inward") +
          btn("out", "arrow-down", "", "", "Move outward"),
      ) +
      field("Layer name", k + "name", l.name) +
      select("Fill", k + "type", types[l.type], types);
    if (l.type === 1 || l.type === 2) html += forecastDates(l, k);
    if (l.type === 2)
      html +=
        field(
          "Forecast tolerance (± minutes)",
          k + "tolerance",
          l.tolerance ?? 2,
          "number",
          'min="0" max="60" step="1"',
        ) +
        "<small>Each day adds a window around its adjusted prayer time. Darker areas overlap more often. Zero draws exact minute marks. The bold line marks the first day.</small>";
    if (l.type === 0) {
      html += select(
        "Day & night mode",
        k + "dayMode",
        l.dayMode ?? "Standard",
        ["Standard", "Advanced"],
      );
      html += select(
        "Night divisions",
        k + "nightLines",
        l.nightLines ?? "Off",
        ["Off", "Thirds", "Half", "Both"],
      );
      if (l.nightLines && l.nightLines !== "Off")
        html +=
          select("From sunset until", k + "nightEnd", l.nightEnd ?? "Sunrise", [
            "Sunrise",
            "Fajr",
          ]) +
          "<small>White marks the thirds. Gold marks the midpoint. Fajr uses the unadjusted adhan.</small>";
      if (l.dayMode === "Advanced") {
        const events = phases(days[1], l);
        html +=
          "<p>" +
          events.map((e) => e.title + " " + fmt(e.at)).join(" · ") +
          "</p>" +
          (!events.some((e) => e.title === "Fajr")
            ? "<small>Dawn requires Fajr between sunset and sunrise.</small>"
            : "") +
          field(
            "Evening starts at solar altitude (°)",
            k + "eveningAngle",
            l.eveningAngle ?? 6,
            "number",
            'min="0" max="20" step="0.1"',
          ) +
          "<small>As the sun descends, a higher angle starts evening earlier.</small>" +
          field("Evening", k + "evening", l.evening ?? "#ef8070", "color") +
          row(
            field("Dawn", k + "dawn", l.dawn ?? "#bb9adc", "color"),
            field(
              "Afternoon",
              k + "afternoon",
              l.afternoon ?? "#ffa653",
              "color",
            ),
          );
      }
    }
    if (l.type === 1) {
      html += select(
        "Day / night overlap",
        k + "transition",
        l.transition ?? "Blur",
        ["Blur", "Hard mix"],
      );
      if (l.transition === "Hard mix")
        html +=
          field("Overlap color", k + "mixColor", mixColor(l), "color") +
          "<small>One solid color marks times that are daylight on some forecast days and night on others.</small>";
    }
    if (l.type === 3) {
      html +=
        field("Segments", k + "n", l.n, "number", 'min="1" max="288"') +
        (s.palette.length > firstCustom
          ? '<label>Custom paint color<select data-key="brush">' +
            s.palette
              .slice(firstCustom)
              .map(
                (p, j) =>
                  '<option value="' +
                  (firstCustom + j) +
                  '" ' +
                  (firstCustom + j === brush ? "selected" : "") +
                  ">" +
                  esc(p.name) +
                  "</option>",
              )
              .join("") +
            '</select></label><div class="row">' +
            dot(color(brush)) +
            btn("fill", "", "Fill all", "box") +
            btn("legend", "palette", "Edit colors") +
            "</div>"
          : btn("legend", "plus", "Add custom color", "box")) +
        btn("clearAll", "", "Clear all to Unplanned") +
        '<small>Click to paint. Right-click here or on the dial to reset a segment to Unplanned.</small><div class="paint">' +
        l.paint
          .map((p, j) =>
            btn(
              "paint" + j,
              "",
              j + 1,
              "",
              fmt((j * 1440) / l.n) +
                " – " +
                fmt(((j + 1) * 1440) / l.n) +
                " · " +
                s.palette[p].name,
            ).replace(
              "<button",
              '<button style="background:' +
                color(p) +
                ";color:" +
                (parseInt(color(p).slice(1, 3), 16) < 100
                  ? "white"
                  : "#182438") +
                '"',
            ),
          )
          .join("") +
        "</div>";
    } else html += btn("legend", "palette", "Edit fill colors", "box");
    html +=
      field(
        "Absolute width (dial units)",
        k + "w",
        l.w,
        "number",
        'min="1" max="500" step="any"',
      ) +
      field(
        "Adjust width",
        k + "w",
        l.w,
        "range",
        'min="1" max="' + Math.max(100, l.w) + '"',
      ) +
      row(
        field(
          "Stroke width",
          k + "size",
          l.size,
          "number",
          'min="0" max="8" step=".5"',
        ),
        field("Stroke", k + "stroke", l.stroke, "color"),
      ) +
      decorationEditor(l, k) +
      btn(
        "settings",
        "settings-2",
        "Forecast, prayer & chime settings",
        "box",
      ) +
      "<hr>" +
      btn("remove", "trash-2", "Remove layer");
  }
  panel.innerHTML = html;
  tick();
  icons();
}
function modal(title, body) {
  dialog.innerHTML =
    row("<h3>" + title + "</h3>", btn("close", "x")) +
    body +
    btn("close", "", "Done", "primary");
  icons();
  dialog.showModal();
}
function settings() {
  modal(
    "Clock settings",
    select(
      "Calculation preset",
      "method",
      prayerMethod(),
      Object.keys(methods),
    ) +
      presetEditor() +
      (prayerMethod() === habous
        ? "<small>Calculated locally using the Moroccan Habous method. No live ministry feed.</small>"
        : select("Asr calculation", "asrMethod", s.asrMethod ?? standardAsr, [
            standardAsr,
            "Hanafi (two shadow lengths)",
          ])) +
      "<p>The live clock shows the next adhan from this preset. Custom angles, anchors and offsets apply to the rings and forecasts. Check your local timetable.</p>" +
      field("Forecast days", "days", s.days, "number", 'min="1" max="365"') +
      "<p>Rules affect all prayer rings. Clock degrees rotate by 4 minutes per degree. Altitudes use the local horizon. If no crossing occurs, the calculated prayer is used.</p>" +
      s.rules
        .map((r, j) => {
          let k = "rules." + j + ".";
          return (
            '<details><summary style="cursor:pointer;padding:12px 0">' +
            dot(color(j + 2)) +
            " " +
            names[j] +
            " " +
            fmt(days[1].prayers[j].m) +
            (days[1].prayers[j].missing ? " · No crossing" : "") +
            "</summary>" +
            select("Anchor", k + "base", r.base, [
              "Prayer",
              "Fixed time",
              "Sunrise",
              "Sunset",
              "Daytime %",
              "Nighttime %",
              "Clock degrees",
              "Sun rising °",
              "Sun setting °",
              "Moon rising °",
              "Moon setting °",
            ]) +
            (r.base === "Fixed time"
              ? field("Time", k + "time", r.time, "time")
              : r.base.endsWith("%")
                ? field(
                    "Percentage (0–100)",
                    k + "percent",
                    r.percent ?? 50,
                    "number",
                    'min="0" max="100" step="any"',
                  ) +
                  "<small>" +
                  (r.base === "Daytime %"
                    ? "0% sunrise · 100% sunset"
                    : j === 0
                      ? "0% previous sunset · 100% today’s sunrise"
                      : "0% sunset · 100% next sunrise") +
                  ". 50% is halfway through.</small>"
                : r.base.includes("°") || r.base === "Clock degrees"
                  ? field(
                      "Degrees",
                      k + "value",
                      r.value,
                      "number",
                      'min="-90" max="90" step=".1"',
                    )
                  : "") +
            field(
              "Minute adjustment",
              k + "offset",
              r.offset,
              "number",
              'min="-720" max="720"',
            ) +
            "</details>"
          );
        })
        .join(""),
  );
  dialog.firstElementChild.after(chime.panel);
}
function save() {
  if (activeId === "base") fallback = s;
  else {
    library.clocks[activeId].data = s;
    fallback.zone = s.zone;
    fallback.hourAdjustment = s.hourAdjustment;
    fallback.city = s.city;
  }
  write(
    activeId === "base"
      ? { orbit1: fallback }
      : { orbitCalendar: library, orbit1: fallback },
  );
  render();
}
function change(fn) {
  history.push(JSON.stringify(s));
  if (history.length > 60) history.shift();
  future = [];
  fn();
  save();
}
document.onchange = (e) => {
  let el = e.target,
    path = el.dataset.key;
  if (el.id === "defaultSchedule") {
    library.defaultId = el.value;
    storeLibrary();
    useClock();
    render();
    return;
  }
  if (!path) return;
  if (el.type === "date") {
    if (!el.validity.valid) return;
    change(() => {
      if (el.value) s.rings[edit].startDate = el.value;
      else delete s.rings[edit].startDate;
    });
    return;
  }
  if (el.type === "checkbox") {
    const d = decorations(s.rings[edit])[path.split(".")[3]];
    change(() => (d.enabled = el.checked));
    return;
  }
  if (path === "brush") {
    brush = Number(el.value);
    render();
    return;
  }
  if (path.startsWith("angles.") && el.type === "number") {
    const key = path.split(".")[1];
    if (!el.value) el.value = defaultsForMethod()[key];
    el.value = Math.max(+el.min, Math.min(+el.max, +el.value));
  }
  if (path.endsWith(".percent") && !el.value.trim()) el.value = 50;
  if (!el.value.trim()) {
    render();
    return;
  }
  let keys = path.split("."),
    last = keys.pop(),
    o = keys.reduce((v, k) => v[k], s);
  let v =
    el.type === "number" || el.type === "range"
      ? Math.max(+el.min, Math.min(+el.max, +el.value))
      : el.value;
  if (last === "percent") el.value = v;
  if (["days", "n", "tolerance"].includes(last)) v = Math.round(v);
  change(() => {
    if (last === "n")
      o.paint = range(v).map((i) => o.paint[Math.floor((i * o.n) / v)]);
    if (path === "method") delete s.angles;
    if (path.startsWith("angles.")) (s.angles ??= {})[last] = v;
    else o[last] = last === "type" ? el.selectedIndex : v;
  });
  if (path.startsWith("angles.") && last !== "mode") {
    $("#presetState").textContent = customKeys().length
      ? "Custom settings"
      : "Preset defaults";
    dialog.querySelectorAll("summary").forEach((el, j) => {
      const p = days[1].prayers[j];
      el.innerHTML =
        dot(color(j + 2)) +
        " " +
        names[j] +
        " " +
        fmt(p.m) +
        (p.missing ? " · No crossing" : "");
    });
  }
  if (path === "method" || path === "asrMethod" || path === "angles.mode") {
    const expanded = Array.from(
      dialog.querySelectorAll("details"),
      (d) => d.open,
    );
    settings();
    dialog
      .querySelectorAll("details")
      .forEach((d, i) => (d.open = expanded[i]));
  }
  if (path.startsWith("rules.") && last !== "base") {
    let j = +path.split(".")[1],
      p = days[1].prayers[j];
    dialog.querySelectorAll("summary")[j].innerHTML =
      dot(color(j + 2)) +
      " " +
      names[j] +
      " " +
      fmt(p.m) +
      (p.missing ? " · No crossing" : "");
  }
  if (path.startsWith("rules.") && last === "base") {
    settings();
    dialog.querySelectorAll("details")[+path.split(".")[1]].open = true;
  }
};
function move(a, b) {
  if (b >= 0 && b < s.rings.length)
    change(() => {
      s.rings.splice(b, 0, ...s.rings.splice(a, 1));
      if (edit >= 0) edit = b;
    });
}
let dragging;
panel.ondragstart = (e) =>
  (dragging = +e.target.closest(".layer").dataset.index);
panel.ondragover = (e) => e.preventDefault();
panel.ondrop = (e) => {
  e.preventDefault();
  let target = e.target.closest(".layer");
  if (target) move(dragging, +target.dataset.index);
};
const stage = $("#stage"),
  viewport = stage.parentElement;
let panX = 0,
  panY = 0,
  pan = null;
function applyView() {
  stage.style.transform =
    "translate(" + panX + "px," + panY + "px) scale(" + z + ")";
  $("#zoomValue").textContent = Math.round(z * 100) + "%";
}
function zoomAt(value, x = 0, y = 0) {
  const next = Math.min(2, Math.max(Math.min(0.5, fitZoom), value));
  panX = x + ((panX - x) * next) / z;
  panY = y + ((panY - y) * next) / z;
  z = next;
  applyView();
}
viewport.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    const box = viewport.getBoundingClientRect();
    const delta =
      e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? box.height : 1);
    zoomAt(
      z * Math.exp(-delta * 0.0015),
      e.clientX - box.left - box.width / 2,
      e.clientY - box.top - box.height / 2,
    );
  },
  { passive: false },
);
viewport.addEventListener("mousedown", (e) => {
  if (e.button === 1) e.preventDefault();
});
viewport.addEventListener("pointerdown", (e) => {
  if (e.button !== 1) return;
  viewport.setPointerCapture(e.pointerId);
  pan = { id: e.pointerId, x: e.clientX, y: e.clientY };
  viewport.style.cursor = "grabbing";
});
viewport.addEventListener("pointermove", (e) => {
  if (pan?.id !== e.pointerId) return;
  panX += e.clientX - pan.x;
  panY += e.clientY - pan.y;
  pan.x = e.clientX;
  pan.y = e.clientY;
  applyView();
});
viewport.addEventListener("lostpointercapture", (e) => {
  if (pan?.id === e.pointerId) {
    pan = null;
    viewport.style.cursor = "";
  }
});
panel.oncontextmenu = (e) => {
  const button = e.target.closest(".paint [data-do]");
  if (!button) return;
  e.preventDefault();
  change(
    () => (s.rings[edit].paint[Number(button.dataset.do.slice(5))] = unplanned),
  );
};
const tip = document.createElement("div");
tip.id = "segmentTip";
tip.hidden = true;
tip.setAttribute("role", "tooltip");
tip.innerHTML = "<b></b><div></div>";
document.body.append(tip);
function hideSegment() {
  tip.hidden = true;
}
function ringAt(e) {
  let pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      face.getScreenCTM().inverse(),
    ),
    r = Math.hypot(pt.x, pt.y),
    g = geometry.find((g) => r >= g.lo && r <= g.hi);
  if (!g) return;
  const l = s.rings[g.i];
  const segment = Math.floor(
    (mod((Math.atan2(pt.x, -pt.y) * 720) / Math.PI) * l.n) / 1440,
  );
  return { g, l, segment };
}
face.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || e.buttons || pan) return hideSegment();
  const hit = ringAt(e);
  if (hit?.l.type !== 3) return hideSegment();
  const { l, segment } = hit;
  const entry = s.palette[l.paint[segment]];
  tip.firstChild.textContent = entry.name;
  tip.lastChild.textContent =
    l.name +
    " · " +
    fmt((segment * 1440) / l.n) +
    " – " +
    fmt(((segment + 1) * 1440) / l.n);
  tip.style.borderLeftColor = entry.color;
  tip.hidden = false;
  tip.style.left =
    Math.max(6, Math.min(e.clientX + 15, innerWidth - tip.offsetWidth - 6)) +
    "px";
  tip.style.top =
    Math.max(
      6,
      e.clientY + tip.offsetHeight + 18 > innerHeight
        ? e.clientY - tip.offsetHeight - 12
        : e.clientY + 15,
    ) + "px";
});
face.addEventListener("pointerleave", hideSegment);
viewport.addEventListener("pointerdown", hideSegment);
viewport.addEventListener("wheel", hideSegment);
window.addEventListener("blur", hideSegment);
face.oncontextmenu = face.onclick = (e) => {
  const hit = ringAt(e);
  if (!hit) return;
  const { g, l, segment } = hit;
  const clear = e.type === "contextmenu";
  if (clear && l.type !== 3) return;
  if (clear) e.preventDefault();
  if (clear || (edit === g.i && !tab && l.type === 3)) {
    if (!clear && !s.palette[brush]) {
      tab = 1;
      render();
      panel.scrollTop = 0;
      return;
    }
    change(() => (l.paint[segment] = clear ? unplanned : brush));
  } else {
    tab = 0;
    edit = g.i;
    render();
    panel.scrollTop = 0;
  }
};
function scheduleForm(create) {
  const canvas = document.createElement("canvas").getContext("2d");
  canvas.fillStyle = clockColor(activeId);
  dialog.innerHTML =
    row(
      "<h3>" + (create ? "Add schedule" : "Edit schedule") + "</h3>",
      btn("close", "x"),
    ) +
    '<label>Schedule name<input id="scheduleName" required maxlength="90" value="' +
    (create ? "" : esc(s.title)) +
    '"></label><label>Calendar color<input id="scheduleColor" type="color" value="' +
    (create ? "#119d82" : canvas.fillStyle) +
    '"></label>' +
    (create
      ? "<p>Start with an independent copy of the current schedule.</p>"
      : "") +
    btn(
      create ? "createSchedule" : "saveSchedule",
      "",
      "Save schedule",
      "primary",
    );
  icons();
  dialog.showModal();
  $("#scheduleName").select();
}
function assignmentRanges(id) {
  const ranges = [];
  for (const date of Object.keys(library.dates).sort()) {
    if (library.dates[date] !== id) continue;
    const previous = ranges.at(-1);
    if (previous && dayOffset(previous.end, 1) === date) previous.end = date;
    else ranges.push({ start: date, end: date });
  }
  return ranges.map(({ start, end }) =>
    start === end ? start : start + " – " + end,
  );
}
function scheduleAction(a) {
  const menu = $("#scheduleMenu");
  if (a === "schedules") {
    menu.hidden = !menu.hidden;
    if (!menu.hidden) {
      menu.innerHTML =
        "<small>Schedules</small>" +
        clockList()
          .map(
            (id) =>
              '<div class="row">' +
              btn(
                "switch-" + id,
                "",
                dot(clockColor(id)) +
                  "<span>" +
                  esc(clockById(id).title) +
                  (id === defaultSchedule() ? " · Default" : "") +
                  "</span>",
                id === activeId ? "selected" : "",
                "Open schedule",
              ) +
              (id === "base" || id === defaultSchedule()
                ? ""
                : btn(
                    "removeSchedule-" + id,
                    "trash-2",
                    "",
                    "",
                    "Remove " + clockById(id).title,
                  )) +
              "</div>",
          )
          .join("") +
        '<label>Default schedule<select id="defaultSchedule">' +
        clockList()
          .map(
            (id) =>
              '<option value="' +
              id +
              '" ' +
              (id === defaultSchedule() ? "selected" : "") +
              ">" +
              esc(clockById(id).title) +
              "</option>",
          )
          .join("") +
        "</select><small>Used on days without an assignment.</small></label>" +
        btn("addSchedule", "plus", "Add schedule", "add") +
        btn("rename", "pencil", "Edit name & color");
      icons();
    }
    return true;
  }
  if (!a) return false;
  menu.hidden = true;
  if (a.startsWith("switch-")) {
    openClock(a.slice(7));
    return true;
  }
  if (a === "addSchedule") {
    scheduleForm(true);
    return true;
  }
  if (a === "saveSchedule" || a === "createSchedule") {
    const input = $("#scheduleName"),
      title = input.value.trim(),
      scheduleColor = $("#scheduleColor").value;
    if (!title) {
      input.focus();
      return true;
    }
    dialog.close();
    if (a === "saveSchedule")
      change(() => Object.assign(s, { title, scheduleColor }));
    else {
      const id = "c" + Date.now();
      library.clocks[id] = {
        data: { ...structuredClone(s), title, scheduleColor },
      };
      storeLibrary();
      openClock(id);
    }
    return true;
  }
  if (a.startsWith("removeSchedule-")) {
    const id = a.split("-")[1],
      ranges = assignmentRanges(id);
    dialog.innerHTML =
      row(
        "<h3>Remove " + esc(clockById(id).title) + "?</h3>",
        btn("close", "x"),
      ) +
      (ranges.length
        ? '<p>This schedule is assigned to the following dates. They will return to the default schedule. Pins will stay in place.</p><div class="usedDates">' +
          ranges.join("<br>") +
          "</div>"
        : "<p>This schedule is not assigned to any dates.</p>") +
      '<p>Removal cannot be undone.</p><div class="row">' +
      btn("close", "", "Cancel", "box") +
      btn("confirmRemove-" + id, "trash-2", "Remove schedule", "primary") +
      "</div>";
    icons();
    dialog.showModal();
    return true;
  }
  if (a.startsWith("confirmRemove-")) {
    const id = a.split("-")[1];
    if (!library.clocks[id]) return true;
    for (const date in library.dates)
      if (library.dates[date] === id) delete library.dates[date];
    delete library.clocks[id];
    storeLibrary();
    if (activeId === id) useClock();
    dialog.close();
    render();
    return true;
  }
  return false;
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    $("#scheduleMenu").hidden = true;
    $("#pinPicker")?.removeAttribute("open");
  }
});
document.onclick = (e) => {
  if (!e.target.closest("#pinPicker")) $("#pinPicker")?.removeAttribute("open");
  if (!e.target.closest(".schedulePicker")) $("#scheduleMenu").hidden = true;
  let a = e.target.closest("[data-do]")?.dataset.do;
  if (scheduleAction(a) || !a || calendarAction(a)) return;
  let i = Number(a.match(/\d+/)?.[0]),
    l = s.rings[edit];
  if (/^(mute|larger|smaller|raise|lower)\d+$/.test(a)) {
    const layer = s.rings[i],
      el = e.target.closest(".active");
    const neighbor = a.startsWith("raise")
      ? el.previousElementSibling
      : el.nextElementSibling;
    change(() => {
      if (a.startsWith("mute")) layer.muted = !layer.muted;
      else if (a.startsWith("larger") || a.startsWith("smaller"))
        layer.textSize =
          (layer.textSize ?? 13) + (a.startsWith("larger") ? 2 : -2);
      else if (neighbor) {
        const other = s.rings[+neighbor.dataset.layer];
        orderedLayers().forEach((ring, index) => (ring.priority = index));
        [layer.priority, other.priority] = [other.priority, layer.priority];
      }
    });
    return;
  }
  if (a === "rolling") {
    change(() => delete l.startDate);
    return;
  }
  if (a === "resetAngles") {
    change(() => delete s.angles);
    settings();
    return;
  }
  if (a === "dial")
    modal(
      "Outer scale & overlay",
      select("Outer scale", "scale", s.scale ?? "15 min", intervals) +
        select("Overlay spacing", "grid", s.grid ?? "Off", intervals) +
        "<small>Radial lines cross the rings even when the outer scale is off.</small>" +
        field(
          "Overlay opacity (%)",
          "gridOpacity",
          s.gridOpacity ?? 22,
          "range",
          'min="1" max="100"',
        ) +
        field("Overlay color", "gridColor", s.gridColor ?? "#182640", "color"),
    );
  else if (a === "close") dialog.close();
  else if (a === "rename") scheduleForm(false);
  else if (a === "location")
    modal(
      "Location & time zone",
      '<label>Moroccan prayer location<select data-key="city">' +
        places
          .map(
            (p) =>
              '<option value="' +
              p.key +
              '" ' +
              (s.city === p.key ? "selected" : "") +
              ">" +
              esc(locationName(p)) +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        select("Display time zone", "zone", s.zone, [
          "UTC",
          ...Intl.supportedValuesOf("timeZone"),
        ]) +
        select(
          "Summer time adjustment",
          "hourAdjustment",
          s.hourAdjustment ?? "Automatic",
          hourOptions,
        ) +
        "<small>Automatic follows the time zone. A manual adjustment adds or subtracts one hour year-round, across all schedules.</small>" +
        "<p>The dial shows this time zone. Sun, moon and prayer events follow the selected location.</p>",
    );
  else if (a === "settings") settings();
  else if (a === "export") {
    let svg = face.outerHTML
      .replace(
        "<svg",
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1116" font-family="Arial"',
      )
      .replace(
        /viewBox="[^"]+"/,
        'viewBox="' +
          [-400 / fitZoom, -372 / fitZoom, 800 / fitZoom, 744 / fitZoom].join(
            " ",
          ) +
          '"',
      )
      .replace(
        /<\/svg>$/,
        (s.center === "Active now" ||
        s.center === "Advanced compact" ||
        s.center === "None"
          ? ""
          : txt(fmt(now), 56) + txt(esc(s.title), 16, "#63718a", 43)) +
          "</svg>",
      );
    let link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    link.download = s.title + ".svg";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  } else if (["undo", "redo"].includes(a)) {
    let [from, to] = a === "undo" ? [history, future] : [future, history];
    to.push(JSON.stringify(s));
    s = JSON.parse(from.pop());
    edit = -1;
    brush = firstCustom;
    save();
  } else if (["plus", "minus", "fit"].includes(a)) {
    if (a === "fit") {
      panX = panY = 0;
      z = fitZoom;
      applyView();
    } else zoomAt(z + (a === "plus" ? 0.1 : -0.1));
  } else if (a.startsWith("hide"))
    change(() => (s.rings[i].hide = !s.rings[i].hide));
  else if (a === "clearAll") change(() => l.paint.fill(unplanned));
  else if (a.startsWith("paint")) {
    if (!s.palette[brush]) {
      tab = 1;
      render();
      panel.scrollTop = 0;
      return;
    }
    change(() => (l.paint[i] = brush));
  } else if (a.startsWith("deleteColor") && i >= firstCustom) {
    change(() => {
      s.palette.splice(i, 1);
      for (const ring of s.rings)
        ring.paint = ring.paint.map((p) =>
          p === i ? unplanned : p > i ? p - 1 : p,
        );
      brush = brush === i ? firstCustom : brush > i ? brush - 1 : brush;
    });
  } else if (a === "fill") change(() => l.paint.fill(brush));
  else if (a === "in" || a === "out") move(edit, edit + (a === "in" ? -1 : 1));
  else if (a === "newcolor") {
    brush = s.palette.length;
    change(() =>
      s.palette.push({
        color: "#95c9fe",
        name: "Color " + (s.palette.length - firstCustom + 1),
      }),
    );
    const input = $('[data-key="palette.' + brush + '.name"]');
    input.focus();
    input.select();
  } else {
    if (a === "add")
      change(() => {
        let r = ring("New layer", 3, 25);
        r.paint.fill(unplanned);
        edit = s.rings.push(r) - 1;
      });
    else if (a === "remove")
      change(() => {
        s.rings.splice(edit, 1);
        edit = -1;
      });
    else {
      tab = +(a === "legend");
      edit = a.startsWith("edit") ? i : tab ? edit : -1;
      render();
    }
    panel.scrollTop = 0;
  }
};
render();
setInterval(() => {
  tick();
  const date = new Date();
  chime.tick(date, minute(date));
}, 1000);
