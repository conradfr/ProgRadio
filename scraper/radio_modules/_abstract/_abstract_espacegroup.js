import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';
import cache from '../../lib/cache.js';

const dayFr = {
  'lundi': 1,
  'mardi': 2,
  'mercredi': 3,
  'jeudi': 4,
  'vendredi': 5,
  'samedi': 6,
  'dimanche': 7
};

let scraperConfig = {};
let scrapedData = {};

// the sub radios of a radio are scraped concurrently, each one needs its own data
// (sub radio code names already contain the radio prefix)
const getKey = (name, subRadio) => subRadio || name;

// through the fetcher, the cache makes the sub radios sharing an url (and the descriptions) a single request
const fetchHtml = async (url) => {
  const realUrl = `${process.env.FETCHER_URL || scraperConfig.fetcher_url}/fetch-html?url=${encodeURIComponent(url)}`;

  const html = await cache.fetchUrl(realUrl, undefined, {
    headers: {
      'Authorization': `Bearer ${process.env.FETCHER_TOKEN || scraperConfig.fetcher_token}`
    }
  });

  return cheerio.load(html);
};

const getDescription = async (url) => {
  try {
    logger.log('info', `fetching description ${url}`);
    let description = '';

    const $ = await fetchHtml(url);
    const data = $.extract({
      description: '.main-article p',
    });

    if(data.description) {
      description = data.description;
    }

    return Promise.resolve(description);
  } catch (error) {
    logger.log('warn', 'error fetching description');
    return Promise.resolve(null);
  }
};

const format = async (dateObj, key) => {
  const cleanedData = await scrapedData[key].reduce(async function(prevP, entry){
    const prev = await prevP;
    if (!entry.datetime_raw || !entry.title) {
      return prev;
    }

    let matched = false;
    let match_time = null;

    let regexp = new RegExp(/^Du\s(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\sau\s(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/);
    let match = entry.datetime_raw.trim().match(regexp);

    if (match !== null) {
      if (dateObj.isoWeekday() >= dayFr[match[1]] && dateObj.isoWeekday() <= dayFr[match[2]]) {
        matched = true;
      }
    }

    /*        if (matched === false) {
                regexp = new RegExp(/^Toute la semaine/);
                match = entry.datetime_raw.match(regexp);

                if (match !== null) {
                    matched = true;
                }
            }*/

    if (matched === false) {
      regexp = new RegExp(/^Le week-end/);
      match = entry.datetime_raw.trim().match(regexp);

      if (match !== null && [6, 7].indexOf(dateObj.isoWeekday()) > -1) {
        matched = true;
      } else {
        regexp = new RegExp(/^(Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)/);
        match = entry.datetime_raw.trim().match(regexp);

        if (match !== null && dateObj.isoWeekday() === dayFr[match[1].toLowerCase()]) {
          matched = true;
        }
      }
    }

    if (matched === true) {
      regexp = new RegExp(/([0-9]{1,2})[h|H]([0-9]{2}) - ([0-9]{1,2})[h|H]([0-9]{2})/);
      match_time = entry.datetime_raw.trim().match(regexp);
    } else {
      return prev;
    }

    const startDateTime = moment(dateObj);
    startDateTime.hour(match_time[1]);
    startDateTime.minute(match_time[2]);
    startDateTime.second(0);

    const endDateTime = moment(dateObj);
    endDateTime.hour(match_time[3]);
    endDateTime.minute(match_time[4]);
    endDateTime.second(0);

    // midnight etc
    if (startDateTime.hour() > endDateTime.hour() || (endDateTime.hour() === 0 && endDateTime.minute() === 0)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'img': entry.img ? entry.img : null,
      'title': entry.title ? entry.title.replace(/\s+/g, ' ').trim() : null,
      'host': entry.host ? entry.host.replace(/^avec /i, '') : null
    };

    if (entry.link) {
      const description = await getDescription(entry.link);
      // some are just punctuation, e.g. "."
      if (description && /\p{L}/u.test(description)) {
        newEntry.description = description.trim();
      }
    }

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async (dateObj, key, url) => {
  dateObj.locale('fr');

  logger.log('info', `fetching ${url} (${key})`);

  try {
    const $ = await fetchHtml(url);
    const data = $.extract({
      shows: [
        {
          selector: '.row > .post',
          value: {
            datetime_raw: '.item-content > .item-icons',
            host: '.item-content > p',
            title: '.item-content > h3 > a',
            img: {
                selector: '.item-header > a > img',
                value: 'data-src'
            },
            link: {
              selector: '.item-content > a',
              value: 'href'
            },
          }
        }
      ]
    });

    if (data && data.shows) {
      scrapedData[key] = data.shows;
    }
  } catch (error) {
    logger.log('error', 'error fetching schedule');
  }

  return Promise.resolve(true);
};

const fetchAll = (dateObj, key, url) => {
  return fetch(dateObj, key, url);
};

// subRadio is optional, the url can differ by sub radio
const getScrap = (dateObj, name, url, config, subRadio = null) => {
  const key = getKey(name, subRadio);

  scraperConfig = config;
  scrapedData[key] = [];
  return fetchAll(dateObj, key, url)
    .then(async () => {
      return await format(dateObj, key);
    });
};

export default {
  supportTomorrow: true,
  getScrap
};
