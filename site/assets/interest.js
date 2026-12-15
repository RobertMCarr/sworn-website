// The "Android: get notified" buttons and form, until Sworn is on Google Play.
// The form posts to the register-interest Edge Function, which emails the support mailbox.
// Without this script the buttons are plain mailto links to the same address.
(function () {
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var ENDPOINT =
    (local ? 'http://127.0.0.1:54321' : 'https://hwxpobxstrmpyabnsgjq.supabase.co') +
    '/functions/v1/register-interest';
  var KEY = 'sworn.androidInterest';

  var form = document.getElementById('android-interest');
  var buttons = [].slice.call(document.querySelectorAll('[data-interest]'));
  if (!form || !buttons.length || !window.fetch) return;
  var fields = form.querySelector('.ai-fields');
  var email = form.elements.email;
  var submit = form.querySelector('button[type=submit]');
  var status = form.querySelector('[role=status]');
  var page = 'hero';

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

  function markListed() {
    buttons.forEach(function (b) { b.querySelector('b').textContent = 'You’re on the list'; });
  }

  function toggle(open) {
    form.hidden = !open;
    buttons.forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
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
      // The hero button opens and closes the form; the one at the foot of the page only opens it.
      var open = where !== 'hero' || form.hidden;
      page = where;
      if (open && fields.hidden) reset();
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

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: email.value,
        company: form.elements.company.value,
        country: (window.swornCountry && window.swornCountry()) || undefined,
        page: page,
      }),
    })
      .then(function (res) {
        if (res.ok) {
          fields.hidden = true;
          say('Thanks. We’ll email you when Sworn is on Google Play.');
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
        submit.textContent = 'Notify me';
      });
  });

  try { if (localStorage.getItem(KEY)) markListed(); } catch (err) {}
})();
