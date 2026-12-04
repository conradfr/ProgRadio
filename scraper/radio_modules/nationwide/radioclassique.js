import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const baseUrl = 'https://www.radioclassique.fr';

// host is string as "par <host>"
const regexpHost = new RegExp(/par(\n){0,1} (?<host>[\'\w\s\A-zÀ-ÿ\|]+)/);

let scrapedData = [];

const getHost = hostRaw => {
  // "par\n\t\t\tRadio Classique"
  const match = (hostRaw || '').replace(/\s+/g, ' ').match(regexpHost);

  if (match !== null && match.groups.host !== undefined) {
    return match.groups.host.trim();
  }

  return null;
};

const format = dateObj => {

  // we use reduce instead of map to act as a map+filter in one pass
  const cleanedData = scrapedData.reduce(function (prev, curr) {
    // apparently sometimes it's empty
    if (!curr.datetime_raw) {
      return prev;
    }

    const date = moment.unix(parseInt(curr.datetime_raw));
    date.second(0);

    const newEntry = {
      'date_time_start': date.toISOString(),
      'title': curr.title,
      'img': curr.img || null,
      'description': curr.description || null
    };

    const host = getHost(curr.host_raw);
    if (host !== null) {
      newEntry.host = host;
    }

    // getting correctly formed url for images
    if (typeof newEntry.img === 'string' && newEntry.img.length > 0 && newEntry.img.substring(0, 4) !== 'http') {
      newEntry.img = baseUrl + newEntry.img;
    }

    // sections
    if (curr.subs.length > 0) {
      newEntry.sections = curr.subs.map(sub => {
        const newSub = {
          'title': sub.title,
          // "2026-12-04T05:00:00+00:00"
          'date_time_start': moment(sub.datetime_raw).toISOString()
        };

        const presenter = getHost(sub.host_raw);
        if (presenter !== null) {
          newSub.presenter = presenter;
        }

        return newSub;
      });
    }

    prev.push(newEntry);

    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetchShow = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);
    const block = $('.program__block').first();
    const img = block.find('.block-image > img').first();

    return {
      'img': img.attr('data-lazy-src') || img.attr('src'),
      'description': block.find('.program__block__content > p').eq(1).text().replace(/\s+/g, ' ').trim()
    };
  } catch (error) {
    logger.log('warn', `radioclassique - error fetching show ${url}: ${error.message}`);
    return {};
  }
};

const fetch = async dateObj => {
  scrapedData = [];

  let dayFormat = dateObj.format('YYYY-MM-DD');
  let url = `${baseUrl}/radio/grille-des-programmes/${dayFormat}/`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  // the same shows air several times a day
  const shows = {};

  for (const rowEl of $('.timeline__block__row').toArray()) {
    const row = $(rowEl);

    const datetime_raw = row.find('time').first().attr('data-time'); /* utc */

    const subs = row.find('.timeline__block__content__sub_item').toArray()
      .map(subEl => {
        const sub = $(subEl);

        return {
          'datetime_raw': sub.find('time').first().attr('datetime'),
          'title': sub.find('p a').first().text().trim(),
          'host_raw': sub.find('p em').first().text()
        };
      })
      .filter(sub => sub.datetime_raw && sub.title !== '');

    for (const pEl of row.find('.timeline__block__content > .timeline__block__content__item > p').toArray()) {
      const p = $(pEl);
      const link = p.find('a').first();

      const listing = {
        'datetime_raw': datetime_raw,
        'title': link.text().trim(),
        'host_raw': p.find('em').first().text(),
        'subs': subs
      };

      if (listing.title === '') {
        continue;
      }

      const href = link.attr('href');
      if (href) {
        const showUrl = new URL(href, url).href;

        if (!(showUrl in shows)) {
          shows[showUrl] = await fetchShow(showUrl);
        }

        Object.assign(listing, shows[showUrl]);
      }

      scrapedData.push(listing);
    }
  }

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
  getName: 'radioclassique',
  supportTomorrow: true,
  getScrap
};
