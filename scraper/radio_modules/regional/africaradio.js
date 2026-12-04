import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = [];

const format = dateObj => {
  dateObj.tz('Europe/Paris');
  dateObj.locale('fr');

  const cleanedData = scrapedData.reduce(function (prev, entry) {
    // Time
    let regexp = new RegExp(/([0-9]{1,2}):([0-9]{1,2})/);
    let match = (entry.datetime_raw || '').match(regexp);

    // no time, exit
    if (match === null || !entry.title) {
      return prev;
    }

    let startDateTime = moment(dateObj);
    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'title': entry.title,
      'description': entry.description || null,
      'host': entry.host || null,
      'img': entry.img || null,
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async dateObj => {
  scrapedData = [];
  dateObj.tz('Europe/Paris');
  dateObj.locale('fr');
  const day = dateObj.format('YYYY-MM-DD');
  const url = `https://www.africaradio.com/grille-programmes/${day}/`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  $('.grille .list_obj').each((i, el) => {
    const item = $(el);

    scrapedData.push({
      'img': item.find('.list_obj_content img').first().attr('src'),
      'title': item.find('.list_obj_content .titre > h3').first().text().trim(),
      'datetime_raw': item.attr('data-time'),
      'description': item.find('.description').first().text().trim(),
      'host': item.find('.anim > span').first().text().trim()
    });
  });

  return Promise.resolve(true);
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
  getName: 'africaradio',
  supportTomorrow: true,
  getScrap
};
