export type Category = 'year' | 'hero' | 'heroine' | 'music_director' | 'alphabet';
export type GameMode = 'vs_ai' | 'vs_user';

export interface Song {
  id: string;
  title: string;
  movie: string;
  year: number;
  hero: string;
  heroine: string;
  musicDirector: string;
  startingLetter: string;
  endingLetter: string;
  lyricsSnippet?: string;
  warning?: string;
  addedBy: string;
  createdAt: any; // Timestamp
}

export interface GameState {
  gameId: string | null;
  gameMode: GameMode;
  currentCategory: Category | null;
  selectedValue: string | null;
  history: Song[];
  lastEndingLetter: string | null;
  isUserTurn: boolean; // In vs_user, this means Player 1's turn
  score: number; // Player 1 score
  player2Score: number; // Player 2 score
  gameOver: boolean;
}
