import React, { useState, useEffect, useRef, Component } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Music, 
  Calendar, 
  User as UserIcon, 
  UserCircle, 
  Type, 
  Send, 
  RotateCcw, 
  Trophy,
  ChevronLeft,
  Play,
  Search,
  Mic,
  Square,
  Volume2,
  Shuffle,
  SkipForward,
  Users,
  Bot,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Database,
  Download,
  History,
  FileText,
  RefreshCw
} from 'lucide-react';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  onAuthStateChanged, 
  db, 
  collection, 
  addDoc, 
  query, 
  onSnapshot, 
  serverTimestamp, 
  orderBy, 
  limit,
  OperationType,
  handleFirestoreError,
  User,
  updateDoc,
  doc,
  setDoc,
  getDoc,
  getDocs,
  where
} from './firebase';
import { GoogleGenAI, Modality } from "@google/genai";
import { Category, Song, GameState, GameMode } from './types';
import { CATEGORIES, TELUGU_ALPHABET, SAMPLE_SONGS } from './constants';

// Error Boundary Component
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error) errorMessage = `Firebase Error: ${parsed.error} during ${parsed.operationType}`;
      } catch (e) {
        errorMessage = this.state.error.message || errorMessage;
      }

      return (
        <div className="min-h-screen bg-rose-50 flex items-center justify-center p-6 text-center">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-sm">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Oops!</h2>
            <p className="text-slate-600 mb-6">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-rose-500 text-white rounded-xl font-bold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const SongItem: React.FC<{ song: Song, idx: number, gameMode: GameMode, onSpeak: (text: string) => void | Promise<void> }> = ({ song, idx, gameMode, onSpeak }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isRight = idx % 2 === 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: isRight ? 20 : -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex flex-col ${isRight ? 'items-end' : 'items-start'}`}
    >
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className={`group relative max-w-[85%] p-4 rounded-2xl shadow-sm transition-all cursor-pointer border ${
          isRight 
            ? 'bg-rose-500 text-white rounded-tr-none border-rose-400 hover:bg-rose-600' 
            : 'bg-white text-slate-900 rounded-tl-none border-slate-200 hover:shadow-md'
        }`}
      >
        <div className="flex justify-between items-start gap-4 mb-1">
          <h4 className="font-bold text-lg leading-tight">{song.title}</h4>
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${isRight ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-600'}`}>
            {song.endingLetter}
          </span>
        </div>
        <p className={`text-sm opacity-90 italic ${isRight ? 'text-rose-100' : 'text-slate-500'}`}>
          {song.movie} ({song.year})
        </p>

        {song.warning && (
          <div className={`mt-2 flex items-center gap-1 text-[10px] font-medium ${isRight ? 'text-amber-200' : 'text-amber-600'}`}>
            <AlertCircle className="w-3 h-3" />
            <span>{song.warning}</span>
          </div>
        )}

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className={`mt-3 pt-3 border-t ${isRight ? 'border-white/20' : 'border-slate-100'} space-y-3`}>
                <div className="grid grid-cols-2 gap-3 text-[10px]">
                  <div>
                    <span className="opacity-60 block uppercase font-bold mb-0.5">Hero</span>
                    <span className="font-medium">{song.hero}</span>
                  </div>
                  <div>
                    <span className="opacity-60 block uppercase font-bold mb-0.5">Heroine</span>
                    <span className="font-medium">{song.heroine}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="opacity-60 block uppercase font-bold mb-0.5">Music Director</span>
                    <span className="font-medium">{song.musicDirector}</span>
                  </div>
                </div>
                
                {song.lyricsSnippet && (
                  <div className={`p-3 rounded-xl relative ${isRight ? 'bg-black/10' : 'bg-slate-50'}`}>
                    <p className="telugu-text text-sm leading-relaxed pr-8">
                      {song.lyricsSnippet}
                    </p>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        onSpeak(song.lyricsSnippet!);
                      }}
                      className={`absolute right-2 top-2 p-1.5 rounded-full transition-colors ${isRight ? 'hover:bg-white/20 text-white' : 'hover:bg-rose-100 text-rose-500'}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className={`absolute -bottom-1 ${isRight ? '-right-1' : '-left-1'} opacity-0 group-hover:opacity-100 transition-opacity`}>
          {isExpanded ? <ChevronUp className="w-3 h-3 text-slate-400" /> : <ChevronDown className="w-3 h-3 text-slate-400" />}
        </div>
      </div>
      <span className="text-[10px] text-slate-400 mt-1 px-2">
        {gameMode === 'vs_user' 
          ? (idx % 2 === 0 ? 'Player 1' : 'Player 2')
          : (idx % 2 === 0 ? 'You' : 'AI Assistant')}
      </span>
    </motion.div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [gameState, setGameState] = useState<GameState>({
    gameId: null,
    gameMode: 'vs_ai',
    currentCategory: null,
    selectedValue: null,
    history: [],
    lastEndingLetter: null,
    isUserTurn: true,
    score: 0,
    player2Score: 0,
    gameOver: false
  });

  // Sync game state to Firestore
  useEffect(() => {
    if (!gameState.gameId || gameState.gameOver) return;

    const syncGame = async () => {
      try {
        const gameRef = doc(db, 'games', gameState.gameId!);
        await updateDoc(gameRef, {
          score: gameState.score,
          player2Score: gameState.player2Score,
          history: gameState.history.map(s => s.id),
          isUserTurn: gameState.isUserTurn,
          gameOver: gameState.gameOver,
          lastLetter: gameState.lastEndingLetter,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        // Silently fail or log, don't interrupt game
        console.error('Failed to sync game state:', err);
      }
    };

    const timeoutId = setTimeout(syncGame, 1000); // Debounce sync
    return () => clearTimeout(timeoutId);
  }, [gameState.score, gameState.player2Score, gameState.history.length, gameState.isUserTurn, gameState.gameOver, gameState.lastEndingLetter, gameState.gameId]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // Fetch user's game history
  useEffect(() => {
    if (!user) {
      setUserGames([]);
      return;
    }

    const q = query(
      collection(db, 'games'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const games = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUserGames(games);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'games');
    });

    return () => unsubscribe();
  }, [user]);
  const [isRecording, setIsRecording] = useState(false);
  const [categoryValues, setCategoryValues] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [userGames, setUserGames] = useState<any[]>([]);
  const [showGameHistory, setShowGameHistory] = useState(false);
  const [isPlayingAI, setIsPlayingAI] = useState(false);
  const [showDatabase, setShowDatabase] = useState(false);
  const [globalHistory, setGlobalHistory] = useState<Song[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Load global history from Firestore
  useEffect(() => {
    if (!isAuthReady || !user) return;

    const q = query(collection(db, 'songs'), orderBy('createdAt', 'desc'), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const songs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Song[];
      setGlobalHistory(songs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'songs');
    });

    return () => unsubscribe();
  }, [isAuthReady, user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState.history]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login failed", err);
      setError("Failed to sign in with Google.");
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await handleAudioSubmit(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setError(null);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("Could not access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const callAiWithRetry = async (fn: () => Promise<any>, maxRetries = 3, delay = 1000) => {
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (err: any) {
        if (err?.message?.includes('429') || err?.message?.toLowerCase().includes('rate limit')) {
          if (i === maxRetries - 1) throw err;
          await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
          continue;
        }
        throw err;
      }
    }
  };

  const handleAudioSubmit = async (audioBlob: Blob) => {
    setIsLoading(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];

        const prompt = `Listen to this audio clip of a person singing a Telugu song. 
        Identify the song and provide its details in JSON format:
        {
          "isValid": true,
          "title": "song title",
          "movie": "movie name",
          "year": year,
          "hero": "hero",
          "heroine": "heroine",
          "musicDirector": "md",
          "startingLetter": "telugu starting letter",
          "endingLetter": "telugu ending letter",
          "lyricsSnippet": "a short line",
          "warning": "optional warning message (e.g., 'Slightly misspelled but recognized')"
        }
        If you cannot identify the song or it's not a valid Telugu song, return {"isValid": false, "reason": "reason"}.
        The song must start with the letter "${gameState.lastEndingLetter || 'any'}" or any of its guninthams (phonetic variations).
        Be extremely robust: if the user mispronounces, misremembers a few words, or sings slightly incorrectly but the song is clearly recognizable, mark it as valid but provide a "warning" message explaining the correction.
        Consider common song title variations and potential misspellings.
        The song must be related to ${gameState.currentCategory}: ${gameState.selectedValue}.`;

        try {
          const response = await callAiWithRetry(() => ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [
              { text: prompt },
              { inlineData: { mimeType: "audio/webm", data: base64Audio } }
            ],
            config: { responseMimeType: "application/json" }
          }));

          const result = JSON.parse(response.text || '{}');
          processSongResult(result);
        } catch (err: any) {
          console.error("AI Error:", err);
          setError(err?.message?.includes('429') ? "AI is resting (Rate limit exceeded). Please wait a moment." : "Failed to process audio. Try again.");
          setIsLoading(false);
        }
      };
    } catch (err) {
      console.error("Error processing audio:", err);
      setError("Failed to process audio. Please try again.");
      setIsLoading(false);
    }
  };

  const processSongResult = async (result: any) => {
    if (result.isValid) {
      const newSongData = {
        title: result.title,
        movie: result.movie,
        year: result.year,
        hero: result.hero,
        heroine: result.heroine,
        musicDirector: result.musicDirector,
        startingLetter: result.startingLetter,
        endingLetter: result.endingLetter,
        lyricsSnippet: result.lyricsSnippet,
        warning: result.warning,
        addedBy: user?.uid || 'anonymous',
        createdAt: serverTimestamp()
      };

      try {
        const docRef = await addDoc(collection(db, 'songs'), newSongData);
        const newSong: Song = {
          id: docRef.id,
          ...newSongData,
          createdAt: new Date() // Local representation
        };

        setGameState(prev => ({
          ...prev,
          history: [...prev.history, newSong],
          lastEndingLetter: result.endingLetter,
          isUserTurn: !prev.isUserTurn,
          score: prev.isUserTurn ? prev.score + 20 : prev.score,
          player2Score: !prev.isUserTurn ? prev.player2Score + 20 : prev.player2Score
        }));

        setUserInput('');
        
        // AI Turn if in vs_ai mode
        if (gameState.gameMode === 'vs_ai' && gameState.isUserTurn) {
          setTimeout(() => aiTurn(result.endingLetter), 1000);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'songs');
      }
    } else {
      setError(result.reason || "Could not identify the song or it's invalid.");
      setIsLoading(false);
    }
  };

  const selectCategory = async (category: Category | 'random') => {
    setIsLoading(true);
    
    if (category === 'random') {
      setGameState(prev => ({ 
        ...prev, 
        currentCategory: 'alphabet', // Default to alphabet for random
        selectedValue: 'Random Telugu Hits',
        history: [],
        lastEndingLetter: null,
        isUserTurn: true,
        score: 0,
        gameOver: false
      }));
      setIsLoading(false);
      return;
    }

    setGameState(prev => ({ ...prev, currentCategory: category }));
    
    try {
      // Use Gemini to get relevant values for the category
      const prompt = `Provide a list of 10 popular Telugu ${category.replace('_', ' ')}s. 
      If it's year, give years from 2000 to 2026. 
      If it's hero, give top actors. 
      If it's heroine, give top actresses. 
      If it's music_director, give top composers.
      Return only the names as a comma-separated list.`;

      const response = await callAiWithRetry(() => ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      }));

      const values = response.text?.split(',').map(v => v.trim()) || [];
      setCategoryValues(category === 'alphabet' ? TELUGU_ALPHABET : values);
    } catch (err) {
      console.error(err);
      setError("Failed to load options. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const startGame = async (value: string) => {
    const newGameData = {
      userId: user?.uid || 'anonymous',
      mode: gameState.gameMode,
      category: gameState.currentCategory,
      selectedValue: value,
      score: 0,
      player2Score: 0,
      history: [],
      isUserTurn: true,
      gameOver: false,
      lastLetter: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    let newGameId = null;
    try {
      const docRef = await addDoc(collection(db, 'games'), newGameData);
      newGameId = docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'games');
    }

    setGameState(prev => ({ 
      ...prev, 
      gameId: newGameId,
      selectedValue: value,
      history: [],
      lastEndingLetter: null,
      isUserTurn: true,
      score: 0,
      gameOver: false
    }));
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      // Validate the song with Gemini
      const prompt = `Is "${userInput}" a valid Telugu song? 
      If yes, return its details in JSON format: 
      {
        "isValid": true,
        "title": "song title",
        "movie": "movie name",
        "year": year,
        "hero": "hero",
        "heroine": "heroine",
        "musicDirector": "md",
        "startingLetter": "telugu starting letter",
        "endingLetter": "telugu ending letter",
        "lyricsSnippet": "a short line",
        "warning": "optional warning message (e.g., 'Slightly misspelled but recognized')"
      }
      If no, return {"isValid": false, "reason": "reason"}.
      The song must start with the letter "${gameState.lastEndingLetter || 'any'}" or any of its guninthams (phonetic variations).
      Be extremely robust: if the user mispells the song title slightly, uses a common variation, or makes a small error but it is clearly recognizable, mark it as valid but provide a "warning" message explaining the correction.
      Consider common song title variations and potential misspellings.
      The song must be related to ${gameState.currentCategory}: ${gameState.selectedValue}.`;

      const response = await callAiWithRetry(() => ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      }));

      const result = JSON.parse(response.text || '{}');
      processSongResult(result);
    } catch (err: any) {
      console.error(err);
      setError(err?.message?.includes('429') ? "AI is resting (Rate limit exceeded). Please wait a moment." : "Failed to validate song. Try another one.");
      setIsLoading(false);
    }
  };

  const aiTurn = async (startingLetter: string) => {
    setIsLoading(true);
    try {
      const prompt = `Give me a popular Telugu song that starts with the letter "${startingLetter}" or any of its guninthams.
      The song must be related to ${gameState.currentCategory}: ${gameState.selectedValue}.
      Return the details in JSON format:
      {
        "title": "song title",
        "movie": "movie name",
        "year": year,
        "hero": "hero",
        "heroine": "heroine",
        "musicDirector": "md",
        "startingLetter": "${startingLetter}",
        "endingLetter": "telugu ending letter",
        "lyricsSnippet": "a short line"
      }`;

      const response = await callAiWithRetry(() => ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      }));

      const result = JSON.parse(response.text || '{}');
      
      const aiSongData = {
        ...result,
        addedBy: 'ai-assistant',
        createdAt: serverTimestamp()
      };

      try {
        const docRef = await addDoc(collection(db, 'songs'), aiSongData);
        const aiSong: Song = {
          id: docRef.id,
          ...aiSongData,
          createdAt: new Date()
        };

        setGameState(prev => ({
          ...prev,
          history: [...prev.history, aiSong],
          lastEndingLetter: result.endingLetter,
          isUserTurn: true
        }));

        // AI Sings the song
        if (result.lyricsSnippet) {
          speakLyrics(result.lyricsSnippet);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'songs');
      }
    } catch (err) {
      console.error(err);
      // AI gives up
      setGameState(prev => ({ ...prev, gameOver: true }));
    } finally {
      setIsLoading(false);
    }
  };

  const speakLyrics = async (text: string) => {
    setIsPlayingAI(true);
    try {
      const response = await callAiWithRetry(() => ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Sing this Telugu song line melodiously: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      }));

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        // Gemini TTS returns raw PCM (16-bit, mono, 24kHz)
        // We need to wrap it in a WAV header to play it with HTML5 Audio
        const pcmData = atob(base64Audio);
        const buffer = new ArrayBuffer(44 + pcmData.length);
        const view = new DataView(buffer);

        // RIFF chunk descriptor
        view.setUint32(0, 0x52494646, false); // "RIFF"
        view.setUint32(4, 36 + pcmData.length, true); // chunk size
        view.setUint32(8, 0x57415645, false); // "WAVE"

        // fmt sub-chunk
        view.setUint32(12, 0x666d7420, false); // "fmt "
        view.setUint32(16, 16, true); // subchunk1size (16 for PCM)
        view.setUint16(20, 1, true); // audio format (1 for PCM)
        view.setUint16(22, 1, true); // num channels (1 for mono)
        view.setUint32(24, 24000, true); // sample rate (24kHz)
        view.setUint32(28, 24000 * 2, true); // byte rate (SampleRate * NumChannels * BitsPerSample/8)
        view.setUint16(32, 2, true); // block align (NumChannels * BitsPerSample/8)
        view.setUint16(34, 16, true); // bits per sample (16)

        // data sub-chunk
        view.setUint32(36, 0x64617461, false); // "data"
        view.setUint32(40, pcmData.length, true); // subchunk2size

        // Write PCM data
        for (let i = 0; i < pcmData.length; i++) {
          view.setUint8(44 + i, pcmData.charCodeAt(i));
        }

        const blob = new Blob([buffer], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        
        audio.onended = () => {
          setIsPlayingAI(false);
          URL.revokeObjectURL(url);
        };

        audio.onerror = (e) => {
          console.error("Audio playback error:", e);
          setError("Audio playback failed. Please try again.");
          setIsPlayingAI(false);
          URL.revokeObjectURL(url);
        };

        await audio.play().catch(err => {
          console.error("Audio play promise error:", err);
          setIsPlayingAI(false);
        });
      } else {
        setIsPlayingAI(false);
      }
    } catch (err: any) {
      console.error("TTS Error:", err);
      if (err.message?.includes('429') || err.status === 429) {
        setError("AI is resting (Rate limit exceeded). Please wait a moment.");
      } else {
        setError("Failed to generate audio. The AI might be busy.");
      }
      setIsPlayingAI(false);
    }
  };

  const skipTurn = () => {
    if (isLoading || gameState.gameOver) return;

    setGameState(prev => ({
      ...prev,
      score: prev.isUserTurn ? Math.max(0, prev.score - 5) : prev.score,
      player2Score: !prev.isUserTurn ? Math.max(0, prev.player2Score - 5) : prev.player2Score,
      isUserTurn: !prev.isUserTurn
    }));

    if (gameState.gameMode === 'vs_ai' && gameState.isUserTurn) {
      setTimeout(() => aiTurn(gameState.lastEndingLetter || 'any'), 1000);
    }
  };

  const resetGame = () => {
    setGameState({
      gameId: null,
      gameMode: 'vs_ai',
      currentCategory: null,
      selectedValue: null,
      history: [],
      lastEndingLetter: null,
      isUserTurn: true,
      score: 0,
      player2Score: 0,
      gameOver: false
    });
    setCategoryValues([]);
    setError(null);
  };

  const quickRestart = () => {
    if (!gameState.selectedValue) return;
    
    setGameState(prev => ({
      ...prev,
      history: [],
      lastEndingLetter: null,
      isUserTurn: true,
      score: 0,
      player2Score: 0,
      gameOver: false
    }));
    setError(null);
  };

  const downloadData = (data: any[], filename: string, format: 'json' | 'csv') => {
    let content = '';
    let mimeType = '';

    if (format === 'json') {
      content = JSON.stringify(data, null, 2);
      mimeType = 'application/json';
    } else {
      // CSV
      if (data.length === 0) return;
      const headers = Object.keys(data[0]).join(',');
      const rows = data.map(obj => 
        Object.values(obj).map(val => 
          typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val
        ).join(',')
      ).join('\n');
      content = `${headers}\n${rows}`;
      mimeType = 'text/csv';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'Calendar': return <Calendar className="w-6 h-6" />;
      case 'User': return <UserIcon className="w-6 h-6" />;
      case 'UserCircle': return <UserCircle className="w-6 h-6" />;
      case 'Music': return <Music className="w-6 h-6" />;
      case 'Type': return <Type className="w-6 h-6" />;
      default: return <Music className="w-6 h-6" />;
    }
  };

  // --- UI Screens ---

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-rose-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-rose-50 flex flex-col items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white p-10 rounded-[40px] shadow-2xl max-w-sm w-full"
        >
          <div className="w-24 h-24 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-8">
            <Music className="w-12 h-12 text-rose-500" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">Telugu Anthakshari</h1>
          <p className="text-slate-500 mb-10 leading-relaxed">Sign in to start playing and build your Telugu song collection.</p>
          <button 
            onClick={handleLogin}
            className="w-full py-5 bg-rose-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-rose-200 flex items-center justify-center gap-3 hover:bg-rose-600 transition-colors"
          >
            <UserCircle className="w-6 h-6" />
            Sign in with Google
          </button>
        </motion.div>
      </div>
    );
  }

  if (!gameState.currentCategory) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-br from-orange-400 to-rose-500">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
        >
          <div className="mb-8">
            <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto shadow-2xl mb-4">
              <Music className="w-12 h-12 text-rose-500" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Anthakshari</h1>
            <p className="text-rose-100 telugu-text text-lg">తెలుగు సంగీత ప్రపంచం</p>
          </div>

          <div className="flex gap-4 mb-8">
            <button 
              onClick={() => setGameState(prev => ({ ...prev, gameMode: 'vs_ai' }))}
              className={`flex-1 p-4 rounded-2xl flex flex-col items-center gap-2 transition-all ${gameState.gameMode === 'vs_ai' ? 'bg-white text-rose-500 shadow-lg' : 'bg-white/20 text-white'}`}
            >
              <Bot className="w-6 h-6" />
              <span className="font-bold">Vs AI</span>
            </button>
            <button 
              onClick={() => setGameState(prev => ({ ...prev, gameMode: 'vs_user' }))}
              className={`flex-1 p-4 rounded-2xl flex flex-col items-center gap-2 transition-all ${gameState.gameMode === 'vs_user' ? 'bg-white text-rose-500 shadow-lg' : 'bg-white/20 text-white'}`}
            >
              <Users className="w-6 h-6" />
              <span className="font-bold">Vs Friend</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <button
              onClick={() => selectCategory('random')}
              className="flex items-center gap-4 p-4 bg-rose-600 hover:bg-rose-700 rounded-2xl text-white transition-all shadow-lg group"
            >
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                <Shuffle className="w-6 h-6" />
              </div>
              <span className="text-xl font-bold">Random Play</span>
            </button>

            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => selectCategory(cat.id as Category)}
                className="flex items-center gap-4 p-4 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-2xl text-white transition-all border border-white/10 group"
              >
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  {renderIcon(cat.icon)}
                </div>
                <span className="text-xl font-semibold">{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-12 p-6 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/5 text-left">
            <h3 className="text-white font-bold mb-2 flex items-center gap-2">
              <Play className="w-4 h-4" /> How to Play
            </h3>
            <ul className="text-rose-100 text-sm space-y-2 list-disc pl-4">
              <li>Choose a category and a specific value.</li>
              <li>Enter a Telugu song to start the game.</li>
              <li>The next song must start with the last letter of the previous song.</li>
              <li>AI will play against you! Try to keep the chain going.</li>
            </ul>
          </div>
        </motion.div>
      </div>
    </ErrorBoundary>
  );
}

  if (gameState.currentCategory && !gameState.selectedValue) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen bg-slate-50 p-6">
        <header className="flex items-center gap-4 mb-8">
          <button onClick={resetGame} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h2 className="text-2xl font-bold">Select {gameState.currentCategory.replace('_', ' ')}</h2>
        </header>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-[60vh]">
            <div className="w-12 h-12 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-slate-500">Loading options...</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {categoryValues.map((val) => (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                key={val}
                onClick={() => startGame(val)}
                className="p-6 bg-white rounded-2xl shadow-sm border border-slate-200 text-center hover:border-rose-500 hover:text-rose-500 transition-all"
              >
                <span className={`text-lg font-medium ${gameState.currentCategory === 'alphabet' ? 'telugu-text text-2xl' : ''}`}>
                  {val}
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button onClick={resetGame} className="p-2 hover:bg-slate-100 rounded-full">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h3 className="font-bold text-slate-900">{gameState.selectedValue}</h3>
              <p className="text-xs text-slate-500 uppercase tracking-wider">{gameState.currentCategory?.replace('_', ' ')} Mode</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={quickRestart}
              className="p-2 bg-amber-50 text-amber-600 rounded-full hover:bg-amber-100 transition-colors"
              title="Quick Restart (Same Category)"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <div className="relative group/download">
              <button 
                className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                title="Download Game History"
              >
                <Download className="w-4 h-4" />
              </button>
              <div className="absolute right-0 top-full mt-2 w-40 bg-white rounded-xl shadow-xl border border-slate-100 py-2 hidden group-hover/download:block z-20">
                <button 
                  onClick={() => downloadData(gameState.history, 'current_game', 'json')}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2"
                >
                  <Database className="w-3 h-3" /> JSON Format
                </button>
                <button 
                  onClick={() => downloadData(gameState.history, 'current_game', 'csv')}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2"
                >
                  <FileText className="w-3 h-3" /> CSV Format
                </button>
              </div>
            </div>
            <button 
              onClick={() => setShowDatabase(true)}
              className="p-2 bg-rose-50 text-rose-500 rounded-full hover:bg-rose-100 transition-colors"
              title="View Song Database"
            >
              <Database className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setShowGameHistory(true)}
              className="p-2 bg-rose-50 text-rose-500 rounded-full hover:bg-rose-100 transition-colors"
              title="My Game History"
            >
              <History className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 bg-rose-50 px-3 py-1 rounded-full">
              <Trophy className="w-4 h-4 text-rose-500" />
              <div className="flex flex-col items-end">
                <span className="text-[10px] text-slate-500 font-bold uppercase">
                  {gameState.gameMode === 'vs_user' ? 'P1 Score' : 'Score'}
                </span>
                <span className="font-bold text-rose-600 leading-none">{gameState.score}</span>
              </div>
              {gameState.gameMode === 'vs_user' && (
                <div className="flex flex-col items-end border-l border-rose-200 pl-2 ml-2">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">P2 Score</span>
                  <span className="font-bold text-rose-600 leading-none">{gameState.player2Score}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-2xl mx-auto w-full">
        {gameState.history.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Play className="w-8 h-8 text-rose-500" />
            </div>
            <p className="text-slate-500">Start the game by entering a Telugu song!</p>
            {gameState.lastEndingLetter && (
              <p className="mt-2 font-bold text-rose-500 telugu-text text-xl">
                Start with: {gameState.lastEndingLetter}
              </p>
            )}
          </div>
        )}

        <AnimatePresence>
          {gameState.history.map((song, idx) => (
            <SongItem 
              key={song.id} 
              song={song} 
              idx={idx} 
              gameMode={gameState.gameMode} 
              onSpeak={speakLyrics} 
            />
          ))}
        </AnimatePresence>
        <div ref={chatEndRef} />
      </div>

      {/* Error Message */}
      {error && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mb-2 p-3 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100 flex items-center gap-2"
        >
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          {error}
        </motion.div>
      )}

      {/* Game Over Screen */}
      {gameState.gameOver && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-8 w-full max-w-sm text-center shadow-2xl"
          >
            <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Trophy className="w-10 h-10 text-rose-500" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Game Over!</h2>
            <p className="text-slate-500 mb-6">You scored {gameState.score} points</p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={quickRestart}
                className="w-full py-4 bg-amber-500 text-white rounded-2xl font-bold text-lg shadow-lg shadow-amber-200 flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-5 h-5" />
                Quick Restart
              </button>
              <button 
                onClick={resetGame}
                className="w-full py-4 bg-rose-500 text-white rounded-2xl font-bold text-lg shadow-lg shadow-rose-200 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                New Category
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Game History Modal */}
      <AnimatePresence>
        {showGameHistory && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6">
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-2xl h-[80vh] sm:h-[70vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-rose-500 text-white">
                <div className="flex items-center gap-3">
                  <History className="w-6 h-6" />
                  <div>
                    <h2 className="text-xl font-bold">My Game History</h2>
                    <p className="text-xs opacity-80">{userGames.length} recent games</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowGameHistory(false)}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  <ChevronDown className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                {userGames.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <History className="w-12 h-12 mb-2 opacity-20" />
                    <p>No games played yet.</p>
                  </div>
                ) : (
                  userGames.map((game) => (
                    <div key={game.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between group hover:border-rose-300 transition-all">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded ${game.mode === 'vs_ai' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                            {game.mode === 'vs_ai' ? 'VS AI' : 'VS USER'}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {game.updatedAt?.toDate().toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900">{game.selectedValue}</h4>
                        <p className="text-xs text-slate-500 capitalize">{game.category?.replace('_', ' ')}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-3 h-3 text-amber-500" />
                          <span className="font-bold text-rose-600">{game.score}</span>
                        </div>
                        <span className="text-[10px] text-slate-400">{game.history?.length || 0} songs</span>
                        {game.gameOver && <span className="text-[8px] font-bold text-rose-500 uppercase">Game Over</span>}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-slate-100 bg-white">
                <button 
                  onClick={() => setShowGameHistory(false)}
                  className="w-full py-3 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showDatabase && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6">
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-2xl h-[80vh] sm:h-[70vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-rose-500 text-white">
                <div className="flex items-center gap-3">
                  <Database className="w-6 h-6" />
                  <div>
                    <h2 className="text-xl font-bold">Song Retrieval DB</h2>
                    <p className="text-xs opacity-80">{globalHistory.length} songs collected</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowDatabase(false)}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  <ChevronDown className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                {globalHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <History className="w-12 h-12 mb-2 opacity-20" />
                    <p>No songs in database yet.</p>
                  </div>
                ) : (
                  globalHistory.map((song, idx) => (
                    <div key={song.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between group hover:border-rose-300 transition-all">
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-900">{song.title}</h4>
                        <p className="text-xs text-slate-500">{song.movie} • {song.year}</p>
                        <div className="flex gap-2 text-[10px] text-rose-500 font-bold mt-1">
                          <span>{song.hero}</span>
                          <span>•</span>
                          <span>{song.musicDirector}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="telugu-text font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-lg">
                          {song.startingLetter} → {song.endingLetter}
                        </span>
                        <button 
                          onClick={() => speakLyrics(song.lyricsSnippet || song.title)}
                          className="p-2 text-slate-400 hover:text-rose-500 transition-colors"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-slate-100 bg-white flex flex-wrap gap-3">
                <button 
                  onClick={() => downloadData(globalHistory, 'anthakshari_db', 'json')}
                  className="flex-1 min-w-[140px] py-3 bg-slate-100 text-slate-600 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-200 transition-all"
                >
                  <Database className="w-4 h-4" /> Export JSON
                </button>
                <button 
                  onClick={() => downloadData(globalHistory, 'anthakshari_db', 'csv')}
                  className="flex-1 min-w-[140px] py-3 bg-slate-100 text-slate-600 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-200 transition-all"
                >
                  <FileText className="w-4 h-4" /> Export CSV
                </button>
                <button 
                  onClick={() => setShowDatabase(false)}
                  className="w-full py-3 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <div className="bg-white border-t border-slate-200 p-4 pb-8">
        <div className="max-w-2xl mx-auto flex flex-col gap-4">
          {isRecording && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center justify-center gap-3 p-3 bg-rose-50 border border-rose-100 rounded-2xl"
            >
              <div className="w-3 h-3 bg-rose-500 rounded-full animate-ping" />
              <span className="text-rose-600 font-bold animate-pulse">Recording... Sing your song now!</span>
              <button 
                onClick={stopRecording}
                className="ml-auto p-2 bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-200"
              >
                <Square className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          <form onSubmit={handleUserSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                disabled={!gameState.isUserTurn || isLoading || gameState.gameOver || isRecording}
                placeholder={gameState.lastEndingLetter 
                  ? `Enter song starting with ${gameState.lastEndingLetter}...` 
                  : "Enter any Telugu song..."}
                className="w-full pl-4 pr-12 py-4 bg-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all disabled:opacity-50"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Search className="w-5 h-5 text-slate-400" />
                )}
              </div>
            </div>
            
            {!isRecording && (
              <button
                type="button"
                onClick={skipTurn}
                disabled={isLoading || gameState.gameOver}
                className="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-amber-50 hover:text-amber-600 transition-all disabled:opacity-50"
                title="Skip Turn (-5 points)"
              >
                <SkipForward className="w-6 h-6" />
              </button>
            )}

            {!isRecording && (
              <button
                type="button"
                onClick={startRecording}
                disabled={!gameState.isUserTurn || isLoading || gameState.gameOver}
                className="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all disabled:opacity-50"
                title="Record your song"
              >
                <Mic className="w-6 h-6" />
              </button>
            )}

            <button
              type="submit"
              disabled={!gameState.isUserTurn || isLoading || !userInput.trim() || gameState.gameOver || isRecording}
              className="p-4 bg-rose-500 text-white rounded-2xl disabled:opacity-50 shadow-lg shadow-rose-100"
            >
              <Send className="w-6 h-6" />
            </button>
          </form>
        </div>
        <p className="text-[10px] text-center text-slate-400 mt-3 uppercase tracking-widest font-bold">
          {gameState.gameMode === 'vs_user'
            ? (gameState.isUserTurn ? "Player 1's Turn" : "Player 2's Turn")
            : (gameState.isUserTurn ? (isRecording ? "Listening..." : "Your Turn") : "AI is thinking...")}
        </p>
      </div>
    </div>
    </ErrorBoundary>
  );
}
