/**
 * Centralized configuration and personal content for the birthday experience.
 * Replace values here without modifying page components.
 */
import portraitImage from '../assets/portrait/poo1.png';
import photo1 from '../assets/photos/photo1.jpeg';
import photo2 from '../assets/photos/photo2.jpeg';
import photo3 from '../assets/photos/photo3.jpeg';
import photo4 from '../assets/photos/photo4.jpeg';
import photo5 from '../assets/photos/photo5.jpeg';
import photo6 from '../assets/photos/photo6.jpeg';
import photo7 from '../assets/photos/photo7.jpeg';
import photo8 from '../assets/photos/photo8.jpeg';
import song1 from '../assets/music/song1.mp3';
import song2 from '../assets/music/song2.mp3';
import song3 from '../assets/music/song3.mp3';
import song4 from '../assets/music/song4.mp3';
import song5 from '../assets/music/song5.mp3';
import song6 from '../assets/music/song6.mp3';
import song7 from '../assets/music/song7.mp3';
import song8 from '../assets/music/song8.mp3';

export const EXPERIENCE_STAGES = {
  COUNTDOWN: 'countdown',
  BIRTHDAY_REVEAL: 'birthdayReveal',
  ASCII_REVEAL: 'asciiReveal',
  SPECIAL_MESSAGE: 'specialMessage',
  DESCRIBE_INTRO: 'describeIntro',
  MEMORY_GALLERY: 'memoryGallery',
  FINAL_SURPRISE: 'finalSurprise',
};

export const birthdayData = {
  recipientName: 'My Love',
  countdown: {
    rainPhrase: 'HAPPY BIRTHDAY ',
    sequence: [3, 2, 1],
    initialDelayMs: 1600,
    stepDurationMs: 1600,
    dissolveDurationMs: 0,
  },
  // Page 02 — Cinematic Happy Birthday Reveal
  birthdayReveal: {
    sequenceWords: ['Happy', 'Birthday', 'To', 'You', 'Paithiyakariiii'],
    headline: 'Happy Birthday',
    quote: 'Today is all about you.',
    buttonLabel: 'Open Your Surprise ❤️‍🩹',
  },
  // Page 03 — Animated ASCII Portrait Reveal
  asciiPortrait: {
    imageSrc: portraitImage,
    settings: {
      eyes: [
        { x: 0.455, y: 0.36, w: 0.105, h: 0.033 },
        { x: 0.688, y: 0.343, w: 0.105, h: 0.033 },
      ],
      face: { x: 0.572, y: 0.427, w: 0.233, h: 0.252 },
      wind: { x: 1, y: -0.2 },
      body: [],
      hand: [],
      fingers: [],
    },
    hint: 'Move your cursor or tap to ripple',
    buttonLabel: 'Reveal Your Next Surprise ❤️‍🩹',
  },
  // Page 04 — Special Message / Forever Question
  specialMessage: {
    questionPrefix: 'Will you love me ',
    highlightWord: 'Forever',
    questionSuffix: '?',
    yesLabel: 'Yes',
    noLabel: 'No',
    yesReply: 'Forever & always ❤️‍🩹',
    noReplies: [
      'Nice try… ask again 😉',
      'Are you sure? Look closer at Yes ❤️‍🩹',
      'That button seems a little shy…',
      'Wrong button, Paithiyakariiii ❤️‍🩹',
    ],
  },
  // Page 05 — "The Way I Describe You" Title Reveal
  describeIntro: {
    title: 'The Way I Describe You',
    durationMs: 3600,
  },
  // Page 06 — Photo & Song Memory Frame ("The Way I Describe You")
  // Replace photos in src/assets/photos/ and set `audioSrc` or `spotifyEmbedUrl` for each song
  memories: [
    {
      id: 'memory-1',
      photo: photo1,
      title: 'Memory 01',
      description: 'Beauty beyond words.',
      songTitle: 'Azhagiii ❤️‍🩹',
      audioSrc: song1,
      spotifyEmbedUrl: '',
    },
    {
      id: 'memory-2',
      photo: photo2,
      title: 'Memory 02',
      description: 'My little bundle of cuteness.',
      songTitle: 'Kuttachii 🫶',
      audioSrc: song2,
      spotifyEmbedUrl: '',
    },
    {
      id: 'memory-3',
      photo: photo3,
      title: 'Memory 03',
      description: 'A rare and precious connection.',
      songTitle: 'Bonding 💎',
      audioSrc: song3,
      spotifyEmbedUrl: '',
    },
    {
      id: 'memory-4',
      photo: photo4,
      title: 'Memory 04',
      description: 'Our cute fights and endless memories.',
      songTitle: 'Sandakariii 🫂',
      audioSrc: song4,
      spotifyEmbedUrl: '',
    },
    {
      id: 'memory-5',
      photo: photo5,
      title: 'Memory 05',
      description: 'A piece of my heart.',
      songTitle: 'En Usure ❤️‍🩹',
      audioSrc: song5,
      spotifyEmbedUrl: '',
    },
    {
      id: 'memory-6',
      photo: photo6,
      title: 'Memory 06',
      description: 'My favourite reason to smile.',
      songTitle: 'Chello 🤌',
      audioSrc: song6,
      spotifyEmbedUrl: '',
    },
    {
      id: 'memory-7',
      photo: photo7,
      title: 'Memory 07',
      description: 'A bond beyond words.',
      songTitle: 'Intimacy ♾️',
      audioSrc: song7,
      spotifyEmbedUrl: '',
    },
    {
      id: 'memory-8',
      photo: photo8,
      title: 'Memory 08',
      description: 'The one my heart chooses.',
      songTitle: 'Mine 💯',
      audioSrc: song8,
      spotifyEmbedUrl: '',
    },
  ],
  memoryGallery: {
    continueLabel: 'Final Surprise ❤️‍🩹',
  },
  // Page 07 — Final Surprise (Digital Cake Cutting & Ending)
  finalSurprise: {
    wishPrompt: 'Close your eyes, make a wish…',
    blowButtonLabel: 'Blow the Candles',
    cutPrompt: 'Swipe down or tap to cut your cake',
    cutButtonLabel: 'Cut the Cake',
    endingTitle: 'Happy Birthday, My One',
    endingEmoji: '❤️‍🩹',
    endingMessage: 'I will always be there for you — today, tomorrow, and every year ahead',
    endingSignoff: 'love you ❤️‍🩹',
    replayLabel: 'Watch Again',
  },
};
