/* Nạp gói theo đúng thứ tự bằng thẻ script thường. Thêm data-preview để có xuồng mẫu, camera và HUD xem thử. */
(function () {
  var me = document.currentScript, base = me.src.replace(/loader\.js.*$/, ''), preview = me.hasAttribute('data-preview');
  window.NTS = window.NTS || {}; NTS.base = base;
  var types = ['rock', 'gate', 'vortex', 'rapid', 'boost', 'current', 'shoal', 'narrow', 'pipe', 'ducks', 'buffalo', 'log', 'rain', 'wind', 'waves', 'softGate', 'hyacinth', 'net', 'raft', 'rest'];
  var files = ['vendor/babylon.js', '../map/levels.js', 'core/kit.js', 'core/props.js', 'core/environment.js'].concat(preview ? ['core/boat-crew.js', 'core/preview.js'] : [], ['shared/mesh-tools.js', 'shared/water-fx.js'], types.map(function (t) { return 'obstacles/' + t + '.js'; }), ['maps/rach-dua-ben-tre/map.js']);
  if (window.BABYLON) files.shift();
  document.write((preview ? '<link rel="stylesheet" href="' + base + 'core/hud.css">' : '') + files.map(function (f) { return '<script src="' + base + f + '"><\/script>'; }).join('')); NTS.types = types;
})();
