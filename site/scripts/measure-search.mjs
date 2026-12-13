// Run inside the smoke suite's isolated Chrome session against the same server.
export async function measureSearch({ viewport, navigate, command, evaluate }) {
  await command('Network.enable');
  await command('Network.setCacheDisabled', {cacheDisabled: true});
  await viewport(375, 720);
  const samples = [];
  for (let run = 0; run < 5; run++) {
    await navigate('resources/');
    samples.push(await evaluate(`(async () => {
      const input = document.querySelector('#global-search');
      const results = document.querySelector('#search-results');
      function measure(action, ready) {
        return new Promise((resolve, reject) => {
          const started = performance.now();
          const observer = new MutationObserver(() => {
            if (!ready()) return;
            observer.disconnect();
            clearTimeout(timeout);
            resolve(performance.now() - started);
          });
          const timeout = setTimeout(() => { observer.disconnect(); reject(new Error('Search measurement timed out')); }, 8000);
          observer.observe(results, {childList:true, subtree:true, attributes:true, attributeFilter:['aria-busy']});
          action();
        });
      }
      const started = performance.now();
      const openMs = await measure(() => document.querySelector('[data-search-open]').click(),
        () => !!results.querySelector('a.search-result'));
      const ready = () => results.getAttribute('aria-busy') === 'false';
      if (!ready()) await measure(() => {}, ready);
      const readyMs = performance.now() - started;
      const queryMs = await measure(() => {
        input.value = 'mem0';
        input.dispatchEvent(new Event('input', {bubbles:true}));
      }, () => results.querySelector('strong')?.textContent.trim().toLowerCase() === 'mem0');
      const html = performance.getEntriesByType('navigation')[0];
      const index = performance.getEntriesByType('resource').find(entry => new URL(entry.name).pathname.endsWith('/search-index.json'));
      return {htmlBytes:html.encodedBodySize, indexBytes:index.encodedBodySize, openMs, readyMs, queryMs};
    })()`));
  }
  const median = key => samples.map(sample => sample[key]).sort((a,b) => a-b)[2];
  console.log(JSON.stringify({viewport:'375x720', samples, median: Object.fromEntries(Object.keys(samples[0]).map(key => [key,median(key)]))}));
}
