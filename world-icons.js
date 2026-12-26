function worldIconPath(id) {
  return "assets/icons/" + id + ".svg" + (id === "objets" ? "?v=114" : "");
}

// Each entrance is composed from the same emblem shown on the home card
// and two supporting illustrations specific to that profession.
const portalMotifs = {
  videos: [
    '<defs><radialGradient id="cinema-glass"><stop stop-color="#67463f"/><stop offset=".57" stop-color="#2b2432"/><stop offset="1" stop-color="#161720"/></radialGradient><linearGradient id="cinema-lens-rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe9c7"/><stop offset=".43" stop-color="#96634f"/><stop offset=".72" stop-color="#dcb28e"/><stop offset="1" stop-color="#664543"/></linearGradient></defs><circle cx="64" cy="64" r="57" fill="url(#cinema-glass)" stroke="url(#cinema-lens-rim)" stroke-width="1.6"/><circle cx="64" cy="64" r="52" stroke="currentColor" stroke-opacity=".34" stroke-width=".7"/><circle cx="64" cy="64" r="47" stroke="#b47c61" stroke-opacity=".42" stroke-width="8"/><circle cx="64" cy="64" r="42.5" stroke="#ecc29e" stroke-opacity=".45" stroke-width=".6"/><g fill="none" stroke="#c59377" opacity=".22" stroke-width=".8"><path d="M64 20 104 44 80 92 28 90 20 40 64 20Z"/><path d="M64 20 80 64 104 44M104 44 60 57 80 92M80 92 56 68 28 90M28 90 48 57 20 40M20 40 64 49 64 20"/></g>',
    '<g fill="none" stroke-linecap="round"><circle cx="64" cy="64" r="60.1" stroke="currentColor" stroke-opacity=".27" stroke-width=".65" stroke-dasharray=".7 3.1"/><path d="M11 37A59 59 0 0 1 49 7M117 91A59 59 0 0 1 79 121" stroke="#ffe2bb" stroke-opacity=".86" stroke-width="1.9"/><path d="M80 7A59 59 0 0 1 117 37M48 121A59 59 0 0 1 11 91" stroke="currentColor" stroke-opacity=".43" stroke-width=".9"/><path d="M64 1v5M64 122v5M1 64h5m116 0h5" stroke="#f4d0ab" stroke-opacity=".72" stroke-width="1.2"/></g>'
  ],
  graphisme: [
    '<rect x="9" y="12" width="110" height="104" rx="5" fill="#f4eafa" stroke="#b59ad4" stroke-width="1.5"/><path d="M21 45V24h21m65 21V24H86M21 82v21h21m65-21v21H86" fill="none" stroke="#8964b3" stroke-width="1.6"/><path d="M34 97C30 60 83 73 94 31" stroke="#9467bc" stroke-width="2.3" fill="none"/><circle cx="34" cy="97" r="4" fill="#e8daf7" stroke="#8964b3" stroke-width="1.8"/><rect x="90" y="27" width="8" height="8" fill="#e8daf7" stroke="#8964b3" stroke-width="1.8"/><circle cx="57" cy="52" r="18" fill="#bba2df" opacity=".45"/>',
    '<rect x="9" y="12" width="110" height="104" rx="5" fill="#efe7f6" stroke="#b59ad4" stroke-width="1.5"/><path d="M23 26h81v63H23z" fill="#d4bbea"/><circle cx="65" cy="57" r="28" fill="#a785c7"/><path d="M23 89 63 26h41v63Z" fill="#78599c" opacity=".56"/><rect x="23" y="97" width="25" height="7" rx="2" fill="#8059ac"/><rect x="50" y="97" width="25" height="7" rx="2" fill="#a987ce"/><rect x="77" y="97" width="27" height="7" rx="2" fill="#d4b9e8"/>'
  ],
  audio: [
    '<circle cx="64" cy="64" r="60" fill="#1a1c22" stroke="#c0c990" stroke-width="1.2"/><g fill="none" stroke="#9fa778" opacity=".36"><circle cx="64" cy="64" r="55"/><circle cx="64" cy="64" r="50"/><circle cx="64" cy="64" r="45"/><circle cx="64" cy="64" r="40"/><circle cx="64" cy="64" r="35"/><circle cx="64" cy="64" r="30"/></g><circle cx="64" cy="64" r="21" fill="#bca077"/><circle cx="64" cy="64" r="4" fill="#1b1b21"/><path d="M17 32 110 93" stroke="#f2e4bf" stroke-width="1.4" opacity=".33"/>',
    '<g fill="currentColor"><rect x="3" y="49" width="6" height="30" rx="3"/><rect x="14" y="34" width="6" height="60" rx="3"/><rect x="25" y="18" width="6" height="92" rx="3"/><rect x="36" y="40" width="6" height="48" rx="3"/><rect x="47" y="9" width="6" height="110" rx="3"/><rect x="58" y="26" width="6" height="76" rx="3"/><rect x="69" y="2" width="6" height="124" rx="3"/><rect x="80" y="35" width="6" height="58" rx="3"/><rect x="91" y="16" width="6" height="96" rx="3"/><rect x="102" y="41" width="6" height="46" rx="3"/><rect x="113" y="48" width="6" height="32" rx="3"/></g>'
  ],
  edition: [
    '<defs><radialGradient id="folio-binding"><stop stop-color="#53634d"/><stop offset=".58" stop-color="#394b3d"/><stop offset="1" stop-color="#20352d"/></radialGradient><linearGradient id="folio-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3e7ba"/><stop offset=".43" stop-color="#a99258"/><stop offset=".74" stop-color="#e2c990"/><stop offset="1" stop-color="#8b784b"/></linearGradient></defs><circle cx="64" cy="64" r="57" fill="url(#folio-binding)" stroke="url(#folio-gold)" stroke-width="1.45"/><circle cx="64" cy="64" r="52.5" stroke="#ead7a0" stroke-opacity=".26" stroke-width=".65"/><circle cx="64" cy="64" r="47" stroke="#ac9a68" stroke-opacity=".3" stroke-width=".8"/><g fill="none" stroke="#d9c895" stroke-width=".85" stroke-linecap="round" opacity=".56"><path d="M24 43Q22 26 42 22Q27 26 32 38M31 32q5-8 12-8M104 43q2-17-18-21q15 4 10 16m1-6q-5-8-12-8M24 85q-2 17 18 21q-15-4-10-16m-1 6q5 8 12 8m61-19q2 17-18 21q15-4 10-16m1 6q-5 8-12 8"/></g>',
    '<g fill="none" stroke-linecap="round"><circle cx="64" cy="64" r="60" stroke="#d9c790" stroke-opacity=".42" stroke-width=".82"/><path d="M36 11A60 60 0 0 1 92 11M36 117A60 60 0 0 0 92 117" stroke="#f7e6b6" stroke-width="1.45" stroke-opacity=".8"/><path d="M13 32A60 60 0 0 0 13 96M115 32A60 60 0 0 1 115 96" stroke="#bdAD7b" stroke-width=".9" stroke-opacity=".65"/><path d="m64 1 2.6 3.2L64 7.4l-2.6-3.2ZM64 120.6l2.6 3.2L64 127l-2.6-3.2ZM1 64l3.2-2.6L7.4 64l-3.2 2.6ZM120.6 64l3.2-2.6L127 64l-3.2 2.6Z" fill="#e0cd9a" stroke="none" opacity=".86"/></g>'
  ],
  imprimes: [
    '<rect x="12" y="5" width="104" height="118" rx="3" fill="#fff0dc" stroke="#d8b49c" stroke-width="1.5"/><path d="M22 16v10m-5-5h10m79-5v10m-5-5h10M22 102v10m-5-5h10m79-5v10m-5-5h10" stroke="#8e5b50" stroke-width="1.4"/><path d="M31 32h66v62H31z" fill="#cd765a"/><circle cx="64" cy="63" r="27" fill="#e5a16c"/><path d="M31 94 97 32v62Z" fill="#a84a36" opacity=".76"/>',
    '<rect x="12" y="5" width="104" height="118" rx="3" fill="#f7e1ca" stroke="#d8b49c" stroke-width="1.5"/><path d="M24 20h80M24 27h66M24 98h80M24 105h73" stroke="#987561" stroke-width="1.8" stroke-linecap="round"/><rect x="24" y="40" width="20" height="45" fill="#66b5bd"/><rect x="44" y="40" width="20" height="45" fill="#bd5e8a"/><rect x="64" y="40" width="20" height="45" fill="#f0ce68"/><rect x="84" y="40" width="20" height="45" fill="#423737"/>'
  ],
  objets: [
    `<defs>
      <linearGradient id="tag-stock" x2=".8" y2="1"><stop stop-color="#fff9de"/><stop offset="1" stop-color="#e7c794"/></linearGradient>
    </defs>
    <g stroke-linejoin="round" stroke-linecap="round">
      <path d="M33 38 51 19Q53 17 56 17H74Q77 17 79 19L96 38V106Q96 111 91 111H38Q33 111 33 106Z" fill="url(#tag-stock)" stroke="#c9a579" stroke-width="1.5"/>
      <path d="M37 40 53 23H76L92 40V106H37Z" stroke="#b48954" stroke-opacity=".65" stroke-width=".9" stroke-dasharray="2 2"/>
      <circle cx="64" cy="29" r="6" fill="#364544" stroke="#d29c57" stroke-width="2.5"/>
      <path d="M64 29C43 1 73 -2 93 17Q109 35 108 48" stroke="#e0bc8b" stroke-width="2.5"/>
      <path d="M64 29C43 1 73 -2 93 17" stroke="#fff1c5" stroke-width=".85"/>
      <path d="M46 56 60 48 74 56 60 64ZM46 59 59 66V80L46 73ZM62 66 75 59V73L62 80Z" fill="#378377"/>
      <path d="M46 89V99M50 89V99M55 89V99M57 89V99M65 89V99M72 89V99M77 89V99" stroke="#75593d" stroke-width="1.25"/>
      <path d="M52 89V99M61 89V99M69 89V99M81 89V99" stroke="#75593d" stroke-width="2.3"/>
    </g>`,
    `<defs>
      <linearGradient id="tee-cloth" x1=".86" y1=".12" x2=".23" y2=".96">
        <stop stop-color="#d9f4dd"/><stop offset=".52" stop-color="#90d1b7"/><stop offset="1" stop-color="#4b9489"/>
      </linearGradient>
    </defs>
    <g stroke-linejoin="round">
      <path d="M47 18Q64 26 81 18L85 40H43Z" fill="#285753" stroke="#7fb4a4" stroke-width="2"/>
      <path d="M47 18Q64 41 81 18L102 26 120 54 99 66 93 57V109Q64 112 35 109V57L29 66 8 54 26 26Z" fill="url(#tee-cloth)" stroke="#c8edcf" stroke-width="1.6"/>
      <path d="M44 19Q64 50 84 19M11 51 31 62M97 62 117 51M36 105Q64 108 92 105" stroke="#397c73" stroke-width="4"/>
      <path d="M47 18Q64 43 81 18M102 27Q91 40 93 57M26 27Q37 40 35 57" stroke="#5a9b88" stroke-width="1.5"/>
      <path d="M73 52H87V64L80 68 73 64Z" fill="#70baa3" stroke="#509480"/>
      <path d="M74 55H86M38 104H90" stroke="#f6ecc8" stroke-dasharray="2 2" stroke-width="1"/>
    </g>`
  ],
  social: [
    '<rect x="25" y="5" width="78" height="118" rx="15" fill="#223051" stroke="#9ac8ff" stroke-width="2"/><rect x="31" y="12" width="66" height="104" rx="10" fill="#27396b"/><circle cx="64" cy="62" r="20" fill="none" stroke="#bce4ff" stroke-width="3"/><path d="m59 51 17 11-17 11Z" fill="#bce4ff"/><path d="M52 18h24M50 108h28" stroke="#aac5f0" stroke-width="2.5" stroke-linecap="round"/>',
    '<rect x="25" y="5" width="78" height="118" rx="15" fill="#39294e" stroke="#ddaef7" stroke-width="2"/><rect x="31" y="12" width="66" height="104" rx="10" fill="#57396f"/><path d="M39 24h50m-50 5h23" stroke="#e8b6ed" stroke-width="2.5" opacity=".85" stroke-linecap="round"/><path d="M64 55c-9-13-25 1-13 13l13 12 13-12c12-12-4-26-13-13Z" fill="#efb0d0"/><path d="M50 108h28" stroke="#ebbfeb" stroke-width="2.5" stroke-linecap="round"/>'
  ]
};

