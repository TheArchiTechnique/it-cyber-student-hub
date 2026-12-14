'use strict';

const titles = ['Password reuse', 'Account lockouts', 'Stolen passwords', 'Modern password policy'];

// The same menu is available for every incident in a case. Only the student's
// selection determines the values offered in the second menu.
const settings = {
  length: ['Minimum password length', ['8 characters', '10 characters', '12 characters', '14 characters', '15 characters', '20 characters']],
  history: ['Password history', ['None', '4 passwords', '8 passwords', '12 passwords', '24 passwords']],
  minimum: ['Minimum password age', ['0 days', '1 day', '3 days', '7 days']],
  maximum: ['Maximum password age', ['30 days', '60 days', '90 days', '180 days', 'No scheduled expiration']],
  complexity: ['Password complexity', ['No required character types', 'Letters and numbers', 'Uppercase, lowercase, number and symbol']],
  threshold: ['Account lockout threshold', ['Disabled', '1 attempt', '3 attempts', '5 attempts', '8 attempts', '10 attempts']],
  duration: ['Account lockout duration', ['5 minutes', '15 minutes', '30 minutes', '60 minutes', 'Manual unlock']],
  counter: ['Reset lockout counter after', ['1 minute', '5 minutes', '10 minutes', '15 minutes', '30 minutes']],
  screening: ['Password screening', ['Disabled', 'Warn only', 'Block common passwords', 'Block common and compromised passwords']],
  mfa: ['Require MFA for', ['No users', 'Administrators only', 'All users']],
  throttle: ['Sign-in rate limiting', ['Disabled', 'By IP address', 'By account', 'By account and IP address']]
};

const reasons = {
  short: 'It is too short.',
  number: 'It needs a number.',
  symbol: 'It needs a symbol.',
  username: 'It contains the username.',
  reused: 'It was used too recently.',
  common: 'It is a common password.',
  breach: 'It appeared in a data breach.'
};

function shuffle(items, rng) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function issue(report, setting, value, why) {
  return { report, setting, value, why };
}

function sample(user, password, reason, why, previous = 0, match = 'None') {
  return { user, password, reason, why, previous, match };
}

