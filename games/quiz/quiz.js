'use strict';

const $ = selector => document.querySelector(selector);
const prizes = [0, 100, 200, 500, 750, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000];
const letters = 'АБВГ';
const cash = value => value.toLocaleString('ru-RU');
const dialog = $('#quizPopup');
const scene = $('.scene');
const approval = $('#approval');
const profileButton = $('#profile');
const avatar = profileButton.querySelector('img');
let paused = false;
const portrait = matchMedia('(orientation:portrait)');
let level, question, options, selected, phase;
let advanceTimer, remaining, startedAt;

function syncAdvance() {
  if (advanceTimer !== undefined) {
    clearTimeout(advanceTimer);
    advanceTimer = undefined;
    remaining -= performance.now() - startedAt;
  }
  if (phase !== 'praise' || paused || dialog.open || !$('#ladder').hidden || document.hidden || portrait.matches) return;
  startedAt = performance.now();
  advanceTimer = setTimeout(() => {
    advanceTimer = undefined;
    if (level === 15) finish('Баревич разорён!', prizes[level]);
    else openQuestion(level + 1);
  }, Math.max(0, remaining));
}

dialog.addEventListener('close', syncAdvance);
document.addEventListener('visibilitychange', syncAdvance);
portrait.addEventListener('change', syncAdvance);

