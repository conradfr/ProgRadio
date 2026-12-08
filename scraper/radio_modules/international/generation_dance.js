import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const dayFr = {
  1: 'lundi',
  2: 'mardi',
  3: 'mercredi',
  4: 'jeudi',
  5: 'vendredi',
  6: 'samedi',
  7: 'dimanche'
};

const dayEn = {
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
  6: 'saturday',
  7: 'sunday'
};

let scrapedData = [];
let scraperConfig = {};

const format = async dateObj => {
  const cleanedData = scrapedData.reduce(function (prev, entry) {
    let regexp = new RegExp(/([0-9]{1,2})[:]([0-9]{2})\s–\s([0-9]{1,2})[:]([0-9]{2})/);
    let match = entry.datetime_raw.match(regexp);

    if (!match) {
      return prev;
    }

    const startDateTime = moment(dateObj);
    const endDateTime = moment(dateObj);

    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);
    endDateTime.hour(match[3]);
    endDateTime.minute(match[4]);
    endDateTime.second(0);

    // end at midnight etc
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': entry.title.trim(),
      'img': entry.img ? entry.img : null,
      'description': entry.description ? entry.description.trim() : null,
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async dateObj => {
  dateObj.locale('fr');
  const day = dayFr[dateObj.isoWeekday()];
  const url = `https://generation.dance/fr/programmes/jour/${day}/`;

  // go through the fetcher
  const fetcherUrl = `${process.env.FETCHER_URL || scraperConfig.fetcher_url}/fetch-html?url=${encodeURIComponent(url)}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(fetcherUrl, {
    headers: {
      'Authorization': `Bearer ${process.env.FETCHER_TOKEN || scraperConfig.fetcher_token}`
    }
  });
  const $ = cheerio.load(response.data);
  const data = $.extract({
    shows: [
      {
        selector: `#gd-program-day-${dayEn[dateObj.isoWeekday()]} article`,
        value: {
          datetime_raw: '.gd-program-card__time',
          title: '.gd-program-card__title-link-text',
          img: {
            selector: '.gd-cover-media img',
            value: 'src'
          },
          description: '.gd-program-card__summary',
        }
      }
    ]
  });

  if (data && data.shows) {
    scrapedData = data.shows;
  }

  return Promise.resolve(true);
};

const fetchAll = dateObj => {
  dateObj.tz('Europe/Luxembourg');
  return fetch(dateObj);
};

const getScrap = (dateObj, _sub_radio, config) => {
  scraperConfig = config || {};

  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};
export default {
  getName: 'generation_dance',
  supportTomorrow: true,
  getScrap
};
