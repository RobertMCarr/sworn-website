// Shows Sworn Plus in the visitor's currency.
// The page ships with UK prices; this swaps them for the visitor's country from prices.json,
// which scripts/store-prices writes from App Store Connect. Preview another country with ?country=US.
(function () {
  var UK = { currency: 'GBP', yearly: '29.99', monthly: '3.99' };
  var TZ = 'Europe/London:GB Europe/Belfast:GB Europe/Dublin:IE Europe/Paris:FR Europe/Berlin:DE Europe/Madrid:ES Europe/Rome:IT Europe/Amsterdam:NL Europe/Brussels:BE Europe/Zurich:CH Europe/Vienna:AT Europe/Stockholm:SE Europe/Oslo:NO Europe/Copenhagen:DK Europe/Helsinki:FI Europe/Warsaw:PL Europe/Prague:CZ Europe/Budapest:HU Europe/Lisbon:PT Europe/Athens:GR Europe/Bucharest:RO Europe/Sofia:BG Europe/Istanbul:TR Europe/Kiev:UA Europe/Kyiv:UA Europe/Moscow:RU Asia/Kolkata:IN Asia/Calcutta:IN Asia/Tokyo:JP Asia/Seoul:KR Asia/Shanghai:CN Asia/Hong_Kong:HK Asia/Taipei:TW Asia/Singapore:SG Asia/Kuala_Lumpur:MY Asia/Jakarta:ID Asia/Manila:PH Asia/Bangkok:TH Asia/Ho_Chi_Minh:VN Asia/Saigon:VN Asia/Dubai:AE Asia/Riyadh:SA Asia/Qatar:QA Asia/Jerusalem:IL Asia/Karachi:PK Asia/Dhaka:BD Australia/Sydney:AU Australia/Melbourne:AU Australia/Brisbane:AU Australia/Perth:AU Australia/Adelaide:AU Australia/Hobart:AU Pacific/Auckland:NZ America/New_York:US America/Chicago:US America/Denver:US America/Los_Angeles:US America/Phoenix:US America/Anchorage:US America/Detroit:US Pacific/Honolulu:US America/Toronto:CA America/Vancouver:CA America/Edmonton:CA America/Winnipeg:CA America/Halifax:CA America/St_Johns:CA America/Mexico_City:MX America/Sao_Paulo:BR America/Argentina/Buenos_Aires:AR America/Bogota:CO America/Santiago:CL America/Lima:PE Africa/Johannesburg:ZA Africa/Lagos:NG Africa/Nairobi:KE Africa/Cairo:EG Africa/Casablanca:MA';
  var THE = { GB: 'the UK', US: 'the US', AE: 'the UAE', NL: 'the Netherlands', PH: 'the Philippines', CZ: 'the Czech Republic', DO: 'the Dominican Republic' };

  function country() {
    var pick = /[?&]country=([a-z]{2})\b/i.exec(location.search);
    if (pick) return pick[1].toUpperCase();
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      var hit = TZ.split(' ').find(function (e) { return e.split(':')[0] === tz; });
      if (hit) return hit.split(':')[1];
    } catch (e) {}
    var langs = navigator.languages || [navigator.language];
    for (var i = 0; i < langs.length; i++) {
      var m = /^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2})(?:-|$)/i.exec(langs[i] || '');
      if (m) return m[1].toUpperCase();
    }
    return null;
  }
  window.swornCountry = country; // also used by interest.js

  function texts(prices) {
    var code = country();
    var hit = code && prices[code];
    var p = hit || prices.GB || UK;
    var loc = navigator.language || 'en-GB';
    function fmt(v) {
      var n = Number(v);
      var opts = { style: 'currency', currency: p.currency, currencyDisplay: 'narrowSymbol' };
      if (Number.isInteger(n)) { opts.minimumFractionDigits = 0; opts.maximumFractionDigits = 0; }
      try { return new Intl.NumberFormat(loc, opts).format(n); } catch (e) { return p.currency + ' ' + v; }
    }
    var name = code;
    try { name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code); } catch (e) {}
    var where = hit ? THE[code] || name : 'the UK';
    var y = fmt(p.yearly), m = fmt(p.monthly);
    return {
      priceYear: y,
      priceMonth: m,
      priceFree: fmt(0),
      priceNote: hit ? (code === 'GB' ? 'UK prices' : 'prices for ' + name) : 'UK price · your local price is shown in the app',
      priceLegal: hit
        ? 'Sworn Plus is ' + y + ' a year or ' + m + ' a month in ' + where + ' (prices vary by region).'
        : 'Sworn Plus is ' + y + ' a year or ' + m + ' a month in the UK. Prices vary by region, and your local price is shown in the app before you buy.',
    };
  }

  function apply(prices) {
    var t = texts(prices);
    document.querySelectorAll('[data-price]').forEach(function (el) {
      var v = t[el.getAttribute('data-price')];
      if (v != null) el.textContent = v;
    });
  }

  fetch('prices.json')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { apply((j && j.prices) || { GB: UK }); })
    .catch(function () { apply({ GB: UK }); });
})();
