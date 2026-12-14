'use strict';

// Each case describes the effective settings before the change and the approved target.
// Numeric profiles are paired with the evidence that depends on them.
const titles = [
  'Enterprise Password Policy Review',
  'Password Attacks and Account Lockouts',
  'Compromised Credentials and Account Security',
  'Modern Authentication Policy'
];

const settings = {
  length: ['Minimum length', ['6', '8', '12', '14', '15', '20'], 'characters'],
  composition: ['Character rules', ['None', 'All four classes', 'Letters and digits']],
  history: ['Password history', ['0', '4', '8', '12', '24'], 'passwords'],
  minAge: ['Minimum age', ['0', '1', '3', '7'], 'days'],
  maxAge: ['Scheduled expiration', ['None', '30', '60', '90', '180'], 'days'],
  threshold: ['Lockout threshold', ['Off', '1', '3', '5', '8', '15'], 'failures'],
  duration: ['Lockout duration', ['5', '15', '30', '60', 'Manual release'], 'min'],
  counter: ['Reset failure count after inactivity', ['1', '5', '10', '15', '30'], 'min'],
  screening: ['Blocklist screening', ['Off', 'Advisory', 'Enforced']],
  mfa: ['MFA scope', ['Optional', 'Admins only', 'All staff']],
  throttle: ['Failed sign-in rate limit', ['Off', 'Per source only', 'Per account', 'Account and source']],
  manager: ['Approved password manager', ['Blocked', 'Manual entry only', 'Allow autofill and paste']]
};

function policy(id, current, answer, why) {
  const [label, values, unit] = settings[id];
  const display = value => unit && /^\d+$/.test(value)
    ? value + ' ' + (value === '1' ? unit.replace(/s$/, '') : unit) : value;
  return { label, current: display(current), choices: values.map(display), answer: display(answer), why };
}

const decisions = {
  accept: 'Accept',
  length: 'Reject · too short',
  classes: 'Reject · missing class',
  history: 'Reject · reused',
  breach: 'Reject · compromised',
  predictable: 'Reject · expected value',
  username: 'Reject · username'
};

function proposal(user, value, reason, why, previous = 0) {
  const match = { breach: 'Breach list', predictable: 'Common / expected' };
  return { user, value, label: user + ' · ' + value, match: match[reason] || 'None', previous,
    answer: decisions[reason], why };
}

const actions = {
  none: 'No action required',
  disable: 'Disable account',
  unlock: 'Unlock after verification',
  reset: 'Require password reset',
  revoke: 'Revoke active sessions',
  mfa: 'Enroll in MFA',
  rights: 'Remove admin rights',
  investigate: 'Investigate sign-ins',
  rotate: 'Rotate secret and update jobs',
  suspend: 'Suspend scheduled jobs'
};

const alternatives = {
  none: 'Leaving this finding open preserves the reported risk or outage.',
  disable: 'Disabling an authorized identity interrupts legitimate work.',
  unlock: 'Release requires a lockout and verified ownership. It cannot contain stolen credentials.',
  reset: 'A reset changes a secret. It neither repairs permissions nor stops guessing, and no exposed local password calls for one here.',
  revoke: 'Ending known good sessions disrupts work. There is no suspect active session here.',
  mfa: 'Enrollment is for active staff missing required factors. It cannot close a departed user’s access.',
  rights: 'Remove only privileges outside the approved role.',
  investigate: 'No unresolved sign-in anomaly appears in this record.',
  rotate: 'Routine replacement outside the maintenance plan risks breaking dependent jobs.',
  suspend: 'Suspension stops production processing even when a managed cutover is available.'
};

function account(user, role, group, evidence, answer, why, options = {}) {
  const { status = 'Enabled', last = '07:45', failures = 0, age = 28, mfa = 'On', extra = [] } = options;
  const choices = role === 'Service' ? ['none', 'rotate', 'suspend', 'disable', 'investigate']
    : ['none', 'disable', 'reset', 'revoke', 'investigate', ...extra];
  return { label: user, role, group, evidence, answer, why, status, last, failures, age, mfa, choices };
}

