import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

// sub radio => regionId of the schedule api (the regions select of https://ici.radio-canada.ca/ohdio/premiere/horaire).
// Grand Nord (29) has the schedule of Colombie-Britannique (14), Terre-Neuve-et-Labrador (19) the one of Nouvelle-Écosse (25)
const regions = {
  'ici_premiere_main': 8, // Montréal
  'ici_premiere_abitibitemiscamingue': 1,
  'ici_premiere_alberta': 13,
  'ici_premiere_bassaintlaurent': 20,
  'ici_premiere_colombiebritannique': 14,
  'ici_premiere_cotenord': 21,
  'ici_premiere_estrie': 4,
  'ici_premiere_gaspesie': 22,
  'ici_premiere_ileduprinceedouard': 23,
  'ici_premiere_manitoba': 15,
  'ici_premiere_mauricie': 7,
  'ici_premiere_nordontario': 26,
  'ici_premiere_nouveaubrunswick': 24,
  'ici_premiere_nouvelleecosse': 25,
  'ici_premiere_ottawagatineau': 12,
  'ici_premiere_quebec': 9,
  'ici_premiere_saguenay': 10,
  'ici_premiere_saskatchewan': 16,
  'ici_premiere_toronto': 27,
  'ici_premiere_windsor': 28
};

// show page url => promise of its description. Most shows are national: the sub radios of the run
// (scraped in parallel) share them, the in-flight ones included. The process only lasts one run.
const descriptions = new Map();

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

// the api texts can have html entities (Nouvelle-Écosse et&nbsp;T.-N.): loaded as a fragment, text() decodes them
const decodeHtml = text => cheerio.load(text || '', null, false).text();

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

// never rejects (fetchDesc returns null on error)
const getDesc = url => {
  if (!descriptions.has(url)) {
    descriptions.set(url, fetchDesc(url));
  }

  return descriptions.get(url);
};

const format = async (dateObj, broadcasts) => {
  const startDateTime = moment(dateObj).startOf('day');
  const endDateTime = moment(dateObj).endOf('day');

  const cleanedData = [];

  for (const curr of broadcasts) {
    const currStartDateTime = moment(curr.startTime);

    if (currStartDateTime.isBetween(startDateTime, endDateTime, 'seconds', '[]') === false || !curr.title) {
      continue;
    }

    const newEntry = {
      'date_time_start': currStartDateTime.toISOString(),
      'date_time_end': moment(curr.endTime).toISOString(),
      'title': cleanText(decodeHtml(curr.title)),
      'host': cleanText(decodeHtml(curr.hosts)) || null,
      'img': curr.picture && curr.picture.pattern ? curr.picture.pattern.replace('{width}', '180').replace('{ratio}', '1x1') : null
    };

    if (curr.url) {
      const description = await getDesc(`https://ici.radio-canada.ca/ohdio${curr.url}`);

      if (description) {
        newEntry.description = description;
      }
    }

    cleanedData.push(newEntry);
  }

  return cleanedData;
};

const fetch = async (dateObj, regionId) => {
  const url = `https://services.radio-canada.ca/bff/audio/graphql?opname=broadcastSchedule&extensions=%7B%22persistedQuery%22%3A%7B%22version%22%3A1%2C%22sha256Hash%22%3A%22cef0db57324d40839c3ac433a07def21242776d58b96a9cd3cc8e45611d23d2c%22%7D%7D&variables=%7B%22params%22%3A%7B%22broadcastingNetworkId%22%3A3%2C%22device%22%3A%22Web%22%2C%22date%22%3A%22${dateObj.format('YYYY-MM-DD')}%22%2C%22liveSchedule%22%3Afalse%2C%22regionId%22%3A${regionId}%7D%7D`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url, {
    headers: {
      'content-type': 'application/json',
      'apollo-require-preflight': 1
    }
  });

  return response.data.data.broadcastSchedule.broadcasts;
};

const fetchAll = async (dateObj, subRadio, regionId) => {
  // the api days are in the region's time, from ~5am (4am to 7am in Montréal time from the Atlantique to the Pacific):
  // the previous one has the start of the Montréal day, whatever the region
  const previousDay = moment(dateObj);
  previousDay.subtract(1, 'days');

  let previousBroadcasts = [];

  try {
    previousBroadcasts = await fetch(previousDay, regionId);
  } catch (error) {
    logger.log('warn', `ici_premiere (${subRadio}) - previous day fetch failed: ${error.message}`);
  }

  return [...previousBroadcasts, ...await fetch(dateObj, regionId)];
};

const getScrap = async (dateObj, subRadio) => {
  // the importer replaces the day of the radio timezone (America/Montreal for every sub radio), the scraped one must match it.
  // The shows are in utc, the timezone of the sub radio does not matter
  dateObj.tz('America/Montreal');

  const regionId = regions[subRadio];

  if (regionId === undefined) {
    throw new Error(`ici_premiere - unknown sub radio ${subRadio}`);
  }

  const broadcasts = await fetchAll(dateObj, subRadio, regionId);

  return format(dateObj, broadcasts);
};

export default {
  getName: 'ici_premiere',
  supportTomorrow: true,
  getScrap
};