function shuffle(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function popup(title, message, choices = [['Понятно']]) {
  $('#heading').textContent = title;
  $('#message').textContent = message;
  GameUI.actions($('#actions'), choices.map(([label, action]) => [label, () => {
    dialog.close();
    action?.();
  }]));
  dialog.showModal();
  syncAdvance();
}

function toggleLadder(open) {
  $('#score').setAttribute('aria-expanded', open);
  $('#shade').hidden = $('#ladder').hidden = !open;
  $('.quiz').inert = $('#gameNav').inert = open;
  $('#score').focus({preventScroll:true});
  syncAdvance();
}

$('#score').onclick = () => toggleLadder($('#ladder').hidden);
$('#shade').onclick = () => toggleLadder(false);

function ladder(step) {
  const amount = cash(prizes[step]);
  $('#amount').textContent = amount;
  const label = phase === 'loading' ? 'Вопрос на' : 'Выигрыш';
  $('#score').setAttribute('aria-label', label + ' ' + amount + '. Лестница выигрышей');
  $('#ladder').replaceChildren();
  for (let i = 15; i > 0; i--) {
    const item = document.createElement('li');
    const safe = i === 5 || i === 10;
    if (safe) item.className = 'safe';
    if (i < step) item.classList.add('done');
    if (i === step) item.setAttribute('aria-current', 'step');
    item.innerHTML = '<small>' + i + '</small>' +
      (safe ? '<svg aria-label="Несгораемая сумма"><use href="#lock"/></svg>' : '') +
      '<strong>' + cash(prizes[i]) + '</strong>';
    $('#ladder').append(item);
  }
}

async function start(saved) {
  if (dialog.open) dialog.close();
  dialog.classList.remove('has-result');
  paused = false;
  const hero = Club.heroes[Club.load().hero];
  profileButton.setAttribute('aria-label', 'Сменить героя · ' + hero);
  avatar.alt = hero;
  avatar.src = '../../assets/avatars/' + hero + '.webp';
  for (const button of document.querySelectorAll('.helps button')) button.disabled = !!saved?.used?.includes(button.id);
  await openQuestion(saved?.level ?? 1, saved);
}

async function openQuestion(number, saved) {
  phase = 'loading';
  syncAdvance();
  $('main').inert = true;
  approval.hidden = true;
  $('#choice').hidden = true;
  $('#round').textContent = 'Вопрос ' + number + ' из 15';
  $('#question').textContent = 'Загружаю вопрос…';
  $('#answers').hidden = true;
  level = number;
  try {
    if (saved?.index != null) decks.set(number, {order:[saved.index], last:null});
    question = await drawQuestion(number);
  } catch {
    quizParts.delete(number);
    phase = 'error';
    popup('Вопрос недоступен', 'Не удалось открыть часть ' + number + '. Проверь файл parts/' + number + '.js и поддержку Web Crypto.',
      [['Повторить', () => openQuestion(number)]]);
    return;
  }
  ladder(level);
  $('#take').hidden = $('#take').disabled = level === 1;
  $('#question').textContent = question.question;
  $('#question').className = question.question.length > 58 ? 'long' : question.question.length > 39 ? 'medium' : '';
  options = (saved?.order ?? shuffle([0,1,2,3])).map((id, index) => {
    const button = document.createElement('button');
    const label = document.createElement('span');
    button.className = 'answer';
    if (saved?.out?.includes(id)) {
      button.classList.add('out');
      button.disabled = true;
    }
    button.innerHTML = '<b>' + letters[index] + '</b>';
    label.textContent = question.answers[id];
    button.append(label);
    button.onclick = () => {
      if (selected === index) confirmAnswer();
      else select(index);
    };
    return {id, button};
  });
  $('#answers').replaceChildren(...options.map(option => option.button));
  phase = 'playing';
  GameUI.sync();
  $('.helps').hidden = false;
  $('#answers').hidden = false;
  select(saved?.selected ?? null);
  $('main').inert = false;
  if (saved?.confirmed) confirmAnswer();
}

function select(index) {
  selected = index;
  // Готовим реакцию, пока игрок подтверждает ответ.
  if (index !== null && !approval.srcset) {
    approval.sizes = scene.sizes;
    approval.srcset = approval.dataset.srcset;
  }
  $('#round').textContent = index === null ? 'Вопрос ' + level + ' из 15' :
    'Нажми «' + letters[index] + '» ещё раз';
  options.forEach(({button}, i) => {
    button.classList.toggle('selected', i === index);
    button.setAttribute('aria-pressed', i === index);
  });
}

function finish(title, value) {
  phase = 'finished';
  const profile = Club.load();
  const win = value === prizes[15];
  const coins = Club.settle(profile, 'quiz', win, value);
  profile.last = {id:'quiz', win, score:value, coins};
  Club.save(profile);
  $('#heading').textContent = title;
  $('#message').innerHTML = GameUI.result({score:value, coins});
  GameUI.actions($('#actions'), [['Сыграть ещё', start]], 'result');
  dialog.showModal();
}

function praise(number) {
  if (number === 5) return 'Молодец! Тысяча уже твоя!';
  if (number === 10) return 'Вот это да! 32 тысячи в кармане!';
  if (number === 14) return 'Браво! До миллиона один шаг!';
  if (number === 15) return 'Ну ты даёшь! Забирай ключи от бара!';
  const cheers = ['Молодец! Так держать!', 'Точно в яблочко!', 'Вот это голова!', 'Ловко ты меня!'];
  return cheers[(number - 1) % cheers.length];
}

function showPraise() {
  GameLoader.during(() => GameLoader.decode(approval), () => {
    phase = 'praise';
    approval.hidden = false;
    $('#question').textContent = praise(level);
    remaining = 2000;
    syncAdvance();
  }, () => {
    approval.srcset = approval.dataset.srcset;
    showPraise();
  });
}

function confirmAnswer() {
  const right = options[selected].id === question.correct;
  phase = right ? 'checking' : 'result';
  $('.helps').hidden = true;
  options.forEach(({id, button}, i) => {
    button.disabled = true;
    button.classList.remove('selected');
    if (id === question.correct) {
      button.classList.add('right');
      button.querySelector('b').textContent = '✓';
    } else if (i === selected) {
      button.classList.add('wrong');
      button.querySelector('b').textContent = '×';
    }
  });
  const step = right ? level : Math.floor((level - 1) / 5) * 5;
  const won = prizes[step];
  ladder(step);
  $('#round').textContent = right ? 'Верно!' : 'Неверно';
  $('#question').className = 'medium';
  if (right) return showPraise();
  $('#question').textContent = 'Эх, а так хорошо начинали!';
  $('#choice').hidden = false;
  $('#choice button').onclick = () => finish('Ответ неверный', won);
  $('#choice .gold').focus({preventScroll:true});
}

function take(value) {
  popup('Забрать ' + cash(value) + '?', 'На этом партия закончится.',
    [['Играть дальше'], ['Забрать', () => finish('Договорились!', value)]]);
}

$('#take').onclick = () => take(prizes[level - 1]);
$('#half').onclick = function () {
  this.disabled = true;
  for (const {button} of shuffle(options.filter(o => o.id !== question.correct)).slice(0,2)) {
    button.classList.add('out');
    button.disabled = true;
  }
  if (options[selected]?.button.disabled) select(null);
};
$('#call').onclick = function () {
  this.disabled = true;
  const friend = Club.load().hero === 0 ? 'Динарыч' : 'Вова';
  popup(friend + ' на связи', '«' + question.hint + '»');
  const img = new Image();
  img.src = '../../assets/avatars/' + friend + '.webp';
  img.alt = '';
  $('#message').prepend(img);
};
$('#bar').onclick = function () {
  this.disabled = true;
  popup('Бар голосует', '');
  const otherVotes = options.filter(o => o.button.disabled).length ? [32] : shuffle([11,18,8]);
  const majority = 100 - otherVotes.reduce((sum, n) => sum + n, 0);
  options.forEach(({id, button}, index) => {
    if (button.disabled) return;
    const value = id === question.correct ? majority : otherVotes.pop();
    const row = document.createElement('div');
    row.className = 'vote';
    row.innerHTML = letters[index] + '<i style="width:' + value + '%"></i>' + value + '%';
    $('#message').append(row);
  });
};

dialog.oncancel = event => {
  if (phase === 'finished' || phase === 'error') event.preventDefault();
};
document.addEventListener('keydown', event => {
  if (paused || dialog.open || event.repeat || portrait.matches || !$('#ladder').hidden) return;
  if (phase === 'playing' && /^[1-4]$/.test(event.key)) {
    const button = options[Number(event.key) - 1].button;
    button.focus({preventScroll:true});
    button.click();
  }
});

GameUI.mount({
  snapshot() {
    if (!level) return;
    if (phase === 'finished') return null;
    const used = [...document.querySelectorAll('.helps button:disabled:not(#take)')].map(b => b.id);
    if (phase === 'loading' || phase === 'error') return {level, used};
    // Вопрос и ответы остаются в файле игры.
    return {level, used, selected, index:decks.get(level).last, confirmed:phase !== 'playing',
      order:options.map(o => o.id), out:options.filter(o => o.button.classList.contains('out')).map(o => o.id)};
  },
  id: 'quiz', dialog, host: $('main'), status: profileButton,
  hero: () => Club.load().hero, traits: () => Club.perks.quiz,
  ready: () => ['playing', 'praise', 'result'].includes(phase),
  progress: () => phase !== 'finished' && (level > 1 || selected !== null || !!$('.helps button:disabled:not(#take)')),
  freeze() {
    if (!$('#ladder').hidden) {
      toggleLadder(false);
      return false;
    }
    paused = true;
    syncAdvance();
    return true;
  },
  resume() {
    paused = false;
    syncAdvance();
  },
  restart: start, change: start
});
profileButton.onclick = GameUI.choose;
window.addEventListener('barevich-ready', () => start(Club.load().quiz), {once:true});
scene.srcset = scene.dataset.srcset;
GameLoader.run(Promise.all([GameLoader.decode(scene), GameLoader.preload('compact/Дерево.webp')]));
