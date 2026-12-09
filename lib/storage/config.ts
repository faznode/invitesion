/**
 * Which storage a process uses (step B.7; LK-14, AR-13): one decision, pure, read from the environment. No imports,
 * so the server's start (`instrumentation.ts`) and a unit test can ask it without loading a driver.
 *
 * - All four S3 settings: object storage.
 * - Some of them: refused. A silent fallback to the local disk would lose uploads on the next deploy.
 * - None of them, outside production: the local disk.
 * - None of them, in production: **refused**. A deployment's disk is emptied by the next deploy and is not shared
 *   between instances, so a production process starts only with object storage.
 *
 * One exception, and it is a decision somebody has to write down: `STORAGE_LOCAL_DISK_IN_PRODUCTION=1` together with
 * an explicit `UPLOAD_ROOT`. It is for a production build that runs on one machine with a disk that stays: the
 * measurement server of job `product-gates`, `scripts/dev/local-stack.sh`, a single long-lived server with a mounted
 * volume. A hosted deployment (`VERCEL` or `VERCEL_ENV` set) never honours it: its filesystem does not stay.
 */

export type StorageEnv = Record<string, string | undefined>;

export type S3Settings = {
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  endpoint?: string;
  forcePathStyle: boolean;
};

export type StorageChoice =
  | { driver: 's3'; s3: S3Settings }
  | { driver: 'local'; because: 'not-production' | 'allowed-on-one-machine' };

export type StorageRefusal = 'partial' | 'missing-in-production' | 'hosted' | 'no-upload-root';

/** The setting that allows the local disk in a production process on one machine. Only the value `1` enables it. */
export const LOCAL_DISK_IN_PRODUCTION_SETTING = 'STORAGE_LOCAL_DISK_IN_PRODUCTION';

const REQUIRED = ['S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const;

const MESSAGES: Record<StorageRefusal, string> = {
  partial:
    'S3 is partially configured. S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are all required together. ' +
    'Refusing to fall back to local disk, which would lose uploads on the next deploy.',
  'missing-in-production':
    'No object storage is configured and this is a production process. Refusing to start: uploads written to a ' +
    "deployment's disk are lost on the next deploy and are invisible to other instances. Set S3_BUCKET, S3_REGION, " +
    'S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY. For a production build on one machine whose disk stays (a measurement ' +
    `run, a single server with a mounted volume), set ${LOCAL_DISK_IN_PRODUCTION_SETTING}=1 and UPLOAD_ROOT instead.`,
  hosted:
    `${LOCAL_DISK_IN_PRODUCTION_SETTING} is set on a hosted deployment, whose filesystem does not stay. ` +
    'Refusing to start: configure S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY.',
  'no-upload-root':
    `${LOCAL_DISK_IN_PRODUCTION_SETTING}=1 needs an explicit UPLOAD_ROOT: where a production process keeps uploads ` +
    'is never left to the directory it was started from.',
};

export class StorageConfigError extends Error {
  readonly reason: StorageRefusal;
  constructor(reason: StorageRefusal) {
    super(`[storage] ${MESSAGES[reason]}`);
    this.name = 'StorageConfigError';
    this.reason = reason;
  }
}

const value = (env: StorageEnv, name: string) => env[name]?.trim() || undefined;

/** The storage this environment asks for. Throws `StorageConfigError` where no safe answer exists. */
export function storageChoice(env: StorageEnv = process.env): StorageChoice {
  const [bucket, region, accessKeyId, secretAccessKey] = REQUIRED.map((name) => value(env, name));
  const configured = [bucket, region, accessKeyId, secretAccessKey].filter(Boolean).length;
  if (configured > 0 && configured < REQUIRED.length) throw new StorageConfigError('partial');
  if (bucket && region && accessKeyId && secretAccessKey) {
    return {
      driver: 's3',
      s3: {
        bucket,
        region,
        accessKeyId,
        secretAccessKey,
        sessionToken: value(env, 'S3_SESSION_TOKEN'),
        endpoint: value(env, 'S3_ENDPOINT'),
        forcePathStyle: env.S3_FORCE_PATH_STYLE === 'true',
      },
    };
  }
  if (env.NODE_ENV !== 'production') return { driver: 'local', because: 'not-production' };
  if (env[LOCAL_DISK_IN_PRODUCTION_SETTING] !== '1') throw new StorageConfigError('missing-in-production');
  if (value(env, 'VERCEL') || value(env, 'VERCEL_ENV')) throw new StorageConfigError('hosted');
  if (!value(env, 'UPLOAD_ROOT')) throw new StorageConfigError('no-upload-root');
  return { driver: 'local', because: 'allowed-on-one-machine' };
}
