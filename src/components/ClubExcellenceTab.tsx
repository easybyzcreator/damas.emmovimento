import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Circle,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/apiClient';
import { formatDateTimeBR } from '../utils/brDate';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface ExcellenceLessonClient {
  id: string;
  title: string;
  description?: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  order: number;
  active: boolean;
}

interface ExcellenceQuestionClient {
  id: string;
  question: string;
  options: string[];
}

interface ExcellenceConfigClient {
  enabled: boolean;
  sealName: string;
  sealImage: string;
  introText: string;
  passingScore: number;
  lessons: ExcellenceLessonClient[];
  questions: ExcellenceQuestionClient[];
}

interface ExcellenceProgressClient {
  memberId: string;
  watchedLessonIds: string[];
  sealEarned: boolean;
  sealEarnedAt?: number;
  lastScore?: number;
  attempts: number;
  manualGrant?: boolean;
  updatedAt: number;
}

let ytApiPromise: Promise<void> | null = null;

function ensureYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve();
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      resolve();
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }

    // Safety polling fallback in case the script loaded before callback binding
    const check = window.setInterval(() => {
      if (window.YT && typeof window.YT.Player === 'function') {
        window.clearInterval(check);
        resolve();
      }
    }, 250);
    window.setTimeout(() => window.clearInterval(check), 15000);
  });

  return ytApiPromise;
}

interface TrackedYouTubePlayerProps {
  lesson: ExcellenceLessonClient;
  alreadyWatched: boolean;
  onVerifiedComplete: (lessonId: string, watchedSeconds: number, durationSeconds: number) => Promise<void>;
}

