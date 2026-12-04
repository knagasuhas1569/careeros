import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, MessageSquare, PlusCircle, Send } from 'lucide-react';
import { AILoadingIndicator } from './LoadingSystem';
import { AnimatedAlert, AnimatedButton, TIMING, TRANSITION_EASE } from './PageTransitions';
import type { AgentActionProposal, AgentMessage, StudentProfile } from '../types/career';

interface AgentViewProps {
  profile: StudentProfile;
  selectedCareerTitle: string;
  messages: AgentMessage[];
  pendingPrompt?: string | null;
  onClearPendingPrompt: () => void;
  onSendMessage: (message: string) => Promise<void>;
  onConfirmAddTask: (proposal: AgentActionProposal) => Promise<void> | void;
  addedActionIds: string[];
}

const STARTER_PROMPTS = [
  'What should I learn today?',
  'Which project should I build using C programming?',
  'How can I prepare for my first internship?',
  'Which skills am I missing for my dream career?',
  'Create my weekly learning plan.',
];

export function AgentView({
  profile,
  selectedCareerTitle,
  messages,
  pendingPrompt,
  onClearPendingPrompt,
  onSendMessage,
  onConfirmAddTask,
  addedActionIds,
}: AgentViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const initialCountRef = useRef(messages.length);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [messages, sending, prefersReducedMotion]);

  useEffect(() => {
    if (pendingPrompt) {
      setInput(pendingPrompt);
      onClearPendingPrompt();
    }
  }, [pendingPrompt, onClearPendingPrompt]);

  const handleSubmit = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;
    setError(null);
    setInput('');
    setSending(true);
    try {
      await onSendMessage(clean);
    } catch (err) {
      setInput(clean);
      setError(err instanceof Error ? err.message : 'Unable to reach AI Career Agent.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)] max-h-[820px] rounded-2xl border border-slate-200 dark:border-slate-800/85 bg-white/90 dark:bg-slate-900/60 backdrop-blur-md overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(59,130,246,0.35)]">
            <MessageSquare className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-base font-bold">AI Career Agent</h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Grounded in {profile.fullName.split(' ')[0]}&apos;s saved profile · Track: {selectedCareerTitle || profile.dreamCareer}
            </p>
          </div>
        </div>
      </div>

      {/* Chat Thread */}
      <div
        role="log"
        aria-label="AI Career Agent conversation"
        aria-live="polite"
        className="flex-1 overflow-y-auto p-6 space-y-5"
      >
        {messages.length === 0 ? (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: TIMING.section, ease: TRANSITION_EASE }}
            className="max-w-xl mx-auto py-8 space-y-6 text-center"
          >
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold">
                Ask CareerNova AI Anything
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Your assistant reads your saved education ({profile.educationLevel}), skills, portfolio, and roadmap progress—and asks your confirmation before modifying your roadmap.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {STARTER_PROMPTS.map((q) => (
                <motion.button
                  key={q}
                  type="button"
                  whileHover={prefersReducedMotion ? undefined : { y: -1, scale: 1.02 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={{ duration: 0.16, ease: TRANSITION_EASE }}
                  onClick={() => handleSubmit(q)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-blue-500/60 dark:hover:border-cyan-400/50 hover:text-blue-600 dark:hover:text-cyan-300 hover:shadow-[0_0_14px_rgba(56,189,248,0.14)] transition-all text-left cursor-pointer"
                >
                  {q}
                </motion.button>
              ))}
            </div>
          </motion.div>
        ) : (
          messages.map((msg, idx) => {
            const isNew = idx >= initialCountRef.current;
            return (
              <motion.div
                key={msg.id}
                initial={!isNew || prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.24, ease: TRANSITION_EASE }}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white shadow-[0_6px_20px_rgba(37,99,235,0.22)]'
                      : 'bg-slate-100/95 dark:bg-slate-800/85 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/60'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'assistant' && msg.suggestedActions && msg.suggestedActions.length > 0 && (
                  <div className="mt-2.5 max-w-2xl w-full space-y-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Proposed Roadmap Updates (Confirm to add):
                    </p>
                    {msg.suggestedActions.map((action) => {
                      const added = addedActionIds.includes(action.id);
                      return (
                        <motion.div
                          key={action.id}
                          initial={!isNew || prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, ease: TRANSITION_EASE }}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold">{action.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {action.description} · {action.estimatedTime} · {action.difficulty}
                            </p>
                          </div>
                          <AnimatedButton
                            variant={added ? 'ghost' : 'primary'}
                            size="xs"
                            disabled={added}
                            onClick={() => onConfirmAddTask(action)}
                            leftIcon={
                              added ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                              ) : (
                                <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              )
                            }
                            className={
                              added ? 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400' : ''
                            }
                          >
                            {added ? 'Added' : 'Add to Roadmap'}
                          </AnimatedButton>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            );
          })
        )}

        <AnimatePresence>
          {sending && <AILoadingIndicator key="agent-thinking" text="CareerNova AI is thinking..." />}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      <AnimatedAlert
        message={error}
        className="mx-6 mb-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300"
      />

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(input);
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/50 flex gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about skills, projects, internships, or your weekly plan..."
          aria-label="Message AI Career Agent"
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
        />
        <AnimatedButton
          type="submit"
          variant="primary"
          size="md"
          disabled={sending || !input.trim()}
          loading={sending}
          loadingText="Thinking..."
          leftIcon={<Send className="w-4 h-4" aria-hidden="true" />}
        >
          Send
        </AnimatedButton>
      </form>
    </div>
  );
}
