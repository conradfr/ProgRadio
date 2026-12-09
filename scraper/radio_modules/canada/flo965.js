import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';
import cache from '../../lib/cache.js';

const dayFrInv = {
  1: 'lundi',
  2: 'mardi',
  3: 'mercredi',
  4: 'jeudi',
  5: 'vendredi',
  6: 'samedi',
  7: 'dimanche'
};

let scraperConfig = {};
let scrapedData = {};

const defaultTitle = 'Pause musicale';

// "HH:mm" on the scraped day, in the radio timezone
const timeOnDay = (dateObj, time) => {
  const match = (time || '').trim().match(/^([0-9]{1,2}):([0-9]{2})/);

  if (!match) {
    return null;
  }

  const dateTime = moment(dateObj);
  dateTime.hour(parseInt(match[1], 10));
  dateTime.minute(parseInt(match[2], 10));
  dateTime.second(0);
  dateTime.millisecond(0);

  return dateTime;
};

// show details (description, picture), shows repeat over days so the cache does most of the work
const fetchShow = async (show) => {
  if (!show || !show.api_url) {
    return {description: null, img: null};
  }

  try {
    const response = await cache.fetchUrl(show.api_url);
    const data = response.data || {};

    const html = (data.description_content || [])
      .filter((block) => block.type === 'text' && block.text)
      .map((block) => block.text)
      .join(' ');

    // strip the html tags, also decodes the entities (&#039; ...)
    const description = html ? cheerio.load(html).text().replace(/\s+/g, ' ').trim() : '';

    return {
      description: description || null,
      img: data.image?.permalink || null
    };
  } catch (error) {
    logger.log('warn', `flo965 - show ${show.api_url} fetch failed (${error})`);
    return {description: null, img: null};
  }
};

const format = async (dateObj, sub_radio) => {
  const cleanedData = [];

  for (const entry of scrapedData[sub_radio]) {
    const startDateTime = timeOnDay(dateObj, entry.start_time);

    if (!startDateTime) {
      continue;
    }

    // last slot ends at "00:00", which is the next day
    let endDateTime = timeOnDay(dateObj, entry.end_time);
    if (endDateTime && endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const title = entry.show?.title ? entry.show.title.trim() : defaultTitle;
    const {description, img} = await fetchShow(entry.show);

    cleanedData.push({
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime ? endDateTime.toISOString() : undefined,
      'title': title,
      'img': img,
      'description': description,
    });
  }

  return cleanedData;
};

const fetch = async (dateObj, sub_radio) => {
  const url = 'https://flofm.ca/api/collections/schedule/entries?fields=id,title,programation&sort=order';

  logger.log('info', `fetching ${url}`);

  const day = dayFrInv[dateObj.isoWeekday()];

  // same page for every sub radio and day, fetch it once per run
  const response = await cache.fetchUrl(url);

  // one entry per day, title is the capitalized french day name ("Lundi", ...)
  const dayEntry = response.data.find((entry) => entry.title.trim().toLowerCase() === day);

  scrapedData[sub_radio] = dayEntry?.programation ?? [];

  return Promise.resolve(true);
};

const fetchAll = (dateObj, sub_radio) => {
  return fetch(dateObj, sub_radio);
};

const getScrap = (dateObj, sub_radio, config) => {
  scraperConfig = config;
  dateObj.tz('America/Montreal');
  dateObj.locale('fr');
  return fetchAll(dateObj, sub_radio)
    .then(() => {
      return format(dateObj, sub_radio);
    });
};
export default {
  getName: 'flo965',
  supportTomorrow: true,
  getScrap
};
