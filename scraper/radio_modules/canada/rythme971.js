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

const fetcherUrl = (url) => `${process.env.FETCHER_URL || scraperConfig.fetcher_url}/fetch-html?url=${encodeURIComponent(url)}`;
const fetcherOptions = () => ({
  headers: {
    'Authorization': `Bearer ${process.env.FETCHER_TOKEN || scraperConfig.fetcher_token}`
  }
});

const format = async (dateObj, sub_radio) => {
  const cleanedData = scrapedData[sub_radio].reduce(async function (prevP, entry) {

    const prev = await prevP;
    const regexp = /([0-9]{1,2})[hH]([0-9]{2})?\s*à\s*([0-9]{1,2})[hH]([0-9]{2})?/;
    const match = entry.datetime_raw.trim().match(regexp);

    if (!match) {
      return prev;
    }

    const startHour = parseInt(match[1], 10);
    const startMinute = match[2] ? parseInt(match[2], 10) : 0;
    const endHour = parseInt(match[3], 10) % 24;
    const endMinute = match[4] ? parseInt(match[4], 10) : 0;

    const startDateTime = moment(dateObj);
    const endDateTime = moment(dateObj);

    startDateTime.hour(startHour);
    startDateTime.minute(startMinute);
    startDateTime.second(0);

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
      'title': entry.title.trim(),
      'img': entry.img ? entry.img.trim() : null,
      'description': entry.description ? entry.description.trim() : null,
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return await Promise.resolve(cleanedData);
};

const fetch = async (dateObj, sub_radio) => {
  const url = 'https://rythme971.ca/#programmation';

  logger.log('info', `fetching ${url}`);

  const day = dayFrInv[dateObj.isoWeekday()];

  // same page for every sub radio and day, fetch it once per run
  const html = await cache.fetchUrl(fetcherUrl(url), undefined, fetcherOptions());
  const $ = cheerio.load(html);
  const data = $.extract({
    shows: [
      {
        selector: `.gb-container #${day} > .gb-container > .gb-container`,
        value: {
          datetime_raw: '.gb-headline-text',
          title: 'h4',
          img: {
            selector: '.gb-block-image img',
            value: 'src'
          },
          description: 'p.gb-headline',
        }
      }
    ]
  });

  scrapedData[sub_radio] = data.shows;

  return Promise.resolve(true);
};

const fetchAll = (dateObj, sub_radio) => {
  return fetch(dateObj, sub_radio);
};

const getScrap = (dateObj, sub_radio, config) => {
  scraperConfig = config;
  dateObj.tz('America/Montreal');
  return fetchAll(dateObj, sub_radio)
    .then(() => {
      return format(dateObj, sub_radio);
    });
};
export default {
  getName: 'rythme971',
  supportTomorrow: true,
  getScrap
};
