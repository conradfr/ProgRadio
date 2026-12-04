import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const baseUrl = 'https://www.bretagne5.fr';

let scrapedData = [];

const dayNameFr = [
  'Lundi:',
  'Mardi:',
  'Mercredi:',
  'Jeudi:',
  'Vendredi:',
  'Samedi:',
  'Dimanche:'
];

const timeRegexp = /([0-9]{1,2}):([0-9]{1,2})-([0-9]{1,2}):([0-9]{1,2})/;

const fetchDesc = async link => {
  try {
    const response = await axios.get(`${baseUrl}${link}`);
    const $ = cheerio.load(response.data);
    const description = $('.banner_padding p.description').first().text().replace(/\s+/g, ' ').trim();

    return description !== '' ? description : null;
  } catch (error) {
    logger.log('error', `bretagne5 - error fetching description ${link}: ${error.message}`);
    return null;
  }
};

const format = async dateObj => {
  dateObj.tz('Europe/Paris');
  dateObj.locale('fr');

  const dayName = dayNameFr[dateObj.isoWeekday() - 1];
  const descriptions = {};
  const cleanedData = [];

  for (const entry of scrapedData) {
    const timeRaw = entry.slots[dayName];

    if (!timeRaw || timeRaw === 'fermé') {
      continue;
    }

    const match = timeRaw.match(timeRegexp);

    if (match === null) {
      continue;
    }

    const startDateTime = moment(dateObj);
    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    // 24:00 bubbles up to the next day
    const endDateTime = moment(dateObj);
    endDateTime.hour(match[3]);
    endDateTime.minute(match[4]);
    endDateTime.second(0);

    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    if (entry.link) {
      if (!(entry.link in descriptions)) {
        descriptions[entry.link] = await fetchDesc(entry.link);
      }
    }

    const newEntry = {
      date_time_start: startDateTime.toISOString(),
      date_time_end: endDateTime.toISOString(),
      host: entry.host || null,
      title: entry.title || null,
      img: entry.img ? `${baseUrl}${entry.img}` : null,
      description: (entry.link && descriptions[entry.link]) || null
    };

    if (entry.subs.length > 0) {
      const sections = [];
      entry.subs.forEach(function (sub) {
        const matchSub = (sub.slots[dayName] || '').match(timeRegexp);

        if (matchSub !== null) {
          const sectionStartDateTime = moment(dateObj);
          sectionStartDateTime.hour(matchSub[1]);
          sectionStartDateTime.minute(matchSub[2]);
          sectionStartDateTime.second(0);

          sections.push({
            date_time_start: sectionStartDateTime.toISOString(),
            title: sub.title,
            presenter: sub.presenter || null,
            description: sub.description || null,
            img: sub.img ? `${baseUrl}${sub.img}` : null,
          });
        }
      });

      newEntry.sections = sections;
    }

    cleanedData.push(newEntry);
  }

  return cleanedData;
};

// Only look at the item's own columns: sub shows are nested program_items inside it
const extractItem = ($, item) => {
  const slots = {};
  item.children('.col_1_program').find('.office-hours__item').each((i, el) => {
    const label = $(el).find('.office-hours__item-label').text().trim();
    slots[label] = $(el).find('.office-hours__item-slots').text().trim();
  });

  const col3 = item.children('.col_3_program');

  return {
    slots,
    img: item.children('.col_2_program').find('.media--image img').first().attr('data-src'),
    title: col3.find('h3').first().text().trim(),
    host: col3.find('.author_content span').first().text().trim(),
    description: col3.find('.title_program').first().text().trim(),
    link: item.find('a.ajax-link').first().attr('href') || null
  };
};

const fetch = async dateObj => {
  scrapedData = [];
  const day = dateObj.format('YYYY-MM-DD');
  const url = `${baseUrl}/grille-des-programmes?date=${day}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  $('#node_content > .views-element-container > .view-the-programs > .view-content > .list-programs > .program_item').each((i, el) => {
    const item = $(el);
    const entry = extractItem($, item);

    entry.subs = item.find('.sub_shows_display .list-programs > .program_item').toArray().map(subEl => {
      const sub = extractItem($, $(subEl));
      return {
        slots: sub.slots,
        title: sub.title,
        description: sub.description,
        presenter: sub.host,
        img: sub.img
      };
    });

    scrapedData.push(entry);
  });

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
  getName: 'bretagne5',
  supportTomorrow: true,
  getScrap
};
