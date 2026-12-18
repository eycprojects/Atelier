(function(root){
 'use strict';
 const source='https://raw.githubusercontent.com/Musheer360/QuoteSlate/main/data/quotes.json';
 const credit='https://github.com/Musheer360/QuoteSlate';
 const categories={all:'All categories',inspiration:'Inspiration',wisdom:'Wisdom & perspective',calm:'Calm & gratitude',creativity:'Creativity',kindness:'Kindness & connection'};
 const categoryTags={inspiration:['inspiration','motivation','success','courage','perseverance','resilience','hope','growth','purpose','leadership'],wisdom:['wisdom','knowledge','life','self-reflection','humility','change'],calm:['mindfulness','patience','harmony','gratitude','happiness'],creativity:['creativity'],kindness:['love','empathy','friendship','forgiveness','integrity','justice']};
 const seeds=[
  {id:'clear-systems',text:'You do not rise to the level of your goals. You fall to the level of your systems.',author:'James Clear',categories:['inspiration'],reference:'Atomic Habits',source:'https://jamesclear.com/quotes/from-atomic-habits-2'},
  {id:'brown-courage',text:'Integrity is choosing courage over comfort.',author:'Brené Brown',categories:['inspiration','kindness'],reference:'Dare to Lead',source:'https://brenebrown.com/art/'},
  {id:'lamott-unplug',text:'Almost everything will work again if you unplug it for a few minutes.',author:'Anne Lamott',categories:['calm'],reference:'TED2017',source:'https://blog.ted.com/12-things-i-know-for-sure-anne-lamott-at-ted2017/'},
  {id:'goodall-difference',text:'What you do makes a difference, and you have to decide what kind of difference you want to make.',author:'Jane Goodall',categories:['inspiration','kindness'],reference:'Jane Goodall Institute',source:'https://janegoodall.ca/what-we-do/'},
  {id:'oliver-attention',text:'Pay attention. Be astonished. Tell about it.',author:'Mary Oliver',categories:['creativity','calm'],reference:'Sometimes',source:'https://www.penguinrandomhouse.com/books/804290/pay-attention-be-astonished-tell-about-it-by-mary-oliver/'},
  {id:'morrison-language',text:'We die. That may be the meaning of life. But we do language. That may be the measure of our lives.',author:'Toni Morrison',categories:['creativity','wisdom'],reference:'Nobel Lecture, 1993',source:'https://www.nobelprize.org/prizes/literature/1993/morrison/lecture/'},
  {id:'austen-tenderness',text:'There is no charm equal to tenderness of heart.',author:'Jane Austen',categories:['kindness'],reference:'Emma',source:'https://www.gutenberg.org/files/158/158-h/158-h.htm'},
  {id:'dickinson-hope',text:'Hope is the thing with feathers that perches in the soul.',author:'Emily Dickinson',categories:['inspiration'],reference:'Hope',source:'https://www.gutenberg.org/files/12242/12242-h/12242-h.htm'},
  {id:'emerson-enthusiasm',text:'Nothing great was ever achieved without enthusiasm.',author:'Ralph Waldo Emerson',categories:['inspiration'],reference:'Circles',source:'https://www.gutenberg.org/files/16643/16643-h/16643-h.htm'},
  {id:'carroll-yesterday',text:'It’s no use going back to yesterday, because I was a different person then.',author:'Lewis Carroll',categories:['wisdom'],reference:'Alice’s Adventures in Wonderland',source:'https://www.gutenberg.org/files/11/11-h/11-h.htm'},
  {id:'thoreau-simplicity',text:'Simplicity, simplicity, simplicity!',author:'Henry David Thoreau',categories:['calm'],reference:'Walden',source:'https://www.gutenberg.org/files/205/205-h/205-h.htm'},
  {id:'gibran-work',text:'Work is love made visible.',author:'Kahlil Gibran',categories:['creativity','kindness'],reference:'The Prophet',source:'https://www.gutenberg.org/files/58585/58585-h/58585-h.htm'},
  {id:'emerson-peace',text:'Nothing can bring you peace but yourself.',author:'Ralph Waldo Emerson',categories:['calm','wisdom'],reference:'Self-Reliance',source:'https://www.gutenberg.org/files/16643/16643-h/16643-h.htm',rights:'public-domain'},
  {id:'emerson-consistency',text:'A foolish consistency is the hobgoblin of little minds, adored by little statesmen and philosophers and divines.',author:'Ralph Waldo Emerson',categories:['wisdom','creativity'],reference:'Self-Reliance',source:'https://www.gutenberg.org/files/16643/16643-h/16643-h.htm',rights:'public-domain'},
  {id:'thoreau-detail',text:'Our life is frittered away by detail.',author:'Henry David Thoreau',categories:['calm','wisdom'],reference:'Walden · Where I Lived, and What I Lived For',source:'https://www.gutenberg.org/files/205/205-h/205-h.htm',rights:'public-domain'},
  {id:'thoreau-solitude',text:'I never found the companion that was so companionable as solitude.',author:'Henry David Thoreau',categories:['calm'],reference:'Walden · Solitude',source:'https://www.gutenberg.org/files/205/205-h/205-h.htm',rights:'public-domain'},
  {id:'gibran-yesterday',text:'For life goes not backward nor tarries with yesterday.',author:'Kahlil Gibran',categories:['wisdom','inspiration'],reference:'The Prophet · Children',source:'https://www.gutenberg.org/files/58585/58585-h/58585-h.htm',rights:'public-domain'},
  {id:'gibran-silence',text:'Your hearts know in silence the secrets of the days and the nights.',author:'Kahlil Gibran',categories:['calm','wisdom'],reference:'The Prophet · Self-Knowledge',source:'https://www.gutenberg.org/files/58585/58585-h/58585-h.htm',rights:'public-domain'},
  {id:'montgomery-tomorrow',text:'Isn’t it nice to think that tomorrow is a new day with no mistakes in it yet?',author:'L. M. Montgomery',categories:['inspiration','calm'],reference:'Anne of Green Gables · XXI · Anne speaking',source:'https://www.gutenberg.org/files/45/45-h/45-h.htm',rights:'public-domain'},
  {id:'whitman-multitudes',text:'I am large, I contain multitudes.',author:'Walt Whitman',categories:['wisdom','creativity'],reference:'Leaves of Grass · Song of Myself · 51',source:'https://www.gutenberg.org/files/1322/1322-h/1322-h.htm',rights:'public-domain'},
  {id:'whitman-miracle',text:'To me every hour of the light and dark is a miracle.',author:'Walt Whitman',categories:['calm','inspiration'],reference:'Leaves of Grass · Miracles',source:'https://www.gutenberg.org/files/1322/1322-h/1322-h.htm',rights:'public-domain'},
  {id:'wilde-stars',text:'We are all in the gutter, but some of us are looking at the stars.',author:'Oscar Wilde',categories:['inspiration'],reference:'Lady Windermere’s Fan · Act III · Lord Darlington speaking',source:'https://www.gutenberg.org/files/790/790-h/790-h.htm',rights:'public-domain'},
  {id:'wilde-romance',text:'To love oneself is the beginning of a lifelong romance.',author:'Oscar Wilde',categories:['kindness','wisdom'],reference:'An Ideal Husband · Act III · Lord Goring speaking',source:'https://www.gutenberg.org/files/885/885-h/885-h.htm',rights:'public-domain'},
  {id:'shakespeare-possibility',text:'We know what we are, but know not what we may be.',author:'William Shakespeare',categories:['wisdom','inspiration'],reference:'Hamlet · Act IV, Scene V · Ophelia speaking',source:'https://www.gutenberg.org/files/1524/1524-h/1524-h.htm',rights:'public-domain'},
  {id:'carroll-breakfast',text:'Sometimes I’ve believed as many as six impossible things before breakfast.',author:'Lewis Carroll',categories:['creativity','inspiration'],reference:'Through the Looking-Glass · V · The White Queen speaking',source:'https://www.gutenberg.org/files/12/12-h/12-h.htm',rights:'public-domain'},
  {id:'blake-bee',text:'The busy bee has no time for sorrow.',author:'William Blake',categories:['calm','creativity'],reference:'The Marriage of Heaven and Hell · Proverbs of Hell',source:'https://www.gutenberg.org/files/45315/45315-h/45315-h.htm',rights:'public-domain'},
  {id:'blake-imagined',text:'What is now proved was once only imagined.',author:'William Blake',categories:['creativity','inspiration'],reference:'The Marriage of Heaven and Hell · Proverbs of Hell',source:'https://www.gutenberg.org/files/45315/45315-h/45315-h.htm',rights:'public-domain'},
  {id:'stevenson-happy',text:'The world is so full of a number of things, I’m sure we should all be as happy as kings.',author:'Robert Louis Stevenson',categories:['calm','inspiration'],reference:'A Child’s Garden of Verses · Happy Thought',source:'https://www.gutenberg.org/cache/epub/19722/pg19722-images.html',rights:'public-domain'}
 ];
 const clean=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim():'';
 const key=quote=>quote.author.toLocaleLowerCase()+'|'+quote.text.toLocaleLowerCase();
 function fingerprint(quote){let hash=2166136261;for(const char of key(quote))hash=Math.imul(hash^char.codePointAt(0),16777619);return(hash>>>0).toString(16).padStart(8,'0');}
 function normalize(items){
  if(!Array.isArray(items))return [];
  const seen=new Set(),result=[];
  for(const item of items.slice(0,5000)){
   if(!item||typeof item!=='object')continue;
   const text=clean(item.quote??item.text),author=clean(item.author);
   if(text.length<8||text.length>220||text.split(/\s+/).length>25||author.length<2||author.length>80||/[<>]/.test(text+author))continue;
   const tags=Array.isArray(item.tags)?item.tags.filter(t=>typeof t==='string').map(t=>t.toLowerCase()):[];
   const grouped=Array.isArray(item.categories)?item.categories.filter(c=>c!=='all'&&Object.hasOwn(categories,c)):Object.keys(categoryTags).filter(c=>tags.some(t=>categoryTags[c].includes(t)));
   const quote={id:'download-'+String(item.id??result.length).replace(/^(download-)+/,'').slice(0,60),text,author,categories:[...new Set(grouped)],source:credit,reference:'QuoteSlate',downloaded:true};
   const identity=key(quote);if(seen.has(identity))continue;seen.add(identity);result.push(quote);
  }
  return result;
 }
 function merge(existing,incoming,max=240){
  const authors=new Set(seeds.map(q=>q.author.toLocaleLowerCase())),seen=new Set(seeds.map(key)),result=[];
  for(const quote of [...existing,...incoming]){
   const identity=key(quote),author=quote.author.toLocaleLowerCase();
   if(seen.has(identity)||authors.has(author))continue;
   seen.add(identity);authors.add(author);result.push(quote);
  }
  return max>0?result.slice(-Math.floor(max)):[];
 }
 function library(downloaded=[]){return [...seeds,...merge([],normalize(downloaded))];}
 function matches(quote,category){return category==='all'||quote.categories.includes(category);}
 function pick(quotes,category,currentId,random=Math.random){const filtered=quotes.filter(q=>matches(q,category));const choices=filtered.filter(q=>q.id!==currentId);const available=choices.length?choices:filtered;return available.length?available[Math.min(available.length-1,Math.floor(random()*available.length))]:null;}
 const api={source,credit,categories,seeds,normalize,merge,library,matches,pick,fingerprint};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.decaidQuoteLibrary=api;
})(typeof globalThis!=='undefined'?globalThis:this);
