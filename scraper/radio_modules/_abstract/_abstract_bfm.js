import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

// bfmtv.com schedule pages: 7 day tabs (.grille_days) starting today, each one from 0:00 to midnight

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

// "url 1x, url 2x": the last one is the largest
const pickImage = (img) => {
  const srcset = img.attr('data-srcset') || img.attr('srcset');

  if (srcset) {
    const candidates = srcset.split(',').map(candidate => candidate.trim().split(/\s+/)[0]).filter(url => url);
    if (candidates.length > 0) {
      return candidates[candidates.length - 1];
    }
  }

  const src = img.attr('src');

  if (!src || src.startsWith('data:')) {
    return null;
  }

  return src.startsWith('http') ? src : `https://www.bfmtv.com${src}`;
};

const getScrap = async (dateObj, url) => {
  const day = moment(dateObj).tz('Europe/Paris');
  const dayName = moment(day).locale('fr').format('dddd').toLowerCase();

  logger.log('info', `fetching ${url} (${dayName})`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  const dayIndex = $('.grille_days > li').toArray()
    .findIndex(li => cleanText($(li).find('span').first().text()).toLowerCase() === dayName);

  if (dayIndex === -1) {
    logger.log('warn', `${url} - day not found (${dayName})`);
    return [];
  }

  const cleanedData = [];

  $('.grille_programmes').eq(dayIndex).find('article.grille_hours_content').each((i, el) => {
    const item = $(el);
    const match = cleanText(item.find('.grille_date').text()).match(/([0-9]{1,2}):([0-9]{2})/);
    const title = cleanText(item.find('.grille_title').text());

    if (match === null || title === '') {
      return;
    }

    const startDateTime = moment(day).startOf('day');
    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);

    cleanedData.push({
      'date_time_start': startDateTime.toISOString(),
      'title': title,
      'img': pickImage(item.find('.grille_picture img').first())
    });
  });

  return cleanedData;
};

export default {
  supportTomorrow: true,
  getScrap
};