function buildCase(index, rng = Math.random) {
  const [a, b, c, d, e] = shuffle(['nvera', 'okent', 'jmora', 'tpark', 'lshaw', 'rsoto', 'dgray', 'kchen'], rng);
  const alt = rng() < 0.5;
  const generated = alt ? 'u7@G4t!Mv2Zp9#Rq' : '8qR$2jY!3whN6vKs';
  const phrase = alt ? 'marble fern orbit sleigh' : 'cobalt kettle dune violin';
  const exposed = alt ? 'Drift!37StoneRoom' : 'Frost!61RadioMill';
  const classes = 'Uppercase, lowercase, number and symbol';
  const clean = sample(a, generated, null, 'This 16-character password meets the length and character requirements. It has never been used on this account and does not appear on either screening list.');
  const long = sample(b, phrase, null, 'The passphrase meets the length requirement. This policy allows lowercase words and spaces, and the entire phrase passed screening.');
  const short = sample(c, 'Q4!tau', 'short', 'All four character types are present, but the password has only six characters.');
  const reused = sample(d, 'Harp!48PebbleJet', 'reused', 'The fourth most recent password is still in the protected history. Character complexity does not override a history match.', 4);
  const common = sample(e, 'P@ssw0rd1234', 'common', 'The screening service recognizes this common substitution. Adding numbers and symbols does not remove the match.', 0, 'Common password');
  const data = { index, title: titles[index] };

  if (index === 0) {
    const depth = alt ? 8 : 12;
    const days = alt ? 1 : 3;
    const test = alt ? 'Oak!6Teller' : 'Hawk!5Station';
    const size = test.length + 1;
    Object.assign(data, {
      brief: 'After a directory migration, employees at the East Depot can reuse old passwords. The security team also found that the new system accepts passwords that the old one rejected. Restore the previous behavior.',
      current: { length: '10 characters', complexity: classes, history: '4 passwords', minimum: '0 days', maximum: '90 days' },
      note: 'Passwords cannot contain the username. Spaces are allowed.',
      incidents: [
        issue('An employee changed passwords six times during lunch to reuse the original. Before migration, the system denied a second change after ' +
          (alt ? '12 hours but allowed it after 24 hours.' : 'two days but allowed it after three days.'),
          'minimum', days + (days === 1 ? ' day' : ' days'),
          'Minimum password age controls how soon someone can change a password again. A wait of ' + (alt ? 'one day' : 'three days') + ' matches both attempts. A longer history alone would still allow rapid cycling.'),
        issue('During a migration test, the directory accepted a password from ' + depth + ' changes ago. The old system rejected that password but allowed the one from ' + (depth + 1) + ' changes ago.',
          'history', depth + ' passwords',
          'Password history checks previous values. Keeping the last ' + depth + ' blocks the first password while allowing the next older one. Age settings measure time rather than the number of previous passwords.'),
        issue('Before migration, the directory rejected “' + test + '” but accepted “' + test + 's”. Both passwords now work. Neither password was used before.',
          'length', size + ' characters',
          'Only the length changed. The shortest passing password was ' + size + ' characters long. A higher minimum would also reject the valid example.')
      ],
      passwords: [clean, reused,
        sample(b, b + '!28TransitWay', 'username', 'The proposed password contains the complete username. The depot prohibits that even when all four character types are present.'),
        sample(c, 'River!CedarPath', 'number', 'This password includes uppercase and lowercase letters and a symbol, but the depot also requires a number.'),
        sample(e, 'Mint#73SlateWay', null, 'The current policy remembers only four passwords. The fifth most recent password falls outside that window, even though reusing it is risky.', 5)]
    });
  }

  if (index === 1) {
    const [limit, hold, reset] = alt ? [5, 15, 10] : [8, 30, 15];
    Object.assign(data, {
      brief: 'Dispatchers are losing access during shift changes. The help desk tested the sign-in process and recorded when employees should still be able to work. Keep temporary lockouts in place.',
      current: { threshold: '3 attempts', duration: '60 minutes', counter: '1 minute', length: '12 characters', history: '8 passwords', complexity: 'No required character types' },
      note: 'A successful sign-in clears the failure count. Spaces are allowed. No other password restrictions apply.',
      incidents: [
        issue('A dispatcher was locked out after three typing errors. Apply the strictest policy that still lets dispatchers sign in after ' + (limit - 1) + ' consecutive mistakes.',
          'threshold', limit + ' attempts',
          'The threshold is the failed attempt that triggers the lockout. Attempt ' + limit + ' must trigger it. A lower threshold interrupts legitimate work, while a higher one permits more guesses.'),
        issue('A lockout now lasts longer than a shift handoff. The supervisor wants the account to remain locked after ' + (hold - 3) + ' minutes but unlock automatically within ' + (hold + 2) + ' minutes.',
          'duration', hold + ' minutes',
          'Lockout duration controls how long an existing lock lasts. Only ' + hold + ' minutes fits both observations. Resetting the failure counter does not unlock the account.'),
        issue('The help desk found that the system clears failed sign-in attempts too soon. Two failures ' + (reset - 2) + ' minutes apart should count together. After ' + (reset + 1) + ' minutes without an attempt, the next error should count as the first.',
          'counter', reset + ' minutes',
          'The counter resets after a period without a failure. With a ' + reset + '-minute interval, the shorter gap preserves the count and the longer one clears it. The lockout duration applies only after the account locks.')
      ],
      passwords: [long, short, reused,
        sample(a, generated, null, 'The password meets the length requirement and was last used nine changes ago. The current history checks only the eight most recent passwords.', 9),
        sample(e, 'Harbor7West', 'short', 'This password is 11 characters long. The current minimum is 12. No symbol is required.')]
    });
  }

  if (index === 2) {
    Object.assign(data, {
      brief: 'A breach at a benefits provider exposed employee passwords. Cedar Quay has already secured the affected accounts. Your task is to prevent a repeat while keeping the employee portal available.',
      current: { screening: 'Block common passwords', mfa: 'Administrators only', throttle: 'By IP address', length: '12 characters', history: '8 passwords', complexity: 'No required character types' },
      note: 'The screening service checks two lists. One contains common passwords. The other contains passwords exposed in breaches.',
      incidents: [
        issue('An employee chose a 17-character password that appeared in the provider’s breach. The portal accepted it. The security team wants to stop exposed passwords at the time they are set, even if they are uncommon.',
          'screening', 'Block common and compromised passwords',
          'Screening can reject a match from a breach before the portal saves it. Length and history alone cannot identify a password disclosed by another service. A warning still lets the user proceed.'),
        issue('Someone signed in as a payroll clerk with the correct password from the breach. Administrators already have another safeguard. Extend that protection so a stolen password alone cannot open any staff account.',
          'mfa', 'All users',
          'MFA requires another factor even when the password is correct. Protecting only administrators leaves the payroll clerk and other employees exposed. Failed-attempt limits do not stop a correct password.'),
        issue(alt
          ? 'Repeated guesses against one employee came from many addresses. Keep the existing protection against one source targeting many employees, and slow repeated attempts against each employee as well.'
          : 'All dispatchers share one public IP address. When one user repeatedly mistypes a password, everyone slows down. Limit repeated failures against each user without slowing coworkers who share that address.',
          'throttle', alt ? 'By account and IP address' : 'By account',
          alt ? 'An account limit follows the targeted identity as sources change. Retaining the IP limit also slows one source trying many accounts.'
            : 'An account limit isolates the affected user. Any shared IP limit can also delay coworkers behind the same gateway.')
      ],
      passwords: [long, common, reused, short,
        sample(a, exposed, null, 'The current filter blocks common passwords only. This uncommon value would pass despite the breach match. It is unsafe to use, which is why the filter needs to change.', 0, 'Breach match')]
    });
  }

  if (index === 3) {
    Object.assign(data, {
      brief: 'The staff portal still uses an older password policy. Bring it into line with NIST SP 800-63B-4. ' +
        (alt ? 'Some employees can sign in with a password alone.' : 'Every sign-in requires a password and a second factor. There is no password-only fallback.'),
      current: { length: '10 characters', complexity: classes, maximum: '30 days', history: '4 passwords', screening: 'Block common and compromised passwords' },
      note: 'Spaces are allowed. The portal already forces a password change when there is evidence of compromise.',
      incidents: [
        issue('Employees keep making predictable changes to their passwords every month. The help desk found no sign of compromise. Which setting would stop these prompts while preserving the response to a stolen password?',
          'maximum', 'No scheduled expiration',
          'Maximum password age triggers the regular prompts. Removing the schedule leaves the separate requirement to replace a compromised password in effect.'),
        issue('The portal refuses a long, unique passphrase made of lowercase words and spaces. It passes screening and has never been used before. Employees must be able to use these phrases without adding predictable characters.',
          'complexity', 'No required character types',
          'The character requirements reject these passphrases. Removing composition rules permits them without lowering the length requirement or turning off screening.'),
        issue('An auditor questioned the portal’s 10-character minimum. Choose the shortest password the standard permits for everyone who uses this portal.',
          'length', alt ? '15 characters' : '8 characters',
          alt ? 'A password can be the only factor here. NIST requires at least 15 characters in that situation, even if other employees use MFA.'
            : 'Every password here is used with another factor. NIST permits a minimum of eight characters in this case. A higher minimum is allowed, but the task asks for the lowest permitted value.')
      ],
      passwords: [clean, common, reused,
        sample(b, 'OakBridge47River', 'symbol', 'The portal still requires a symbol. This password contains uppercase letters, lowercase letters and numbers, but no symbol.'),
        sample(c, exposed, 'breach', 'The portal blocks compromised passwords. This full password appears in a breach, regardless of its length or character mix.', 0, 'Breach match')]
    });
  }

  data.incidents = shuffle(data.incidents, rng);
  data.passwords = shuffle(data.passwords, rng);
  data.fields = shuffle(Object.keys(data.current), rng);
  data.reasons = shuffle(Object.keys(reasons), rng);
  return data;
}

