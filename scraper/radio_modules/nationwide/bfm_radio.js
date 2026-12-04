import axios from 'axios';
import * as cheerio from 'cheerio';
import scrapAbstract from '../_abstract/_abstract_bfm.js';
import logger from '../../lib/logger.js';

const name = 'bfm_radio';
const baseUrl = 'https://www.bfmtv.com';

const cleanText = text => (text || '').replace(/\s+/g, ' ').trim();

// the hosts and descriptions are not on the schedule page, but on the shows pages (by title)
const fetchShows = async () => {
  const url = `${baseUrl}/replay-emissions/`;
  const shows = {};

  logger.log('info', `fetching ${url} (shows)`);

  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);

    const links = $('.replay_wrapper .replay_item').toArray()
      .map(item => $(item).find('a').first().attr('href'))
      .filter(href => href);

    for (const href of [...new Set(links)]) {
      try {
        const showResponse = await axios.get(new URL(href, baseUrl).href);
        const $show = cheerio.load(showResponse.data);
        const caption = $show('.emission_container .podcast_caption').first();
        const title = cleanText(caption.find('> h1').text());

        if (title === '') {
          continue;
        }

        shows[title.toLowerCase()] = {
          // "<span>host</span> <span class="podcast_time_l">Du lundi au vendredi 6h-8h30</span>"
          host: cleanText(caption.find('> span:not(.podcast_time_l)').first().text()) || null,
          description: cleanText($show('.emission_container .podcast_description .podcast_bandeau_desc span:not(.podcast_time_s)').text()) || null
        };
      } catch (error) {
        logger.log('warn', `bfm_radio - error fetching show ${href}: ${error.message}`);
      }
    }
  } catch (error) {
    logger.log('warn', `bfm_radio - error fetching shows: ${error.message}`);
  }

  return shows;
};

const getScrap = async dateObj => {
  const schedule = await scrapAbstract.getScrap(dateObj, `${baseUrl}/programme-tv/`);

  if (schedule.length === 0) {
    return schedule;
  }

  const shows = await fetchShows();

  return schedule.map(entry => {
    const show = shows[entry.title.toLowerCase()];

    if (show) {
      if (show.host) {
        entry.host = show.host;
      }

      if (show.description) {
        entry.description = show.description;
      }
    }

    return entry;
  });
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
