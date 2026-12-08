import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';
import cache from '../../lib/cache.js';

// iHeart station schedule pages (https://<station>.iheart.com/schedule/<weekday>/) are server-side
// rendered: the data is in window.__PRELOADED_STATE__, in the cache entry
// getOnairSchedule-<station slug>-<weekday> = {current, schedule: [...], timeZone}.
// A weekday page goes from the first show of that day (not midnight, ~5am) to the first show of the
// next day: a full local day needs the previous weekday page as well.
// The pages cover yesterday to the next 6 days.
// Shows with a showSite have a page at https://<station>.iheart.com/featured/<showSite.slug>/: its
// .microsite-description is the show description (the page state only has the station one).
// iHeart's CDN (Fastly) answers 406 to some clients, the production server included at times: a
// blocked request is retried through the fetcher, which renders the page in a browser. That is slow
// (~20s a page), so it is only a fallback. Its pages have no .microsite-description: the description
// is then taken from the meta description (the same text, without the "Full Bio" link).

const stateRegexp = /window\.__PRELOADED_STATE__\s*=\s*(\{.*?\})\s*;?\s*<\/script>/s;

// "shows/On-Air With Ryan Seacrest (94)" => "On-Air With Ryan Seacrest"
const parseShowName = show => {
  const match = (show || '').match(/^shows\/(.+?)(?:\s*\(\d+\))?$/);
  return match !== null ? match[1].trim() : null;
};

// the slot name is the host for "On-Air With Ryan Seacrest" (name: "Ryan Seacrest"), but not for
// "American Top 40 with Ryan Seacrest" (name: "American Top 40") or "Sisanie" (name: "Sisanie")
const getHost = (title, name) => {
  if (!name || !title || title === name || title.startsWith(name)) {
    return null;
  }

  return title.includes(name) ? name : null;
};

// iHeart placeholder when the show has no description:
// "Want to know more about X? Get their official bio, social pages & articles on iHeartRadio"
// "Get his official bio, social pages, articles and more online!"
const genericDescriptionRegexp = /official bio, social pages/i;

let scraperConfig = {};

const blockedStatuses = [403, 406, 429];

const fetchHtml = async url => {
  try {
    const response = await axios.get(url);
    return response.data;
  } catch (error) {
    if (!blockedStatuses.includes(error.response?.status)) {
      throw error;
    }

    logger.log('warn', `iheart - ${url} -> ${error.response.status}, retrying through the fetcher`);

    const fetcherUrl = `${process.env.FETCHER_URL || scraperConfig.fetcher_url}/fetch-html?url=${encodeURIComponent(url)}`;

    // cached: the radio is scraped for several days in a run, they share pages
    return cache.fetchUrl(fetcherUrl, undefined, {
      headers: {
        'Authorization': `Bearer ${process.env.FETCHER_TOKEN || scraperConfig.fetcher_token}`
      }
    });
  }
};

// featured page url => Promise of the description, shared by every day scraped in the same run
const descriptions = new Map();

const fetchDescription = async url => {
  try {
    const $ = cheerio.load(await fetchHtml(url));
    const element = $('.microsite-description').first();

    // the "Full Bio" link to /featured/<slug>/about/
    element.find('a').remove();

    const description = (element.length > 0 ? element.text() : $('meta[name="description"]').attr('content') || '')
      .replace(/\s+/g, ' ')
      .trim();

    return description !== '' && !genericDescriptionRegexp.test(description) ? description : null;
  } catch (error) {
    logger.log('warn', `iheart - error fetching description ${url}: ${error.message}`);
    return null;
  }
};

const getDescription = (url, slug) => {
  if (!slug) {
    return Promise.resolve(null);
  }

  const featuredUrl = `${new URL(url).origin}/featured/${slug}/`;

  if (!descriptions.has(featuredUrl)) {
    descriptions.set(featuredUrl, fetchDescription(featuredUrl));
  }

  return descriptions.get(featuredUrl);
};

// returns {timeZone, schedule}
const fetchDay = async (url, weekday) => {
  const dayUrl = `${url.replace(/\/+$/, '')}/${weekday}/`;

  logger.log('info', `fetching ${dayUrl}`);

  const html = await fetchHtml(dayUrl);
  const match = typeof html === 'string' ? html.match(stateRegexp) : null;

  if (match === null) {
    throw new Error(`no preloaded state in ${dayUrl}`);
  }

  const state = JSON.parse(match[1]);
  const entry = (state.cache || []).find(([key]) => /^getOnairSchedule-/.test(key));
  const data = entry && entry[1] ? entry[1].data : null;

  return {
    timeZone: data?.timeZone || state.site?.site?.sites?.find?.timeZone || null,
    schedule: data?.schedule || []
  };
};

const format = (schedule, dayStart, dayEnd) => {
  const seen = new Set();

  return schedule
    .filter(entry => {
      const start = moment(entry.startDate);

      // both pages have the show at the boundary
      if (seen.has(entry.startDate) || start.isBefore(dayStart) || !start.isBefore(dayEnd)) {
        return false;
      }

      seen.add(entry.startDate);
      return true;
    })
    .map(entry => {
      const title = parseShowName(entry.show) || entry.name;

      return {
        'date_time_start': moment(entry.startDate).toISOString(),
        'date_time_end': moment(entry.stopDate).toISOString(),
        'title': title,
        'host': getHost(title, entry.name),
        'img': entry.showSite?.configByLookup?.sections?.general?.thumbnail_image?.asset?.href || null,
        'slug': entry.showSite?.slug || null
      };
    })
    .sort((a, b) => a.date_time_start.localeCompare(b.date_time_start));
};

const getScrap = async (dateObj, url, name, config) => {
  scraperConfig = config || {};

  const pages = {};
  const getPage = async weekday => {
    if (pages[weekday] === undefined) {
      pages[weekday] = await fetchDay(url, weekday);
    }

    return pages[weekday];
  };

  // the timezone of the station is in the page: fetch one first to get the local day
  const firstPage = await getPage(moment(dateObj).locale('en').format('dddd').toLowerCase());

  if (firstPage.timeZone === null) {
    logger.log('error', `${name} - no timezone in the schedule page`);
    return [];
  }

  dateObj.tz(firstPage.timeZone);

  const dayStart = moment(dateObj).startOf('day');
  const dayEnd = moment(dayStart).add(1, 'days');
  const weekday = moment(dayStart).locale('en').format('dddd').toLowerCase();
  const previousWeekday = moment(dayStart).subtract(1, 'days').locale('en').format('dddd').toLowerCase();

  const [previousPage, page] = [await getPage(previousWeekday), await getPage(weekday)];

  const shows = format([...previousPage.schedule, ...page.schedule], dayStart, dayEnd);

  // one at a time, the same show often fills several slots (cached)
  for (const show of shows) {
    show.description = await getDescription(url, show.slug);
    delete show.slug;
  }

  return shows;
};

export default {
  supportTomorrow: true,
  getScrap
};
