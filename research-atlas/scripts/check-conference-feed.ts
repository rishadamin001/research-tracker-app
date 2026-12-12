import {readFileSync} from 'node:fs';
import {parseFeed} from '../src/lib/conference-feed';
const feed = parseFeed(JSON.parse(readFileSync('public/data/conferences-v1.json','utf8')));
if (!feed.sources.some(source => source.success)) throw Error('No previously successful source');
console.log(feed.events.length, 'distinct events.', feed.sources.map(item => [item.organization,item.status,item.events.length]));
