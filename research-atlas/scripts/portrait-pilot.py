"""Optional maintainer pilot. Requires requests. Inspect credits and portraits before publishing."""
import requests, json, sys, re, html, time
from pathlib import Path
from urllib.parse import quote
names="Yoshua Bengio|Geoffrey Hinton|Yann LeCun|Andrew Ng|Fei-Fei Li|Demis Hassabis|Tim Berners-Lee|Jennifer Doudna|Emmanuelle Charpentier|Katalin Karikó|Drew Weissman|May-Britt Moser|Edvard Moser|Svante Pääbo|Roger Penrose|Terence Tao|Peter Higgs|Esther Duflo|Abhijit Banerjee|Amartya Sen|Muhammad Yunus|Firdausi Qadri|MaQsudul Alam|Jamal Nazrul Islam|Saleemul Huq|Samir Saha".split('|')
cache=Path(sys.argv[1]);cache.mkdir(exist_ok=True)
session=requests.Session()
session.headers['User-Agent']='ResearchAtlas/0.43 (https://github.com/rishadamin001/research-tracker-app)'
def fetch(key,url,**params):
 p=cache/key
 if p.exists() and time.time()-p.stat().st_mtime<86400:return json.loads(p.read_text('utf8'))
 time.sleep(.35)
 r=session.get(url,params=params,timeout=25);r.raise_for_status()
 p.write_text(json.dumps(r.json()),'utf8')
 return r.json()
def run():
 entities=fetch('entities.json','https://www.wikidata.org/w/api.php',action='wbgetentities',sites='enwiki',titles='|'.join(names),props='claims|labels',languages='en',redirects='yes',format='json')['entities']
 for q,e in entities.items():
  def values(prop):return set(c['mainsnak']['datavalue']['value'] for c in e.get('claims',{}).get(prop,[]) if c['rank']!='deprecated' and 'datavalue' in c['mainsnak'])
  name=e.get('labels',{}).get('en',{}).get('value',q)
  ids,orc,imgs=map(values,['P10283','P496','P18'])
  if len(ids)>1 or len(orc)>1:print(name,'ambiguous',ids,orc);continue
  if not (ids or orc):print(name,'no IDs');continue
  try:
   aid=next(iter(ids),None);oid=next(iter(orc),None)
   if aid and not re.fullmatch('A[0-9]+',aid):raise ValueError('ID')
   if oid and not re.fullmatch('[0-9-]{18}[0-9X]',oid):raise ValueError('ORCID')
   a=fetch(q+'.json','https://api.openalex.org/authors/'+(aid or 'orcid:'+oid),select='id,orcid,display_name')
   author=a['id'].split('/')[-1]
   if (aid and author!=aid) or (oid and a['orcid']!='https://orcid.org/'+oid):print(name,'conflict',a);continue
   if len(imgs)!=1:print(name,'match, no unique image',len(imgs));continue
   file='File:'+imgs.pop()
   img=fetch(q+'-image.json','https://commons.wikimedia.org/w/api.php',action='query',titles=file,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=250,format='json')
   info=next(iter(img['query']['pages'].values()))['imageinfo'][0]
   meta=info['extmetadata']
   def field(k):return html.unescape(re.sub('<[^>]+>','',meta.get(k,{}).get('value',''))).strip()
   credit=' '.join(field('Artist').split())
   license=field('LicenseUrl').replace('http://','https://')
   print(name,author,a['display_name'],license,credit[:70],q)
   if not re.fullmatch('https://creativecommons.org/licenses/by(-sa)?/[234][.]0/?',license) or not credit or len(credit)>140 or field('Restrictions'):continue
   if not info['thumburl'].startswith(('https://upload.wikimedia.org/','https://thumb.wikimedia.org/')) or not info['thumburl'].split('?')[0].lower().endswith('.jpg'):continue
   path=cache/(author+'.jpg')
   if not path.exists():
    r=session.get(info['thumburl'],timeout=20);r.raise_for_status()
    if r.content[:3]!=bytes.fromhex('ffd8ff') or len(r.content)>50000:continue
    path.write_bytes(r.content)
   record=dict(id=author,orcid=a['orcid'],wikidata='https://www.wikidata.org/wiki/'+q,asset='data/'+path.name,source=info['descriptionurl'],attribution=credit,license=license,licenseName=field('LicenseShortName'),verifiedAt=time.strftime('%Y-%m-%d'),method=('OpenAlex ' if aid else '')+('ORCID' if oid else ''))
   (cache/(author+'.json')).write_text(json.dumps(record),'utf8')
  except Exception as error:print(name,str(error)[:120])
if __name__=='__main__':run()


