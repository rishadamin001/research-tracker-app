import {readFileSync} from 'node:fs';
import {parseFeed} from '../src/lib/conference-feed';
const bytes = readFileSync('public/data/conferences-v1.json');
if (bytes.length > 2_000_000) throw Error('Feed exceeds browser size limit');
const feed = parseFeed(JSON.parse(bytes.toString('utf8')));
if (!feed.sources.some(source => source.success)) throw Error('No previously successful source');
console.log(feed.events.length, 'distinct events.', feed.sources.map(item => [item.organization,item.status,item.events.length]));
