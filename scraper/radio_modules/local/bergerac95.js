import happyRadio from './happy_radio.js';

// Bergerac 95 became Happy Radio (bergerac95.fr/emissions serves happyradio.fr),
// same schedule as the happy_radio module
const getScrap = (dateObj, subRadio) => {
  return happyRadio.getScrap(dateObj, subRadio || 'bergerac95_main');
};

export default {
  getName: 'bergerac95',
  supportTomorrow: happyRadio.supportTomorrow,
  getScrap
};
