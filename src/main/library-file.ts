import * as fs from 'fs/promises';
import * as path from 'path';

const libraryFileName = 'data.json';

function isNotFound(e: unknown) {
  return (e as NodeJS.ErrnoException)?.code == 'ENOENT';
}

// Returns null if there is no library yet
export async function readLibraryFile(libraryPath: string, isDefaultPath: boolean) {
  try {
    return await fs.readFile(path.join(libraryPath, libraryFileName), 'utf-8');
  } catch (e) {
    if (!isNotFound(e)) {
      throw e;
    }

    // A missing configured folder is more likely to be an unmounted drive than a new library
    if (!isDefaultPath) {
      await fs.access(libraryPath);
    }

    return null;
  }
}

let lastWrite: Promise<void> = Promise.resolve();

// Writes run one at a time, since they share the temporary file
export function writeLibraryFile(libraryPath: string, content: string) {
  const write = lastWrite.then(() => replaceLibraryFile(libraryPath, content));
  lastWrite = write.catch(() => { });
  return write;
}

// data.json always holds either the old or the new content, even if writing is interrupted
async function replaceLibraryFile(libraryPath: string, content: string) {
  await fs.mkdir(libraryPath, { recursive: true });

  let filePath = path.join(libraryPath, libraryFileName);

  try {
    // Do not replace a symbolic link itself
    filePath = await fs.realpath(filePath);
  } catch (e) {
    if (!isNotFound(e)) {
      throw e;
    }
  }

  const tempPath = filePath + '.tmp';
  const file = await fs.open(tempPath, 'w');

  try {
    await file.writeFile(content);
    await file.sync();
  } finally {
    await file.close();
  }

  await fs.rename(tempPath, filePath);
}
