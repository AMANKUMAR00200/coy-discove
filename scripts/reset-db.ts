import { getStore, resolveDataFile } from '../src/server/container';

getStore().reset();
console.log(`Reseeded demo data at ${resolveDataFile()}`);
