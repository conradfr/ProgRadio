import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const when = ['morning', 'midday', 'afternoon', 'evening'];
const regexpTime = new RegExp(/([0-9]{1,2})[hH]([0-9]{2})/);
const fallbackImg = 'https://www.ici.fr/images/emission-fallback.png';

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();
const htmlToText = html => cleanText(cheerio.load(html || '', null, false).text());

const getAuthors = data => {
  const authors = (data.authors || []).map(author => cleanText(author.title)).filter(author => author !== '');
  return authors.length > 0 ? authors.join(', ') : null;
};

const getImg = data => {
  return data.visual && data.visual.mobile && data.visual.mobile.url ? data.visual.mobile.url : null;
};

// descriptions is a cache per run, the same shows air several times on both days
const fetchDescription = async (path, descriptions) => {
  if (!(path in descriptions)) {
    descriptions[path] = null;

    try {
      const response = await axios.get('https://www.ici.fr/api/path', { params: { value: path } });
      const context = response.data.context || {};

      // show page
      if (context.Concept) {
        const body = context.Concept.body;
        const html = body && body[0] && body[0].children && body[0].children[0] ? body[0].children[0].value : null;
        descriptions[path] = htmlToText(html) || cleanText(context.Concept.standFirst) || null;
      }
      // episode page
      else if (context.Expression) {
        descriptions[path] = cleanText(context.Expression.standFirst) || null;
      }
    } catch (error) {
      logger.log('warn', `ici - error fetching description ${path}: ${error.message}`);
    }
  }

  return descriptions[path];
};

// the grid of a day goes from ~5am to ~5am the next day, in order
const fetch = async (urlName, pageDateObj, descriptions) => {
  const url = `https://www.ici.fr/api/path?date=${pageDateObj.format('YYYY-MM-DD')}&value=radio%2Fgrille-programmes%2F${urlName}`;

  logger.log('info', `fetching ${url}`);

  let grid = null;
  try {
    const response = await axios.get(url);
    grid = response.data.context.ProgramGridLocale;
  } catch (error) {
    logger.log('error', `ici - error fetching ${url}: ${error.message}`);
    return [];
  }

  const entries = [];
  let previousStart = null;

  for (const dayWhen of when) {
    for (const data of (grid && grid[dayWhen]) || []) {
      const match = (data.start || '').match(regexpTime);
      const matchEnd = (data.end || '').match(regexpTime);

      if (match === null || matchEnd === null) {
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

      const endDateTime = moment(startDateTime).hour(parseInt(matchEnd[1])).minute(parseInt(matchEnd[2]));
      if (endDateTime.isSameOrBefore(startDateTime)) {
        endDateTime.add(1, 'days');
      }

      const newEntry = {
        'date_time_start': startDateTime.toISOString(),
        'date_time_end': endDateTime.toISOString(),
        'title': cleanText(data.title),
        'img': getImg(data) || fallbackImg,
        'sections': []
      };

      const host = getAuthors(data);
      if (host !== null) {
        newEntry.host = host;
      }

      if (data.path) {
        const description = await fetchDescription(data.path, descriptions);
        if (description !== null) {
          newEntry.description = description;
        }
      }

      // sections
      for (const subData of data.columns || []) {
        const subMatch = (subData.start || '').match(regexpTime);
        if (subMatch === null) {
          continue;
        }

        const subStartDateTime = moment(startDateTime).hour(parseInt(subMatch[1])).minute(parseInt(subMatch[2]));
        // show going past midnight
        if (subStartDateTime.isBefore(startDateTime)) {
          subStartDateTime.add(1, 'days');
        }

        const subEntry = {
          'date_time_start': subStartDateTime.toISOString(),
          'title': cleanText(subData.title)
        };

        const presenter = getAuthors(subData);
        if (presenter !== null) {
          subEntry.presenter = presenter;
        }

        const subImg = getImg(subData);
        if (subImg !== null) {
          subEntry.img = subImg;
        }

        newEntry.sections.push(subEntry);
      }

      entries.push(newEntry);
    }
  }

  return entries;
};

const getScrap = async (dateObj, urlName, name) => {
  dateObj.tz('Europe/Paris');
  dateObj.locale('fr');

  const descriptions = {};
  const dayStart = moment(dateObj).startOf('day');
  const dayEnd = moment(dayStart).add(1, 'days');

  // the night is on the previous day grid
  const previousDay = moment(dateObj).subtract(1, 'days');

  const entries = [
    ...await fetch(urlName, previousDay, descriptions),
    ...await fetch(urlName, dateObj, descriptions)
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
  supportTomorrow: false,
  getScrap
};
