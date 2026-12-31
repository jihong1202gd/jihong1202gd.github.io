import { $, fatal } from '/docs/ako/solo/ui.js';
$('retry').onclick = () => location.reload();
import('/docs/ako/solo/lab.js').catch(fatal);
