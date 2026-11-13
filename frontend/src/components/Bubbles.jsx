import { Sprout } from "lucide-react";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";

export const AssistantBubble = ({ text, children, testid, listenId }) => {
  const { t } = useApp();
  return (
  <div className="flex gap-3 items-start kb-rise" data-testid={testid}>
    <span className="mt-6 shrink-0 grid place-items-center w-10 h-10 rounded-full bg-[var(--kb-forest)] text-[var(--kb-wheat)] ring-4 ring-[var(--kb-sand)]">
      <Sprout className="w-5 h-5" />
    </span>
    <div className="max-w-[92%]">
    <p className="kb-eyebrow text-[var(--kb-sage)] mb-1.5" data-testid="assistant-name">{t("krishiMitra")}</p>
    <div className="kb-card px-5 py-4 rounded-tl-[4px] border-l-[3px] border-l-[var(--kb-leaf)]">
      {text && <p className="text-lg leading-relaxed text-[#1A241E]">{text}</p>}
      {children}
      {text && (
        <div className="mt-3">
          <ListenButton text={text} testid={listenId || "tts-listen-button"} />
        </div>
      )}
    </div>
    </div>
  </div>
  );
};

export const UserBubble = ({ text }) => (
  <div className="flex justify-end kb-rise" data-testid="user-bubble">
    <p className="max-w-[85%] rounded-[18px] rounded-tr-[4px] bg-[var(--kb-leaf)] text-[var(--kb-cream)] px-5 py-3 text-lg leading-relaxed">
      {text}
    </p>
  </div>
);

export const Chip = ({ children, onClick, testid, active }) => (
  <button
    type="button"
    onClick={onClick}
    data-testid={testid}
    className={`kb-press rounded-full border px-4 py-2 text-base font-semibold min-h-[44px] ${
      active
        ? "bg-[var(--kb-forest)] text-[var(--kb-cream)] border-[var(--kb-forest)]"
        : "bg-white text-[var(--kb-forest)] border-[#D6CBB5] hover:border-[var(--kb-leaf)]"
    }`}
  >
    {children}
  </button>
);
