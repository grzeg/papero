import * as migration_20261204_101324_init from './20261204_101324_init';
import * as migration_20261217_105636_stage8_pages from './20261217_105636_stage8_pages';

export const migrations = [
  {
    up: migration_20261204_101324_init.up,
    down: migration_20261204_101324_init.down,
    name: '20261204_101324_init',
  },
  {
    up: migration_20261217_105636_stage8_pages.up,
    down: migration_20261217_105636_stage8_pages.down,
    name: '20261217_105636_stage8_pages'
  },
];
