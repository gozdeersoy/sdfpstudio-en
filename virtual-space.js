/* Virtual Studio Space: clicking the artwork opens a full-screen 3D field of falling numbers,
   with wind, leaves and birdsong.
   Labels come from the data attributes on the .vs-enter button, so each language page sets its own. */
(function () {
  var enter = document.querySelector('.vs-enter');
  if (!enter || !window.HTMLDialogElement) return;
  var visual = enter.closest('.vs-visual');

  var CELL = 0.9, TOP = -26, BOTTOM = 26, NEAR = 1, FAR = 42;
  var CRUISE = 2.6, ENTRY_BOOST = 30;
  var SPRITE = 72, LIME = 0, PINK = 1, HEAD = 2;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  var dialog = document.createElement('dialog');
  dialog.className = 'vs-space';
  dialog.setAttribute('aria-label', enter.dataset.title);
  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  var leave = document.createElement('button');
  leave.type = 'button';
  leave.className = 'vs-space-leave';
  leave.textContent = enter.dataset.leave;
  var hint = document.createElement('p');
  hint.className = 'vs-space-hint';
  hint.textContent = enter.dataset.hint;
  dialog.append(canvas, leave, hint);
  document.body.appendChild(dialog);

  // Forest sound, generated in the browser (no audio files): wind, leaves and birds.
  var soundLabel = { sv: 'Ljud', tr: 'Ses' }[document.documentElement.lang] || 'Sound';
  var sound = document.createElement('button');
  sound.type = 'button';
  sound.className = 'vs-space-sound';
  sound.textContent = '♪ ' + soundLabel;
  sound.setAttribute('aria-pressed', 'true');
  dialog.appendChild(sound);
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) sound.hidden = true;
  var audio = null, birdTimer = 0, soundOn = true;

  // A looping noise, filtered, whose loudness and tone drift slowly like gusts.
  function breeze(out, buffer, type, freq, level, rate) {
    var src = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    src.buffer = buffer;
    src.loop = true;
    filter.type = type;
    filter.frequency.value = freq;
    gain.gain.value = level;
    [[gain.gain, level * 0.6, rate], [filter.frequency, freq * 0.35, rate * 0.7]].forEach(function (m) {
      var lfo = audio.createOscillator(), depth = audio.createGain();
      lfo.frequency.value = m[2];
      depth.gain.value = m[1];
      lfo.connect(depth).connect(m[0]);
      lfo.start();
    });
    src.connect(filter).connect(gain).connect(out);
    src.start(0, Math.random() * buffer.duration);
  }

  function chirp(out) {
    var pan = audio.createStereoPanner ? audio.createStereoPanner() : audio.createGain();
    if (pan.pan) pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(out);
    var base = 2200 + Math.random() * 1800;
    var notes = 2 + Math.floor(Math.random() * 5);
    var glide = Math.random() < 0.5 ? 1.35 : 0.75;
    var loud = 0.04 + Math.random() * 0.06;
    var t = audio.currentTime + 0.05;
    for (var i = 0; i < notes; i++) {
      var osc = audio.createOscillator(), env = audio.createGain();
      var length = 0.06 + Math.random() * 0.09;
      var start = base * (0.9 + Math.random() * 0.2);
      osc.frequency.setValueAtTime(start, t);
      osc.frequency.exponentialRampToValueAtTime(start * glide, t + length);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(loud, t + length * 0.3);
      env.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(env).connect(pan);
      osc.start(t);
      osc.stop(t + length);
      t += length + 0.03 + Math.random() * 0.07;
    }
  }

  function startSound() {
    if (!AudioCtx || !soundOn || audio) return;
    audio = new AudioCtx();
    if (audio.state === 'suspended') audio.resume();
    var out = audio.createGain();
    out.gain.setValueAtTime(0.0001, audio.currentTime);
    out.gain.exponentialRampToValueAtTime(0.8, audio.currentTime + 2);
    out.connect(audio.destination);

    var buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    breeze(out, buffer, 'lowpass', 420, 0.16, 0.09);    // wind
    breeze(out, buffer, 'highpass', 4200, 0.018, 0.17); // leaves in the trees

    (function sing(wait) {
      birdTimer = setTimeout(function () {
        if (!document.hidden) chirp(out);
        sing(700 + Math.random() * 2600);
      }, wait);
    })(900);
  }

  function stopSound() {
    clearTimeout(birdTimer);
    if (audio) audio.close();
    audio = null;
  }

  sound.addEventListener('click', function () {
    soundOn = !soundOn;
    sound.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) startSound(); else stopSound();
  });
  document.addEventListener('visibilitychange', function () {
    if (!audio) return;
    if (document.hidden) audio.suspend(); else audio.resume();
  });

  // A slide that surfaces while you gaze into the space, then fades away.
  // Times are in seconds. The fade length is set in virtual-space.css.
  var SLIDE_WAIT = 5, SLIDE_STAY = 24;
  var slide = document.createElement('img');
  slide.className = 'vs-space-slide';
  slide.src = 'morpheus.jpg';
  slide.lang = 'en';
  slide.alt = 'Morpheus: “Neo. The Oracle (?) told you only what you needed to hear. Sooner or later, ' +
    'you’re going to realize it just as I did. There is a difference between knowing the path (struck through) ' +
    'and walking the path.” Beside the words, a martial artist flips in the air above another in a training hall.';
  dialog.appendChild(slide);
  var slideTimers = [];

  function hideSlide() {
    slideTimers.forEach(clearTimeout);
    slideTimers = [];
    slide.classList.remove('vs-show');
  }

  function scheduleSlide() {
    hideSlide();
    slideTimers = [
      setTimeout(function () { slide.classList.add('vs-show'); }, SLIDE_WAIT * 1000),
      setTimeout(function () { slide.classList.remove('vs-show'); }, (SLIDE_WAIT + SLIDE_STAY) * 1000)
    ];
  }

  // Two anonymous glowing fighters. Joints are in body heights, facing right, ground at y = 0:
  // head, neck, hip, back knee, back foot, front knee, front foot, back elbow, back hand, front elbow, front hand.
  var POSES = {
    guard: [.02,-.9, 0,-.79, -.02,-.46, -.15,-.25, -.2,0, .12,-.25, .18,0, -.08,-.64, .08,-.72, .14,-.64, .22,-.79],
    punch: [.1,-.88, .07,-.77, 0,-.45, -.15,-.23, -.26,0, .16,-.24, .19,0, -.06,-.66, .06,-.72, .25,-.76, .44,-.76],
    block: [-.04,-.9, -.04,-.79, -.04,-.45, -.18,-.24, -.24,0, .09,-.24, .13,0, .1,-.7, .12,-.9, .15,-.66, .18,-.86],
    kick:  [-.17,-.84, -.13,-.74, -.02,-.46, -.05,-.23, -.04,0, .2,-.54, .45,-.66, -.25,-.62, -.14,-.6, .01,-.62, .11,-.74],
    duck:  [.08,-.6, .05,-.5, -.07,-.25, -.2,-.2, -.24,0, .13,-.24, .14,0, -.02,-.36, .14,-.45, .18,-.38, .24,-.54],
    tuck:  [.08,-.72, .05,-.62, -.04,-.42, .12,-.5, .03,-.3, .17,-.46, .09,-.27, .1,-.45, .13,-.45, .15,-.5, .15,-.46]
  };
  var BONES = [[1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [1, 7], [7, 8], [1, 9], [9, 10]];
  var BEAT = 0.75;
  var LEFT = ['guard', 'punch', 'guard', 'kick', 'guard', 'duck', 'guard', 'tuck', 'guard', 'block'];
  var RIGHT = ['guard', 'block', 'guard', 'block', 'guard', 'kick', 'guard', 'guard', 'guard', 'punch'];
  var dim = 1;

  function fighter(moves, x, ground, size, facing, color) {
    var at = time / BEAT, i = Math.floor(at) % moves.length, t = at - Math.floor(at);
    var from = POSES[moves[i]], to = POSES[moves[(i + 1) % moves.length]];
    var k = Math.min(1, t / 0.6);
    k = k * k * (3 - 2 * k);
    var p = from.map(function (v, n) { return v + (to[n] - v) * k; });
    ctx.save();
    ctx.translate(x, ground + Math.sin(time * 7) * size * 0.006);
    ctx.scale(size * facing, size);
    // A back flip: one turn while moving out of and back into the guard around the tuck.
    var next = moves[(i + 1) % moves.length];
    if (moves[i] === 'tuck' || next === 'tuck') {
      var half = next === 'tuck' ? t / 2 : 0.5 + t / 2;
      ctx.translate(0, -0.45 - Math.sin(half * Math.PI) * 0.55);
      ctx.rotate(-half * Math.PI * 2);
      ctx.translate(0, 0.45);
    }
    ctx.strokeStyle = color;
    ctx.lineCap = ctx.lineJoin = 'round';
    [[0.09, 0.18], [0.032, 1]].forEach(function (pass) {
      ctx.globalAlpha = pass[1] * dim;
      ctx.lineWidth = pass[0];
      ctx.beginPath();
      BONES.forEach(function (b) {
        ctx.moveTo(p[b[0] * 2], p[b[0] * 2 + 1]);
        ctx.lineTo(p[b[1] * 2], p[b[1] * 2 + 1]);
      });
      ctx.moveTo(p[0] + 0.07, p[1]);
      ctx.arc(p[0], p[1], 0.07, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawFighters() {
    var reading = slide.classList.contains('vs-show');
    dim += ((reading ? 0.45 : 1) - dim) * 0.04;
    var slideWidth = Math.min(width * 0.94, 760, height * 1.28);
    var margin = (width - slideWidth) / 2;
    var sides = margin >= 90;
    var size = sides ? Math.min(height * 0.42, margin * 1.05) : Math.min(width * 0.4, height * 0.2);
    var middle = sides ? margin / 2 : width * 0.25;
    var ground = sides ? height / 2 + size / 2 : height - 80;
    fighter(LEFT, middle, ground, size, 1, '#d8ff72');
    fighter(RIGHT, width - middle, ground, size, -1, '#ff69d3');
  }

  var ctx = canvas.getContext('2d');
  var sprites, streams = [], frame = 0, last = 0, time = 0, slow = 0;
  var width = 0, height = 0, focal = 1, spread = 1;
  var look = { x: 0, y: 0, toX: 0, toY: 0 };

  // Each digit is drawn once with its glow, then reused as an image.
  function makeSprites() {
    var sheet = document.createElement('canvas');
    sheet.width = SPRITE * 10;
    sheet.height = SPRITE * 3;
    var s = sheet.getContext('2d');
    s.font = '700 ' + SPRITE * 0.66 + 'px ui-monospace, Menlo, Consolas, monospace';
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    [['#b9f05a', '#8fe03a'], ['#ff69d3', '#ff4fc8'], ['#fbfff0', '#d8ff72']].forEach(function (c, row) {
      s.fillStyle = c[0];
      s.shadowColor = c[1];
      s.shadowBlur = SPRITE * 0.14;
      for (var d = 0; d < 10; d++) s.fillText(d, (d + 0.5) * SPRITE, (row + 0.53) * SPRITE);
    });
    return sheet;
  }

  function place(stream, z) {
    // Leave a corridor down the middle so the view flies between the columns.
    do { stream.x = (Math.random() * 2 - 1) * spread; } while (Math.abs(stream.x) < 1.6);
    stream.z = z;
    stream.length = 12 + Math.floor(Math.random() * 16);
    stream.speed = 7 + Math.random() * 13;
    stream.head = TOP + Math.random() * (BOTTOM - TOP + stream.length * CELL);
    stream.seed = Math.floor(Math.random() * 9973);
    stream.color = Math.random() < 0.14 ? PINK : LIME;
    return stream;
  }

  function populate() {
    streams = [];
    for (var i = 0, n = innerWidth < 760 ? 230 : 360; i < n; i++) {
      streams.push(place({}, NEAR + Math.random() * (FAR - NEAR)));
    }
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = innerWidth;
    height = innerHeight;
    focal = Math.max(width, height) * 0.62;
    // Wide enough to fill the far edge of the view, plus room to look sideways.
    spread = FAR * (width / 2 / focal) * 1.3;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function move(dt) {
    time += dt;
    var speed = CRUISE + ENTRY_BOOST * Math.exp(-time * 2.2);
    var ease = 1 - Math.exp(-dt * 4);
    look.x += (look.toX - look.x) * ease;
    look.y += (look.toY - look.y) * ease;
    streams.forEach(function (s) {
      s.z -= speed * dt;
      s.head += s.speed * dt;
      if (s.z < NEAR) place(s, FAR);
      if (s.head - s.length * CELL > BOTTOM) s.head = TOP;
    });
  }

  function draw() {
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#030807';
    ctx.fillRect(0, 0, width, height);
    var sin = Math.sin(look.x * 0.55), cos = Math.cos(look.x * 0.55);
    var lift = look.y * focal * 0.45;
    streams.sort(function (a, b) { return b.z - a.z; });

    streams.forEach(function (s) {
      var z = s.z * cos + s.x * sin;
      if (z < NEAR) return;
      var scale = focal / z;
      var size = CELL * scale * 1.35;
      var x = width / 2 + (s.x * cos - s.z * sin) * scale;
      if (x < -size || x > width + size) return;
      var fog = Math.min(1, (FAR - s.z) / (FAR * 0.55)) * Math.min(1, (z - NEAR) / 3);
      var row = Math.floor(s.head / CELL);
      for (var i = 0; i < s.length; i++) {
        // Digits hold their place and light up as the head passes, so the column appears to pour.
        var cell = row - i;
        var y = height / 2 + cell * CELL * scale - lift;
        if (y < -size || y > height + size) continue;
        var tick = Math.floor(time * (i ? 1.5 : 12) + ((cell * 7 + s.seed) % 13) / 13);
        var digit = Math.abs(s.seed + cell * 31 + tick * 17 + cell * cell * 3) % 10;
        ctx.globalAlpha = Math.max(0, fog * (1 - i / s.length));
        ctx.drawImage(sprites, digit * SPRITE, (i ? s.color : HEAD) * SPRITE, SPRITE, SPRITE,
          x - size / 2, y - size / 2, size, size);
      }
    });
    drawFighters();
  }

  function loop(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    // Thin the field out on devices that cannot keep up.
    slow = now - last > 34 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 20 && streams.length > 70) { streams.length -= 20; slow = 0; }
    last = now;
    move(dt);
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (still.matches) { draw(); return; }
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  function open() {
    if (dialog.open) return;
    sprites = sprites || makeSprites();
    time = slow = 0;
    dim = 1;
    look.x = look.y = look.toX = look.toY = 0;
    document.documentElement.classList.add('vs-space-open');
    dialog.showModal();
    startSound();
    scheduleSlide();
    resize();
    populate();
    start();
  }

  visual.addEventListener('click', open);
  leave.addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('close', function () {
    cancelAnimationFrame(frame);
    stopSound();
    hideSlide();
    document.documentElement.classList.remove('vs-space-open');
  });
  dialog.addEventListener('pointermove', function (e) {
    look.toX = (e.clientX / width) * 2 - 1;
    look.toY = (e.clientY / height) * 2 - 1;
    if (still.matches) { look.x = look.toX; look.y = look.toY; draw(); }
  });
  window.addEventListener('resize', function () {
    if (!dialog.open) return;
    resize();
    if (still.matches) draw();
  });
  still.addEventListener('change', function () { if (dialog.open) start(); });

  enter.hidden = false;
  visual.classList.add('vs-ready');
})();
