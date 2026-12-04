import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const baseUrl = 'https://www.bide-et-musique.com';

let scrapedData = [];

// The site declares ISO-8859-1 but historically served UTF-8 at times:
// try strict UTF-8 first and fall back to windows-1252 (superset of latin1).
const decode = buffer => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch (e) {
    return new TextDecoder('windows-1252').decode(buffer);
  }
};

const getPage = async url => {
  const response = await axios.get(url, { responseType: 'arraybuffer' });
  return cheerio.load(decode(response.data));
};

// private use char, not matched by \s
const lineBreak = '\uE000';

const cleanText = text => text.replace(/\s+/g, ' ').trim();

const fetchDesc = async link => {
  try {
    const $ = await getPage(`${baseUrl}${link}`);
    const presprog = $('#presprog');

    if (presprog.length === 0) {
      return null;
    }

    presprog.find('.progheader').remove();
    // the markup is hard-wrapped: only <br> are real line breaks
    presprog.find('br').replaceWith(lineBreak);

    // the block ends with generated content ("Cette semaine ce programme sera diffusé le..."), stop there
    const parts = [];
    for (const node of presprog.contents().toArray()) {
      if (node.type === 'tag' && node.name === 'p' && $(node).text().includes('Cette semaine')) {
        break;
      }

      parts.push($(node).text());
    }

    const description = cleanText(parts.join(''))
      .split(lineBreak)
      .map(line => line.trim())
      .filter(line => line !== '')
      .join('\n');

    return description !== '' ? description : null;
  } catch (error) {
    logger.log('error', `bideetmusique - error fetching description ${link}: ${error.message}`);
    return null;
  }
};

const format = async dateObj => {
  dateObj.tz('Europe/Paris');
  const dayFormat = dateObj.format('dddd D MMMM').toLowerCase();

  const descriptions = {};
  const cleanedData = [];
  let currentDay = false;

  for (const entry of scrapedData) {
    if (entry.day_col) {
      currentDay = cleanText(entry.day_col).toLowerCase() === dayFormat;
      continue;
    }

    if (currentDay === false || !entry.datetime_raw || !entry.title) {
      continue;
    }

    let startHour, startMinute, endHour, endMinute;

    const match = entry.datetime_raw.match(/^([0-9]{1,2})h([0-9]{2})\s*-\s*([0-9]{1,2})h([0-9]{2})/i);
    if (match !== null) {
      [startHour, startMinute, endHour, endMinute] = match.slice(1, 5).map(v => parseInt(v, 10));
    } else {
      // currently playing show: "En cours (depuis 16h30)" ... "Durée : 45 minutes (fin à 17h15)"
      const matchStart = entry.datetime_raw.match(/depuis ([0-9]{1,2})h([0-9]{2})/i);
      const matchEnd = (entry.duration_raw || '').match(/fin à ([0-9]{1,2})h([0-9]{2})/i);

      if (matchStart === null || matchEnd === null) {
        continue;
      }

      [startHour, startMinute] = matchStart.slice(1, 3).map(v => parseInt(v, 10));
      [endHour, endMinute] = matchEnd.slice(1, 3).map(v => parseInt(v, 10));
    }

    const startDateTime = moment(dateObj);
    startDateTime.hour(startHour);
    startDateTime.minute(startMinute);
    startDateTime.second(0);

    const endDateTime = moment(dateObj);
    endDateTime.hour(endHour);
    endDateTime.minute(endMinute);
    endDateTime.second(0);

    // end at midnight etc
    if (endHour * 60 + endMinute <= startHour * 60 + startMinute) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': entry.title
    };

    // only program pages have a description, other links go to top/account/forum pages
    if (entry.link && entry.link.startsWith('/program/')) {
      if (!(entry.link in descriptions)) {
        descriptions[entry.link] = await fetchDesc(entry.link);
      }

      if (descriptions[entry.link] !== null) {
        newEntry.description = descriptions[entry.link];
      }
    }

    cleanedData.push(newEntry);
  }

  return cleanedData;
};

const fetch = async dateObj => {
  const url = `${baseUrl}/grille.html`;
  dateObj.locale('fr');
  scrapedData = [];

  logger.log('info', `fetching ${url}`);

  const $ = await getPage(url);

  $('.bmtable tr').each((i, el) => {
    const row = $(el);
    const dayCol = row.find('td[colspan="3"]');

    if (dayCol.length > 0) {
      scrapedData.push({ 'day_col': dayCol.text() });
      return;
    }

    const cells = row.children('td');
    const link = cells.eq(1).find('a').first();

    scrapedData.push({
      'datetime_raw': cleanText(cells.eq(0).text()),
      'title': cleanText(link.text()),
      'link': link.attr('href') || null,
      'duration_raw': cleanText(cells.eq(2).text())
    });
  });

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
  getName: 'bideetmusique',
  supportTomorrow: true,
  getScrap
};
