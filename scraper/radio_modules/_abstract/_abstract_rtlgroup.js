import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

// "https://.../160v160/... 1x, https://.../320v320/... 2x" (or "... 320w"), biggest one
const pickBiggest = srcset => {
  if (typeof srcset !== 'string' || srcset.trim() === '') {
    return null;
  }

  const candidates = srcset.split(',')
    .map(candidate => {
      const match = candidate.trim().match(/^(\S+)(?:\s+([0-9.]+)[wx])?$/);
      return match ? { url: match[1], size: parseFloat(match[2] || 1) } : null;
    })
    .filter(candidate => candidate !== null)
    .sort((a, b) => b.size - a.size);

  return candidates.length > 0 ? candidates[0].url : null;
};

const regexpTime = new RegExp(/^([0-9]{1,2})h([0-9]{2})\s-\s([0-9]{1,2})h([0-9]{2})/);
const regexpSectionTime = new RegExp(/([0-9]{1,2})[hH]([0-9]{2})/);

// descriptions is a cache per run, the same shows air several times on both pages
const fetchDescription = async (url, descriptions) => {
  if (!(url in descriptions)) {
    try {
      const response = await axios.get(url);
      const $ = cheerio.load(response.data);

      descriptions[url] = cleanText($('.read-more-container .description').first().text()) || null;
    } catch (error) {
      logger.log('warn', `rtlgroup - error fetching description ${url}: ${error.message}`);
      descriptions[url] = null;
    }
  }

  return descriptions[url];
};

// the page of a day goes from early morning to early morning the next day, in order
const fetch = async (url, pageDateObj, descriptions) => {
  const pageUrl = `${url}/${pageDateObj.format('DD-MM-YYYY')}`;

  logger.log('info', `fetching ${pageUrl}`);

  const response = await axios.get(pageUrl);
  const $ = cheerio.load(response.data);

  const entries = [];
  let previousStart = null;

  for (const el of $('.container .programme-card').toArray()) {
    const card = $(el);

    // live show at the time of scraping has different markup
    const datetime_raw = cleanText(card.find('.programme-card__time').first().text())
      || cleanText(card.find('.programme-card__live-time').first().text());

    const match = datetime_raw.match(regexpTime);

    // no time = exit
    if (match === null) {
      continue;
    }

    const startDateTime = moment(pageDateObj).startOf('day')
      .hour(parseInt(match[1]))
      .minute(parseInt(match[2]));

    // went past midnight
    if (previousStart !== null) {
      while (startDateTime.isBefore(previousStart)) {
        startDateTime.add(1, 'days');
      }
    }

    previousStart = moment(startDateTime);

    const endDateTime = moment(startDateTime).hour(parseInt(match[3])).minute(parseInt(match[4]));
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': cleanText(card.find('.programme-card__title').first().text()),
      'description': null,
      'host': cleanText(card.find('.programme-card__hosts').first().text()) || null
    };

    const img = pickBiggest(card.find('picture source').first().attr('data-srcset'));
    if (img !== null) {
      newEntry.img = img;
    }

    // sections
    const sections = [];
    for (const chroniqueEl of card.find('.programme-card__chroniques-list .programme-card__chronique').toArray()) {
      const chronique = $(chroniqueEl);
      const sectionMatch = cleanText(chronique.find('.programme-card__chronique-time').first().text()).match(regexpSectionTime);

      if (sectionMatch === null) {
        continue;
      }

      const sectionStartDateTime = moment(startDateTime).hour(parseInt(sectionMatch[1])).minute(parseInt(sectionMatch[2]));
      // show going past midnight
      if (sectionStartDateTime.isBefore(startDateTime)) {
        sectionStartDateTime.add(1, 'days');
      }

      const newSection = {
        'date_time_start': sectionStartDateTime.toISOString(),
        'title': cleanText(chronique.find('.programme-card__chronique-title').first().text()) || null
      };

      const presenter = cleanText(chronique.find('.programme-card__chronique-hosts').first().text());
      if (presenter !== '') {
        newSection.presenter = presenter;
      }

      const sectionImg = pickBiggest(chronique.find('.programme-card__chronique-cover picture source').first().attr('data-srcset'));
      if (sectionImg !== null) {
        newSection.img = sectionImg;
      }

      sections.push(newSection);
    }

    if (sections.length > 0) {
      newEntry.sections = sections;
    }

    const link = card.find('.programme-card__body > a').first().attr('href');
    if (link) {
      newEntry.description = await fetchDescription(new URL(link, pageUrl).href, descriptions);
    }

    entries.push(newEntry);
  }

  return entries;
};

const getScrap = async (url, name, dateObj) => {
  dateObj.tz('Europe/Paris');
  const descriptions = {};

  const dayStart = moment(dateObj).startOf('day');
  const dayEnd = moment(dayStart).add(1, 'days');

  /* radio schedule page has the format ~5am -> ~5am,
     so we get the previous day as well to get the full day and filter the list */
  const previousDay = moment(dateObj).subtract(1, 'days');

  const entries = [
    ...await fetch(url, previousDay, descriptions),
    ...await fetch(url, dateObj, descriptions)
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
