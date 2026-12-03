import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { isPublicAddress, unsafeUrlReason } from './resource-audit';
import { maxFeedBytes, type FeedSource } from './update-discovery';

/** Request only a configured official feed; never follow redirects or candidate URLs. */
export async function readOfficialFeed(source: FeedSource, timeoutMs = 15_000): Promise<string> {
  const url = new URL(source.feedUrl);
  if (unsafeUrlReason(url.href) || url.protocol !== 'https:' || url.port || url.origin !== new URL(source.sourceUrl).origin) {
    throw new Error('Feed destination is outside the registered public HTTPS origin.');
  }
  const started = Date.now();
  let dnsTimer: ReturnType<typeof setTimeout> | undefined;
  const addresses = await Promise.race([
    lookup(url.hostname, { all: true }),
    new Promise<never>((_, reject) => { dnsTimer = setTimeout(() => reject(new Error('DNS timeout')), timeoutMs); }),
  ]).finally(() => clearTimeout(dnsTimer));
  if (!addresses.length || addresses.some(item => !isPublicAddress(item.address))) throw new Error('DNS did not return exclusively public addresses.');
  const target = addresses.find(item => item.family === 4) ?? addresses[0];
  return new Promise((resolve, reject) => {
    const req = request(url, {
      method: 'GET', family: target.family,
      lookup: (_hostname, _options, callback) => callback(null, target.address, target.family),
      headers: { 'User-Agent': 'Awesome-Agentic-Infra-Feed-Discovery/1.0', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml', 'Accept-Encoding': 'identity' },
    }, res => {
      const status = res.statusCode ?? 0;
      if (status < 200 || status >= 300) {
        fail(new Error(`HTTP ${status}; redirects and non-success responses require manual review.`));
        res.destroy();
        return;
      }
      const kind = (res.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      if (!['application/rss+xml', 'application/atom+xml', 'application/xml', 'text/xml'].includes(kind)
          || (res.headers['content-encoding'] && res.headers['content-encoding'] !== 'identity')) {
        fail(new Error('Expected an uncompressed RSS or Atom XML response.'));
        res.destroy();
        return;
      }
      if (Number(res.headers['content-length']) > maxFeedBytes) {
        fail(new Error('Feed exceeds byte budget.'));
        res.destroy();
        return;
      }
      const chunks: Buffer[] = [];
      let bytes = 0;
      res.on('data', (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > maxFeedBytes) {
          fail(new Error('Feed exceeds byte budget.'));
          res.destroy();
        } else chunks.push(chunk);
      });
      res.on('end', () => { clearTimeout(timer); resolve(Buffer.concat(chunks).toString('utf8')); });
      res.on('error', fail);
      res.on('aborted', () => fail(new Error('Feed response interrupted.')));
    });
    const timer = setTimeout(() => req.destroy(new Error('Feed request timeout')), Math.max(1, timeoutMs - (Date.now() - started)));
    function fail(error: Error) { clearTimeout(timer); reject(error); }
    req.on('error', fail);
    req.end();
  });
}
