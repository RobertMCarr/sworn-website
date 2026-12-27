// The "get notified" buttons and form, until Sworn is in the app stores.
// The form posts to the register-interest Edge Function, which emails the support mailbox.
// Without this script the buttons are plain mailto links to the same address.
(function () {
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var ENDPOINT =
    (local ? 'http://127.0.0.1:54321' : 'https://hwxpobxstrmpyabnsgjq.supabase.co') +
    '/functions/v1/register-interest';
  var PLATFORMS = {
    ios: { key: 'sworn.iosInterest', listed: 'iPhone: on the list', store: 'on the App Store' },
    android: { key: 'sworn.androidInterest', listed: 'Android: on the list', store: 'on Google Play' },
  };

  var form = document.getElementById('interest');
  var buttons = [].slice.call(document.querySelectorAll('[data-interest]'));
  // Waiting-list mode hides these buttons; waitlist.js handles its own.
  if (document.documentElement.classList.contains('waitlist')) return;
  if (!form || !buttons.length || !window.fetch) return;
  var fields = form.querySelector('.ai-fields');
  var email = form.elements.email;
  var submit = form.querySelector('button[type=submit]');
  var status = form.querySelector('[role=status]');
  var store = form.querySelector('[data-store]');
  var page = 'hero';
  var platform = 'android';

  function say(text, failed) {
    status.textContent = text;
    status.classList.toggle('bad', !!failed);
  }

  function sayFallback() {
    say('Couldn’t send that just now. Please ', true);
    var link = document.createElement('a');
    link.href = buttonsFor(platform)[0].getAttribute('data-mailto');
    link.textContent = 'email support@iamsworn.app';
    link.style.textDecoration = 'underline';
    status.appendChild(link);
    status.appendChild(document.createTextNode(' instead.'));
  }

  function buttonsFor(name) {
    return buttons.filter(function (b) { return b.getAttribute('data-platform') === name; });
  }

  function markListed(name) {
    buttonsFor(name).forEach(function (b) { b.querySelector('b').textContent = PLATFORMS[name].listed; });
  }

  function toggle(open) {
    form.hidden = !open;
    buttons.forEach(function (b) {
      b.setAttribute('aria-expanded', String(open && b.getAttribute('data-platform') === platform));
    });
  }

  function reset() {
    fields.hidden = false;
    form.reset();
    say('');
  }

  buttons.forEach(function (b) {
    b.setAttribute('data-mailto', b.getAttribute('href'));
    b.removeAttribute('href');
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.setAttribute('aria-controls', form.id);
    b.setAttribute('aria-expanded', 'false');

    function press(e) {
      e.preventDefault();
      var where = b.getAttribute('data-interest');
      var picked = b.getAttribute('data-platform');
      var switched = picked !== platform;
      // A hero button opens and closes the form; one at the foot of the page only opens it.
      var open = where !== 'hero' || form.hidden || switched;
      page = where;
      platform = picked;
      store.textContent = PLATFORMS[platform].store;
      if (open && (switched || fields.hidden)) reset();
      toggle(open);
      if (!open) return;
      if (where !== 'hero') {
        var still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
        form.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      }
      email.focus({ preventScroll: true });
    }
    b.addEventListener('click', press);
    b.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') press(e);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    say('');
    var sending = platform;

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: email.value,
        company: form.elements.company.value,
        country: (window.swornCountry && window.swornCountry()) || undefined,
        page: page,
        platform: sending,
      }),
    })
      .then(function (res) {
        if (res.ok) {
          fields.hidden = true;
          say('Thanks. We’ll email you when Sworn is ' + PLATFORMS[sending].store + '.');
          try { localStorage.setItem(PLATFORMS[sending].key, '1'); } catch (err) {}
          markListed(sending);
        } else if (res.status === 400) {
          say('That doesn’t look like an email address.', true);
          email.focus();
        } else {
          sayFallback();
        }
      })
      .catch(sayFallback)
      .then(function () {
        submit.disabled = false;
        submit.textContent = 'Notify me';
      });
  });

  Object.keys(PLATFORMS).forEach(function (name) {
    try { if (localStorage.getItem(PLATFORMS[name].key)) markListed(name); } catch (err) {}
  });
})();
