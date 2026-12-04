import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = [];

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

const fetchDesc = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);
    const description = cleanText($('.r-description-gen').first().text());

    return description !== '' ? description : null;
  } catch (error) {
    logger.log('error', `bel_rtl - error fetching description ${url}: ${error.message}`);
    return null;
  }
};

const format = async dateObj => {
  const descriptions = {};
  const cleanedData = [];

  for (const curr of scrapedData) {
    // Time
    const match = curr.datetime_raw.match(/([0-9]{1,2}):([0-9]{1,2})/);

    // no time, exit
    if (match === null || !curr.title) {
      continue;
    }

    const startDateTime = moment(dateObj);
    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      // some image names contain spaces
      'img': curr.img ? encodeURI(curr.img) : null,
      'title': curr.title
    };

    if (curr.link) {
      if (!(curr.link in descriptions)) {
        descriptions[curr.link] = await fetchDesc(curr.link);
      }

      if (descriptions[curr.link]) {
        newEntry.description = descriptions[curr.link];
      }
    }

    // "Benjamin Maréchal", formerly "avec Benjamin Maréchal", or the radio name when there's no host
    const host = curr.host.replace(/^avec\s+/i, '');
    if (host !== '' && host.toLowerCase() !== 'bel rtl') {
      newEntry.host = host;
    }

    cleanedData.push(newEntry);
  }

  return cleanedData;
};

const fetch = async dateObj => {
  scrapedData = [];
  dateObj.locale('fr');

  const day = dateObj.format('YYYY-MM-DD');
  const url = `https://www.rtl.be/belrtl/programmes?date=${day}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  $('.r-viewmode--prog-timeline').each((i, el) => {
    const item = $(el);
    const href = item.find('.r-article--title > a.r-article--link').first().attr('href');

    scrapedData.push({
      'datetime_raw': cleanText(item.find('.r-article--time').first().text()),
      'img': item.find('.r-article--img img').first().attr('src'),
      'title': cleanText(item.find('.r-article--title a').first().text()),
      'host': cleanText(item.find('.r-article--authors').first().text()),
      // relative links ("video/...")
      'link': href ? new URL(href, url).href : null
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
  getName: 'bel_rtl',
  supportTomorrow: true,
  getScrap
};
