import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';
import utils from '../../lib/utils.js';

let scrapedData = [];

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

const fetchDesc = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);

    const content = $('div[data-elementor-type="single-post"] .elementor-element-populated .elementor-widget[data-widget_type="theme-post-content.default"] .elementor-widget-container').first();
    const description = content.find('p').toArray()
      .map(p => cleanText($(p).text()))
      .filter(text => text !== '')
      .join('\n');

    return description !== '' ? description : null;
  } catch (error) {
    logger.log('error', `lyonpremiere - error fetching description ${url}: ${error.message}`);
    return null;
  }
};

const format = async dateObj => {
  dateObj.tz('Europe/Paris');
  dateObj.locale('fr');
  const dayString = utils.upperCaseWords(dateObj.format('dddd'));

  const descriptions = {};
  const cleanedData = [];

  for (const entry of scrapedData) {
    // "Jeudi, Lundi, Mardi, Mercredi, Vendredi", empty for the shows without a slot
    if (!entry.days.split(/,\s*/).includes(dayString)) {
      continue;
    }

    // "06h00 10h00", "13h00-20h00", "20H00-00H00"
    const match = entry.datetime_raw.match(/([0-9]{1,2})h([0-9]{2})\s*[-–]?\s*([0-9]{1,2})h([0-9]{2})/i);

    if (match === null || !entry.title) {
      continue;
    }

    const startDateTime = moment(dateObj);
    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    const endDateTime = moment(dateObj);
    endDateTime.hour(match[3]);
    endDateTime.minute(match[4]);
    endDateTime.second(0);

    // end at midnight etc
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    let description = null;
    if (entry.link) {
      if (!(entry.link in descriptions)) {
        descriptions[entry.link] = await fetchDesc(entry.link);
      }

      description = descriptions[entry.link];
    }

    cleanedData.push({
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'img': entry.img || null,
      // some titles end with an empty "avec"
      'title': entry.title.replace(/\s+avec$/i, ''),
      // the listing one is truncated
      'description': description || entry.description_alt || null
    });
  }

  return cleanedData;
};

const fetch = async dateObj => {
  scrapedData = [];
  const url = 'https://www.lyonpremiere.fr/grille-des-programmes/';

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  $('#programme-items .programme-item').each((i, el) => {
    const item = $(el);

    scrapedData.push({
      'days': item.attr('data-filter') || '',
      'datetime_raw': cleanText(item.find('.programme-thumbnail .programme-time-slots').text()),
      'img': item.find('.programme-thumbnail img').first().attr('src'),
      'title': cleanText(item.find('.programme-infos .programme-name').text()),
      'description_alt': cleanText(item.find('.programme-infos .programme-content').text()),
      'link': item.find('.programme-infos > a').first().attr('href') || null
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
  getName: 'lyonpremiere',
  supportTomorrow: true,
  getScrap
};
