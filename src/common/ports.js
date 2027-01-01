// A part receives only what it names. Reads stay live, writes must be listed,
// and anything else of the shared object cannot be reached from the part.
export function only(shared, { reads = [], writes = [] }) {
  const port = {};
  for (const name of reads)
    Object.defineProperty(port, name, { enumerable: true, get: () => shared[name] });
  for (const name of writes)
    Object.defineProperty(port, name, {
      enumerable: true,
      get: () => shared[name],
      set: (value) => {
        shared[name] = value;
      },
    });
  return Object.freeze(port);
}
