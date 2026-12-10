
import { DateTime } from 'luxon';

import type { Schedule } from '@/types/schedule';
import type { Collection } from '@/types/collection';
import type { Radio } from '@/types/radio';
import type { Stream } from '@/types/stream';
import type { ScheduleDisplay } from '@/types/schedule_display';
import type { Program } from '@/types/program';

import { values, orderBy, sortBy } from '@/utils/collectionUtils';

import * as config from '@/config/config';

/* ---------- TIMES ---------- */

// The schedule times are converted once to timestamps (addTimestamps) and then only compared / formatted as numbers:
// avoid frequent luxon parsing

// The api sends "2026-12-10T05:00:00.000000Z". The date time string format of the spec has 3 fraction digits,
// more is implementation-defined (Date.parse may return NaN), so they are cut.
// Like luxon's fromISO a string without offset is in local time.
const MINUTE_MS = 60000;

const isoToMs = (iso: string): number => Date.parse(iso.replace(/(\.\d{3})\d+/, '$1'));

// same output as luxon's toLocaleString(DateTime.TIME_SIMPLE) of a DateTime in config.TIMEZONE
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: 'numeric', timeZone: config.TIMEZONE });

const formatTime = (ms: number): string => timeFormat.format(ms);

// start_ms & end_ms are set by addTimestamps when the schedule is received,
// parsed here for programs coming from elsewhere
const programStartMs = (program: Program): number => program.start_ms ?? isoToMs(program.start_at);
const programEndMs = (program: Program): number => program.end_ms ?? isoToMs(program.end_at);

// the programs of the api response are completed in place
const addTimestamps = (schedule: Schedule) => {
  for (const subRadios of Object.values(schedule)) {
    for (const programs of Object.values(subRadios)) {
      if (programs) {
        for (const program of Object.values(programs)) {
          program.start_ms = isoToMs(program.start_at);
          program.end_ms = isoToMs(program.end_at);
        }
      }
    }
  }
};

/* ---------- GRID---------- */

const enforceScrollIndex = (rawScrollIndex: number) => {
  if (rawScrollIndex < 0) {
    return 0;
  }

  const maxScroll = (config.MINUTE_PIXEL * 1440 * config.DAYS)
    - (window.innerWidth - 71) + config.GRID_VIEW_EXTRA;

  if (rawScrollIndex >= maxScroll) {
    return maxScroll;
  }

  return rawScrollIndex;
};

const initialScrollIndexFunction = (currentDateTime: DateTime) => {
  const hourPixels = config.MINUTE_PIXEL * 60;
  let reduceToHour = 0;

  if (window.innerWidth > (hourPixels + (config.MINUTE_PIXEL * 30))) {
    reduceToHour = Math.abs(Math.floor(window.innerWidth / config.GRID_INDEX_BREAK));
  } else {
    const minutes = currentDateTime.minute;
    if (minutes < 15) {
      reduceToHour = 0.25;
    } else if (minutes > 45) {
      reduceToHour = -0.5;
    }
  }

  return enforceScrollIndex((currentDateTime.hour - reduceToHour) * hourPixels + 1);
};

// Text offset of the programs cut by the left edge of the grid, so their text stays visible.
// Only the programs with an offset are returned (at most one per row), by hash.
// Synchronous: a loop of comparisons over the raw geometry, cheaper than a web worker.
const getProgramTextLeft = (
  scheduleDisplay: Record<string, ScheduleDisplay>,
  scrollIndex: number
) => {
  const textLeft: Record<string, number> = {};

  for (const [key, { left, width }] of Object.entries(scheduleDisplay)) {
    if (left < scrollIndex && (left + width) > scrollIndex) {
      textLeft[key] = scrollIndex - left;
    }
  }

  return textLeft;
};

const getScheduleDisplay = (schedule: Schedule, currentTime: DateTime) => {
  // luxon only for the day boundaries (in config.TIMEZONE, DST included), the programs are timestamps
  const startDayMs = currentTime.startOf('day').toMillis();
  /* we use midnight next day as "end of current day",
     as shows usually ends a midnight next day and not 23:59:59 */
  const endDayMs = currentTime.plus({ days: 1 }).startOf('day').toMillis();
  const result: { [key: string]: ScheduleDisplay } = {};

  for (const [_key, subRadios] of Object.entries(schedule)) {
    for (const [_key2, programs] of Object.entries(subRadios)) {
      if (programs) {
        for (const [key, programRaw] of Object.entries(programs)) {
          let width = config.MINUTE_PIXEL;
          const program: Program = programRaw;

          // @todo I guess we'll look at shows that start prev day and ends next day later ...
          if (program.end_overflow) {
            width *= (endDayMs - programStartMs(program)) / MINUTE_MS;
          } else if (program.start_overflow) {
            width *= (programEndMs(program) - startDayMs) / MINUTE_MS;
          } else {
            width *= program.duration;
          }

          const left = program.start_overflow ? 0
            : ((programStartMs(program) - startDayMs) / MINUTE_MS) * config.MINUTE_PIXEL;

          result[key] = { left, width };
        }
      }
    }
  }

  return result;
};

