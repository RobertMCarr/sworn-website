// The single "Join the waiting list" button and form, shown while <html> has class="waitlist".
// Email first; the phone question comes afterwards and is optional. Both post to the
// register-interest Edge Function, which emails the support mailbox.
// Without this script the buttons are plain mailto links.
(function () {
  if (!document.documentElement.classList.contains('waitlist')) return;
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var ENDPOINT =
    (local ? 'http://127.0.0.1:54321' : 'https://hwxpobxstrmpyabnsgjq.supabase.co') +
    '/functions/v1/register-interest';
  var KEY = 'sworn.waitlist';
  var WHERE = { ios: ' on iPhone', android: ' on Google Play', both: ' on iPhone and Android' };

  var form = document.getElementById('waitlist');
  var buttons = [].slice.call(document.querySelectorAll('[data-waitlist]'));
  if (!form || !buttons.length || !window.fetch) return;
  var fields = form.querySelector('.ai-fields');
  var email = form.elements.email;
  var submit = form.querySelector('button[type=submit]');
  var status = form.querySelector('[role=status]');
  var phone = form.querySelector('[data-phone]');
  var choices = [].slice.call(phone.querySelectorAll('button'));
  var note = phone.querySelector('[data-phone-note]');
  var page = 'hero';
  var joined = ''; // the address that signed up

  function say(text, failed) {
    status.textContent = text;
    status.classList.toggle('bad', !!failed);
  }

  function sayFallback() {
    say('Couldn’t send that just now. Please ', true);
    var link = document.createElement('a');
    link.href = buttons[0].getAttribute('data-mailto');
    link.textContent = 'email support@iamsworn.app';
    link.style.textDecoration = 'underline';
    status.appendChild(link);
    status.appendChild(document.createTextNode(' instead.'));
  }

  function confirmation(platform) {
    return 'You’re on the list. We’ll email you at ' + joined + ' the day Sworn launches' +
      (WHERE[platform] || '') + ' — nothing else until then.';
  }

  function post(address, platform) {
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: address,
        company: form.elements.company.value,
        country: (window.swornCountry && window.swornCountry()) || undefined,
        page: page,
        platform: platform,
      }),
    });
  }

  function markListed() {
    buttons.forEach(function (b) { b.textContent = 'You’re on the list'; });
  }

  // The hero button makes way for the form, so there are never two identical buttons.
  function open() {
    var hero = buttons[0];
    hero.hidden = true;
    hero.style.display = 'none';
    form.hidden = false;
  }

  buttons.forEach(function (b) {
    b.setAttribute('data-mailto', b.getAttribute('href'));
    b.removeAttribute('href');
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.setAttribute('aria-controls', form.id);

    function press(e) {
      e.preventDefault();
      page = b.getAttribute('data-waitlist');
      open();
      if (page !== 'hero') {
        var still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
        form.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      }
      if (!fields.hidden) email.focus({ preventScroll: true });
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
    var address = email.value.trim();

    post(address, 'any')
      .then(function (res) {
        if (res.ok) {
          joined = address;
          fields.hidden = true;
          say(confirmation());
          phone.hidden = false;
          try { localStorage.setItem(KEY, '1'); } catch (err) {}
          markListed();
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
        submit.textContent = 'Join the waiting list';
      });
  });

  function busy(on) {
    choices.forEach(function (c) { c.disabled = on; });
  }

  choices.forEach(function (c) {
    c.addEventListener('click', function () {
      var platform = c.value;
      busy(true);
      note.textContent = '';
      post(joined, platform)
        .then(function (res) {
          if (!res.ok) throw new Error(res.status);
          say(confirmation(platform));
          choices.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
        })
        .catch(function () {
          note.textContent = 'Couldn’t save that, but you’re still on the list.';
        })
        .then(function () { busy(false); });
    });
  });

  try { if (localStorage.getItem(KEY)) markListed(); } catch (err) {}
})();
