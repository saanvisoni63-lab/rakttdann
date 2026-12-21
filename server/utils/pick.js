/** Pick only the listed keys from an object (used to build safe API responses). */
export function pick(object, keys) {
  return keys.reduce((acc, key) => {
    if (object[key] !== undefined) acc[key] = object[key];
    return acc;
  }, {});
}

/** Clean an object by removing undefined/empty-string values. */
export function compact(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined && value !== ''),
  );
}
