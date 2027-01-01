import { Fragment, useState } from 'react';
import type { User } from 'firebase/auth';

const wishes = [
  'Du kannst alles.',
  'Du machst das richtig gut.',
  'Was du tust, zählt.',
  'Deine Arbeit bringt frische Luft in die Welt.',
  'Schau mal, wie weit du schon gekommen bist.',
  'Große Ideen fangen genau so an.',
  'Trau dich. Du weißt mehr, als du denkst.',
  'Heute wird ein guter Tag.',
  'Schön, dass es dich gibt.',
  'Kurz durchatmen. Und dann los.',
  'Mut steht dir.',
  'Schritt für Schritt. Du schaffst das.',
  'Die Welt braucht kluge Köpfe wie deinen.',
  'Du darfst heute richtig stolz auf dich sein.',
];

const wishKey = 'cms-last-wish';
const visitKey = (user: User) => `cms-last-visit-${user.uid}`;

/** Never the same wish twice in a row */
function chooseWish() {
  const last = localStorage.getItem(wishKey);
  const others = wishes.filter(wish => wish !== last);
  return others[Math.floor(Math.random() * others.length)];
}

/** The visit before this one: remembered in this browser, or else the last sign-in Google knows about */
function findLastVisit(user: User) {
  const remembered = Number(localStorage.getItem(visitKey(user)));
  if (remembered) return new Date(remembered);
  const signedIn = new Date(user.metadata.lastSignInTime ?? NaN);
  const isThisOne = Date.now() - signedIn.getTime() < 2 * 60_000;
  return Number.isNaN(signedIn.getTime()) || isThisOne ? null : signedIn;
}

function greet() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return 'Guten Morgen';
  return hour >= 18 || hour < 5 ? 'Guten Abend' : 'Hallo';
}

const dateFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });

interface WelcomeProps {
  user: User;
  name: string;
  onContinue: () => void;
}

/** A few kind words before the work begins */
export default function Welcome({ user, name, onContinue }: WelcomeProps) {
  const [{ wish, lastVisit, greeting }] = useState(() => ({ wish: chooseWish(), lastVisit: findLastVisit(user), greeting: greet() }));

  function start() {
    localStorage.setItem(wishKey, wish);
    localStorage.setItem(visitKey(user), String(Date.now()));
    onContinue();
  }

  return (
    <main className="cms-message cms-welcome" lang="de">
      <p>{greeting}{name && `, ${name}`}</p>
      <h1 aria-label={wish}>
        {wish.split(' ').map((word, index) => (
          <Fragment key={index}>
            <span aria-hidden="true" style={{ animationDelay: `${0.25 + index * 0.09}s` }}>{word}</span>{' '}
          </Fragment>
        ))}
      </h1>
      <button type="button" className="button" autoFocus onClick={start}>Los geht’s</button>
      {lastVisit && <small>Letzter Login: {dateFormat.format(lastVisit)}, {timeFormat.format(lastVisit)} Uhr</small>}
    </main>
  );
}
