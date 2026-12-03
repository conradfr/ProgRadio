import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = {};
let cleanedData = {};

const format = (dateObj, subRadio) => {
  dateObj.tz('Europe/Paris');

  // we use reduce instead of map to act as a map+filter in one pass
  cleanedData[subRadio] = scrapedData[subRadio].reduce(function (prev, curr) {
    // TIME

    let regexp = new RegExp(/([0-9]{1,2}):([0-9]{0,2})/);
    let match = curr.date_time_start.match(regexp);
    let match2 = curr.date_time_end.match(regexp);

    // should not happen
    if (match === null || match2 === null || !curr.title) {
      return prev;
    }

    const startHour = parseInt(match[1], 10);
    const startMinute = match[2].length > 0 ? parseInt(match[2], 10) : 0;
    const endHour = parseInt(match2[1], 10);
    const endMinute = match2[2].length > 0 ? parseInt(match2[2], 10) : 0;

    const startDateTime = moment(dateObj);
    startDateTime.hour(startHour);
    startDateTime.minute(startMinute);
    startDateTime.second(0);

    const endDateTime = moment(dateObj);
    endDateTime.hour(endHour);
    endDateTime.minute(endMinute);
    endDateTime.second(0);

    // end at midnight etc
    if (endHour * 60 + endMinute <= startHour * 60 + startMinute) {
      endDateTime.add(1, 'days');
    }

    // Export

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': curr.title,
      'img': curr.img || null,
      'host': curr.host || null,
      'description': curr.description || null,
    }

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData[subRadio]);
};

const fetch = async (dateObj, subRadio) => {
  scrapedData[subRadio] = [];
  dateObj.locale('fr');
  const url = 'https://www.nova.fr/la-grille-nova/';
  const dayNum = dateObj.isoWeekday();

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  $(`#grille-day-${dayNum} .wg-program`).each((i, el) => {
    const program = $(el);
    const timeSpans = program.find('.wg-time span');

    scrapedData[subRadio].push({
      'img': program.find('.wg-card img.wg-cover').first().attr('src'),
      'date_time_start': timeSpans.eq(0).text().trim(),
      'date_time_end': timeSpans.eq(1).text().trim(),
      'title': program.find('.wg-main-link').first().text().trim(),
      'host': program.find('.wg-presenter').first().text().trim(),
      'description': program.find('.wg-desc').first().text().trim(),
    });
  });

  return Promise.resolve(true);
};

const fetchAll = (dateObj, subRadio) => {
  return fetch(dateObj, subRadio);
};

const getScrap = (dateObj, subRadio) => {
  // quick fix
  if (!subRadio || subRadio === 'radionova') {
    subRadio = 'radionova_main';
  }

  return fetchAll(dateObj, subRadio)
    .then(() => {
      return format(dateObj, subRadio);
    });
};

export default {
  getName: 'radionova',
  supportTomorrow: true,
  getScrap
};
