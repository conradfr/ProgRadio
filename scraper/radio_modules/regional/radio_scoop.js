import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const subCities = {
  'radio_scoop_main': 'Ly',
  'radio_scoop_lyon': 'Ly',
  'radio_scoop_vienne': 'Vi',
  'radio_scoop_tarare': 'Ta',
  'radio_scoop_saintetienne': 'St',
  'radio_scoop_roanne': 'Ro',
  'radio_scoop_lepuyenvelay': 'Py',
  'radio_scoop_yssingeaux': 'Ys',
  'radio_scoop_clermont': 'Cl',
  'radio_scoop_vichy': 'Vy',
  'radio_scoop_bourgenbresse': 'Bg',
  'radio_scoop_macon': 'Ma',
  'radio_scoop_valserhone': 'Be',
  'radio_scoop_aubenas': 'Au',
  'radio_scoop_grenoble': 'Gr',
  'radio_scoop_chambery': 'Ch',
  'radio_scoop_annecy': 'An',
};

const image_prefix = 'https://www.radioscoop.com';

let scrapedData = {};
let cleanedData = {};

const format = (dateObj, subRadio) => {
  // we use reduce instead of map to act as a map+filter in one pass
  cleanedData[subRadio] = scrapedData[subRadio].reduce(function (prev, curr) {
    let regexp = new RegExp(/([0-9]{1,2}):([0-9]{1,2}) - ([0-9]{1,2}):([0-9]{1,2})/);
    const match = curr.datetime_raw.match(regexp);

    if (match === null || !curr.title) {
      return prev;
    }

    const startDateTime = moment(dateObj);
    startDateTime.hour(match[1]);
    startDateTime.minute(match[2]);
    startDateTime.second(0);

    const endDateTime = moment(dateObj);
    endDateTime.hour(match[3]);
    endDateTime.minute(match[4]);
    endDateTime.second(0);

    // end at midnight etc
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': curr.title,
      'description': curr.description || null,
      'host': curr.host || null
    };

    /*
    Image are a php script that output the data, not dealt by the importer for now
    todo revisit later

    if (curr.img) {
      newEntry.img = image_prefix + curr.img;
    }
    */

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData[subRadio]);
};

const getUid = async url => {
  const response = await axios.get(url);
  const cookies = response.headers['set-cookie'] || [];

  for (const cookie of cookies) {
    const match = cookie.match(/(?:^|;\s*)uid=([a-zA-Z0-9]+);/);

    // the site first sends "uid=deleted" cookies
    if (match !== null && match[1] !== 'deleted') {
      return match[1];
    }
  }

  return null;
};

const fetch = async (dateObj, subRadio) => {
  scrapedData[subRadio] = [];
  dateObj.locale('fr');
  const day = dateObj.format('d');
  const url = `https://www.radioscoop.com/podcasts.php?cat=${day}`;

  // 1. get a uid
  const cookieUid = await getUid(url);

  if (cookieUid === null) {
    logger.log('warn', `radio_scoop - no uid cookie received (sub_radio: ${subRadio})`);
    return Promise.resolve(true);
  }

  // 2. send city choice
  const city = subCities[subRadio];

  const params = new URLSearchParams();
  params.append('uid', cookieUid);
  params.append('data[0]', `setVille('${city}') ;`);

  await axios.post('https://www.radioscoop.com/dyn/xhr.php', params);

  // 3. fetch the schedule with the uid cookie
  logger.log('info', `fetching ${url} (sub_radio: ${subRadio}, uid: ${cookieUid})`);

  const response = await axios.get(url, {
    headers: {
      'Cookie': `uid=${cookieUid}`
    }
  });
  const $ = cheerio.load(response.data);

  $('.article.vAnims').each((i, el) => {
    const item = $(el);

    scrapedData[subRadio].push({
      'datetime_raw': item.find('div.horaires-div').first().text().trim(),
      'img': item.find('img.anim-picture').first().attr('src'),
      'title': item.find('div.titre > a.prog-link').first().text().trim(),
      'host': item.find('a.defaut > i').first().text().trim(),
      'description': item.find('div.prog-div').first().text().trim()
    });
  });

  return Promise.resolve(true);
};

const fetchAll = (dateObj, subRadio) => {
  return fetch(dateObj, subRadio);
};

const getScrap = (dateObj, subRadio) => {
  return fetchAll(dateObj, subRadio)
    .then(() => {
      return format(dateObj, subRadio);
    });
};

export default {
  getName: 'radio_scoop',
  supportTomorrow: true,
  getScrap
};
