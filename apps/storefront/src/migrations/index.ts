import * as migration_20261204_101324_init from './20261204_101324_init';

export const migrations = [
  {
    up: migration_20261204_101324_init.up,
    down: migration_20261204_101324_init.down,
    name: '20261204_101324_init'
  },
];
