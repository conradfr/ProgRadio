import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const timezone = 'America/Montreal';
const baseUrl = 'https://www.rougefm.ca';

// https://www.rougefm.ca/quebec/emissions/ is an Arc XP (Fusion) page: its schedule is the content source
// iheart-on-air-weekly-schedule-custom, that the content api of the site answers in json.
// The week is the current one, sunday to saturday: one array a day, its shows (startMs/stopMs in ms) then the
// first one of the next day. Nothing from midnight to the first show (~5:30am).
const scheduleUrl = `${baseUrl}/pf/api/v3/content/fetch/iheart-on-air-weekly-schedule-custom?query=${encodeURIComponent(JSON.stringify({ stationSlug: 'citf-fm' }))}&_website=rouge-fm`;

// show page url => promise of its description, shared by the days of the run
const descriptions = new Map();

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

// the shows of the site (www.rougefm.ca/quebec/emissions/...) are stories of the content api, with a description,
// or else an intro (the first text element, html). The others link to the iHeart player
const fetchDescription = async href => {
  const url = new URL(href);

  if (url.origin !== baseUrl) {
    return null;
  }

  const query = encodeURIComponent(JSON.stringify({ website_url: url.pathname, 'arc-site': 'rouge-fm' }));

  try {
    const response = await axios.get(`${baseUrl}/pf/api/v3/content/fetch/content-api?query=${query}&_website=rouge-fm`);
    const description = cleanText(response.data?.description?.basic);

    if (description !== '') {
      return description;
    }

    const intro = (response.data?.content_elements || []).find(element => element.type === 'text' && element.content);
    const introText = intro ? cleanText(cheerio.load(intro.content, null, false).text()) : '';

    return introText !== '' ? introText : null;
  } catch (error) {
    logger.log('error', `rouge_1075 - error fetching description ${href}: ${error.message}`);
    return null;
  }
};

// never rejects (fetchDescription returns null on error)
const getDescription = href => {
  if (!descriptions.has(href)) {
    descriptions.set(href, fetchDescription(href));
  }

  return descriptions.get(href);
};

// "HH:mm" of the show day + the days it ends after (midnight => 1)
const wallTime = (ms, dayStart) => {
  const time = moment.tz(ms, timezone);

  return {
    hour: time.hour(),
    minute: time.minute(),
    days: time.clone().startOf('day').diff(dayStart, 'days')
  };
};

const atWallTime = (dateObj, { hour, minute, days }) => {
  return moment(dateObj).startOf('day').add(days, 'days').hour(hour).minute(minute).second(0).millisecond(0);
};

// the shows of the week day of dateObj. The week is the current one, the next days of the scrap (sunday when
// scraped on saturday) are built from their week day of this week: the grid is weekly
const format = async (dateObj, week) => {
  const weekday = dateObj.day();
  const cleanedData = [];

  for (const day of week) {
    if (!Array.isArray(day) || day.length === 0) {
      continue;
    }

    const dayStart = moment.tz(day[0].startMs, timezone).startOf('day');

    if (dayStart.day() !== weekday) {
      continue;
    }

    for (const show of day) {
      const start = wallTime(show.startMs, dayStart);

      // the first show of the next day
      if (start.days !== 0 || !show.name) {
        continue;
      }

      const newEntry = {
        'date_time_start': atWallTime(dateObj, start).toISOString(),
        'date_time_end': atWallTime(dateObj, wallTime(show.stopMs, dayStart)).toISOString(),
        'title': cleanText(show.name),
        'img': show.destination?.thumbnail?.originalImage || null
      };

      if (show.destination?.href) {
        const description = await getDescription(show.destination.href);

        if (description) {
          newEntry.description = description;
        }
      }

      cleanedData.push(newEntry);
    }
  }

  return cleanedData.sort((a, b) => a.date_time_start.localeCompare(b.date_time_start));
};

const fetch = async () => {
  logger.log('info', `fetching ${scheduleUrl}`);

  const response = await axios.get(scheduleUrl);

  return Array.isArray(response.data) ? response.data : [];
};

const getScrap = async dateObj => {
  dateObj.locale('fr');
  dateObj.tz(timezone);

  const week = await fetch();

  return format(dateObj, week);
};

export default {
  getName: 'rouge_1075',
  supportTomorrow: true,
  getScrap
};
