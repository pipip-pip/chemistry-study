/* Short videos: 1–3 short YouTube videos per lesson (most under 4 minutes).
 * Picked from well-known teaching channels (TED-Ed, RicochetScience, ScienceWorld…) and checked
 * in December 2026: each one exists, can be played inside other websites, and fits the lesson.
 * VIDEOS_HTML(lessonId) returns the cards. Tapping a picture plays the video right there,
 * from youtube-nocookie.com (YouTube's privacy-friendlier player).
 * If a video ever disappears from YouTube, just delete its line below.
 * Each video is used in one lesson only, so every lesson brings something new.
 */
(() => {
  // [YouTube id, title, channel, length, why it's worth watching (our own words)]
  const VIDEOS = {
    atoms: [
      ['yQP4UJhNn0I', 'Just how small is an atom?', 'TED-Ed', '5:28', 'If an atom were a football stadium, its nucleus would be a blueberry.'],
      ['cTlNobbtQJU', 'Atoms, elements, molecules and compounds', 'Chemistry in a Nutshell', '3:18', 'The four words, told apart with pictures.'],
    ],
    compounds: [
      ['NgD9yHSJ29I', 'How atoms bond', 'TED-Ed', '3:34', 'Atoms giving away electrons or sharing them.'],
      ['OTgpN62ou24', 'Chemical bonding: ionic vs covalent', 'RicochetScience', '2:15', 'Taking electrons (like in salt) or sharing them (like in water).'],
      ['hSnR0Y54vqQ', 'H₂O vs 2H₂O', 'Wayne Breslyn', '1:11', 'How to read a formula: the small numbers and the big ones.'],
    ],
    solutions: [
      ['QNyQGTHa2hM', 'Solutes + solvents = solutions', 'Stile Education', '1:53', 'What dissolves, what does the dissolving.'],
      ['DF0wYIjSDLc', 'Solutions chemistry explained fast', 'The Science Classroom', '1:26', 'Dissolving, seen at the size of particles.'],
    ],
    polarity: [
      ['YBEP_wgQo0w', 'Why is water polar?', 'Arvin Ash', '0:37', 'The whole idea in under a minute.'],
      ['m-v5G8C70pc', 'Polar bonds and hydrogen bonds', 'RicochetScience', '2:37', 'Why water molecules stick to each other.'],
      ['KJpBQZH-dto', 'Why oil and water don\'t mix', 'Hungry SciANNtist', '2:10', 'A kitchen experiment, then the reason.'],
    ],
    emulsions: [
      ['pKWtoPt_Y_E', 'How does soap work? (3D animation)', 'ScienceWorld', '2:46', 'Watch the oily tails grab the grease.'],
      ['wTuRmwSkuzQ', 'How does soap work?', 'NileBlue', '3:57', 'Heads, tails and the little balls they make (micelles).'],
      ['mBvKar6t1LY', 'What is an emulsion?', 'Silverson Machines', '4:33', 'How creams keep oil and water mixed.'],
    ],
    ph: [
      ['t5eUOXm-wiE', 'Acids, bases and pH', 'RicochetScience', '2:02', 'The 0 to 14 scale, with everyday examples.'],
    ],
    reactions: [
      ['8m6RtOpqvtU', 'What triggers a chemical reaction?', 'TED-Ed', '3:45', 'Why some reactions happen by themselves.'],
      ['aiqsEmkHWfY', 'How does hair dye work?', 'BrainStuff', '3:13', 'Bleach and dye: reactions happening inside your hair.'],
    ],
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.VIDEOS_HTML = (lessonId) => {
    const list = VIDEOS[lessonId];
    if (!list?.length) return '';
    // Inside a .box, like the sections around it, so the edges line up
    return `<div class="box videos">${list.map(([id, title, channel, length, why]) => `
      <figure class="video">
        <button type="button" class="video-play" data-id="${id}" aria-label="Play: ${esc(title)}">
          <img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy">
          <span class="video-len">${length}</span>
          <span class="video-icon" aria-hidden="true"></span>
        </button>
        <figcaption>
          <b>${esc(title)}</b>
          <span class="small">${esc(why)}</span>
          <span class="small muted">${esc(channel)} · <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">YouTube ↗</a></span>
        </figcaption>
      </figure>`).join('')}</div>`;
  };

  // Tap a picture: swap it for the player (one listener for the whole page)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.video-play');
    if (!b) return;
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1&playsinline=1&rel=0`;
    frame.title = b.getAttribute('aria-label');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.className = 'video-frame';
    b.replaceWith(frame);
  });
})();