// Score the policy choice separately from its value. A correct rejection
// receives half credit when the student cannot identify the violated rule.
function grade(data, answers) {
  const policy = data.incidents.map(({ setting, value, why, report }, i) => {
    const selected = answers['setting-' + i];
    const proposed = answers['value-' + i];
    const points = selected === setting ? 1 + Number(proposed === value) : 0;
    return { label: report, points, max: 2, why,
      chosen: selected ? settings[selected][0] + ' · ' + (proposed || 'No value selected') : '',
      expected: settings[setting][0] + ' · ' + value };
  });
  const passwords = data.passwords.map(({ user, password, reason, why }, i) => {
    const selected = answers['decision-' + i];
    const cause = answers['reason-' + i];
    const expected = reason ? 'Reject' : 'Accept';
    const points = selected !== expected ? 0 : reason && cause !== reason ? 0.5 : 1;
    return { label: user + ' · ' + password, points, max: 1, why,
      chosen: selected === 'Reject' ? 'Reject · ' + (reasons[cause] || 'No reason selected') : selected,
      expected: reason ? 'Reject · ' + reasons[reason] : 'Accept' };
  });
  const sections = [
    { name: 'Password Policy', rows: policy },
    { name: 'Password Assessment', rows: passwords }
  ];
  let earned = 0, total = 0;
  for (const section of sections) {
    section.points = section.rows.reduce((sum, row) => sum + row.points, 0);
    section.max = section.rows.reduce((sum, row) => sum + row.max, 0);
    earned += section.points;
    total += section.max;
  }
  return { sections, earned, total, percent: Math.round(100 * earned / total) };
}

if (typeof module !== 'undefined') module.exports = { buildCase, grade, settings, reasons, titles };
