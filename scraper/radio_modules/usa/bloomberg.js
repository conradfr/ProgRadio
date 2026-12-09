import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';
import cache from '../../lib/cache.js';

let scrapedData = {};

const dayEn = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday'
};

const subRadios = {
  'bloomberg_newyork': 'WBBR_RADIO',
  'bloomberg_washington': 'WASHINGTON_DC_RADIO',
  'bloomberg_boston': 'BOSTON_RADIO'
}

const format = async (dateObj, subRadio) => {
  const cleanedData = scrapedData[subRadio].reduce(function (prev, entry) {
    const regexp = new RegExp(/([0-9]{1,2})[:]([0-9]{1,2})/);

    // START

    let match = entry.datetime_start_raw.match(regexp);

    if (!match) {
      return prev;
    }

    const startDateTime = moment(dateObj);

    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);
    startDateTime.millisecond(0);

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'title': entry.title.trim(),
      'description': entry.description ? entry.description.replace(/\n/g, ' ').replace(/\s\s/g, ' ').trim() : null,
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async (dateObj, subRadio) => {
  const url = 'https://www.bloombergradio.com/schedule/';
  const day = dayEn[dateObj.isoWeekday()];
  const subRadioId = subRadios[subRadio];

  logger.log('info', `fetching ${url}`);

  // same page for every sub radio and day, fetch it once per run
  const html = await cache.fetchUrl(url);
  const $ = cheerio.load(html);
  const data = $.extract({
    shows: [
      {
        selector: `.show-block.day_${day}.station_${subRadioId}`,
        value: {
          datetime_start_raw: '.col-md-2',
          title: 'h2',
          description: '.textbox',
        }
      }
    ]
  });

  if (data && data.shows) {
    scrapedData[subRadio] = data.shows;
  }

  return Promise.resolve(true);
};

const fetchAll = (dateObj, subRadio) => {
  return fetch(dateObj, subRadio);
};

const getScrap = (dateObj, subRadio) => {
  dateObj.locale('fr');
  dateObj.tz('America/New_York');
  return fetchAll(dateObj, subRadio)
    .then(() => {
      return format(dateObj, subRadio);
    });
};
export default {
  getName: 'bloomberg',
  supportTomorrow: true,
  getScrap
};
