// The "Join the waiting list" forms (top and bottom of the page), shown while <html> has class="waitlist".
// Email first; the phone question comes afterwards and is optional. Both post to the
// register-interest Edge Function, which emails the support mailbox.
// Without JavaScript each form is replaced by a mailto link.
(function () {
  if (!document.documentElement.classList.contains('waitlist')) return;
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var ENDPOINT =
    (local ? 'http://127.0.0.1:54321' : 'https://hwxpobxstrmpyabnsgjq.supabase.co') +
    '/functions/v1/register-interest';
  var KEY = 'sworn.waitlist';
  var WHERE = { ios: ' on iPhone', android: ' on Google Play', both: ' on iPhone and Android' };

  var forms = [].slice.call(document.querySelectorAll('form[data-waitlist]'));
  if (!forms.length || !window.fetch) return;
  var joined = ''; // the address that signed up

  function say(form, text, failed) {
    var status = form.querySelector('.ai-status');
    status.textContent = text;
    status.classList.toggle('bad', !!failed);
  }

  function sayFallback(form) {
    say(form, 'Couldn’t send that just now. Please ', true);
    var link = document.createElement('a');
    link.href = 'mailto:support%2Bwaitlist-interest@iamsworn.app?subject=SWORN-INTEREST%20any';
    link.textContent = 'email support@iamsworn.app';
    link.style.textDecoration = 'underline';
    var status = form.querySelector('.ai-status');
    status.appendChild(link);
    status.appendChild(document.createTextNode(' instead.'));
  }

  function confirmation(platform) {
    return 'You’re on the list. We’ll email you at ' + joined + ' the day Sworn launches' +
      (WHERE[platform] || '') + ' — nothing else until then.';
  }

  function post(form, address, platform) {
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: address,
        company: form.elements.company.value,
        country: (window.swornCountry && window.swornCountry()) || undefined,
        page: form.getAttribute('data-waitlist'),
        platform: platform,
      }),
    });
  }

  forms.forEach(function (form) {
    var fields = form.querySelector('.ai-fields');
    var email = form.elements.email;
    var submit = form.querySelector('button[type=submit]');
    var phone = form.querySelector('[data-phone]');
    var choices = [].slice.call(phone.querySelectorAll('button'));
    var note = phone.querySelector('[data-phone-note]');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      submit.textContent = 'Sending…';
      say(form, '');
      var address = email.value.trim();

      post(form, address, 'any')
        .then(function (res) {
          if (res.ok) {
            joined = address;
            // Both forms confirm; only the one used asks about the phone.
            forms.forEach(function (f) {
              f.querySelector('.ai-fields').hidden = true;
              say(f, confirmation());
            });
            phone.hidden = false;
            try { localStorage.setItem(KEY, '1'); } catch (err) {}
          } else if (res.status === 400) {
            say(form, 'That doesn’t look like an email address.', true);
            email.focus();
          } else {
            sayFallback(form);
          }
        })
        .catch(function () { sayFallback(form); })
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
        post(form, joined, platform)
          .then(function (res) {
            if (!res.ok) throw new Error(res.status);
            forms.forEach(function (f) { say(f, confirmation(platform)); });
            choices.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
          })
          .catch(function () {
            note.textContent = 'Couldn’t save that, but you’re still on the list.';
          })
          .then(function () { busy(false); });
      });
    });

    try {
      if (localStorage.getItem(KEY)) say(form, 'You’re already on the list.');
    } catch (err) {}
  });

  // The header button goes straight to the top email box, ready to type.
  var header = document.querySelector('[data-wl-header]');
  if (header) {
    header.addEventListener('click', function (e) {
      e.preventDefault();
      var form = forms[0];
      // Just under the sticky header, not centred: a phone keyboard covers the lower half.
      // No smooth scroll, which the keyboard opening can cut short.
      window.scrollBy({ top: form.getBoundingClientRect().top - this.closest('header').offsetHeight - 16, behavior: 'instant' });
      if (!form.querySelector('.ai-fields').hidden) form.elements.email.focus({ preventScroll: true });
    });
  }
})();