/* ---------- COLLECTIONS ---------- */

// sort by share/name/etc, desc
const rankCollection = (
  collectionCodeName : string,
  collections: Record<string, Collection>,
  radios: Record<string, Radio>,
  categoriesExcluded: string[],
  preRollExcluded: boolean
): Radio[] => {
  if (Object.keys(radios).length === 0) {
    return [];
  }

  // special case, we loop each collection to get all radios
  if (collectionCodeName === config.COLLECTION_ALL) {
    // eslint-disable-next-line @stylistic/js/max-len
    const collectionNotExcluded = (entry: Collection) => config.COLLECTION_EXCLUDED_FROM_ALL.indexOf(entry.code_name) === -1;
    const collectionsOrdered = sortBy(collections, 'priority').filter(collectionNotExcluded);

    return collectionsOrdered.reduce((acc: Radio[], entry: Collection) => {
      // eslint-disable-next-line @stylistic/js/max-len
      const radiosOfCollection = rankCollection(entry.code_name, collections, radios, categoriesExcluded, preRollExcluded);
      return [...acc, ...radiosOfCollection];
    }, []);
  }

  const collection = <Collection>values(collections).find(c => c.code_name === collectionCodeName);

  const { sort_field: sortField, sort_order: sortOrder } = collection;

  const collectionHasRadio = (entry: Radio) => collection.radios.indexOf(entry.code_name) !== -1;
  const isCategoryExcluded = (entry: Radio) => categoriesExcluded.indexOf(entry.category) === -1;
  const isPreRollExcluded = (entry: Radio) => !(preRollExcluded && entry.has_preroll);

  return orderBy(radios, [sortField], [sortOrder])
    .filter(entry => isPreRollExcluded(entry) && isCategoryExcluded(entry) && collectionHasRadio(entry));
};

/* eslint-disable arrow-parens */
const getCollectionIndex = (codeName: string, collections: Collection[]) => collections.findIndex(
  (c) => c.code_name === codeName
);

const getNextCollection = (
  currentCodeName: string,
  collections: Record<string, Collection>,
  radios: Record<string, Radio>,
  way: 'backward'|'forward'
): string => {
  const collectionsOrdered = sortBy(collections, 'priority');
  const indexOfCurrentCollection = getCollectionIndex(currentCodeName, collectionsOrdered);

  let newIndex = 0;
  if (way === 'backward') {
    newIndex = indexOfCurrentCollection === 0 || currentCodeName === config.COLLECTION_ALL
      ? collectionsOrdered.length - 1 : indexOfCurrentCollection - 1;
  } else if (way === 'forward') {
    newIndex = collectionsOrdered.length === (indexOfCurrentCollection + 1) || currentCodeName === config.COLLECTION_ALL
      ? 0 : indexOfCurrentCollection + 1;
  }

  // has the collection any radios? If no, skip it.
  const nextCollection = collectionsOrdered[newIndex];

  if (nextCollection.radios.length === 0) {
    return getNextCollection(nextCollection.code_name, collections, radios, way);
  }

  return collectionsOrdered[newIndex].code_name;
};

const getStreamFromCodeName = (streamCodeName: string|null, radio: Radio|Stream) => {
  if (streamCodeName === null) {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(radio, 'streams')
    // @ts-ignore
    && Object.prototype.hasOwnProperty.call(radio.streams, streamCodeName)) {
    // @ts-ignore
    return radio.streams[streamCodeName];
  }

  return null;
};

const getMainSubRadio = (radioCodeName: string, radios: Record<string, Radio>): Stream => {
  // @ts-ignore
  return values(radios[radioCodeName].streams).find(v => v.is_main_radio === true);
};

export default {
  isoToMs,
  formatTime,
  programStartMs,
  programEndMs,
  addTimestamps,
  enforceScrollIndex,
  initialScrollIndexFunction,
  getProgramTextLeft,
  getScheduleDisplay,
  rankCollection,
  getCollectionIndex,
  getNextCollection,
  getStreamFromCodeName,
  getMainSubRadio
};
