// Joins one entry and everything it imports into a single module.
//   node bundle.mjs < {"entry": name, "files": {name: text}, "outside": [name prefix]}
// Modules under `outside` keep their own file. build.py calls this with the
// stamped sources, so the result only changes when a source does.
import { build } from 'esbuild';

let input = '';
for await (const chunk of process.stdin) input += chunk;
const { entry, files, outside } = JSON.parse(input);

const site = {
  name: 'site',
  setup(build) {
    build.onResolve({ filter: /.*/ }, ({ path, kind }) => {
      if (kind === 'entry-point') return { path, namespace: 'site' };
      const name = path.replace(/^\//, '');
      if (outside.some((prefix) => name.startsWith(prefix))) return { path, external: true };
      if (!(name in files)) return { errors: [{ text: 'Not a source of this site: ' + path }] };
      return { path: name, namespace: 'site' };
    });
    build.onLoad({ filter: /.*/, namespace: 'site' }, ({ path }) => ({
      contents: files[path],
      loader: 'js',
    }));
  },
};
const result = await build({
  entryPoints: [entry],
  plugins: [site],
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  minify: true,
  charset: 'utf8',
  legalComments: 'eof',
  logLevel: 'error',
});
process.stdout.write(result.outputFiles[0].text);
