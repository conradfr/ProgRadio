import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = [];

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

const format = dateObj => {
  // we use reduce instead of map to act as a map+filter in one pass
  const cleanedData = scrapedData.reduce(function (prev, curr) {
    // Time
    const regexp = new RegExp(/([0-9]{1,2})[h|H]([0-9]{1,2})/);
    const match = curr.datetime_raw.match(regexp);

    // no time or title, exit
    if (match === null || !curr.title) {
      return prev;
    }

    const startDateTime = moment(dateObj);
    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'title': curr.title,
      'img': curr.img || null,
      'description': curr.description || null
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async dateObj => {
  scrapedData = [];
  dateObj.locale('fr');
  const day = dateObj.format('YYYY-MM-DD');
  const url = `https://www.radiocontact.be/la-grille-des-programmes/?d=${day}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  $('.program').each((i, el) => {
    const item = $(el);

    scrapedData.push({
      'datetime_raw': cleanText(item.find('.program-timeline-start').first().text()),
      'img': item.find('.program-media-picture img').first().attr('src'),
      // with or without a link
      'title': cleanText(item.find('.program-title').first().text()),
      'description': cleanText(item.find('.program-text').first().text())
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
  getName: 'radio_contact',
  supportTomorrow: true,
  getScrap
};
