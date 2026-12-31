'use strict';

// Обычные скрипты работают и с диска, где браузер может запретить fetch.
const quizParts = new Map();
const decks = new Map();
const bytes = text => Uint8Array.from(atob(text), char => char.charCodeAt(0));

function loadPart(number) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'parts/' + number + '.js';
    script.onload = () => quizParts.has(number) ? resolve() : reject(new Error('Нет части ' + number));
    script.onerror = () => reject(new Error('Не загружена часть ' + number));
    document.head.append(script);
  });
}

async function drawQuestion(number) {
  if (!quizParts.has(number)) await loadPart(number);
  const part = quizParts.get(number);
  if (!part.records.length) throw Error('Нет вопросов');
  const deck = decks.get(number) ?? {order:[], last:null};
  if (!deck.order.length) {
    deck.order = shuffle([...part.records.keys()]);
    if (deck.order.at(-1) === deck.last) deck.order.reverse();
  }
  const index = deck.order.at(-1);
  const key = await crypto.subtle.importKey('raw', bytes(part.key), 'AES-GCM', false, ['decrypt']);
  const data = bytes(part.records[index]);
  const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:data.slice(0,12)}, key, data.slice(12));
  const entry = JSON.parse(new TextDecoder().decode(raw));
  if (entry.level !== number) throw Error('Неверная ступень');
  deck.last = deck.order.pop();
  decks.set(number, deck);
  return entry;
}
