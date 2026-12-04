import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

// "20h > 0h", minutes just in case
const regexpTime = new RegExp(/^([0-9]{1,2})h([0-9]{0,2})\s*>\s*([0-9]{1,2})h([0-9]{0,2})/);

const format = (dateObj, scrapedData) => {

  // we use reduce instead of map to act as a map+filter in one pass
  const cleanedData = scrapedData.reduce(function (prev, curr) {
    const match = curr.datetime_raw.match(regexpTime);

    // no time = exit
    if (match === null || curr.title === '') {
      return prev;
    }

    const startDateTime = moment(dateObj).startOf('day')
      .hour(parseInt(match[1]))
      .minute(parseInt(match[2] || 0));
    const endDateTime = moment(dateObj).startOf('day')
      .hour(parseInt(match[3]))
      .minute(parseInt(match[4] || 0));

    // "20h > 0h"
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': curr.title,
      'img': curr.img || null
    };

    if (curr.host !== '') {
      newEntry.host = curr.host;
    }

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async (dateObj, url) => {
  // one tab per day, monday = 0
  const dayNb = dateObj.isoWeekday() - 1;

  logger.log('info', `fetching ${url} (#nav-${dayNb})`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  return $(`#nav-${dayNb} .grid-item`).toArray().map(el => {
    const item = $(el);

    return {
      'img': item.find('.grid-item__pict').first().attr('data-src'),
      'datetime_raw': item.find('.grid-item__duration').first().text().replace(/\s+/g, ' ').trim(),
      'title': item.find('.grid-item__title').first().text().replace(/\s+/g, ' ').trim(),
      'host': item.find('.grid-item__sub-title').first().text().replace(/\s+/g, ' ').trim()
    };
  });
};

const getScrap = async (dateObj, url) => {
  dateObj.tz('Europe/Brussels');

  const scrapedData = await fetch(dateObj, url);
  return format(dateObj, scrapedData);
};

export default {
  getScrap,
  supportTomorrow: true,
};
