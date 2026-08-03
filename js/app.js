/**
 * ============================================================
 *  SKYCAST — weather app logic
 * ------------------------------------------------------------
 *  Uses the free Open-Meteo API (no key required):
 *   - Geocoding:  https://geocoding-api.open-meteo.com/v1/search
 *   - Forecast:   https://api.open-meteo.com/v1/forecast
 *  Features: city search, geolocation, live conditions and a
 *  5-day forecast.
 * ============================================================
 */
(function () {
  'use strict';

  var WMO = {
    0: ['Clear sky', 'fa-sun'],
    1: ['Mainly clear', 'fa-sun'],
    2: ['Partly cloudy', 'fa-cloud-sun'],
    3: ['Overcast', 'fa-cloud'],
    45: ['Fog', 'fa-smog'],
    48: ['Rime fog', 'fa-smog'],
    51: ['Light drizzle', 'fa-cloud-rain'],
    53: ['Drizzle', 'fa-cloud-rain'],
    55: ['Heavy drizzle', 'fa-cloud-rain'],
    61: ['Light rain', 'fa-cloud-showers-heavy'],
    63: ['Rain', 'fa-cloud-showers-heavy'],
    65: ['Heavy rain', 'fa-cloud-showers-heavy'],
    71: ['Light snow', 'fa-snowflake'],
    73: ['Snow', 'fa-snowflake'],
    75: ['Heavy snow', 'fa-snowflake'],
    80: ['Light showers', 'fa-cloud-rain'],
    81: ['Showers', 'fa-cloud-rain'],
    82: ['Heavy showers', 'fa-cloud-rain'],
    95: ['Thunderstorm', 'fa-cloud-bolt'],
    96: ['Thunderstorm', 'fa-cloud-bolt'],
    99: ['Thunderstorm', 'fa-cloud-bolt']
  };

  var $ = function (id) { return document.getElementById(id); };

  function weatherMeta(code) {
    var w = WMO[code] || ['Unknown', 'fa-cloud'];
    // Map emoji-ish icon to an unsplash-free FA icon via an img built in JS.
    return { text: w[0], icon: w[1] };
  }

  async function fetchJSON(url) {
    var res = await fetch(url);
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  }

  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function renderCurrent(data, cityName) {
    var now = data.current_weather;
    var daily = data.daily;
    var meta = weatherMeta(now.weathercode);

    $('nowIcon').src = 'https://img.icons8.com/color/96/' + meta.icon.replace('fa-', '') + '--v1.png';
    $('nowIcon').onerror = function () { this.src = 'https://img.icons8.com/color/96/cloud.png'; };
    $('nowTemp').textContent = Math.round(now.temperature) + '\u00b0C';
    $('nowCond').textContent = meta.text;
    $('nowCity').textContent = cityName;
    var d = new Date(now.time);
    $('nowDate').textContent = DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate();
    $('statHum').textContent = (daily.relativehumidity_2m_max ? daily.relativehumidity_2m_max[0] : '--') + '%';
    $('statWind').textContent = Math.round(now.windspeed) + ' km/h';
    $('statMax').textContent = Math.round(daily.temperature_2m_max[0]) + '\u00b0';
    $('statMin').textContent = Math.round(daily.temperature_2m_min[0]) + '\u00b0';

    $('nowCard').hidden = false;
    $('forecastSection').hidden = false;

    var grid = $('fcGrid');
    grid.innerHTML = '';
    for (var i = 1; i < 6; i++) {
      var day = new Date(daily.time[i] + 'T00:00');
      var m = weatherMeta(daily.weathercode[i]);
      grid.insertAdjacentHTML('beforeend',
        '<div class="fc-day">' +
          '<div class="d">' + DAYS[day.getDay()] + '</div>' +
          '<div class="dt">' + MONTHS[day.getMonth()] + ' ' + day.getDate() + '</div>' +
          '<img alt="' + m.text + '" src="https://img.icons8.com/color/96/' + m.icon.replace('fa-', '') + '--v1.png">' +
          '<div class="t"><b>' + Math.round(daily.temperature_2m_max[i]) + '\u00b0</b> / ' + Math.round(daily.temperature_2m_min[i]) + '\u00b0</div>' +
        '</div>');
    }
  }

  async function loadCity(lat, lon, name) {
    setStatus('Loading weather for ' + name + '...');
    try {
      var data = await fetchJSON(
        'https://api.open-meteo.com/v1/forecast?latitude=' + lat +
        '&longitude=' + lon +
        '&current_weather=true' +
        '&daily=temperature_2m_max,temperature_2m_min,weathercode,relativehumidity_2m_max' +
        '&timezone=auto'
      );
      renderCurrent(data, name);
      hideStatus();
    } catch (e) {
      setStatus('Could not load weather. Check your connection and try again.', true);
    }
  }

  async function searchCity(name) {
    setStatus('Finding "' + name + '"...');
    try {
      var data = await fetchJSON('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(name) + '&count=1&language=en');
      var hit = data.results && data.results[0];
      if (!hit) { setStatus('City not found. Try another spelling.', true); return; }
      loadCity(hit.latitude, hit.longitude, hit.name + (hit.country ? ', ' + hit.country : ''));
    } catch (e) {
      setStatus('Could not reach the geocoding service.', true);
    }
  }

  function setStatus(msg, isError) {
    var s = $('status');
    s.className = 'status' + (isError ? ' err' : '');
    s.innerHTML = isError ? '<i class="fa-solid fa-triangle-exclamation"></i> ' + msg : '<div class="spinner"></div> ' + msg;
    s.hidden = false;
  }
  function hideStatus() {
    var s = $('status');
    s.hidden = true;
  }

  function init() {
    $('searchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('searchInput').value.trim();
      if (v) searchCity(v);
    });

    $('locBtn').addEventListener('click', function () {
      if (!navigator.geolocation) { setStatus('Geolocation is not supported in this browser.', true); return; }
      setStatus('Getting your location...');
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          loadCity(pos.coords.latitude, pos.coords.longitude, 'My location');
        },
        function () { setStatus('Location blocked. Search a city instead.', true); },
        { timeout: 10000 }
      );
    });

    // Popular quick cities.
    [['Lahore', 31.5497, 74.3436], ['Tokyo', 35.6762, 139.6503], ['London', 51.5074, -0.1278], ['New York', 40.7128, -74.006], ['Dubai', 25.2048, 55.2708]].forEach(function (c) {
      var b = document.createElement('button');
      b.textContent = c[0];
      b.type = 'button';
      b.addEventListener('click', function () { loadCity(c[1], c[2], c[0]); });
      $('suggest').appendChild(b);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
