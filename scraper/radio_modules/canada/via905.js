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
    const regexp = /([0-9]{1,2})[:]([0-9]{2})/;
    const match = entry.datetime_raw.trim().match(regexp);

    if (!match) {
      return prev;
    }

    const startHour = parseInt(match[1], 10);
    const startMinute = match[2] ? parseInt(match[2], 10) : 0;

    const startDateTime = moment(dateObj);

    startDateTime.hour(startHour);
    startDateTime.minute(startMinute);
    startDateTime.second(0);

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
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
  const url = 'https://www.via905.fm/emissions';

  logger.log('info', `fetching ${url}`);

  const day = dayFrInv[dateObj.isoWeekday()];

  // same page for every sub radio and day, fetch it once per run
  const html = await cache.fetchUrl(fetcherUrl(url), undefined, fetcherOptions());
  const $ = cheerio.load(html);
  const data = $.extract({
    shows: [
      {
        // day ids are WordPress slugs, sometimes with a dedup suffix (e.g. "mardi-25"), match "<day>" or "<day>-*"
        selector: `[id="${day}"] > .qt-show-schedule-day > .col, [id^="${day}-"] > .qt-show-schedule-day > .col`,
        value: {
          datetime_raw: '.qt-time',
          title: '.via-grille-titre a',
          img: {
            selector: '.via-grille-photo img',
            value: 'src'
          },
          description: '.via-grille-desc',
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
  dateObj.locale('fr');
  return fetchAll(dateObj, sub_radio)
    .then(() => {
      return format(dateObj, sub_radio);
    });
};
export default {
  getName: 'via905',
  supportTomorrow: true,
  getScrap
};
