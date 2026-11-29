import path from 'node:path';
import { DiscoverService } from './discover-service';
import { CURRENT_USER_ID, createSeedDatabase } from './seed';
import { JsonFileStore } from './store';

/** Where the database lives. Tests point this at a temp file via COY_DATA_FILE. */
export function resolveDataFile(): string {
  return process.env.COY_DATA_FILE ?? path.join(process.cwd(), 'data', 'db.json');
}

export function getStore(): JsonFileStore {
  return new JsonFileStore(resolveDataFile(), () => createSeedDatabase());
}

export function getDiscoverService(): DiscoverService {
  return new DiscoverService(getStore());
}

/**
 * The id of the signed-in user. The assignment assumes one logged-in user, so
 * this is a constant. With real auth, it would read and verify the session
 * from the request. Every route goes through here, so that would be a
 * one-line change.
 */
export function getSessionUserId(_request: Request): string {
  return CURRENT_USER_ID;
}