function normal(user) {
  return account(user, 'Standard', 'Dispatch', 'Roster and device match. Dispatch only.',
    ['none'], 'The user has the approved role, MFA and an ordinary sign-in. A reset or access change would interrupt work.');
}

function departed(user) {
  return account(user, 'Standard', 'Sales', 'HR-18 · Employment ended yesterday. No open sessions. Keep audit history.',
    ['disable'], 'HR ended access. Disable the identity to preserve audit records. A reset would leave the account enabled.',
    { last: 'Yesterday', mfa: 'Off', extra: ['mfa'] });
}

function admin(user) {
  return account(user, 'Privileged', 'Admins', 'CH-31 · New admin role approved for the on-call engineer. Identity verified. Provisioning review pending.',
    ['mfa'], 'CH-31 authorizes the admin role. MFA is off, so finish enrollment before granting privileged access. Removing the role would block required duties.',
    { mfa: 'Off', extra: ['mfa', 'rights'] });
}

function excess(user) {
  return account(user, 'Standard', 'Sales + Admins', 'HR-09 · Transfer complete. Sales access only. No live sessions.',
    ['rights'], 'The transfer ended the need for admin rights. Keep sales access. A password change leaves the excess permissions intact.',
    { extra: ['rights'] });
}

function service(exposed) {
  return account('svc_fares', 'Service', 'Fare import',
    exposed ? 'OP-42 · Active secret exposed in a ticket. Security reviewed all sign-ins since exposure and found only approved jobs. Rotation is possible without downtime.'
      : 'OP-07 · Vault rotation verified. Noninteractive import only. Healthy job.',
    exposed ? ['rotate'] : ['none'],
    exposed ? 'The sign-in review is complete, but the secret is exposed. Issue a replacement through the vault, update and verify the job, then retire the old secret without stopping imports.'
      : 'Managed rotation and scoped access meet the job requirements. Human enrollment and unlock procedures do not apply.',
    { mfa: 'N/A', last: '08:00', age: 4 });
}

const diagnoses = ['Routine activity', 'Brute-force guessing', 'Password spraying', 'Credential stuffing',
  'Legitimate lockout', 'Likely account compromise', 'Policy enforcement'];

function event(time, user, ip, method, result, finding, answer, why) {
  return { label: time + ' · ' + user, time, user, ip, method, result, finding, answer, choices: diagnoses, why };
}

