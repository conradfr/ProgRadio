import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const name = 'urbanhit';
const url = 'https://www.urbanhit.fr/radio/programmes';

const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

const cleanText = text => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '');

// finds the first {"grille": [...]} object in the payload
const findGrille = node => {
  if (node === null || typeof node !== 'object') {
    return null;
  }

  if (Array.isArray(node.grille)) {
    return node.grille;
  }

  for (const value of Object.values(node)) {
    const found = findGrille(value);
    if (found !== null) {
      return found;
    }
  }

  return null;
};

/*
  The page is a Next.js (app router) page: the whole week is in the page data, the day tabs
  only switch it client side, there are no xhr calls.
  The data is pushed by scripts as "self.__next_f.push([1,"<chunk>"])", once joined the chunks give lines
  as "<id>:<json>", one of them having {"grille":[{"nom":"Lundi","emissions":[{"titre", "chapo", "animateurs",
  "debut", "fin", "image"}]}, ...]} with debut / fin in minutes from midnight.
*/
const getGrille = html => {
  const $ = cheerio.load(html);
  let payload = '';

  for (const script of $('script').toArray()) {
    const match = ($(script).html() || '').match(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/s);

    if (match !== null) {
      payload += JSON.parse(match[1]);
    }
  }

  for (const line of payload.split('\n')) {
    const index = line.indexOf(':');

    if (index === -1 || line.includes('"grille"') === false) {
      continue;
    }

    try {
      const grille = findGrille(JSON.parse(line.substring(index + 1)));
      if (grille !== null) {
        return grille;
      }
    } catch (error) {
      // not json, next line
    }
  }

  return null;
};

const getHost = animateurs => {
  if (Array.isArray(animateurs)) {
    const names = animateurs
      .map(animateur => cleanText(typeof animateur === 'string' ? animateur : (animateur && (animateur.nom || animateur.name))))
      .filter(animateur => animateur !== '');

    return names.length > 0 ? names.join(', ') : null;
  }

  return cleanText(animateurs) || null;
};

const getScrap = async dateObj => {
  dateObj.tz('Europe/Paris');

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const grille = getGrille(response.data);

  if (grille === null) {
    logger.log('error', `${name} - schedule not found in ${url}`);
    return [];
  }

  const dayName = days[dateObj.isoWeekday() - 1];
  const day = grille.find(entry => cleanText(entry.nom).toLowerCase() === dayName);

  if (day === undefined || !Array.isArray(day.emissions)) {
    return [];
  }

  const dayStart = moment(dateObj).startOf('day');

  return day.emissions
    .filter(emission => Number.isInteger(emission.debut) && Number.isInteger(emission.fin) && cleanText(emission.titre) !== '')
    .map(emission => {
      const newEntry = {
        'date_time_start': moment(dayStart).add(emission.debut, 'minutes').toISOString(),
        // fin is 1440 at midnight
        'date_time_end': moment(dayStart).add(emission.fin, 'minutes').toISOString(),
        'title': cleanText(emission.titre),
        'description': cleanText(emission.chapo) || null,
        'img': emission.image || null
      };

      const host = getHost(emission.animateurs);
      if (host !== null) {
        newEntry.host = host;
      }

      return newEntry;
    });
};

export default {
  getName: name,
  supportTomorrow: true,
  getScrap
};
