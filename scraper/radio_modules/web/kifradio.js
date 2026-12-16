import axios from 'axios';
import logger from '../../lib/logger.js';

// The page has no schedule in its HTML: #progs is built client-side from a GRID constant hardcoded in app.js
const url = 'https://www.kifradio.com/v2/app.js';

// Display texts the site hardcodes in its rendering code (renderPrograms), not in GRID
const nonStopTitle = 'Non Stop Hits';
const nonStopDescription = 'Funk, House, Dance, Disco';
const djShowDescription = 'Émission DJ';

let grid = {};

// const NS = "Non-stop", FM = "Funky Mix", HM = "DJ's House Mix", ...;  ->  { NS: 'Non-stop', FM: 'Funky Mix', ... }
const parseNames = js => {
  const declaration = js.match(/const\s+NS\s*=[^;]+;/);
  if (!declaration) {
    return null;
  }

  const names = {};
  for (const [, name, , value] of declaration[0].matchAll(/([A-Za-z_$][\w$]*)\s*=\s*(["'])(.*?)\2/g)) {
    names[name] = value;
  }

  return names;
};

// const GRID = { 1: [[0, 19, NS], [19, 20, FM], ...], ..., 0: [[0, 1, "David C"], ...] };  (0 = sunday, hours in Paris time)
// Each slot's name is either one of the constants above or a string literal.
const parseGrid = (js, names) => {
  const block = js.match(/const\s+GRID\s*=\s*\{([\s\S]*?)\};/);
  if (!block) {
    return null;
  }

  const tokens = /\b([0-6])\s*:|\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(?:([A-Za-z_$][\w$]*)|"([^"]*)"|'([^']*)')\s*\]/g;
  const days = {};
  let day = null;

  for (const [, dayKey, from, to, constant, doubleQuoted, singleQuoted] of block[1].matchAll(tokens)) {
    if (dayKey !== undefined) {
      day = Number(dayKey);
      days[day] = [];
      continue;
    }

    if (day === null) {
      continue;
    }

    const title = constant !== undefined ? names[constant] : (doubleQuoted ?? singleQuoted);
    if (title === undefined) {
      logger.log('warn', `kifradio: unknown show constant ${constant} in GRID`);
      continue;
    }

    const nonStop = constant === 'NS' || title === names.NS;
    days[day].push({ from: Number(from), to: Number(to), title: title.trim(), nonStop });
  }

  return Object.keys(days).length > 0 ? days : null;
};

// Fractional hours are allowed (19.5 = 19:30), 24 is midnight the next day
const atHour = (dateObj, hours) => dateObj.clone()
  .startOf('day')
  .add(Math.floor(hours / 24), 'days')
  .hour(Math.floor(hours % 24))
  .minute(Math.round((hours % 1) * 60));

const format = async dateObj => {
  const slots = grid[dateObj.day()] || [];

  const cleanedData = slots.map(({ from, to, title, nonStop }) => ({
    'date_time_start': atHour(dateObj, from).toISOString(),
    'date_time_end': atHour(dateObj, to).toISOString(),
    'title': nonStop ? nonStopTitle : title,
    'description': nonStop ? nonStopDescription : djShowDescription
  }));

  return Promise.resolve(cleanedData);
};

const fetch = async dateObj => {
  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url, { responseType: 'text' });
  const names = parseNames(response.data);
  const parsed = names ? parseGrid(response.data, names) : null;

  if (!parsed) {
    logger.log('error', 'kifradio: NS or GRID declaration not found in app.js');
    grid = {};
    return Promise.resolve(false);
  }

  grid = parsed;
  return Promise.resolve(true);
};

const fetchAll = dateObj => {
  return fetch(dateObj);
};

const getScrap = dateObj => {
  dateObj.locale('fr');
  dateObj.tz('Europe/Paris');

  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};
export default {
  getName: 'kifradio',
  supportTomorrow: true,
  getScrap
};
