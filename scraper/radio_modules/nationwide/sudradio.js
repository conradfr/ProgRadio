import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const baseUrl = 'https://www.sudradio.fr/programmes';
const timeRegexp = /([0-9]{1,2})[h|H]([0-9]{2})/;

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

// a day tab of the page covers 5am -> ~4am the next day
// returns the shows of the tab with their absolute start/end
const parseDay = ($, dayObj) => {
  dayObj.locale('en');
  const dayFormat = dayObj.format('ddd').toLowerCase();

  const shows = [];
  let firstStart = null;
  let previousStart = null;
  let dayOffset = 0;

  $(`#nav-${dayFormat} ul.related-chronical__list li.sud_planning_ligne`).each((i, el) => {
    const item = $(el);
    const matchStart = item.find('.sud_planning_program_time .program-start').text().match(timeRegexp);
    const matchEnd = item.find('.sud_planning_program_time .program-end').text().match(timeRegexp);

    if (matchStart === null) {
      return;
    }

    const start = parseInt(matchStart[1], 10) * 60 + parseInt(matchStart[2], 10);

    if (firstStart === null) {
      firstStart = start;
    }

    // past midnight
    if (previousStart !== null && start < previousStart) {
      dayOffset = 1;
    }

    // the tabs sometimes end with a show of another day (e.g. 23h00 after 03h00)
    if (dayOffset === 1 && start >= firstStart) {
      return;
    }

    previousStart = start;

    const startDateTime = moment(dayObj).startOf('day').add(dayOffset, 'days');
    startDateTime.hour(matchStart[1]);
    startDateTime.minute(matchStart[2]);

    const endDateTime = moment(startDateTime);
    if (matchEnd !== null) {
      endDateTime.hour(matchEnd[1]);
      endDateTime.minute(matchEnd[2]);
    }

    // end at midnight etc
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    // "Brigitte Lahaie <span>avec ...</span> <div class="sud_planning_rediffusion">Rediffusion du ...</div>"
    const hostEl = item.find('.sud_planning_animateur').first().clone();
    hostEl.find('.sud_planning_rediffusion').remove();
    const host = cleanText(hostEl.text());

    const sections = [];
    item.find('div.panel ul li').each((j, subEl) => {
      const sub = $(subEl);
      const matchSub = sub.find('.sud_podcast_chronique_hour').text().match(timeRegexp);
      const title = cleanText(sub.find('.sud_podcast_chronique_link').text());

      if (matchSub === null || title === '') {
        return;
      }

      const sectionStartDateTime = moment(startDateTime);
      sectionStartDateTime.hour(matchSub[1]);
      sectionStartDateTime.minute(matchSub[2]);

      if (sectionStartDateTime.isBefore(startDateTime)) {
        sectionStartDateTime.add(1, 'days');
      }

      sections.push({
        date_time_start: sectionStartDateTime.toISOString(),
        title: title,
        presenter: cleanText(sub.find('.sud_podcast_chronique_author').text()) || null
      });
    });

    const title = cleanText(item.find('h3.sud_planning_program_name > a').text()) || host;

    if (!title) {
      return;
    }

    const show = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': title,
      'host': host || null,
      'description': cleanText(item.find('.sud_planning_description p').text()) || null,
      'img': (item.find('img.sud_programme_thumbnail_image').first().attr('data-src') || '').trim() || null
    };

    if (sections.length > 0) {
      show.sections = sections;
    }

    shows.push(show);
  });

  return shows;
};

// the page shows a week (monday -> sunday), other weeks are at ?week=1, ?week=-1 ...
const getUrl = dayObj => {
  const currentWeek = moment().tz('Europe/Paris').startOf('isoWeek');
  const week = moment(dayObj).startOf('isoWeek').diff(currentWeek, 'weeks');

  return week === 0 ? baseUrl : `${baseUrl}?week=${week}`;
};

const fetchPage = async (url, pages) => {
  if (!(url in pages)) {
    logger.log('info', `fetching ${url}`);
    const response = await axios.get(url);
    pages[url] = cheerio.load(response.data);
  }

  return pages[url];
};

const getScrap = async dateObj => {
  const day = moment(dateObj).tz('Europe/Paris');
  const previousDay = moment(day).subtract(1, 'days');
  const pages = {};

  // the early hours of the day are listed at the end of the previous day tab
  const shows = [
    ...parseDay(await fetchPage(getUrl(previousDay), pages), previousDay),
    ...parseDay(await fetchPage(getUrl(day), pages), day)
  ];

  const dayStart = moment(day).startOf('day');
  const dayEnd = moment(day).endOf('day');

  return shows.filter(show => moment(show.date_time_start).isBetween(dayStart, dayEnd, null, '[]'));
};

export default {
  getName: 'sudradio',
  supportTomorrow: true,
  getScrap
};
