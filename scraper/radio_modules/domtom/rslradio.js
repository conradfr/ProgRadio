import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const format = dateObj => {
    let startDateTime = moment(dateObj);
    startDateTime.hour(0);
    startDateTime.minute(0);
    startDateTime.second(0);

    let endDateTime = moment(dateObj);
    endDateTime.hour(0);
    endDateTime.minute(0);
    endDateTime.second(0);
    endDateTime.add(1, 'days');

    const newEntry = {
      'title': 'Tous les hits soleil',
      'img': 'https://rslradio1.radio-site.com/upload/slide/theme3/6386cd06b5c970.45717342.jpg',
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString()
    };

  const cleanedData = [newEntry];
  return Promise.resolve(cleanedData);
};

const getScrap = dateObj => {
  logger.log('info', `static RSL Radio`);
  return format(dateObj);
};

export default {
  getName: 'rslradio',
  supportTomorrow: true,
  getScrap
};
