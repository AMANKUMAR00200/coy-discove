import fs from 'node:fs';
import path from 'node:path';
import type { SwipeAction } from '../lib/types';

export interface StoredProfile {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  bio: string;
  city: string;
  college: string | null;
  interests: string[];
}

/** A directed decision: `fromId` swiped `action` on `toId`. */
export interface SwipeRecord {
  fromId: string;
  toId: string;
  action: SwipeAction;
  createdAt: string;
}

export interface MatchRecord {
  id: string;
  /** Always stored sorted so a pair has exactly one representation. */
  userIds: [string, string];
  createdAt: string;
}

export interface Database {
  version: 1;
  profiles: StoredProfile[];
  swipes: SwipeRecord[];
  matches: MatchRecord[];
}

export interface Store {
  /** Returns a fresh snapshot of the database. */
  read(): Database;
  /**
   * Runs `mutate` on a snapshot and saves it if `mutate` returns normally. If
   * it throws, nothing is written.
   */
  update<T>(mutate: (db: Database) => T): T;
}

/**
 * Keeps the whole database in one JSON file.
 *
 * Every operation is synchronous, so in a single Node process one
 * read-modify-write can't interleave with another, and each `update` is
 * effectively a transaction. Writes go to a temp file that is then renamed
 * over the original, so a crash mid-write never leaves a half-written file.
 * With a few dozen profiles this is plenty; for real traffic, swap in a
 * SQL-backed `Store` (see the README).
 */
export class JsonFileStore implements Store {
  constructor(
    private readonly filePath: string,
    private readonly createInitial: () => Database,
  ) {}

  read(): Database {
    if (!fs.existsSync(this.filePath)) {
      this.write(this.createInitial());
    }
    const raw = fs.readFileSync(this.filePath, 'utf8');
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Never silently reseed: that would wipe the user's swipes and matches.
      throw new Error(`Database file ${this.filePath} is not valid JSON. Run "npm run reset" to recreate it.`);
    }
    if (!isDatabase(parsed)) {
      throw new Error(`Database file ${this.filePath} has an unexpected shape. Run "npm run reset" to recreate it.`);
    }
    return parsed;
  }

  update<T>(mutate: (db: Database) => T): T {
    const db = this.read();
    const result = mutate(db);
    this.write(db);
    return result;
  }

  /** Replaces the database with a freshly seeded one. */
  reset(): void {
    this.write(this.createInitial());
  }

  private write(db: Database): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
    fs.renameSync(tmp, this.filePath);
  }
}

function isDatabase(value: unknown): value is Database {
  if (typeof value !== 'object' || value === null) return false;
  const db = value as Partial<Database>;
  return db.version === 1 && Array.isArray(db.profiles) && Array.isArray(db.swipes) && Array.isArray(db.matches);
}
