import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

const format = (scrapedData, dateObj) => {
  // we use reduce instead of map to act as a map+filter in one pass
  return scrapedData.reduce(function (prev, curr) {
    let regexp = new RegExp(/^([0-9]{1,2})H([0-9]{1,2})/);
    let match = curr.datetime_raw.match(regexp);

    // no time = exit
    if (match === null) {
      return prev;
    }

    const startDateTime = moment(dateObj);

    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'title': curr.title,
      'description': curr.description_alt || curr.description || null,
      'img': curr.img || null,
    };

    if (curr.host) {
      // "Avec  Tanguy , Béné"
      newEntry.host = curr.host.replace(/^Avec\s*/, '').replace(/\s*,\s*/g, ', ').trim();
    }

    prev.push(newEntry);
    return prev;
  }, []);
};

// host and longer description, only some shows have a page
const fetchShow = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);
    const header = $('.card-podcast-episode-header__text').first();

    return {
      'description_alt': cleanText(header.find('p:nth-child(2)').first().text()),
      'host': cleanText(header.find('p:first-child').first().text())
    };
  } catch (error) {
    logger.log('warn', `nrj_be - error fetching show ${url}: ${error.message}`);
    return {};
  }
};

const fetch = async (url, dateObj) => {
  const dateStr = dateObj.format('YYYY-MM-DD');
  url = `${url}?date=${dateStr}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  const scrapedData = [];

  for (const el of $('ul.list-prog-grid-item li .prog-grid-item').toArray()) {
    const item = $(el);

    const listing = {
      'img': item.find('.img-fluid').first().attr('data-src'),
      'datetime_raw': cleanText(item.find('.prog-grid-item__time > div').first().text()),
      'title': cleanText(item.find('.prog-grid-item__text h2').first().text()),
      'description': cleanText(item.find('.prog-grid-item__text p').first().text()),
    };

    const link = item.find('a.prog-grid-item__main').first().attr('href');
    if (link) {
      Object.assign(listing, await fetchShow(new URL(link, url).href));
    }

    scrapedData.push(listing);
  }

  return scrapedData;
};

const getScrap = async (url, name, dateObj) => {
  dateObj.tz('Europe/Brussels');

  const scrapedData = await fetch(url, dateObj);
  return format(scrapedData, dateObj);
};

export default {
  supportTomorrow: true,
  getScrap
};
