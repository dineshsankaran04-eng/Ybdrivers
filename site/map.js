/* YBDrivers live map.
   Upgrades the drawn Chennai map (.m-map) to a real, zoomable OpenStreetMap map styled to match the site.
   Pins sit at their real coordinates and stay in sync with the page's area cards.
   If the map library or the map tiles can't load, the drawn map stays as it is. */
(function () {
  'use strict';
  var el = document.querySelector('.m-map');
  if (!el || !window.YBApp) return;

  var AREAS = {
    'Anna Nagar': [13.0850, 80.2101, 1], 'Nungambakkam': [13.0569, 80.2425, 1], 'T. Nagar': [13.0418, 80.2341, 1],
    'Mylapore': [13.0339, 80.2619, 1], 'Porur': [13.0382, 80.1565, 0], 'Guindy': [13.0067, 80.2206, 0],
    'Besant Nagar': [12.9990, 80.2707, 1], 'Velachery': [12.9815, 80.2180, 1], 'Tiruvanmiyur': [12.9830, 80.2594, 0],
    'OMR': [12.9200, 80.2300, 1], 'Chrompet': [12.9516, 80.1462, 0], 'Tambaram': [12.9249, 80.1000, 0],
    'Padur': [12.8193, 80.2275, 1], 'Padur (HQ)': [12.8193, 80.2275, 1]
  };
  var CHENNAI = [13.0827, 80.2707];
  var ROUTES = [
    ['Pondicherry', 11.9416, 79.8083], ['Vellore', 12.9165, 79.1325], ['Tirupati', 13.6288, 79.4192],
    ['Bengaluru', 12.9716, 77.5946], ['Trichy', 10.7905, 78.7047], ['Velankanni', 10.6806, 79.8510],
    ['Madurai', 9.9252, 78.1198], ['Coimbatore', 11.0168, 76.9558]
  ];

  // area names used by this page (from the drawn pins)
  var names = Array.prototype.map.call(el.querySelectorAll('.m-pin'), function (b) { return b.getAttribute('aria-label'); })
    .filter(function (n) { return AREAS[n]; });
  if (!names.length) return;

  var css = document.createElement('style');
  css.textContent = [
    '.m-map.yb-live>:not(.yb-leaflet):not(.m-legend){visibility:hidden}',
    '.m-map.yb-live>.m-legend{z-index:1000}',
    '.yb-leaflet{position:absolute;inset:0;background:#EEF1EC;font-family:Inter,system-ui,sans-serif}',
    '.yb-leaflet .leaflet-tile-pane{filter:grayscale(1) sepia(.18) hue-rotate(75deg) saturate(.7) brightness(1.03) contrast(.95)}',
    '.yb-pin{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px 0 8px;border-radius:999px;background:#fff;color:#000;border:1px solid #D6D6D6;font:600 12px/1 Inter,system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.18);cursor:pointer}',
    '.yb-pin i{width:10px;height:10px;border-radius:50%;background:#1A9E50;flex:none}',
    '.yb-pin.slow i{background:#F29B00}',
    '.yb-pin.on{background:#000;color:#fff;border-color:#000;z-index:2}',
    '.yb-pin.on i{box-shadow:0 0 0 3px #fff}',
    '.yb-city{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 9px 0 7px;border-radius:999px;background:#fff;color:#333;border:1px solid #D6D6D6;font:600 11px/1 Inter,system-ui,sans-serif;white-space:nowrap}',
    '.yb-city i{width:8px;height:8px;border-radius:50%;background:#0E5C34}',
    '.yb-view{display:flex;gap:4px;padding:4px;background:#fff;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.15)}',
    '.yb-view button{border:0;border-radius:9px;min-height:36px;padding:0 12px;font:600 13px Inter,system-ui,sans-serif;cursor:pointer;background:transparent;color:#000}',
    '.yb-view button[aria-pressed="true"]{background:#000;color:#fff}',
    '.yb-leaflet .leaflet-control-attribution{font-size:10px}',
    '@media (max-width:600px){.yb-pin:not(.on) b{display:none}.yb-pin:not(.on){padding:0;width:30px;justify-content:center}}'
  ].join('\n');
  document.head.appendChild(css);

  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
  document.head.appendChild(link);
  var script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
  script.onload = start;
  document.head.appendChild(script);

  function start() {
    var L = window.L;
    if (!L) return;
    var app = window.YBApp;
    var holder = document.createElement('div');
    holder.className = 'yb-leaflet';
    el.__dcKeep = true;            // the page renderer leaves this box to the map from now on
    el.appendChild(holder);
    el.classList.add('yb-live');

    var touch = L.Browser.mobile;
    var map = L.map(holder, { zoomControl: true, scrollWheelZoom: false, dragging: !touch, tap: false, attributionControl: true });
    var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    map.on('focus click', function () { map.scrollWheelZoom.enable(); if (touch) map.dragging.enable(); });

    var loaded = 0, failed = 0, gone = false;
    function fallback() {
      // map images blocked or offline: put the drawn map back
      if (gone || loaded) return;
      gone = true;
      map.remove(); holder.remove(); el.classList.remove('yb-live'); el.__dcKeep = false; app.rerender();
    }
    tiles.on('tileload', function () { loaded++; });
    tiles.on('tileerror', function () { failed++; if (failed >= 4) fallback(); });
    setTimeout(fallback, 10000);

    var markers = {};
    var cityBounds = [];
    names.forEach(function (n) {
      var a = AREAS[n];
      cityBounds.push([a[0], a[1]]);
      var icon = L.divIcon({ className: '', iconSize: null, html: '<span class="yb-pin' + (a[2] ? '' : ' slow') + '" role="button" aria-label="' + n + '"><i></i><b>' + n + '</b></span>' });
      var m = L.marker([a[0], a[1]], { icon: icon, keyboard: true, title: n, riseOnHover: true }).addTo(map);
      m.on('click', function () { app.inst.setState({ area: n }); });
      markers[n] = m;
    });

    var routeLayer = L.layerGroup();
    ROUTES.forEach(function (r) {
      L.polyline([CHENNAI, [r[1], r[2]]], { color: '#0E5C34', weight: 2, opacity: .7, dashArray: '6 7' }).addTo(routeLayer);
      L.marker([r[1], r[2]], { icon: L.divIcon({ className: '', iconSize: null, html: '<span class="yb-city"><i></i>' + r[0] + '</span>' }), interactive: false }).addTo(routeLayer);
    });
    var tnBounds = [[8.1, 76.2], [13.9, 80.5]];

    var view = 'chennai';
    var Toggle = L.Control.extend({
      options: { position: 'topright' },
      onAdd: function () {
        var box = L.DomUtil.create('div', 'yb-view');
        box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Map view');
        box.innerHTML = '<button type="button" data-v="chennai" aria-pressed="true">Chennai</button><button type="button" data-v="tn" aria-pressed="false">Tamil Nadu</button>';
        L.DomEvent.disableClickPropagation(box);
        box.addEventListener('click', function (e) {
          var v = e.target.getAttribute('data-v'); if (!v || v === view) return;
          view = v;
          box.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v)); });
          if (v === 'tn') { routeLayer.addTo(map); map.flyToBounds(tnBounds, { duration: .8 }); }
          else { map.removeLayer(routeLayer); map.flyToBounds(cityBounds, { padding: [30, 30], duration: .8 }); }
        });
        return box;
      }
    });
    map.addControl(new Toggle());
    map.fitBounds(cityBounds, { padding: [30, 30] });

    var current = null;
    function sync(state) {
      if (gone) return;
      var sel = state && state.area;
      names.forEach(function (n) {
        var node = markers[n].getElement && markers[n].getElement();
        var pin = node && node.querySelector('.yb-pin');
        if (pin) pin.classList.toggle('on', n === sel);
        if (n === sel) markers[n].setZIndexOffset(1000); else markers[n].setZIndexOffset(0);
      });
      if (sel && sel !== current && current !== null && markers[sel] && view === 'chennai') {
        var ll = markers[sel].getLatLng();
        if (!map.getBounds().pad(-0.1).contains(ll)) map.panTo(ll);
      }
      current = sel || null;
    }
    app.listeners.push(sync);
    sync(app.inst.state);
    setTimeout(function () { map.invalidateSize(); }, 200);
  }
})();