function shuffle(items, rng) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildCase(index, rng = Math.random) {
  const [a, b, c, d] = shuffle(['nvera', 'okent', 'jmora', 'tpark', 'lshaw', 'rsoto', 'dgray', 'kchen'], rng);
  const alt = rng() < 0.5;
  const ip = alt ? '198.51.100.28' : '203.0.113.74';
  const office = '192.0.2.16';
  const random = alt ? 'u7@G4t!Mv2Zp9#Rq' : '8qR$2jY!3whN6vKs';
  const phrase = alt ? 'marble fern orbit sleigh' : 'cobalt kettle dune violin';
  const reused = proposal(b, random, 'history', 'History position 3 falls within the last eight. A generated string still fails the reuse check even when it clears the breach list.', 3);
  const clean = proposal(a, random, 'accept', 'The 16-character value meets the target length and any required character classes. The test shows no list or history match. Passing these checks alone cannot prove a password is unpredictable.');
  const long = proposal(d, phrase, 'accept', 'This long phrase passes the length check and has no full-value match. Lowercase words alone do not disqualify a phrase here.');
  const breach = proposal(c, alt ? 'Drift!37StoneRoom' : 'Frost!61RadioMill', 'breach',
    'The entire value was exposed. Length and character variety cannot make a disclosed secret private again.');
  const screen = policy('screening', 'Advisory', 'Enforced', 'An advisory can be ignored. Reject a full match before saving the password.');
  const allMfa = policy('mfa', 'Admins only', 'All staff', 'A stolen password can open an unprotected staff account. Cover standard users as well as administrators.');
  const data = { index, title: titles[index] };

  if (index === 0) {
    const [length, history, expiry] = alt ? ['12', '8', '90'] : ['14', '12', '60'];
    Object.assign(data, {
      brief: 'A depot merger left a local directory on an older configuration. Reconcile it with the signed enterprise standard before the next change window.',
      rules: [
        'The signed standard for domain-joined Windows systems sets a ' + length + '-character floor and requires uppercase, lowercase, a digit and a symbol. Reject usernames within passwords.',
        'Keep the last ' + history + ' passwords out of circulation. Users must wait 24 hours between voluntary changes. The contract sets a ' + expiry + '-day lifetime.',
        'MFA is mandatory for privileged roles and voluntary for other staff. Keep only active staff in their approved groups. The audit requires consistent enforcement across depots and proof that endpoints received the baseline.'
      ],
      policy: [
        policy('length', '6', length, 'Match the contractual floor. A shorter minimum permits undersized secrets and a higher one refuses permitted values.'),
        policy('composition', 'None', 'All four classes', 'The contract names four classes. Letters and digits alone omit symbols and do not enforce both cases.'),
        policy('history', '0', history, 'Protect the contracted number of predecessors. Shorter history allows early reuse. Longer history blocks permitted changes.'),
        policy('minAge', alt ? '0' : '1', '1', 'A one-day wait prevents immediate history cycling. A longer delay blocks permitted voluntary changes.'),
        policy('maxAge', 'None', expiry, 'The local agreement defines a deadline. Shorter lifetimes add resets and longer ones leave expired secrets usable.'),
        policy('mfa', 'Optional', 'Admins only', 'The approved mandatory scope covers privileged staff. Optional enrollment leaves administrators exposed.')
      ],
      passwords: [clean, proposal(b, b + '!28TransitWay', 'username', 'The literal username occurs in the candidate, which this contract prohibits.'),
        proposal(c, phrase, 'classes', 'The phrase is long but lacks uppercase, digits and symbols required by this specific contract.'),
        proposal(d, 'Harp!48PebbleJet', 'history', 'The fourth most recent value is still protected by the history window.', 4)],
      accounts: [departed(a), excess(b), admin(c), normal(d)],
      events: [event('07:45', d, office, 'Password + app', 'Success', 'Scheduled shift. Registered device and approved prompt.',
        'Routine activity', 'The shift, endpoint and second factor agree. There is no corroborating anomaly.')],
      controls: [
        ['Deploy the baseline through Group Policy to the scoped directory', true, 'Central enforcement reduces drift between joined systems.'],
        ['Sample effective settings after deployment', true, 'Scope and inheritance can leave a device on a different policy.'],
        ['Maintain independent local exceptions for each depot', false, 'Separate baselines restore the inconsistency the merger review identified.'],
        ['Shorten expiration to compensate for missing history', false, 'Changing more often does not prevent returning to a previous value.']
      ],
      auth: ['Which sign-in combines two distinct factors for privileged staff?',
        'Password + authenticator app code', ['Password + separate directory PIN', 'Password + second memorized passphrase'],
        'The password demonstrates knowledge and the app code demonstrates possession of an enrolled device. A separately entered directory PIN or another passphrase only repeats knowledge.']
    });
  }

  if (index === 1) {
    const [limit, hold, decay] = alt ? ['5', '15', '10'] : ['8', '30', '15'];
    const guesses = alt ? 43 : 61;
    Object.assign(data, {
      brief: 'Dispatch reports a lockout during shift change. Compare gateway denials and directory events before adjusting the recovery policy.',
      rules: [
        'The new dispatch standard tolerates ' + (Number(limit) - 1) + ' consecutive misses. The next failure starts a ' + hold + '-minute hold. Forget earlier misses after ' + decay + ' quiet minutes.',
        'Slow repeated failures against one user from many sources and against many users from one source. Alert on patterns spanning users. Only verified owners may recover early. Investigate hostile attempts even when blocked.',
        'The current directory policy applies to the recorded events. Gateway denials never reach the directory. Passwords need at least 12 characters and must clear the expected-value list. No class quotas.'
      ],
      policy: [
        policy('threshold', '3', limit, 'Lock on the first failure beyond the tolerated count. A lower threshold creates avoidable shift outages. A higher one permits extra guesses.'),
        policy('duration', '30', hold, 'The hold controls time without access. A longer or manual hold prolongs outages. A shorter one releases the account early.'),
        policy('counter', '1', decay, 'The quiet period clears prior failures before lockout. Resetting sooner loses related attempts. Waiting longer combines unrelated mistakes.'),
        policy('throttle', 'Per source only', 'Account and source', 'Account limits cover changing sources. Source limits also slow one origin hitting many accounts.')
      ],
      passwords: [proposal(a, 'Q4!tau', 'length', 'The six characters fall below the floor even though four classes appear.'),
        proposal(b, 'Summer2028!!', 'predictable', 'The full seasonal pattern appears on the expected-value list. Its symbols do not remove that hit.'), long],
      accounts: [
        account(a, 'Standard', 'Dispatch', 'HD-52 · Owner verified by callback to the number on file. Confirms three typos and requests immediate access. See 08:10.',
          ['unlock'], 'The owner confirmed the errors and passed verification. Early release restores access without an unsupported reset.',
          { status: 'Locked', failures: 3, last: 'Yesterday', extra: ['unlock'] }),
        account(b, 'Standard', 'Sales', 'SOC-12 · Unknown source at 08:11. User denies attempts.',
          ['investigate'], 'Review the concentrated gateway denials. They never reached the directory and provide no evidence of a valid password or unauthorized session.'),
        account(c, 'Standard', 'Sales', 'SOC-13 · Included in the 08:13 gateway alert. No related success.',
          ['investigate'], 'Correlate the affected identities and sources. Blocked guesses alone do not justify a forced reset or session revocation.'),
        normal(d)
      ],
      events: [
        event('08:10', a, office, 'Password', '3 failures · locked', 'Three incorrect entries within 40 seconds on the assigned device. See HD-52.',
          'Legitimate lockout', 'Three misses within 40 seconds reach the current threshold before the one-minute counter reset. The verified callback and matching device support user error. The new threshold did not apply at 08:10.'),
        event('08:11', b, ip, 'Password', guesses + ' denied', 'Gateway detected distinct guesses against this user alone. No success.',
          'Brute-force guessing', 'Many different guesses concentrate on one identity. There is no multi-user pattern or evidence of leaked pairs.'),
        event('08:13', c + ' + 18 others', '203.0.113.103', 'Password', '19 denied', 'Gateway reports one identical common candidate across 19 identities.',
          'Password spraying', 'One common candidate spans many users. A shared IP alone would not establish this pattern.')
      ],
      controls: [
        ['Correlate denials across multiple usernames', true, 'A per-user threshold may miss a single guess per identity.'],
        ['Require an independent identity check before early release', true, 'A callback to a registered number checks ownership independently of the request.'],
        ['Release any lock when the request comes from a familiar IP', false, 'Shared addresses do not prove who is calling.'],
        ['Replace temporary holds with manual release for all users', false, 'This exceeds the agreed outage window and adds a support dependency.'],
        ['Trigger a password reset for each blocked attempt', false, 'A blocked guess alone provides no proof of disclosure and can cause needless interruptions.']
      ]
    });
  }

  if (index === 2) {
    Object.assign(data, {
      brief: 'A partner disclosed a breach. Security has correlated two alerts with sign-in records. Operations also found a secret in a support ticket.',
      rules: [
        'Staff passwords need at least 12 characters, no class quota and no match in the last eight passwords. Refuse exposed or expected values. Protect every employee with two factors.',
        'Investigate unresolved alerts. For a stolen staff password, replace the secret and contain every open session. Restore access for verified active staff after containment. Reserve indefinite disablement for departures.',
        'Maintain continuous fare imports. Use the managed vault for jobs and unique manager-generated passwords across services. Avoid disrupting accounts with no supporting evidence.'
      ],
      policy: [screen, policy('history', alt ? '4' : '8', '8', 'Four records miss older repeats inside the approved eight. More than eight would exceed the defined reuse window.'), allMfa],
      passwords: [breach, reused, long, proposal(a, 'P@ssw0rd1234', 'predictable', 'This common substitution appears as a complete entry on the expected-value list.')],
      accounts: [
        account(a, 'Standard', 'Sales', 'IR-81 · Verified owner confirms reuse of the exposed partner password and denies the 08:22 session. Session still open.',
          ['investigate', 'reset', 'revoke', 'mfa'], 'The owner denies the 08:22 sign-in and confirms password reuse. Revoke the live session, investigate the export and reset the exposed password. A reset alone may leave sessions valid. Enroll the verified owner in MFA before restoring access.',
          { last: '08:22', mfa: 'Off', extra: ['mfa'] }),
        account(b, 'Standard', 'Sales', 'IR-82 · Gateway blocked the 08:20 attempts before directory validation. This user has a different local password. Review pending.',
          ['investigate'], 'Review the related gateway activity. The blocked pair differs from the local credentials. There is no associated successful session to revoke or evidence of a local secret to replace.'),
        normal(c), service(true)
      ],
      events: [
        event('08:20', b + ' + 11 others', ip, 'Password', '12 denied', 'Gateway intelligence matched distinct username and password pairs from the partner breach.',
          'Credential stuffing', 'Threat intelligence confirms distinct leaked pairs. Many failed usernames without this correlation would not establish stuffing.'),
        event('08:22', a, '198.51.100.82', 'Password only', 'Success', 'New device. Owner denies the session. Unapproved export followed.',
          'Likely account compromise', 'An unrecognized successful sign-in and unauthorized export show likely misuse. A new device alone would be insufficient.')
      ],
      controls: [
        ['Check new passwords against breach data', true, 'An enforcement check stops known exposed choices from being set again.'],
        ['Include active token revocation in incident containment', true, 'A reset may leave existing sessions usable.'],
        ['Wait for normal expiration after confirmed theft', false, 'The stolen value remains usable while waiting.'],
        ['Exempt complex values from breach screening', false, 'A leaked secret is usable regardless of its character mix.'],
        ['Use the approved manager to generate unique credentials per service', true, 'Uniqueness limits the effect of another partner breach.']
      ]
    });
  }

  if (index === 3) {
    Object.assign(data, {
      brief: 'A portal modernization pilot still supports password-only access for some staff. Review the shared password policy and a separate passwordless rollout for administrators.',
      rules: [
        'Apply NIST SP 800-63B-4 to staff passwords. Choose the lowest shared minimum allowed across all remaining sign-in paths. Staff use long phrases and a password manager.',
        'A spike in guesses against one account must slow further attempts against it without slowing everyone at the shared office address.',
        'Admins need phishing-resistant passwordless MFA combining possession and a biometric. Keep group assignments aligned with the roster.'
      ],
      policy: [
        policy('length', '8', '15', 'Password-only access still exists. Fifteen is the lowest shared floor. Eight applies only when a password is always part of MFA. Twenty exceeds the requested minimum.'),
        policy('composition', 'All four classes', 'None', 'Character quotas would reject valid phrases and encourage predictable substitutions. Screen the full value instead.'),
        policy('maxAge', '30', 'None', 'Routine rotation can encourage small, predictable edits. Require a change on evidence of compromise.'),
        screen, policy('manager', alt ? 'Blocked' : 'Allow autofill and paste', 'Allow autofill and paste', 'Manual-only entry obstructs the approved manager and makes unique generated values harder to use.'),
        policy('throttle', 'Off', 'Per account', 'Limit attempts against each identity. A source-only limit misses distributed attempts. Either option with a source limit could slow the entire shared office.')
      ],
      passwords: [long, clean, breach, proposal(b, 'transportation', 'length', 'This single dictionary word has only 14 characters. It misses the shared minimum even without a list match.'),
        proposal(b, 'passwordpassword', 'predictable', 'The repeated dictionary word matches a complete common entry despite its length.')],
      accounts: [admin(a), excess(b), normal(c), service(false)],
      events: [event('08:35', a, office, 'Password only', 'Denied · factor missing', 'Admin pilot requires MFA. Verified owner confirms the attempt. See CH-31.',
        'Policy enforcement', 'The service refused a missing factor on a verified request. No streak of wrong passwords or unauthorized success appears.')],
      controls: [
        ['Support unique passphrases and generated passwords', true, 'Users can avoid reuse without memorizing many artificial class patterns.'],
        ['Force replacement when disclosure is confirmed', true, 'Event-driven replacement removes a known exposed secret.'],
        ['Reject every phrase containing a dictionary word', false, 'Substring checks would exclude valid phrases even without a full-value match.'],
        ['Accept a typed one-time code as an equivalent admin fallback', false, 'A phisher can relay typed codes. The pilot requires phishing resistance.'],
        ['Apply the MFA-only length floor across the portal', false, 'Some staff can still authenticate with just a password.']
      ],
      auth: ['Which enrollment meets the admin pilot requirements?',
        'FIDO2 key with local fingerprint verification',
        ['FIDO2 key with local PIN verification', 'Password + fingerprint on a managed laptop', 'Touch-only FIDO2 key without user verification'],
        'The key proves possession, verifies a fingerprint locally and binds the proof to the site. A key with a PIN also provides MFA but lacks the required biometric. A touch alone signals presence. The laptop option still uses a password.']
    });
  }

  data.accounts = shuffle(data.accounts, rng);
  data.passwords = shuffle(data.passwords, rng);
  for (const item of data.passwords) {
    item.choices = Object.values(decisions).filter(choice => index === 0 || ![decisions.username, decisions.classes].includes(choice));
  }
  if (data.auth) {
    const [label, answer, others, why] = data.auth;
    data.auth = { label, answer, choices: [answer, ...others], why };
  }
  data.remedy = {
    label: 'Security controls', choices: data.controls.map(row => row[0]),
    answer: data.controls.filter(row => row[1]).map(row => row[0]),
    explanations: Object.fromEntries(data.controls.map(([option, , why]) => [option, why]))
  };
  data.sections = {
    'Password Policy': data.policy, 'Password Assessment': data.passwords,
    'User Accounts': data.accounts, 'Authentication Events': data.events,
    'Security Remediation': data.auth ? [data.remedy, data.auth] : [data.remedy]
  };
  Object.values(data.sections).flat().forEach((item, i) => {
    item.id = 'decision-' + i;
    item.choices = shuffle(item.choices, rng);
  });
  return data;
}

// One point per single decision or required action. Penalties stay in the same group.
function grade(data, answers) {
  let earned = 0, total = 0;
  const sections = Object.entries(data.sections).map(([name, items]) => {
    const rows = items.map(item => {
      const required = [].concat(item.answer);
      const selected = [...new Set(answers[item.id] || [])];
      const missed = required.filter(option => !selected.includes(option));
      const extra = selected.filter(option => !required.includes(option));
      const points = Math.max(0, required.length - missed.length - extra.length);
      earned += points;
      total += required.length;
      return { item, selected, missed, extra, points, max: required.length };
    });
    return { name, rows, points: rows.reduce((n, r) => n + r.points, 0), max: rows.reduce((n, r) => n + r.max, 0) };
  });
  return { sections, earned, total, percent: Math.round(100 * earned / total) };
}

if (typeof module !== 'undefined') module.exports = { buildCase, grade, titles };
