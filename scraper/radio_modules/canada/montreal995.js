import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const dayLetter = {
  1: 'A',
  2: 'B',
  3: 'C',
  4: 'D',
  5: 'E',
  6: 'F',
  7: 'G'
};

let scrapedData = [];

const format = async dateObj => {
  const cleanedData = scrapedData.reduce(function (prev, entry, index) {
    // "De  22h00  à  00h00 ": any number of spaces, "De" or "de"
    const regexp = /\bde\s+([0-9]{1,2})\s*h\s*([0-9]{2})?\s*(?:–|-|à)\s*([0-9]{1,2})\s*h\s*([0-9]{2})?/i;
    const match = (entry.datetime_raw || '').replace(/\s+/g, ' ').match(regexp);

    if (!match) {
      return prev;
    }

    const startDateTime = moment(dateObj);

    startDateTime.hour(match[1]);
    startDateTime.minute(match[2] || 0);
    startDateTime.second(0);
    startDateTime.millisecond(0);

    const endDateTime = moment(dateObj);

    endDateTime.hour(match[3]);
    endDateTime.minute(match[4] || 0);
    endDateTime.second(0);
    endDateTime.millisecond(0);

    // midnight etc
    if (startDateTime.hour() > endDateTime.hour() || (endDateTime.hour() === 0 && endDateTime.minute() === 0)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': entry.title.trim(),
      'img': entry.img ? `https://995.fm${entry.img.trim()}` : null,
      'host': entry.host ? entry.host.trim() : null,
      'description': entry.description.trim() || null,
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async dateObj => {
  const url = 'https://995.fm';
  dateObj.locale('fr');
  dateObj.tz('America/Montreal');
  const day = dayLetter[dateObj.isoWeekday()];

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);
  const data = $.extract({
    shows: [
      {
        selector: `#collapse-${day} > .box_item_info`,
        value: {
          datetime_raw: '.border-radius-right, .noborder-radius-right',
          title: 'h2',
          img: {
            selector: '.img-fluid',
            value: 'src'
          },
          host: '.cbleuflash',
          description: '.cblack',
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
  return fetch(dateObj);
};

const getScrap = dateObj => {
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};
export default {
  getName: 'montreal995',
  supportTomorrow: true,
  getScrap
};
