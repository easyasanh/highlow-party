// 150 curated, real-world verifiable items across 4 categories.
// Every item belongs to a `unitGroup` so comparisons always share the exact same unit!

const RECENT_KEY = 'highlow_recent_ids_v1';
const MAX_RECENT = 60;

export const UNIT_META = {
  population: {
    category: 'geography',
    labelEn: 'Country Population',
    labelFr: 'Population du pays',
    unitEn: 'M people',
    unitFr: 'M hab.',
    decimals: 1,
    prefix: '',
    suffixEn: 'M',
    suffixFr: 'M',
  },
  box_office: {
    category: 'movies',
    labelEn: 'Worldwide Box Office',
    labelFr: 'Box-Office mondial',
    unitEn: 'USD',
    unitFr: 'USD',
    decimals: 0,
    prefix: '$',
    suffixEn: 'M',
    suffixFr: 'M',
  },
  spotify_streams: {
    category: 'music',
    labelEn: 'Spotify All-Time Streams',
    labelFr: 'Streams Spotify (Total)',
    unitEn: 'streams',
    unitFr: 'streams',
    decimals: 2,
    prefix: '',
    suffixEn: 'B',
    suffixFr: 'Md',
  },
  world_height: {
    category: 'world',
    labelEn: 'Height / Elevation',
    labelFr: 'Hauteur / Altitude',
    unitEn: 'metres',
    unitFr: 'mètres',
    decimals: 0,
    prefix: '',
    suffixEn: ' m',
    suffixFr: ' m',
  },
  world_speed: {
    category: 'world',
    labelEn: 'Top Speed',
    labelFr: 'Vitesse maximale',
    unitEn: 'km/h',
    unitFr: 'km/h',
    decimals: 1,
    prefix: '',
    suffixEn: ' km/h',
    suffixFr: ' km/h',
  },
  world_weight: {
    category: 'world',
    labelEn: 'Weight (Metric Tonnes)',
    labelFr: 'Poids (Tonnes)',
    unitEn: 'tonnes',
    unitFr: 'tonnes',
    decimals: 1,
    prefix: '',
    suffixEn: ' t',
    suffixFr: ' t',
  },
};