function setPortalArt(category) {
  if (portal.dataset.artWorld === category.id) return;
  portal.dataset.artWorld = category.id;
  const panels = portal.querySelectorAll(".portal-panel");
  const [behind, ahead] = portalMotifs[category.id];
  const illustration = body => '<svg viewBox="0 0 128 128" aria-hidden="true" fill="none">' + body + '</svg>';
  panels[0].innerHTML = illustration(behind);
  panels[1].innerHTML = '<img class="portal-emblem" src="' + worldIconPath(category.id) + '" alt="">';
  panels[2].innerHTML = illustration(ahead);
}

function platformMark(name) {
  const marks = {
    Instagram: '<g fill="none" stroke="#fff" stroke-width="1.8"><rect x="4.3" y="4.3" width="15.4" height="15.4" rx="4.5"/><circle cx="12" cy="12" r="3.9"/></g><circle cx="17" cy="7" r="1.1" fill="#fff"/>',
    Facebook: '<path d="M14.35 21.5v-8.3h2.85l.43-3.24h-3.28V7.88c0-.94.29-1.57 1.65-1.57h1.76V3.42a22.1 22.1 0 0 0-2.55-.13c-2.54 0-4.27 1.55-4.27 4.4v2.27H8.1v3.24h2.84v8.3Z" fill="#fff"/>',
    TikTok: '<path d="M14 3.8h3c.27 2.44 1.59 3.83 4 4.08v3.05c-1.62-.08-2.83-.57-4-1.35v6.47c0 3.29-2.35 5.47-5.37 5.47a5.4 5.4 0 0 1-.61-10.77v3.14a2.34 2.34 0 1 0 2.98 2.16Z" fill="#54e9e7" transform="translate(-.6 .4)"/><path d="M14 3.8h3c.27 2.44 1.59 3.83 4 4.08v3.05c-1.62-.08-2.83-.57-4-1.35v6.47c0 3.29-2.35 5.47-5.37 5.47a5.4 5.4 0 0 1-.61-10.77v3.14a2.34 2.34 0 1 0 2.98 2.16Z" fill="#ff557d" transform="translate(.6 -.05)"/><path d="M14 3.8h3c.27 2.44 1.59 3.83 4 4.08v3.05c-1.62-.08-2.83-.57-4-1.35v6.47c0 3.29-2.35 5.47-5.37 5.47a5.4 5.4 0 0 1-.61-10.77v3.14a2.34 2.34 0 1 0 2.98 2.16Z" fill="#fff"/>',
    YouTube: '<rect x="2.4" y="5.6" width="19.2" height="12.8" rx="4.2" fill="#fff"/><path d="M10 8.8 15.4 12 10 15.2Z" fill="#df293e"/>'
  };
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + marks[name] + '</svg>';
}

