import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = {};
let cleanedData = {};

const format = (dateObj, name) => {

  // we use reduce instead of map to act as a map+filter in one pass
  cleanedData[name] = scrapedData[name].reduce(function (prev, curr) {
    let regexp = new RegExp(/^([0-9]{1,2})[:]([0-9]{2})/);
    let match = curr.datetime_raw.match(regexp);

    // no time = exit
    if (match === null) {
      return prev;
    }

    const startDateTime = moment(dateObj);

    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    let description = '';

    if (curr.sections.length > 0) {
      description += curr.sections.join(' / ');
      description += '. ';
    }

    if (curr.description) {
      description += curr.description.replace(/\s\s+/g, ' ');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'img': curr.img || null,
      'title': curr.title && curr.title !== '' ? curr.title : 'Programme inconnu',
      'description': description && description !== '' ? description.trim() : null
    };

    if (curr.host && curr.host !== '') {
      newEntry.host = curr.host;
    }

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData[name]);
};

const fetchDescription = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);

    return $("meta[name='description']").attr('content') || null;
  } catch (error) {
    logger.log('error', `rts - error fetching description ${url}: ${error.message}`);
    return null;
  }
};

const fetch = async (url, name, dateObj) => {
  const day = dateObj.format('YYYY-MM-DD');
  const day_url = `${url}?date=${day}`;

  logger.log('info', `fetching ${day_url}`);

  const response = await axios.get(day_url);
  const $ = cheerio.load(response.data);

  // the same shows air several times a day
  const descriptions = {};

  for (const el of $('.rts-modules-programme-list article.programme-item').toArray()) {
    const item = $(el);
    const datetime_raw = item.find('span.time').first().text().trim();

    if (datetime_raw === '') {
      continue;
    }

    const listing = {
      'img': item.find('img.photo').first().attr('src'),
      'datetime_raw': datetime_raw,
      'title': item.find('h2').first().text().trim(),
      'host': item.find('p.animators').first().text().replace(/\s+/g, ' ').trim(),
      'sections': item.find('.sequences__list li').toArray()
        .map(li => $(li).text().replace(/\s+/g, ' ').trim())
        .filter(text => text !== '')
    };

    const link = item.find('a').first().attr('href');
    if (link) {
      const linkUrl = new URL(link, day_url).href;

      if (!(linkUrl in descriptions)) {
        descriptions[linkUrl] = await fetchDescription(linkUrl);
      }

      listing.description = descriptions[linkUrl];
    }

    scrapedData[name].push(listing);
  }

  return true;
};

const fetchAll = (url, name, dateObj) => {
  dateObj.locale('fr');
  dateObj.tz('Europe/Zurich');

  return fetch(url, name, dateObj);
};

const getScrap = (dateObj, url, name) => {
  scrapedData[name] = [];
  return fetchAll(url, name, dateObj)
    .then(() => {
      return format(dateObj, name);
    });
};

export default {
  getScrap,
  supportTomorrow: true,
};
