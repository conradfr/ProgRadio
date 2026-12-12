import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const timezone = 'America/Montreal';

const dayEn = {
  1: 'MONDAY',
  2: 'TUESDAY',
  3: 'WEDNESDAY',
  4: 'THURSDAY',
  5: 'FRIDAY',
  6: 'SATURDAY',
  7: 'SUNDAY'
};

// the api answers 403 without one of these headers (the key alone or the platform/tenant are enough)
const headers = {
  'x-api-key': '5a5b3c38-a0e7-42ca-9a7a-b134e0e02a5a/qub-web-qubradio',
  'x-pfu-platform': 'WEB',
  'x-pfu-tenant': 'QUB'
};

const apiUrl = slug => `https://api.qub.ca/content-delivery-service/v1/entities?slug=${encodeURIComponent(slug)}`;

const timeRegexp = /^([0-9]{1,2}):([0-9]{2})$/;

const cleanText = text => cheerio.load(text || '', null, false).text().replace(/\s+/g, ' ').trim();

// show slug => promise of its description, shared by the days of the run
const descriptions = new Map();

// the show entity (/balado/<slug>) has the description, and its last episodes (1.3MB, 90KB gzipped)
const fetchDescription = async slug => {
  try {
    const response = await axios.get(apiUrl(slug), { headers });
    const description = cleanText(response.data?.description);

    return description !== '' ? description : null;
  } catch (error) {
    logger.log('error', `qub_radio - error fetching description ${slug}: ${error.message}`);
    return null;
  }
};

// never rejects (fetchDescription returns null on error)
const getDescription = slug => {
  if (!descriptions.has(slug)) {
    descriptions.set(slug, fetchDescription(slug));
  }

  return descriptions.get(slug);
};

const dateTimeFromTime = (dateObj, time) => {
  const match = (time || '').match(timeRegexp);

  if (!match) {
    return null;
  }

  return moment(dateObj).startOf('day').hour(parseInt(match[1], 10)).minute(parseInt(match[2], 10));
};

// the grid is weekly: the items of the day of week, startTime/endTime "HH:mm", the end is the last minute (07:59 => 08:00)
const format = async (dateObj, items) => {
  const shows = [];

  for (const item of items) {
    const show = item.audioShowPresentationEntity || {};
    const broadcast = item.broadcast || {};

    if (broadcast.dayOfWeek !== dateObj.isoWeekday() || !show.label) {
      continue;
    }

    const startDateTime = dateTimeFromTime(dateObj, broadcast.startTime);
    const endDateTime = dateTimeFromTime(dateObj, broadcast.endTime);

    if (startDateTime === null || endDateTime === null) {
      continue;
    }

    endDateTime.add(1, 'minutes');

    if (!endDateTime.isAfter(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    shows.push({ show, startDateTime, endDateTime });
  }

  shows.sort((a, b) => a.startDateTime.diff(b.startDateTime));

  const cleanedData = [];

  for (const [index, { show, startDateTime, endDateTime }] of shows.entries()) {
    // the grid can overlap (sunday: 11:00-12:59 then 12:00-12:59), the next show wins
    const next = shows[index + 1];
    const end = next && next.startDateTime.isBefore(endDateTime) ? next.startDateTime : endDateTime;

    if (!end.isAfter(startDateTime)) {
      continue;
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': end.toISOString(),
      'title': cleanText(show.label),
      'img': show.mainImage?.url || null
    };

    if (show.slug) {
      const description = await getDescription(show.slug);

      if (description) {
        newEntry.description = description;
      }
    }

    cleanedData.push(newEntry);
  }

  return cleanedData;
};

const fetch = async dateObj => {
  const url = apiUrl(`/grille-horaire-radio/${dayEn[dateObj.isoWeekday()]}`);

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url, { headers });

  return response.data?.knownEntities?.audioShowBroadcastItems || [];
};

const getScrap = async dateObj => {
  dateObj.tz(timezone);
  dateObj.locale('fr');

  const items = await fetch(dateObj);

  return format(dateObj, items);
};

export default {
  getName: 'qub_radio',
  supportTomorrow: true,
  getScrap
};
