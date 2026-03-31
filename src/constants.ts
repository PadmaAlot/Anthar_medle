import { Song } from './types';

export const TELUGU_ALPHABET = [
  'అ', 'ఆ', 'ఇ', 'ఈ', 'ఉ', 'ఊ', 'ఋ', 'ఎ', 'ఏ', 'ఐ', 'ఒ', 'ఓ', 'ఔ',
  'క', 'ఖ', 'గ', 'ఘ', 'ఙ',
  'చ', 'ఛ', 'జ', 'ఝ', 'ఞ',
  'ట', 'ఠ', 'డ', 'ఢ', 'ణ',
  'త', 'థ', 'ద', 'ధ', 'న',
  'ప', 'ఫ', 'బ', 'భ', 'మ',
  'య', 'ర', 'ల', 'వ', 'శ', 'ష', 'స', 'హ', 'ళ', 'క్ష', 'ఱ'
];

export const CATEGORIES = [
  { id: 'year', label: 'Year Wise', icon: 'Calendar' },
  { id: 'hero', label: 'Hero', icon: 'User' },
  { id: 'heroine', label: 'Heroine', icon: 'UserCircle' },
  { id: 'music_director', label: 'Music Director', icon: 'Music' },
  { id: 'alphabet', label: 'Alphabet', icon: 'Type' }
];

// Sample songs to get the game started
export const SAMPLE_SONGS: Song[] = [
  {
    id: '1',
    title: 'Samajavaragamana',
    movie: 'Ala Vaikunthapurramuloo',
    year: 2020,
    hero: 'Allu Arjun',
    heroine: 'Pooja Hegde',
    musicDirector: 'S. Thaman',
    startingLetter: 'స',
    endingLetter: 'న',
    lyricsSnippet: 'నీ కాళ్ళని పట్టుకు వదలనన్నవి చూడే నా కళ్ళు...',
    addedBy: 'system',
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    title: 'Butta Bomma',
    movie: 'Ala Vaikunthapurramuloo',
    year: 2020,
    hero: 'Allu Arjun',
    heroine: 'Pooja Hegde',
    musicDirector: 'S. Thaman',
    startingLetter: 'బ',
    endingLetter: 'మ',
    lyricsSnippet: 'బుట్టబొమ్మ బుట్టబొమ్మ నన్ను చుట్టుకుంటివే...',
    addedBy: 'system',
    createdAt: new Date().toISOString()
  },
  {
    id: '3',
    title: 'Ramuloo Ramulaa',
    movie: 'Ala Vaikunthapurramuloo',
    year: 2020,
    hero: 'Allu Arjun',
    heroine: 'Pooja Hegde',
    musicDirector: 'S. Thaman',
    startingLetter: 'ర',
    endingLetter: 'ల',
    lyricsSnippet: 'రాములో రాములా నన్నాగం జేసిందే...',
    addedBy: 'system',
    createdAt: new Date().toISOString()
  },
  {
    id: '4',
    title: 'Inkem Inkem Kaavaale',
    movie: 'Geetha Govindam',
    year: 2018,
    hero: 'Vijay Deverakonda',
    heroine: 'Rashmika Mandanna',
    musicDirector: 'Gopi Sundar',
    startingLetter: 'ఇ',
    endingLetter: 'ల',
    lyricsSnippet: 'ఇంకేం ఇంకేం ఇంకేం కావాలే...',
    addedBy: 'system',
    createdAt: new Date().toISOString()
  }
];
