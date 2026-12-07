import commandLineArgs from 'command-line-args'
import moment from 'moment-timezone';
import yaml from 'js-yaml';
import fs from 'fs';
import axios from 'axios';

import logger from './lib/logger.js';
import radiosModule from './lib/radios.js';

(async () => {
  try {

process.on('uncaughtException', function (err) {
  console.log('Caught exception: ', err);
});

// config
let config = {};
try {
  config = yaml.load(fs.readFileSync('./scraper_parameters.yml', 'utf8'));
} catch (e) {
  process.exit(1);
}

logger.init(config.logmail);

// command line
const optionDefinitions = [
  {name: 'radios', alias: 'r', type: String, multiple: true},
  {name: 'collection', alias: 'c', type: String, multiple: true},
  {name: 'tomorrow', alias: 't', type: Boolean},
  {name: 'country_code', alias: 'p', type: String, multiple: false},
  // Exclude radios who support tomorrow
  {name: 'no_tomorrow', alias: 'n', type: Boolean},
  // Only radios who support tomorrow
  {name: 'only_tomorrow', alias: 'o', type: Boolean}
];
const options = commandLineArgs(optionDefinitions);

logger.log('info', 'Starting ...');

// no timeout by default in axios: a site that never answers would block a task (and its slot) forever
axios.defaults.timeout = parseInt(process.env.SCRAPER_HTTP_TIMEOUT_MS, 10) || 120000;

// how many radio / sub radio scrapings run at the same time,
// running them all at once makes the process run out of memory
const concurrency = parseInt(process.env.SCRAPER_CONCURRENCY, 10) || 8;

// runs the tasks (async functions), at most `limit` at a time
const runPool = async (tasks, limit) => {
  let next = 0;

  const worker = async () => {
    while (next < tasks.length) {
      const task = tasks[next++];

      // a failing task must not stop the worker
      try {
        await task();
      } catch (error) {
        logger.log('error', error);
      }
    }
  };

  await Promise.all(Array.from({length: Math.min(limit, tasks.length)}, worker));
};

const scrapSubRadio = async (radio_module, dateObj, sub_radio) => {
  return await radio_module.default.getScrap(dateObj, sub_radio, config)
    .then(async function (data) {
      const dateFormat = 'DD-MM-YYYY';
      logger.log('info', `${radio_module.default.getName} (${sub_radio}) - items found: ${data.length}`);

      if (data.length > 0) {
        const dataExport = {
          'radio': radio_module.default.getName,
          'sub_radio': sub_radio,
          'date': dateObj.format(dateFormat),
          'items': data
        };

        await axios.post(process.env.API_SCHEDULE_URL || config.api_schedule_url, dataExport, {
          headers: {
            'X-Api-Key': process.env.API_KEY || config.api_key
          }
        })
          .then(function (response) {
            logger.log('info', `${radio_module.default.getName} (${sub_radio}) - api request done.`)
          }).catch((error) => {
            logger.log('warn', `${radio_module.default.getName} (${sub_radio}) - api request failed (${error}).`)
          });
      } else {
        // Log specifically when no data is found, in case of website change etc
        logger.log('warn', `${radio_module.default.getName} (${sub_radio}) - NO DATA`);
      }
    })
    .catch(error => {
      logger.log('error', `${radio_module.default.getName} (${sub_radio}) - ${logger.formatError(error)}`);
    });
};

// one task per radio / sub radio
const getTasks = async (radios) => {
  const tasks = [];

  for (const radio of radios) {
    let radio_module = null;
    try {
      radio_module = await import(`./radio_modules/${radio.path}.js`);
    } catch (e) {
      console.log(e);
      continue;
    }

    const dateObj = moment();
    if (options['tomorrow'] === true) {
      if (radio_module.default.supportTomorrow !== true) {
        continue;
      }

      dateObj.add(1, 'days');
    }

    if (options['no_tomorrow'] === true && radio_module.default.supportTomorrow === true) {
      continue;
    }

    if (options['only_tomorrow'] === true && radio_module.default.supportTomorrow === false) {
      continue;
    }

    dateObj.tz('Europe/Paris');

    for (const sub_radio of radio.sub_radios) {
      // each sub radio gets its own date object as modules change its timezone
      tasks.push(() => scrapSubRadio(radio_module, moment(dateObj), sub_radio));
    }
  }

  return tasks;
};

const radiosParams = {}
if (options['country_code']) {
  radiosParams.country_code = options['country_code'];
}

const radiosList = await radiosModule.radiosList(config, radiosParams, logger);

if (radiosList === null || radiosList.length === 0) {
  logger.log('warn', `Listing radios: no radios returned`);
}

let radios = [];

if (options['radios']) {
  radios = radiosModule.getRadiosPathFromCollection(options['radios'], radiosList);
} else {
  const collections = options['collection'] ? options['collection'] : Object.keys(radiosList);
  for (const collection of collections) {
    logger.log('info', `Scraping collection: ${collection}`);
    radios.push(...radiosModule.getRadiosPathOfCollection(collection, radiosList));
  }
}

try {
  await runPool(await getTasks(radios), concurrency);
}
catch(error) {
  logger.log('error', error);
}

} // try
catch(err) {
  console.log(err);
}
})();
