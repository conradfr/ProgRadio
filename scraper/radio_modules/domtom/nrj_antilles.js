import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const daysRegexp = days.join('|');
const weekDays = [1, 2, 3, 4, 5];

// the schedule is written in the shows texts, e.g.
// "Chaque matin, dès 6h ... jusqu'à 9h", "de 9h jusqu'à 16h", "Du lundi au vendredi dés 18h ... jusqu'à 19h",
// "Le samedi à 19h", "Tous les vendredis dès 19h jusqu'à minuit ► Tous les samedis soirs, dés 20h jusqu'à 5h du matin"
// order matters: day ranges before single days, end ("jusqu'à 19h") before start ("à 19h")
const regexpSchedule = new RegExp(
  `du (${daysRegexp}) au (${daysRegexp})`
  + `|\\b(${daysRegexp})s?\\b`
  + `|jusqu['’]à (?:([0-9]{1,2})h([0-9]{0,2})|(minuit))`
  + `|(?<!\\S)(?:d[éèe]s|à partir de|de|à) ([0-9]{1,2})h([0-9]{0,2})`,
  'g'
);

let scrapedData = [];

// returns the slots ({days, start, end}, in minutes, end can be null) found in the text
// a start without any day before it is on week days
const getSlots = text => {
  const slots = [];
  let currentDays = null;
  let lastWasTime = false;

  for (const m of text.toLowerCase().matchAll(regexpSchedule)) {
    // end, for the last slot
    if (m[4] !== undefined || m[6] !== undefined) {
      const last = slots[slots.length - 1];
      if (last && last.end === null) {
        last.end = m[6] !== undefined ? 24 * 60 : parseInt(m[4]) * 60 + parseInt(m[5] || 0);
      }

      lastWasTime = true;
      continue;
    }

    // start, new slot
    if (m[7] !== undefined) {
      slots.push({
        days: currentDays || weekDays,
        start: parseInt(m[7]) * 60 + parseInt(m[8] || 0),
        end: null
      });

      lastWasTime = true;
      continue;
    }

    // a day after a time starts a new group
    if (lastWasTime || currentDays === null) {
      currentDays = [];
      lastWasTime = false;
    }

    if (m[1] !== undefined) {
      for (let d = days.indexOf(m[1]) + 1; d <= days.indexOf(m[2]) + 1; d++) {
        currentDays.push(d);
      }
    } else {
      currentDays.push(days.indexOf(m[3]) + 1);
    }
  }

  return slots;
};

const format = dateObj => {
  const dayNum = dateObj.isoWeekday();
  const cleanedData = [];

  for (const curr of scrapedData) {
    const title = (curr.title || '').trim();

    if (title === '') {
      continue;
    }

    const description = Array.isArray(curr.description) && curr.description.length > 0
      ? curr.description.map(text => text.replace(/\s+/g, ' ').trim()).filter(text => text !== '').join('\n')
      : (curr.description_short || '').replace(/\s+/g, ' ').trim();

    // the same start can be written twice ("dès 17h ... chaque dimanche à 17h"), keep the first one
    const starts = new Set();

    for (const slot of getSlots(description)) {
      if (!slot.days.includes(dayNum) || starts.has(slot.start)) {
        continue;
      }

      starts.add(slot.start);

      const startDateTime = moment(dateObj).startOf('day').add(slot.start, 'minutes');

      const newEntry = {
        'date_time_start': startDateTime.toISOString(),
        'title': title,
        'description': description || null,
        'img': curr.img || null
      };

      if (slot.end !== null) {
        const endDateTime = moment(dateObj).startOf('day').add(slot.end, 'minutes');

        // "jusqu'à 5h du matin"
        if (endDateTime.isSameOrBefore(startDateTime)) {
          endDateTime.add(1, 'days');
        }

        newEntry.date_time_end = endDateTime.toISOString();
      }

      cleanedData.push(newEntry);
    }
  }

  cleanedData.sort((a, b) => a.date_time_start.localeCompare(b.date_time_start));

  return Promise.resolve(cleanedData);
};

const fetchDescription = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);

    return $('.mkd-post-text-inner p').toArray().map(p => $(p).text());
  } catch (error) {
    logger.log('error', `nrj_antilles - error fetching description ${url}: ${error.message}`);
    return null;
  }
};

const fetch = async dateObj => {
  scrapedData = [];
  dateObj.locale('fr');
  let url = 'https://nrjantilles.com/category/radio/agenda-nrj/';

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  for (const el of $('.mkd-pt-one-item.mkd-post-item').toArray()) {
    const item = $(el);
    const titleLink = item.find('.mkd-pt-one-title a').first();
    const link = titleLink.attr('href');

    const listing = {
      'img': item.find('img.wp-post-image').first().attr('src'),
      'title': titleLink.text(),
      'description_short': item.find('.mkd-post-excerpt').first().text()
    };

    if (link) {
      const description = await fetchDescription(new URL(link, url).href);
      if (description !== null && description.length > 0) {
        listing.description = description;
      }
    }

    scrapedData.push(listing);
  }

  return true;
};

const fetchAll = dateObj => {
  return fetch(dateObj);
};

const getScrap = dateObj => {
  dateObj.tz('America/Martinique');

  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};

export default {
  getName: 'nrj_antilles',
  supportTomorrow: true,
  getScrap
};
