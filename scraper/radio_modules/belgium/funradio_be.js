import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

// "06h / 10h", "21h / 01h"
const regexpTime = new RegExp(/^([0-9]{1,2})h\s*\/\s*([0-9]{1,2})h$/);

let scrapedData = [];

const format = dateObj => {

  // we use reduce instead of map to act as a map+filter in one pass
  const cleanedData = scrapedData.reduce(function (prev, curr) {
    const match = curr.datetime_raw.match(regexpTime);

    // no time = exit
    if (match === null) {
      return prev;
    }

    const startDateTime = moment(dateObj).startOf('day').hour(parseInt(match[1]));
    const endDateTime = moment(dateObj).startOf('day').hour(parseInt(match[2]));

    // "21h / 01h"
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'description': curr.description || null,
      // the show name is only in its logo
      'title': `${startDateTime.format('HH')}h / ${endDateTime.format('HH')}h`,
      'img': curr.img || null
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async dateObj => {
  scrapedData = [];

  // "?d=Fri"
  const day = moment(dateObj).locale('en').format('ddd');
  const url = `https://www.funradio.be/emissions/?d=${day}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  scrapedData = $('.show-item').toArray().map(el => {
    const item = $(el);

    return {
      'img': item.find('.show-name').first().attr('src'),
      'datetime_raw': item.find('.show-time').first().text().replace(/\s+/g, ' ').trim(),
      'description': item.find('.show-description').first().text().replace(/\s+/g, ' ').trim()
    };
  });

  return true;
};

const fetchAll = dateObj => {
  dateObj.tz('Europe/Brussels');
  return fetch(dateObj);
};

const getScrap = dateObj => {
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};

export default {
  getName: 'funradio_be',
  supportTomorrow: true,
  getScrap
};
