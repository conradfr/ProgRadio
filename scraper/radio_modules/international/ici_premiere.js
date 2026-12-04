import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = [];

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

// the show page has the description in its ld+json (RadioSeries) and in #sommaire
const fetchDesc = async url => {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);

    for (const script of $('script[type="application/ld+json"]').toArray()) {
      try {
        const json = JSON.parse($(script).html());
        const graph = Array.isArray(json['@graph']) ? json['@graph'] : [json];
        const series = graph.find(entry => entry['@type'] === 'RadioSeries' && entry.description);

        if (series) {
          return cleanText(series.description);
        }
      } catch (error) {
        // invalid json, try the next one
      }
    }

    const description = $('#sommaire p:not([aria-hidden])').toArray()
      .map(p => cleanText($(p).text()))
      .filter(text => text !== '')
      .join('\n');

    return description !== '' ? description : null;
  } catch (error) {
    logger.log('error', `ici_premiere - error fetching description ${url}: ${error.message}`);
    return null;
  }
};

const format = async dateObj => {
  const startDateTime = moment(dateObj).startOf('day');
  const endDateTime = moment(dateObj).endOf('day');

  const descriptions = {};
  const cleanedData = [];

  for (const curr of scrapedData) {
    const currStartDateTime = moment(curr.startTime);

    if (currStartDateTime.isBetween(startDateTime, endDateTime, 'seconds', '[]') === false || !curr.title) {
      continue;
    }

    const newEntry = {
      'date_time_start': currStartDateTime.toISOString(),
      'date_time_end': moment(curr.endTime).toISOString(),
      'title': curr.title,
      'host': cleanText(curr.hosts) || null,
      'img': curr.picture && curr.picture.pattern ? curr.picture.pattern.replace('{width}', '180').replace('{ratio}', '1x1') : null
    };

    if (curr.url) {
      const url = `https://ici.radio-canada.ca/ohdio${curr.url}`;

      if (!(url in descriptions)) {
        descriptions[url] = await fetchDesc(url);
      }

      if (descriptions[url]) {
        newEntry.description = descriptions[url];
      }
    }

    cleanedData.push(newEntry);
  }

  return cleanedData;
};

const fetch = async dateObj => {
  const url = `https://services.radio-canada.ca/bff/audio/graphql?opname=broadcastSchedule&extensions=%7B%22persistedQuery%22%3A%7B%22version%22%3A1%2C%22sha256Hash%22%3A%22cef0db57324d40839c3ac433a07def21242776d58b96a9cd3cc8e45611d23d2c%22%7D%7D&variables=%7B%22params%22%3A%7B%22broadcastingNetworkId%22%3A3%2C%22device%22%3A%22Web%22%2C%22date%22%3A%22${dateObj.format('YYYY-MM-DD')}%22%2C%22liveSchedule%22%3Afalse%2C%22regionId%22%3A8%7D%7D`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url, {
    headers: {
      'content-type': 'application/json',
      'apollo-require-preflight': 1
    }
  });

  scrapedData = [...scrapedData, ...response.data.data.broadcastSchedule.broadcasts];

  return true;
};

const fetchAll = async dateObj => {
  scrapedData = [];

  // the schedule days are in Montreal time, the previous one has the start of the (Paris) day
  const previousDay = moment(dateObj);
  previousDay.subtract(1, 'days');

  try {
    await fetch(previousDay);
  } catch (error) {
    logger.log('warn', `ici_premiere - previous day fetch failed: ${error.message}`);
  }

  return fetch(dateObj);
};

const getScrap = dateObj => {
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};

export default {
  getName: 'ici_premiere',
  supportTomorrow: true,
  getScrap
};
