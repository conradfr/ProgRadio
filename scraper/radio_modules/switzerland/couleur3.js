import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const daysRegexp = days.join('|');

// the schedule is a sentence on each show page, e.g.
// "Le dimanche de 20h à 21h", "Tous les jours à 13h00", "le samedi à midi", "Les lundis de 18h à 19h.",
// "du lundi au vendredi de 9h à 11h et le samedi de 6h à 8h", "du lundi au vendredi de 6h à 9h et de 16h à 19h"
// order matters: day ranges before single days, slots before start times
const regexpSchedule = new RegExp(
  `du (${daysRegexp}) au (${daysRegexp})`
  + `|tous les jours`
  + `|\\b(${daysRegexp})s?\\b`
  + `|de ([0-9]{1,2})h([0-9]{0,2}) à ([0-9]{1,2})h([0-9]{0,2})`
  + `|à ([0-9]{1,2})h([0-9]{0,2})`
  + `|à (midi|minuit)`,
  'g'
);

let scrapedData = [];

// returns the {start, end} (minutes, end can be null) of the given day (1-7)
const getSlots = (text, dayNum) => {
  const slots = [];
  let currentDays = [];
  let lastWasTime = false;

  for (const m of text.toLowerCase().matchAll(regexpSchedule)) {
    let slot = null;

    if (m[4] !== undefined) {
      slot = { start: parseInt(m[4]) * 60 + parseInt(m[5] || 0), end: parseInt(m[6]) * 60 + parseInt(m[7] || 0) };
    } else if (m[8] !== undefined) {
      slot = { start: parseInt(m[8]) * 60 + parseInt(m[9] || 0), end: null };
    } else if (m[10] !== undefined) {
      slot = { start: m[10] === 'midi' ? 12 * 60 : 0, end: null };
    }

    if (slot !== null) {
      if (currentDays.includes(dayNum)) {
        slots.push(slot);
      }

      lastWasTime = true;
      continue;
    }

    // a day after a time starts a new group ("... de 9h à 11h et le samedi de 6h à 8h")
    if (lastWasTime) {
      currentDays = [];
      lastWasTime = false;
    }

    if (m[1] !== undefined) {
      for (let d = days.indexOf(m[1]) + 1; d <= days.indexOf(m[2]) + 1; d++) {
        currentDays.push(d);
      }
    } else if (m[3] !== undefined) {
      currentDays.push(days.indexOf(m[3]) + 1);
    } else {
      currentDays.push(1, 2, 3, 4, 5, 6, 7);
    }
  }

  return slots;
};

const format = dateObj => {
  dateObj.tz('Europe/Zurich');
  const dayNum = dateObj.isoWeekday();

  const cleanedData = [];

  for (const entry of scrapedData) {
    if (!entry.datetime_raw || !entry.title) {
      continue;
    }

    for (const slot of getSlots(entry.datetime_raw, dayNum)) {
      const startDateTime = moment(dateObj).startOf('day').add(slot.start, 'minutes');

      const newEntry = {
        'date_time_start': startDateTime.toISOString(),
        'title': entry.title,
        'description': entry.description || null,
        'img': entry.img || null
      };

      if (slot.end !== null) {
        const endDateTime = moment(dateObj).startOf('day').add(slot.end, 'minutes');

        // "de 22h à 00h"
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

const fetchShow = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);

    return {
      'datetime_raw': $('.timeframe span').first().text().replace(/\s+/g, ' ').trim(),
      'title': $('h1.media-title').first().text().trim(),
      'img': $('img.embed-responsive-item').first().attr('src'),
      'description': $('.headline-audio-info p').first().text().trim()
    };
  } catch (error) {
    logger.log('warn', `couleur3 - error fetching show ${url}: ${error.message}`);
    return null;
  }
};

const fetch = async dateObj => {
  scrapedData = [];
  const url = 'https://www.rts.ch/audio-podcast/emissions/rts-couleur3/';

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  const links = $('.az-list .item a.portal-az-card').toArray()
    .map(a => $(a).attr('href'))
    .filter(href => href)
    .map(href => new URL(href, url).href);

  // ~50 show pages, a few at a time
  const batchSize = 5;
  for (let i = 0; i < links.length; i += batchSize) {
    const shows = await Promise.all(links.slice(i, i + batchSize).map(fetchShow));
    scrapedData.push(...shows.filter(show => show !== null));
  }

  return true;
};

const fetchAll = dateObj => {
  return fetch(dateObj);
};

const getScrap = dateObj => {
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};

export default {
  getName: 'couleur3',
  supportTomorrow: true,
  getScrap
};
