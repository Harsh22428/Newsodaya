import * as migration_20260818_201544_initial from './20260818_201544_initial';

export const migrations = [
  {
    up: migration_20260818_201544_initial.up,
    down: migration_20260818_201544_initial.down,
    name: '20260818_201544_initial'
  },
];
