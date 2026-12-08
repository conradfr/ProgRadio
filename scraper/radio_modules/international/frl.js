import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = [];

const dayFr = {
  1: 'lundi',
  2: 'mardi',
  3: 'mercredi',
  4: 'jeudi',
  5: 'vendredi',
  6: 'samedi',
  7: 'dimanche'
};

// day name => iso weekday
const dayNum = Object.fromEntries(Object.entries(dayFr).map(([num, day]) => [day, Number(num)]));

// "Lundi", "Lundi, Mardi, Mercredi et Jeudi", "Du Lundi au Vendredi" or "Le week-end"
// => iso weekdays, empty if not understood
const parseDays = raw => {
  const days = raw.trim().toLowerCase();

  if (/^le week-?end$/.test(days)) {
    return [6, 7];
  }

  const range = days.match(/^du\s+(\S+)\s+au\s+(\S+)$/);

  if (range !== null) {
    const [from, to] = [dayNum[range[1]], dayNum[range[2]]];

    if (from === undefined || to === undefined) {
      return [];
    }

    return Object.values(dayNum).filter(num => from <= to ? num >= from && num <= to : num >= from || num <= to);
  }

  const list = days.split(/\s*,\s*|\s+et\s+/).map(day => dayNum[day]);

  return list.includes(undefined) ? [] : list;
};

// "<days>, de 06:00 à 08:00"
const timeRegexp = /^(.*?),?\s*de\s+([0-9]{1,2}):([0-9]{2})\s+à\s+([0-9]{1,2}):([0-9]{2})/i;

const format = dateObj => {
  const cleanedData = scrapedData.reduce(function (prev, entry) {
    const datetime_raw = Array.isArray(entry.datetime_raw) ? entry.datetime_raw[0] : entry.datetime_raw;

    if (!datetime_raw || !entry.title) {
      return prev;
    }

    const match = datetime_raw.replace(/\s+/g, ' ').trim().match(timeRegexp);

    // no day (", de 20:25 à 20:25"): not a scheduled show
    if (match === null || !parseDays(match[1]).includes(dateObj.isoWeekday())) {
      return prev;
    }

    const [startHour, startMinute, endHour, endMinute] = match.slice(2).map(Number);

    const startDateTime = moment(dateObj).hour(startHour).minute(startMinute).second(0).millisecond(0);
    const endDateTime = moment(dateObj).hour(endHour).minute(endMinute).second(0).millisecond(0);

    // end at midnight or after ("Samedi, de 20:00 à 04:00")
    if (!endDateTime.isAfter(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'img': entry.img ? new URL(entry.img, 'http://www.frl.lu').href : null,
      'title': entry.title.trim(),
    };

    if (entry.description && entry.description.length > 0) {
      newEntry.description = entry.description[0].trim();
    }

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

// the website used to return a 500 with the content, so the response is used whatever the status
const getPage = async url => {
  const response = await axios.get(url, { validateStatus: () => true });
  return cheerio.load(response.data);
};

const fetchShow = async url => {
  try {
    const $ = await getPage(url);
    const article = $('.article').first();

    return {
      'datetime_raw': article.find('.wrap .program-date').first().text(),
      'description': article.find('p').toArray().map(p => $(p).text()),
      //'host': ['h4']
    };
  } catch (error) {
    logger.log('error', `error fetching show ${url}: ${error.message}`);
    return {};
  }
};

const fetch = async dateObj => {
  scrapedData = [];
  const url = 'http://www.frl.lu/emissions';

  const day = dayFr[dateObj.isoWeekday()];

  logger.log('info', `fetching ${url} (${day})`);

  const $ = await getPage(url);

  for (const el of $(`.layout-bloc.${day}`).toArray()) {
    const item = $(el);
    const link = item.find('a.whole-div-link').first().attr('href');

    const entry = {
      'img': item.find('img.list-img-thumb').first().attr('src'),
      'title': item.find('h2').first().text(),
      // 'datetime_raw': '.program-date'
    };

    if (link) {
      Object.assign(entry, await fetchShow(new URL(link, url).href));
    }

    scrapedData.push(entry);
  }

  return true;
};

const fetchAll = dateObj => {
  dateObj.tz('Europe/Luxembourg');
  dateObj.locale('fr');
  return fetch(dateObj);
};

const getScrap = dateObj => {
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};

export default {
  getName: 'frl',
  supportTomorrow: true,
  getScrap
};
