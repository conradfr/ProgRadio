import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

const fetch = async (name, pageDateObj) => {
  const dayStr = pageDateObj.format('DD-MM-YYYY');
  const url = `https://www.radiofrance.fr/${name}/grille-programmes?date=${dayStr}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  const entries = [];

  for (const el of $('.timeline-item').toArray()) {
    const item = $(el);

    // the card has the start as an unix timestamp
    const startUnix = parseInt(item.find('[starttimeunix]').first().attr('starttimeunix'));
    const title = cleanText(item.find('.title').first().text());

    if (isNaN(startUnix) || title === '') {
      continue;
    }

    const newEntry = {
      'date_time_start': moment.unix(startUnix).toISOString(),
      'title': title,
      'img': item.find('img.ImageRatio-img').first().attr('src') || null,
      'sections': []
    };

    // episode title, e.g. "Le jeu vidéo est-il devenu un art majeur ?"
    const description = cleanText(item.find('.subtext').first().text());
    if (description !== '') {
      newEntry.description = description;
    }

    entries.push(newEntry);
  }

  return entries;
};

const getScrap = async (name, dateObj) => {
  dateObj.tz('Europe/Paris');

  const dayStart = moment(dateObj).startOf('day');
  const dayEnd = moment(dayStart).add(1, 'days');

  // webpage results are ~5h -> ~5h, the night is on the previous day page
  const previousDay = moment(dateObj).subtract(1, 'days');

  const entries = [
    ...await fetch(name, previousDay),
    ...await fetch(name, dateObj)
  ];

  const seen = new Set();

  return entries.filter(entry => {
    const start = moment(entry.date_time_start);

    if (start.isBefore(dayStart) || !start.isBefore(dayEnd) || seen.has(entry.date_time_start)) {
      return false;
    }

    seen.add(entry.date_time_start);
    return true;
  });
};

export default {
  getScrap,
  supportTomorrow: true,
};