const TrackedYouTubePlayer: React.FC<TrackedYouTubePlayerProps> = ({
  lesson,
  alreadyWatched,
  onVerifiedComplete,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const watchedSecondsRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const submittedRef = useRef<boolean>(alreadyWatched);
  const onCompleteRef = useRef(onVerifiedComplete);
  onCompleteRef.current = onVerifiedComplete;

  const [percentWatched, setPercentWatched] = useState<number>(alreadyWatched ? 100 : 0);
  const [skipWarned, setSkipWarned] = useState<boolean>(false);
  const [savingWatch, setSavingWatch] = useState<boolean>(false);

  useEffect(() => {
    if (alreadyWatched) {
      submittedRef.current = true;
      setPercentWatched(100);
    } else {
      submittedRef.current = false;
      watchedSecondsRef.current = 0;
      lastTimeRef.current = 0;
      setPercentWatched(0);
      setSkipWarned(false);
    }
  }, [lesson.id, alreadyWatched]);

  useEffect(() => {
    let cancelled = false;
    let pollTimer: number | null = null;

    const triggerComplete = async (watched: number, duration: number) => {
      if (submittedRef.current || duration <= 0) return;
      submittedRef.current = true;
      setSavingWatch(true);
      try {
        await onCompleteRef.current(lesson.id, Math.max(watched, duration * 0.86), duration);
        setPercentWatched(100);
      } catch {
        submittedRef.current = false;
      } finally {
        setSavingWatch(false);
      }
    };

    ensureYouTubeIframeApi().then(() => {
      if (cancelled || !hostRef.current || !window.YT?.Player) return;
      hostRef.current.innerHTML = '';
      const mountEl = document.createElement('div');
      hostRef.current.appendChild(mountEl);

      playerRef.current = new window.YT.Player(mountEl, {
        videoId: lesson.youtubeVideoId,
        width: '100%',
        height: '100%',
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onStateChange: (ev) => {
            if (cancelled) return;
            const player = ev.target;
            const state = ev.data;
            const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
            const ENDED = window.YT?.PlayerState?.ENDED ?? 0;

            if (state === PLAYING) {
              try {
                lastTimeRef.current = player.getCurrentTime() || 0;
              } catch {
                lastTimeRef.current = 0;
              }
            } else if (state === ENDED && !submittedRef.current) {
              try {
                const dur = player.getDuration() || 0;
                if (dur > 0 && watchedSecondsRef.current >= dur * 0.82) {
                  void triggerComplete(watchedSecondsRef.current, dur);
                } else if (dur > 0) {
                  setSkipWarned(true);
                  toast.info(
                    'Parece que trechos do vídeo foram pulados. Assista ao vídeo completo para concluir a aula.'
                  );
                }
              } catch {
                // Ignore YT API read errors on unmount
              }
            }
          },
        },
      });

      pollTimer = window.setInterval(() => {
        if (cancelled || !playerRef.current || submittedRef.current) return;
        try {
          const state = playerRef.current.getPlayerState();
          const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
          if (state !== PLAYING) return;

          const current = playerRef.current.getCurrentTime() || 0;
          const duration = playerRef.current.getDuration() || 0;
          if (duration <= 0) return;

          const delta = current - lastTimeRef.current;
          if (delta > 0 && delta <= 2.5) {
            watchedSecondsRef.current = Math.min(duration, watchedSecondsRef.current + delta);
            const pct = Math.min(100, Math.round((watchedSecondsRef.current / (duration * 0.86)) * 100));
            setPercentWatched(pct);
            if (watchedSecondsRef.current >= duration * 0.86) {
              void triggerComplete(watchedSecondsRef.current, duration);
            }
          } else if (delta > 2.5) {
            setSkipWarned(true);
          }
          lastTimeRef.current = current;
        } catch {
          // Ignore transient YT player reads
        }
      }, 500);
    });

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore destroy errors
      }
      playerRef.current = null;
    };
  }, [lesson.id, lesson.youtubeVideoId]);

  return (
    <div className="space-y-3">
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border-2 border-[#0B3B24]/25 shadow-md">
        <div ref={hostRef} className="w-full h-full" />
      </div>

      {/* Anti-skip live playback tracker bar */}
      <div className="rounded-2xl border border-[#0B3B24]/15 bg-[#F5F9F6] px-4 py-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#0C261A] flex items-center gap-1.5">
            {alreadyWatched || percentWatched >= 100 ? (
              <>
                <CheckCircle2 size={15} className="text-[#15803D]" />
                <span>Aula concluída e validada!</span>
              </>
            ) : savingWatch ? (
              <>
                <Loader2 size={14} className="animate-spin text-[#15803D]" />
                <span>Registrando conclusão...</span>
              </>
            ) : (
              <>
                <Play size={14} className="text-[#15803D]" />
                <span>Progresso verificado desta aula</span>
              </>
            )}
          </span>
          <span className="font-extrabold text-[#15803D] tabular-nums">
            {alreadyWatched ? 100 : Math.min(100, percentWatched)}%
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-[#DCE9E1] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#25D366] transition-all duration-300"
            style={{ width: `${alreadyWatched ? 100 : Math.min(100, percentWatched)}%` }}
          />
        </div>

        {skipWarned && !alreadyWatched && (
          <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
            <AlertTriangle size={13} className="shrink-0 text-amber-600" />
            <span>
              Avanços rápidos no vídeo não contam no progresso. Assista continuamente até o final para liberar esta aula.
            </span>
          </p>
        )}
      </div>
    </div>
  );
};

interface ClubExcellenceTabProps {
  onSealEarned?: () => void;
}

export const ClubExcellenceTab: React.FC<ClubExcellenceTabProps> = ({ onSealEarned }) => {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<ExcellenceConfigClient | null>(null);
  const [progress, setProgress] = useState<ExcellenceProgressClient | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<{
    passed: boolean;
    score: number;
    correctCount: number;
    totalQuestions: number;
    passingScore: number;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.clubGetExcellence();
      setConfig(res.config);
      setProgress(res.progress);
      if (res.config.lessons.length > 0) {
        const watchedSet = new Set(res.progress.watchedLessonIds || []);
        const firstUnwatched = res.config.lessons.find((l) => !watchedSet.has(l.id));
        setSelectedLessonId((prev) =>
          prev && res.config.lessons.some((l) => l.id === prev)
            ? prev
            : firstUnwatched?.id || res.config.lessons[0].id
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar o Selo Damas de Excelência.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLessonCompleted = useCallback(
    async (lessonId: string, watchedSeconds: number, durationSeconds: number) => {
      const res = await api.clubMarkExcellenceLessonWatched(lessonId, watchedSeconds, durationSeconds);
      if (res.progress) {
        setProgress(res.progress);
        toast.success('Aula concluída com sucesso!');
        if (res.progress.sealEarned) {
          toast.success('Parabéns! Você conquistou o Selo Damas de Excelência!');
          onSealEarned?.();
        }
      }
    },
    [onSealEarned]
  );

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    const unanswered = config.questions.filter((q) => answers[q.id] === undefined);
    if (unanswered.length > 0) {
      toast.error(`Responda todas as perguntas antes de enviar (${unanswered.length} restante(s)).`);
      return;
    }

    setSubmittingQuiz(true);
    try {
      const res = await api.clubSubmitExcellenceQuiz(answers);
      setQuizResult({
        passed: res.passed,
        score: res.score,
        correctCount: res.correctCount,
        totalQuestions: res.totalQuestions,
        passingScore: res.passingScore,
      });
      if (res.progress) {
        setProgress(res.progress);
      }
      if (res.passed) {
        toast.success(`Parabéns! ${res.score}% de acerto — Selo Damas de Excelência conquistado!`);
        onSealEarned?.();
      } else {
        toast.error(
          `Você acertou ${res.score}%. O mínimo para o selo é ${res.passingScore}%. Revise as aulas e tente novamente!`
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível enviar o questionário.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border-2 border-[#0B3B24] bg-white p-10 flex flex-col items-center gap-3 shadow-md">
        <Loader2 size={28} className="animate-spin text-[#0B3B24]" />
        <p className="text-xs font-semibold text-[#435D50]">Carregando Selo Damas de Excelência...</p>
      </div>
    );
  }

  if (!config || !progress) {
    return (
      <div className="rounded-3xl border-2 border-[#0B3B24] bg-white p-8 text-center space-y-3 shadow-md">
        <p className="font-serif font-bold text-lg text-[#0C261A]">
          Não foi possível carregar os conteúdos agora.
        </p>
        <button
          type="button"
          onClick={loadData}
          className="px-5 py-2.5 rounded-xl bg-[#0B3B24] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw size={14} />
          <span>Tentar novamente</span>
        </button>
      </div>
    );
  }

  const watchedSet = new Set(progress.watchedLessonIds || []);
  const activeLessons = config.lessons || [];
  const watchedCount = activeLessons.filter((l) => watchedSet.has(l.id)).length;
  const allLessonsWatched = activeLessons.length > 0 && watchedCount >= activeLessons.length;
  const currentLesson =
    activeLessons.find((l) => l.id === selectedLessonId) || activeLessons[0] || null;
  const sealTitle = config.sealName || 'Selo Damas de Excelência';

  return (
    <div className="space-y-6">
      {/* Top Status Hero Card */}
      <div className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] p-5 sm:p-7 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#0B3B24]/20 bg-[#F5F9F6] flex items-center justify-center shrink-0 overflow-hidden p-1.5">
              {config.sealImage ? (
                <img
                  src={config.sealImage}
                  alt={sealTitle}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Award size={36} className="text-[#0B3B24]" />
              )}
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#15803D]">
                <ShieldCheck size={14} />
                <span>Certificação Oficial</span>
              </span>
              <h2 className="font-serif font-bold text-2xl sm:text-3xl text-[#0C261A] leading-tight mt-0.5">
                {sealTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#435D50] mt-1 leading-relaxed">
                {config.introText ||
                  'Assista às aulas completas e conquiste nota mínima no questionário para exibir o selo na Vitrine Pública e no Clube.'}
              </p>
            </div>
          </div>

          {progress.sealEarned ? (
            <div className="shrink-0 px-4 py-2.5 rounded-2xl bg-[#E3F5EA] border border-[#15803D]/40 text-[#0B3B24] flex items-center gap-2">
              <Sparkles size={16} className="text-[#15803D] shrink-0" />
              <div className="text-left">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#15803D]">
                  Selo Conquistado
                </p>
                {progress.sealEarnedAt && (
                  <p className="text-[11px] text-[#3E594C]">
                    Em {formatDateTimeBR(progress.sealEarnedAt)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="shrink-0 px-4 py-2.5 rounded-2xl bg-[#F5F9F6] border border-[#0B3B24]/20 text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#435D50]">
                Seu Progresso
              </p>
              <p className="text-sm font-extrabold text-[#0B3B24]">
                {watchedCount} de {activeLessons.length} aulas assistidas
              </p>
              <p className="text-[11px] text-[#15803D] font-semibold">
                Nota mínima: {config.passingScore}%
              </p>
            </div>
          )}
        </div>

        {progress.sealEarned && (
          <div className="rounded-2xl bg-[#0B3B24] text-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={18} className="text-[#4ADE80] shrink-0" />
              <p className="text-xs sm:text-sm font-semibold leading-snug">
                Parabéns! O <strong>{sealTitle}</strong> já está ativo nos cards da sua marca na Vitrine Pública e aqui no Clube das Membras.
              </p>
            </div>
            {progress.lastScore !== undefined && (
              <span className="text-xs font-extrabold text-[#4ADE80] shrink-0">
                Nota: {progress.lastScore}%
              </span>
            )}
          </div>
        )}
      </div>

      {/* Empty State when Admin hasn't published lessons/quiz yet */}
      {!config.enabled || (activeLessons.length === 0 && config.questions.length === 0) ? (
        <div className="rounded-3xl border-2 border-[#0B3B24] bg-white p-8 text-center space-y-2 shadow-md">
          <h3 className="font-serif font-bold text-xl text-[#0C261A]">
            Aulas em preparação
          </h3>
          <p className="text-sm text-[#435D50] max-w-md mx-auto">
            Em breve a gestão liberará as aulas em vídeo e o questionário oficial para você conquistar o {sealTitle}.
          </p>
        </div>
      ) : (
        <>
          {/* Section 1: Video Lessons with Anti-Skip Watch Verification */}
          {activeLessons.length > 0 && (
            <div className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] p-5 sm:p-6 shadow-md space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#15803D]">
                    Etapa 1 · Aulas Obrigatórias
                  </span>
                  <h3 className="font-serif font-bold text-xl text-[#0C261A]">
                    Assista às aulas completas ({watchedCount}/{activeLessons.length})
                  </h3>
                </div>
                {allLessonsWatched && (
                  <span className="px-3 py-1 rounded-full bg-[#E3F5EA] text-[#15803D] border border-[#15803D]/30 text-xs font-extrabold flex items-center gap-1.5">
                    <CheckCircle2 size={14} />
                    <span>Todas as aulas assistidas</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Lesson List */}
                <div className="space-y-2 lg:col-span-1">
                  {activeLessons.map((lesson, idx) => {
                    const isWatched = watchedSet.has(lesson.id);
                    const isSelected = currentLesson?.id === lesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setSelectedLessonId(lesson.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                          isSelected
                            ? 'bg-[#0B3B24] text-white border-[#0B3B24] shadow-md'
                            : isWatched
                              ? 'bg-[#F2FAF5] text-[#0C261A] border-[#15803D]/35 hover:bg-[#E7F5EC]'
                              : 'bg-white text-[#0C261A] border-[#0B3B24]/18 hover:bg-[#F5F9F6]'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {isWatched ? (
                            <CheckCircle2
                              size={18}
                              className={isSelected ? 'text-[#4ADE80]' : 'text-[#15803D]'}
                            />
                          ) : (
                            <Circle
                              size={18}
                              className={isSelected ? 'text-white/70' : 'text-[#9BB0A5]'}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider block ${
                              isSelected ? 'text-[#4ADE80]' : 'text-[#15803D]'
                            }`}
                          >
                            Aula {idx + 1} · {isWatched ? 'Concluída' : 'Pendente'}
                          </span>
                          <p className="text-sm font-bold leading-snug line-clamp-2 mt-0.5">
                            {lesson.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Active YouTube Tracked Player */}
                <div className="lg:col-span-2 space-y-3">
                  {currentLesson && (
                    <>
                      <div>
                        <h4 className="font-serif font-bold text-lg text-[#0C261A]">
                          {currentLesson.title}
                        </h4>
                        {currentLesson.description && (
                          <p className="text-xs sm:text-sm text-[#435D50] mt-1 leading-relaxed">
                            {currentLesson.description}
                          </p>
                        )}
                      </div>

                      <TrackedYouTubePlayer
                        key={currentLesson.id}
                        lesson={currentLesson}
                        alreadyWatched={watchedSet.has(currentLesson.id)}
                        onVerifiedComplete={handleLessonCompleted}
                      />
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Quiz (Unlocks once ALL active lessons are watched) */}
          {config.questions.length > 0 && (
            <div className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] p-5 sm:p-6 shadow-md space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#15803D]">
                    Etapa 2 · Questionário de Avaliação
                  </span>
                  <h3 className="font-serif font-bold text-xl text-[#0C261A]">
                    Responda para conquistar o selo (mínimo {config.passingScore}% de acerto)
                  </h3>
                </div>
                {progress.attempts > 0 && progress.lastScore !== undefined && (
                  <span className="px-3 py-1 rounded-full bg-[#F5F9F6] border border-[#0B3B24]/20 text-xs font-bold text-[#0B3B24]">
                    Última nota: {progress.lastScore}%
                  </span>
                )}
              </div>

              {activeLessons.length > 0 && !allLessonsWatched && !progress.sealEarned ? (
                <div className="rounded-2xl border-2 border-dashed border-[#0B3B24]/25 bg-[#F6FAF7] p-6 text-center space-y-2">
                  <Lock size={28} className="mx-auto text-[#435D50]" />
                  <h4 className="font-serif font-bold text-lg text-[#0C261A]">
                    Questionário bloqueado
                  </h4>
                  <p className="text-xs sm:text-sm text-[#435D50] max-w-md mx-auto">
                    Assista às <strong>{activeLessons.length - watchedCount} aula(s) restante(s)</strong> completas acima para liberar o questionário automaticamente.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitQuiz} className="space-y-4">
                  {quizResult && (
                    <div
                      className={`rounded-2xl p-4 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        quizResult.passed
                          ? 'bg-[#E3F5EA] border-[#15803D]/50 text-[#0B3B24]'
                          : 'bg-amber-50 border-amber-300 text-amber-950'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-extrabold">
                          {quizResult.passed
                            ? `Aprovada com ${quizResult.score}% de acerto!`
                            : `Você acertou ${quizResult.correctCount} de ${quizResult.totalQuestions} (${quizResult.score}%).`}
                        </p>
                        <p className="text-xs">
                          {quizResult.passed
                            ? `Seu ${sealTitle} foi liberado automaticamente na Vitrine e no Clube.`
                            : `É necessário atingir pelo menos ${quizResult.passingScore}%. Revise as respostas e tente novamente!`}
                        </p>
                      </div>
                      {!quizResult.passed && (
                        <button
                          type="button"
                          onClick={() => {
                            setAnswers({});
                            setQuizResult(null);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#0B3B24] text-white text-xs font-bold cursor-pointer shrink-0"
                        >
                          Refazer Questionário
                        </button>
                      )}
                    </div>
                  )}

                  <div className="space-y-4">
                    {config.questions.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-[#0B3B24]/18 bg-[#F8FBF9] p-4 space-y-3"
                      >
                        <p className="text-sm font-bold text-[#0C261A] leading-snug">
                          <span className="text-[#15803D] mr-1.5">{qIdx + 1}.</span>
                          {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const selected = answers[q.id] === optIdx;
                            return (
                              <label
                                key={optIdx}
                                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all text-xs sm:text-sm ${
                                  selected
                                    ? 'bg-[#0B3B24] text-white border-[#0B3B24] font-semibold'
                                    : 'bg-white text-[#0C261A] border-[#0B3B24]/15 hover:bg-[#EFF6F1]'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`q_${q.id}`}
                                  checked={selected}
                                  onChange={() =>
                                    setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                  }
                                  className="mt-0.5 accent-[#25D366] cursor-pointer shrink-0"
                                />
                                <span className="leading-snug">{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingQuiz}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-[#072616] text-xs font-extrabold uppercase tracking-widest shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all"
                  >
                    {submittingQuiz ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <ShieldCheck size={16} />
                    )}
                    <span>
                      {progress.sealEarned ? 'Refazer Avaliação' : 'Enviar Respostas e Conquistar Selo'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