export function formatItemValue(item, lang = 'en', overrideValue = null) {
  if (!item) return '';
  const meta = UNIT_META[item.unitGroup] || {};
  const val = overrideValue !== null ? overrideValue : item.value;
  const isFr = lang === 'fr';
  const suffix = isFr ? meta.suffixFr || '' : meta.suffixEn || '';
  const prefix = meta.prefix || '';

  let numStr;
  if (item.unitGroup === 'population') {
    if (val < 1) {
      numStr = val.toFixed(2);
    } else {
      numStr = Number(val).toLocaleString('en-US', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
    }
  } else if (item.unitGroup === 'box_office' || item.unitGroup === 'world_height') {
    numStr = Math.round(val).toLocaleString('en-US');
  } else if (item.unitGroup === 'spotify_streams') {
    numStr = val.toFixed(2);
  } else if (item.unitGroup === 'world_speed' || item.unitGroup === 'world_weight') {
    numStr = val < 50 ? Number(val.toFixed(1)).toString() : Math.round(val).toLocaleString('en-US');
  } else {
    numStr = String(val);
  }

  return `${prefix}${numStr}${suffix}`;
}

export function getUnitLabel(unitGroup, lang = 'en') {
  const meta = UNIT_META[unitGroup];
  if (!meta) return '';
  return lang === 'fr' ? meta.labelFr : meta.labelEn;
}

export function getItemName(item, lang = 'en') {
  if (!item) return '';
  return lang === 'fr' && item.nameFr ? item.nameFr : item.name;
}

export function getItemSub(item, lang = 'en') {
  if (!item) return '';
  return lang === 'fr' && item.subFr ? item.subFr : item.sub || '';
}

// --- 1. GEOGRAPHY: 40 Country Populations (Millions) ---
const GEOGRAPHY_ITEMS = [
  { id: 'geo_in', name: 'India', nameFr: 'Inde', emoji: '🇮🇳', value: 1442, sub: 'South Asia', subFr: 'Asie du Sud' },
  { id: 'geo_cn', name: 'China', nameFr: 'Chine', emoji: '🇨🇳', value: 1425, sub: 'East Asia', subFr: 'Asie de l’Est' },
  { id: 'geo_us', name: 'United States', nameFr: 'États-Unis', emoji: '🇺🇸', value: 335, sub: 'North America', subFr: 'Amérique du Nord' },
  { id: 'geo_id', name: 'Indonesia', nameFr: 'Indonésie', emoji: '🇮🇩', value: 279, sub: 'Southeast Asia', subFr: 'Asie du Sud-Est' },
  { id: 'geo_pk', name: 'Pakistan', nameFr: 'Pakistan', emoji: '🇵🇰', value: 245, sub: 'South Asia', subFr: 'Asie du Sud' },
  { id: 'geo_ng', name: 'Nigeria', nameFr: 'Nigeria', emoji: '🇳🇬', value: 229, sub: 'West Africa', subFr: 'Afrique de l’Ouest' },
  { id: 'geo_br', name: 'Brazil', nameFr: 'Brésil', emoji: '🇧🇷', value: 216, sub: 'South America', subFr: 'Amérique du Sud' },
  { id: 'geo_bd', name: 'Bangladesh', nameFr: 'Bangladesh', emoji: '🇧🇩', value: 174, sub: 'South Asia', subFr: 'Asie du Sud' },
  { id: 'geo_ru', name: 'Russia', nameFr: 'Russie', emoji: '🇷🇺', value: 144, sub: 'Eurasia', subFr: 'Eurasie' },
  { id: 'geo_mx', name: 'Mexico', nameFr: 'Mexique', emoji: '🇲🇽', value: 129, sub: 'North America', subFr: 'Amérique du Nord' },
  { id: 'geo_jp', name: 'Japan', nameFr: 'Japon', emoji: '🇯🇵', value: 123, sub: 'East Asia', subFr: 'Asie de l’Est' },
  { id: 'geo_ph', name: 'Philippines', nameFr: 'Philippines', emoji: '🇵🇭', value: 118, sub: 'Southeast Asia', subFr: 'Asie du Sud-Est' },
  { id: 'geo_eg', name: 'Egypt', nameFr: 'Égypte', emoji: '🇪🇬', value: 114, sub: 'North Africa', subFr: 'Afrique du Nord' },
  { id: 'geo_vn', name: 'Vietnam', nameFr: 'Viêt Nam', emoji: '🇻🇳', value: 99, sub: 'Southeast Asia', subFr: 'Asie du Sud-Est' },
  { id: 'geo_tr', name: 'Turkey', nameFr: 'Turquie', emoji: '🇹🇷', value: 86, sub: 'Eurasia', subFr: 'Eurasie' },
  { id: 'geo_de', name: 'Germany', nameFr: 'Allemagne', emoji: '🇩🇪', value: 84, sub: 'Central Europe', subFr: 'Europe centrale' },
  { id: 'geo_th', name: 'Thailand', nameFr: 'Thaïlande', emoji: '🇹🇭', value: 72, sub: 'Southeast Asia', subFr: 'Asie du Sud-Est' },
  { id: 'geo_fr', name: 'France', nameFr: 'France', emoji: '🇫🇷', value: 68.4, sub: 'Western Europe', subFr: 'Europe de l’Ouest' },
  { id: 'geo_uk', name: 'United Kingdom', nameFr: 'Royaume-Uni', emoji: '🇬🇧', value: 68, sub: 'Western Europe', subFr: 'Europe de l’Ouest' },
  { id: 'geo_za', name: 'South Africa', nameFr: 'Afrique du Sud', emoji: '🇿🇦', value: 61, sub: 'Southern Africa', subFr: 'Afrique australe' },
  { id: 'geo_it', name: 'Italy', nameFr: 'Italie', emoji: '🇮🇹', value: 59, sub: 'Southern Europe', subFr: 'Europe du Sud' },
  { id: 'geo_kr', name: 'South Korea', nameFr: 'Corée du Sud', emoji: '🇰🇷', value: 51.7, sub: 'East Asia', subFr: 'Asie de l’Est' },
  { id: 'geo_es', name: 'Spain', nameFr: 'Espagne', emoji: '🇪🇸', value: 48.6, sub: 'Southern Europe', subFr: 'Europe du Sud' },
  { id: 'geo_ar', name: 'Argentina', nameFr: 'Argentine', emoji: '🇦🇷', value: 46.7, sub: 'South America', subFr: 'Amérique du Sud' },
  { id: 'geo_ca', name: 'Canada', nameFr: 'Canada', emoji: '🇨🇦', value: 40.5, sub: 'North America', subFr: 'Amérique du Nord' },
  { id: 'geo_ma', name: 'Morocco', nameFr: 'Maroc', emoji: '🇲🇦', value: 37.8, sub: 'North Africa', subFr: 'Afrique du Nord' },
  { id: 'geo_pl', name: 'Poland', nameFr: 'Pologne', emoji: '🇵🇱', value: 37.5, sub: 'Central Europe', subFr: 'Europe centrale' },
  { id: 'geo_au', name: 'Australia', nameFr: 'Australie', emoji: '🇦🇺', value: 27, sub: 'Oceania', subFr: 'Océanie' },
  { id: 'geo_nl', name: 'Netherlands', nameFr: 'Pays-Bas', emoji: '🇳🇱', value: 17.9, sub: 'Western Europe', subFr: 'Europe de l’Ouest' },
  { id: 'geo_be', name: 'Belgium', nameFr: 'Belgique', emoji: '🇧🇪', value: 11.8, sub: 'Western Europe', subFr: 'Europe de l’Ouest' },
  { id: 'geo_se', name: 'Sweden', nameFr: 'Suède', emoji: '🇸🇪', value: 10.5, sub: 'Northern Europe', subFr: 'Europe du Nord' },
  { id: 'geo_pt', name: 'Portugal', nameFr: 'Portugal', emoji: '🇵🇹', value: 10.4, sub: 'Southern Europe', subFr: 'Europe du Sud' },
  { id: 'geo_gr', name: 'Greece', nameFr: 'Grèce', emoji: '🇬🇷', value: 10.3, sub: 'Southern Europe', subFr: 'Europe du Sud' },
  { id: 'geo_ch', name: 'Switzerland', nameFr: 'Suisse', emoji: '🇨🇭', value: 8.9, sub: 'Central Europe', subFr: 'Europe centrale' },
  { id: 'geo_sg', name: 'Singapore', nameFr: 'Singapour', emoji: '🇸🇬', value: 6.0, sub: 'Southeast Asia', subFr: 'Asie du Sud-Est' },
  { id: 'geo_no', name: 'Norway', nameFr: 'Norvège', emoji: '🇳🇴', value: 5.5, sub: 'Northern Europe', subFr: 'Europe du Nord' },
  { id: 'geo_ie', name: 'Ireland', nameFr: 'Irlande', emoji: '🇮🇪', value: 5.3, sub: 'Western Europe', subFr: 'Europe de l’Ouest' },
  { id: 'geo_nz', name: 'New Zealand', nameFr: 'Nouvelle-Zélande', emoji: '🇳🇿', value: 5.2, sub: 'Oceania', subFr: 'Océanie' },
  { id: 'geo_lu', name: 'Luxembourg', nameFr: 'Luxembourg', emoji: '🇱🇺', value: 0.67, sub: 'Western Europe', subFr: 'Europe de l’Ouest' },
  { id: 'geo_is', name: 'Iceland', nameFr: 'Islande', emoji: '🇮🇸', value: 0.39, sub: 'Northern Europe', subFr: 'Europe du Nord' },
].map((x) => ({ ...x, category: 'geography', unitGroup: 'population' }));

// --- 2. MOVIES: 38 Worldwide Box Office Gross ($M) ---
const MOVIE_ITEMS = [
  { id: 'mov_avatar', name: 'Avatar', nameFr: 'Avatar', emoji: '🔵', value: 2923, sub: '2009 • James Cameron', subFr: '2009 • James Cameron' },
  { id: 'mov_endgame', name: 'Avengers: Endgame', nameFr: 'Avengers : Endgame', emoji: '🧤', value: 2799, sub: '2019 • Marvel', subFr: '2019 • Marvel' },
  { id: 'mov_avatar2', name: 'Avatar: The Way of Water', nameFr: 'Avatar : La Voie de l’eau', emoji: '🌊', value: 2320, sub: '2022 • James Cameron', subFr: '2022 • James Cameron' },
  { id: 'mov_titanic', name: 'Titanic', nameFr: 'Titanic', emoji: '🚢', value: 2264, sub: '1997 • James Cameron', subFr: '1997 • James Cameron' },
  { id: 'mov_sw7', name: 'Star Wars: The Force Awakens', nameFr: 'Star Wars : Le Réveil de la Force', emoji: '⚔️', value: 2071, sub: '2015 • Lucasfilm', subFr: '2015 • Lucasfilm' },
  { id: 'mov_infwar', name: 'Avengers: Infinity War', nameFr: 'Avengers : Infinity War', emoji: '💎', value: 2052, sub: '2018 • Marvel', subFr: '2018 • Marvel' },
  { id: 'mov_nwh', name: 'Spider-Man: No Way Home', nameFr: 'Spider-Man : No Way Home', emoji: '🕷️', value: 1922, sub: '2021 • Sony/Marvel', subFr: '2021 • Sony/Marvel' },
  { id: 'mov_io2', name: 'Inside Out 2', nameFr: 'Vice-Versa 2', emoji: '🧠', value: 1699, sub: '2024 • Pixar', subFr: '2024 • Pixar' },
  { id: 'mov_jw', name: 'Jurassic World', nameFr: 'Jurassic World', emoji: '🦖', value: 1671, sub: '2015 • Universal', subFr: '2015 • Universal' },
  { id: 'mov_lionking19', name: 'The Lion King (2019)', nameFr: 'Le Roi Lion (2019)', emoji: '🦁', value: 1663, sub: '2019 • Disney', subFr: '2019 • Disney' },
  { id: 'mov_avengers', name: 'The Avengers', nameFr: 'Avengers', emoji: '🛡️', value: 1520, sub: '2012 • Marvel', subFr: '2012 • Marvel' },
  { id: 'mov_furious7', name: 'Furious 7', nameFr: 'Fast & Furious 7', emoji: '🏎️', value: 1515, sub: '2015 • Universal', subFr: '2015 • Universal' },
  { id: 'mov_topgun2', name: 'Top Gun: Maverick', nameFr: 'Top Gun : Maverick', emoji: '✈️', value: 1496, sub: '2022 • Paramount', subFr: '2022 • Paramount' },
  { id: 'mov_frozen2', name: 'Frozen II', nameFr: 'La Reine des neiges 2', emoji: '❄️', value: 1453, sub: '2019 • Disney', subFr: '2019 • Disney' },
  { id: 'mov_barbie', name: 'Barbie', nameFr: 'Barbie', emoji: '🎀', value: 1446, sub: '2023 • Warner Bros', subFr: '2023 • Warner Bros' },
  { id: 'mov_mario', name: 'The Super Mario Bros. Movie', nameFr: 'Super Mario Bros. le film', emoji: '🍄', value: 1362, sub: '2023 • Illumination', subFr: '2023 • Illumination' },
  { id: 'mov_bp', name: 'Black Panther', nameFr: 'Black Panther', emoji: '🐾', value: 1349, sub: '2018 • Marvel', subFr: '2018 • Marvel' },
  { id: 'mov_hp8', name: 'Harry Potter: Deathly Hallows Pt. 2', nameFr: 'Harry Potter : Les Reliques Pt. 2', emoji: '⚡', value: 1342, sub: '2011 • Warner Bros', subFr: '2011 • Warner Bros' },
  { id: 'mov_dpw', name: 'Deadpool & Wolverine', nameFr: 'Deadpool & Wolverine', emoji: '🗡️', value: 1338, sub: '2024 • Marvel', subFr: '2024 • Marvel' },
  { id: 'mov_frozen', name: 'Frozen', nameFr: 'La Reine des neiges', emoji: '☃️', value: 1285, sub: '2013 • Disney', subFr: '2013 • Disney' },
  { id: 'mov_skyfall', name: 'Skyfall', nameFr: 'Skyfall', emoji: '🍸', value: 1109, sub: '2012 • James Bond', subFr: '2012 • James Bond' },
  { id: 'mov_joker', name: 'Joker', nameFr: 'Joker', emoji: '🃏', value: 1079, sub: '2019 • DC', subFr: '2019 • DC' },
  { id: 'mov_ts4', name: 'Toy Story 4', nameFr: 'Toy Story 4', emoji: '🤠', value: 1074, sub: '2019 • Pixar', subFr: '2019 • Pixar' },
  { id: 'mov_jp', name: 'Jurassic Park', nameFr: 'Jurassic Park', emoji: '🦕', value: 1058, sub: '1993 • Steven Spielberg', subFr: '1993 • Steven Spielberg' },
  { id: 'mov_tdk', name: 'The Dark Knight', nameFr: 'The Dark Knight', emoji: '🦇', value: 1008, sub: '2008 • Christopher Nolan', subFr: '2008 • Christopher Nolan' },
  { id: 'mov_oppenheimer', name: 'Oppenheimer', nameFr: 'Oppenheimer', emoji: '💥', value: 976, sub: '2023 • Christopher Nolan', subFr: '2023 • Christopher Nolan' },
  { id: 'mov_nemo', name: 'Finding Nemo', nameFr: 'Le Monde de Nemo', emoji: '🐠', value: 941, sub: '2003 • Pixar', subFr: '2003 • Pixar' },
  { id: 'mov_bohrhap', name: 'Bohemian Rhapsody', nameFr: 'Bohemian Rhapsody', emoji: '🎤', value: 911, sub: '2018 • Queen Biopic', subFr: '2018 • Biopic Queen' },
  { id: 'mov_inception', name: 'Inception', nameFr: 'Inception', emoji: '🌀', value: 839, sub: '2010 • Christopher Nolan', subFr: '2010 • Christopher Nolan' },
  { id: 'mov_spidey02', name: 'Spider-Man (2002)', nameFr: 'Spider-Man (2002)', emoji: '🕸️', value: 825, sub: '2002 • Sam Raimi', subFr: '2002 • Sam Raimi' },
  { id: 'mov_et', name: 'E.T. the Extra-Terrestrial', nameFr: 'E.T. l’extra-terrestre', emoji: '🚲', value: 793, sub: '1982 • Steven Spielberg', subFr: '1982 • Steven Spielberg' },
  { id: 'mov_interstellar', name: 'Interstellar', nameFr: 'Interstellar', emoji: '🪐', value: 731, sub: '2014 • Christopher Nolan', subFr: '2014 • Christopher Nolan' },
  { id: 'mov_dune2', name: 'Dune: Part Two', nameFr: 'Dune : Deuxième partie', emoji: '🏜️', value: 714, sub: '2024 • Denis Villeneuve', subFr: '2024 • Denis Villeneuve' },
  { id: 'mov_shrek', name: 'Shrek', nameFr: 'Shrek', emoji: '👹', value: 492, sub: '2001 • DreamWorks', subFr: '2001 • DreamWorks' },
  { id: 'mov_jaws', name: 'Jaws', nameFr: 'Les Dents de la mer', emoji: '🦈', value: 477, sub: '1975 • Steven Spielberg', subFr: '1975 • Steven Spielberg' },
  { id: 'mov_matrix', name: 'The Matrix', nameFr: 'Matrix', emoji: '🕶️', value: 467, sub: '1999 • Wachowskis', subFr: '1999 • Wachowskis' },
  { id: 'mov_gladiator', name: 'Gladiator', nameFr: 'Gladiator', emoji: '🏛️', value: 465, sub: '2000 • Ridley Scott', subFr: '2000 • Ridley Scott' },
  { id: 'mov_godfather', name: 'The Godfather', nameFr: 'Le Parrain', emoji: '🌹', value: 250, sub: '1972 • Francis Ford Coppola', subFr: '1972 • Francis Ford Coppola' },
].map((x) => ({ ...x, category: 'movies', unitGroup: 'box_office' }));

// --- 3. MUSIC: 36 Iconic Spotify All-Time Streams (Billions) ---
const MUSIC_ITEMS = [
  { id: 'mus_blinding', name: 'Blinding Lights', emoji: '🌃', value: 4.60, sub: 'The Weeknd', subFr: 'The Weeknd' },
  { id: 'mus_shape', name: 'Shape of You', emoji: '🎸', value: 4.15, sub: 'Ed Sheeran', subFr: 'Ed Sheeran' },
  { id: 'mus_someone', name: 'Someone You Loved', emoji: '💔', value: 3.72, sub: 'Lewis Capaldi', subFr: 'Lewis Capaldi' },
  { id: 'mus_asitwas', name: 'As It Was', emoji: '🏠', value: 3.68, sub: 'Harry Styles', subFr: 'Harry Styles' },
  { id: 'mus_starboy', name: 'Starboy', emoji: '✨', value: 3.65, sub: 'The Weeknd ft. Daft Punk', subFr: 'The Weeknd ft. Daft Punk' },
  { id: 'mus_sunflower', name: 'Sunflower', emoji: '🌻', value: 3.62, sub: 'Post Malone & Swae Lee', subFr: 'Post Malone & Swae Lee' },
  { id: 'mus_onedance', name: 'One Dance', emoji: '💃', value: 3.45, sub: 'Drake', subFr: 'Drake' },
  { id: 'mus_stay', name: 'STAY', emoji: '⚡', value: 3.38, sub: 'The Kid LAROI & Justin Bieber', subFr: 'The Kid LAROI & Justin Bieber' },
  { id: 'mus_sweater', name: 'Sweater Weather', emoji: '🧥', value: 3.35, sub: 'The Neighbourhood', subFr: 'The Neighbourhood' },
  { id: 'mus_believer', name: 'Believer', emoji: '🥁', value: 3.25, sub: 'Imagine Dragons', subFr: 'Imagine Dragons' },
  { id: 'mus_heatwaves', name: 'Heat Waves', emoji: '🌡️', value: 3.22, sub: 'Glass Animals', subFr: 'Glass Animals' },
  { id: 'mus_perfect', name: 'Perfect', emoji: '💍', value: 3.20, sub: 'Ed Sheeran', subFr: 'Ed Sheeran' },
  { id: 'mus_dancemonkey', name: 'Dance Monkey', emoji: '🐒', value: 3.18, sub: 'Tones and I', subFr: 'Tones and I' },
  { id: 'mus_closer', name: 'Closer', emoji: '🎧', value: 3.08, sub: 'The Chainsmokers ft. Halsey', subFr: 'The Chainsmokers ft. Halsey' },
  { id: 'mus_lovely', name: 'lovely', emoji: '🌧️', value: 3.05, sub: 'Billie Eilish & Khalid', subFr: 'Billie Eilish & Khalid' },
  { id: 'mus_sayyouwont', name: "Say You Won't Let Go", emoji: '🤍', value: 3.02, sub: 'James Arthur', subFr: 'James Arthur' },
  { id: 'mus_something', name: 'Something Just Like This', emoji: '🦸', value: 2.95, sub: 'The Chainsmokers & Coldplay', subFr: 'The Chainsmokers & Coldplay' },
  { id: 'mus_senorita', name: 'Señorita', emoji: '🌹', value: 2.88, sub: 'Shawn Mendes & Camila Cabello', subFr: 'Shawn Mendes & Camila Cabello' },
  { id: 'mus_watermelon', name: 'Watermelon Sugar', emoji: '🍉', value: 2.85, sub: 'Harry Styles', subFr: 'Harry Styles' },
  { id: 'mus_dontstart', name: "Don't Start Now", emoji: '🪩', value: 2.75, sub: 'Dua Lipa', subFr: 'Dua Lipa' },
  { id: 'mus_church', name: 'Take Me to Church', emoji: '⛪', value: 2.70, sub: 'Hozier', subFr: 'Hozier' },
  { id: 'mus_yellow', name: 'Yellow', emoji: '🌟', value: 2.68, sub: 'Coldplay', subFr: 'Coldplay' },
  { id: 'mus_bohrhap', name: 'Bohemian Rhapsody', emoji: '👑', value: 2.65, sub: 'Queen', subFr: 'Queen' },
  { id: 'mus_badguy', name: 'bad guy', emoji: '😈', value: 2.62, sub: 'Billie Eilish', subFr: 'Billie Eilish' },
  { id: 'mus_thinking', name: 'Thinking Out Loud', emoji: '🕯️', value: 2.60, sub: 'Ed Sheeran', subFr: 'Ed Sheeran' },
  { id: 'mus_counting', name: 'Counting Stars', emoji: '🌠', value: 2.58, sub: 'OneRepublic', subFr: 'OneRepublic' },
  { id: 'mus_godsplan', name: "God's Plan", emoji: '🙏', value: 2.55, sub: 'Drake', subFr: 'Drake' },
  { id: 'mus_cruel', name: 'Cruel Summer', emoji: '☀️', value: 2.52, sub: 'Taylor Swift', subFr: 'Taylor Swift' },
  { id: 'mus_lose', name: 'Lose Yourself', emoji: '🎙️', value: 2.40, sub: 'Eminem', subFr: 'Eminem' },
  { id: 'mus_brightside', name: 'Mr. Brightside', emoji: '⚡', value: 2.38, sub: 'The Killers', subFr: 'The Killers' },
  { id: 'mus_flowers', name: 'Flowers', emoji: '💐', value: 2.30, sub: 'Miley Cyrus', subFr: 'Miley Cyrus' },
  { id: 'mus_smells', name: 'Smells Like Teen Spirit', emoji: '🔥', value: 2.25, sub: 'Nirvana', subFr: 'Nirvana' },
  { id: 'mus_uptown', name: 'Uptown Funk', emoji: '🎷', value: 2.15, sub: 'Mark Ronson ft. Bruno Mars', subFr: 'Mark Ronson ft. Bruno Mars' },
  { id: 'mus_despacito', name: 'Despacito', emoji: '🏖️', value: 1.85, sub: 'Luis Fonsi ft. Daddy Yankee', subFr: 'Luis Fonsi ft. Daddy Yankee' },
  { id: 'mus_rickroll', name: 'Never Gonna Give You Up', emoji: '🕺', value: 0.92, sub: 'Rick Astley', subFr: 'Rick Astley' },
  { id: 'mus_thriller', name: 'Thriller', emoji: '🧟', value: 0.58, sub: 'Michael Jackson', subFr: 'Michael Jackson' },
].map((x) => ({ ...x, nameFr: x.name, category: 'music', unitGroup: 'spotify_streams' }));

// --- 4. WORLD: 36 Wild Stats & Records (grouped by matching unitGroup!) ---
const WORLD_HEIGHT_ITEMS = [
  { id: 'wh_everest', name: 'Mount Everest', nameFr: 'Mont Everest', emoji: '🏔️', value: 8849, sub: 'Himalayas', subFr: 'Himalaya' },
  { id: 'wh_k2', name: 'K2', nameFr: 'K2', emoji: '⛰️', value: 8611, sub: 'Karakoram', subFr: 'Karakoram' },
  { id: 'wh_kili', name: 'Mount Kilimanjaro', nameFr: 'Kilimandjaro', emoji: '🌋', value: 5895, sub: 'Tanzania', subFr: 'Tanzanie' },
  { id: 'wh_montblanc', name: 'Mont Blanc', nameFr: 'Mont Blanc', emoji: '🎿', value: 4808, sub: 'Alps', subFr: 'Alpes' },
  { id: 'wh_fuji', name: 'Mount Fuji', nameFr: 'Mont Fuji', emoji: '🗻', value: 3776, sub: 'Japan', subFr: 'Japon' },
  { id: 'wh_burj', name: 'Burj Khalifa', nameFr: 'Burj Khalifa', emoji: '🏙️', value: 828, sub: 'Dubai Skyscraper', subFr: 'Gratte-ciel, Dubaï' },
  { id: 'wh_merdeka', name: 'Merdeka 118', nameFr: 'Merdeka 118', emoji: '🏢', value: 679, sub: 'Kuala Lumpur', subFr: 'Kuala Lumpur' },
  { id: 'wh_skytree', name: 'Tokyo Skytree', nameFr: 'Tokyo Skytree', emoji: '🗼', value: 634, sub: 'Tokyo', subFr: 'Tokyo' },
  { id: 'wh_cntower', name: 'CN Tower', nameFr: 'Tour CN', emoji: '🇨🇦', value: 553, sub: 'Toronto', subFr: 'Toronto' },
  { id: 'wh_empire', name: 'Empire State Building', nameFr: 'Empire State Building', emoji: '🗽', value: 443, sub: 'New York (with spire)', subFr: 'New York (avec antenne)' },
  { id: 'wh_eiffel', name: 'Eiffel Tower', nameFr: 'Tour Eiffel', emoji: '🇫🇷', value: 330, sub: 'Paris', subFr: 'Paris' },
  { id: 'wh_liberty', name: 'Statue of Liberty', nameFr: 'Statue de la Liberté', emoji: '🗽', value: 93, sub: 'New York (with pedestal)', subFr: 'New York (avec socle)' },
].map((x) => ({ ...x, category: 'world', unitGroup: 'world_height' }));

const WORLD_SPEED_ITEMS = [
  { id: 'ws_concorde', name: 'Concorde (Cruise)', nameFr: 'Concorde (Croisière)', emoji: '✈️', value: 2179, sub: 'Supersonic Airliner', subFr: 'Avion supersonique' },
  { id: 'ws_sound', name: 'Speed of Sound', nameFr: 'Vitesse du son', emoji: '🔊', value: 1235, sub: 'Mach 1 at sea level', subFr: 'Mach 1 au niveau de la mer' },
  { id: 'ws_747', name: 'Boeing 747 (Cruise)', nameFr: 'Boeing 747 (Croisière)', emoji: '🛫', value: 933, sub: 'Jumbo Jet', subFr: 'Avion de ligne' },
  { id: 'ws_bugatti', name: 'Bugatti Chiron Super Sport', nameFr: 'Bugatti Chiron Super Sport', emoji: '🏎️', value: 490, sub: 'Hypercar Record', subFr: 'Record Hypercar' },
  { id: 'ws_falcon', name: 'Peregrine Falcon (Dive)', nameFr: 'Faucon pèlerin (Piqué)', emoji: '🦅', value: 389, sub: 'Fastest Animal', subFr: 'Animal le plus rapide' },
  { id: 'ws_f1', name: 'Formula 1 Car (Top)', nameFr: 'Formule 1 (Pointe)', emoji: '🏁', value: 372, sub: 'Race Speed Record', subFr: 'Record en course' },
  { id: 'ws_shinkansen', name: 'Shinkansen Bullet Train', nameFr: 'Shinkansen (TGV Japon)', emoji: '🚄', value: 320, sub: 'Operating Speed', subFr: 'Vitesse commerciale' },
  { id: 'ws_cheetah', name: 'Cheetah (Sprint)', nameFr: 'Guépard (Sprint)', emoji: '🐆', value: 120, sub: 'Fastest Land Animal', subFr: 'Mammifère terrestre le plus rapide' },
  { id: 'ws_sailfish', name: 'Sailfish (Swim)', nameFr: 'Voilier (Poisson)', emoji: '🐟', value: 110, sub: 'Ocean Sprinter', subFr: 'Sprinter des océans' },
  { id: 'ws_ostrich', name: 'Ostrich (Run)', nameFr: 'Autruche (Course)', emoji: '🐦', value: 70, sub: 'Fastest Bird on Land', subFr: 'Oiseau terrestre le plus rapide' },
  { id: 'ws_bolt', name: 'Usain Bolt (Peak)', nameFr: 'Usain Bolt (Pointe)', emoji: '⚡', value: 44.7, sub: '100m World Record', subFr: 'Record du monde 100m' },
  { id: 'ws_tortoise', name: 'Giant Tortoise', nameFr: 'Tortue géante', emoji: '🐢', value: 0.3, sub: 'Galápagos Cruiser', subFr: 'Galápagos' },
].map((x) => ({ ...x, category: 'world', unitGroup: 'world_speed' }));

const WORLD_WEIGHT_ITEMS = [
  { id: 'ww_saturnv', name: 'Saturn V Rocket', nameFr: 'Fusée Saturn V', emoji: '🚀', value: 2970, sub: 'Fully fueled launch mass', subFr: 'Masse au décollage' },
  { id: 'ww_liberty', name: 'Statue of Liberty', nameFr: 'Statue de la Liberté', emoji: '🗽', value: 204, sub: 'Copper & steel structure', subFr: 'Structure cuivre & acier' },
  { id: 'ww_747', name: 'Boeing 747 (Empty)', nameFr: 'Boeing 747 (À vide)', emoji: '✈️', value: 183, sub: 'Airframe weight', subFr: 'Masse à vide' },
  { id: 'ww_bluewhale', name: 'Blue Whale', nameFr: 'Baleine bleue', emoji: '🐋', value: 150, sub: 'Largest Animal Ever', subFr: 'Plus grand animal vivant' },
  { id: 'ww_shuttle', name: 'Space Shuttle Orbiter', nameFr: 'Navette spatiale', emoji: '🛸', value: 78, sub: 'Empty Orbiter', subFr: 'Orbiteur à vide' },
  { id: 'ww_finwhale', name: 'Fin Whale', nameFr: 'Rorqual commun', emoji: '🐳', value: 70, sub: '2nd Largest Whale', subFr: '2e plus grande baleine' },
  { id: 'ww_abrams', name: 'M1 Abrams Tank', nameFr: 'Char M1 Abrams', emoji: '🛡️', value: 62, sub: 'Main Battle Tank', subFr: 'Char de combat' },
  { id: 'ww_brachio', name: 'Brachiosaurus', nameFr: 'Brachiosaure', emoji: '🦕', value: 56, sub: 'Estimated Adult', subFr: 'Estimation adulte' },
  { id: 'ww_trex', name: 'Tyrannosaurus Rex', nameFr: 'Tyrannosaure Rex', emoji: '🦖', value: 9, sub: 'Estimated Adult', subFr: 'Estimation adulte' },
  { id: 'ww_elephant', name: 'African Elephant', nameFr: 'Éléphant d’Afrique', emoji: '🐘', value: 6, sub: 'Adult Bull', subFr: 'Mâle adulte' },
  { id: 'ww_rhino', name: 'White Rhinoceros', nameFr: 'Rhinocéros blanc', emoji: '🦏', value: 2.3, sub: 'Adult Bull', subFr: 'Mâle adulte' },
  { id: 'ww_shark', name: 'Great White Shark', nameFr: 'Grand requin blanc', emoji: '🦈', value: 1.1, sub: 'Large Adult', subFr: 'Grand adulte' },
].map((x) => ({ ...x, category: 'world', unitGroup: 'world_weight' }));

export const ALL_ITEMS = [
  ...GEOGRAPHY_ITEMS,
  ...MOVIE_ITEMS,
  ...MUSIC_ITEMS,
  ...WORLD_HEIGHT_ITEMS,
  ...WORLD_SPEED_ITEMS,
  ...WORLD_WEIGHT_ITEMS,
];

export const CATEGORIES = ['all', 'geography', 'movies', 'music', 'world'];

export function loadRecentIds() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function rememberUsedIds(ids) {
  try {
    const prev = loadRecentIds();
    const merged = [...prev.filter((id) => !ids.includes(id)), ...ids];
    const trimmed = merged.slice(-MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
}

export function getItemsForCategory(category) {
  if (!category || category === 'all') return ALL_ITEMS;
  return ALL_ITEMS.filter((it) => it.category === category);
}
