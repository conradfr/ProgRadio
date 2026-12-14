import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const baseUrl = 'https://www.bretagne5.fr';

// in minutes, a longer show between two parts of another one is not a section of it
const sectionMaxLength = 15;

let scrapedData = [];

// The description and a bigger image (jpg) are only on the page of the show
const fetchDetails = async link => {
  try {
    const response = await axios.get(`${baseUrl}${link}`);
    const $ = cheerio.load(response.data);

    return {
      description: $('.emission .texte-long').first().text().replace(/\s+/g, ' ').trim() || null,
      img: $('meta[property="og:image"]').attr('content') || null
    };
  } catch (error) {
    logger.log('error', `bretagne5 - error fetching details ${link}: ${error.message}`);
    return {description: null, img: null};
  }
};

// minutes are from midnight, 1440 (24:00) bubbles up to the next day
const getDateTime = (dateObj, minutes) => {
  return moment(dateObj).startOf('day').hour(Math.floor(minutes / 60)).minute(minutes % 60);
};

// A show cut by short ones is there multiple times: 7:00-7:27, (other: 7:27-7:29), 7:29-7:47 ...
// make it one show again, with the short ones as its sections
const groupSlots = slots => {
  const shows = [];

  for (let i = 0; i < slots.length; i++) {
    const show = {...slots[i], subs: []};
    let subs = [];

    for (let j = i + 1; j < slots.length && slots[j].d === slots[j - 1].f; j++) {
      if (slots[j].e === show.e) {
        show.f = slots[j].f;
        show.subs.push(...subs);
        subs = [];
        i = j;
      } else if (slots[j].f - slots[j].d <= sectionMaxLength) {
        subs.push(slots[j]);
      } else {
        break;
      }
    }

    shows.push(show);
  }

  return shows;
};

const format = async dateObj => {
  const details = {};
  const cleanedData = [];

  const getDetails = async slot => {
    if (!slot.u) {
      return {description: null, img: null};
    }

    if (!(slot.u in details)) {
      details[slot.u] = await fetchDetails(slot.u);
    }

    return details[slot.u];
  };

  // the page of a show without image has the default one of the website
  const getImg = (slot, slotDetails) => slot.i ? slotDetails.img || `${baseUrl}${slot.i}` : null;
  const getHost = slot => (slot.a || []).join(', ') || null;

  for (const show of groupSlots(scrapedData)) {
    const showDetails = await getDetails(show);

    const newEntry = {
      date_time_start: getDateTime(dateObj, show.d).toISOString(),
      date_time_end: getDateTime(dateObj, show.f).toISOString(),
      host: getHost(show),
      title: show.t,
      img: getImg(show, showDetails),
      description: showDetails.description
    };

    if (show.subs.length > 0) {
      newEntry.sections = [];

      for (const sub of show.subs) {
        const subDetails = await getDetails(sub);

        newEntry.sections.push({
          date_time_start: getDateTime(dateObj, sub.d).toISOString(),
          title: sub.t,
          presenter: getHost(sub),
          description: subDetails.description,
          img: getImg(sub, subDetails)
        });
      }
    }

    cleanedData.push(newEntry);
  }

  return cleanedData;
};

// The schedule is the same every week, each slot has:
// e: show id, t: title, u: link, a: hosts (optional), i: image
// j: iso weekday, d & f: start and end ("début" & "fin"), in minutes from midnight
const fetch = async dateObj => {
  scrapedData = [];
  const url = `${baseUrl}/grille.json`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);

  scrapedData = response.data
    .filter(slot => slot.j === dateObj.isoWeekday())
    .sort((a, b) => a.d - b.d);
};

const getScrap = async dateObj => {
  dateObj.tz('Europe/Paris');

  await fetch(dateObj);

  return format(dateObj);
};

export default {
  getName: 'bretagne5',
  supportTomorrow: true,
  getScrap
};
