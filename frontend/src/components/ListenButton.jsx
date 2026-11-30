import { useEffect, useRef, useState } from "react";
import { Loader2, Volume2, Square } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useApp } from "@/context/AppContext";

const cache = new Map();

export const ListenButton = ({ text, testid = "tts-listen-button", dark }) => {
  const { lang, t } = useApp();
  const [state, setState] = useState("idle");
  const audioRef = useRef(null);

  useEffect(() => () => audioRef.current?.pause(), []);

  const fail = (reason) => {
    toast(t(reason === "credits" ? "voiceCredits" : reason === "not_configured" ? "voiceKeyMissing" : "voiceUnavailable"));
    setState("idle");
  };

  const onClick = async () => {
    if (state === "playing") {
      audioRef.current?.pause();
      setState("idle");
      return;
    }
    if (state === "loading") return;
    const key = `${lang}:${text}`;
    let src = cache.get(key);
    if (!src) {
      setState("loading");
      try {
        const { data } = await api.post("/tts", { text: text.slice(0, 2500), language: lang });
        if (!data.generated) return fail(data.reason);
        src = `data:${data.mime_type};base64,${data.audio_base64}`;
        cache.set(key, src);
      } catch {
        return fail();
      }
    }
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.onended = () => setState("idle");
    audio.onerror = () => fail();
    setState("playing");
    audio.play().catch(() => fail());
  };

  const tone = dark
    ? "bg-white/10 text-[var(--kb-cream)] hover:bg-white/20 border-white/20"
    : "bg-[var(--kb-sand)] text-[var(--kb-forest)] hover:bg-[#EFE8DA] border-[#E0D7C6]";

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testid}
      aria-label={t("listen")}
      className={`kb-press inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold min-h-[38px] ${tone}`}
    >
      {state === "loading" && <Loader2 className="w-4 h-4 animate-spin" />}
      {state === "idle" && <Volume2 className="w-4 h-4" />}
      {state === "playing" && (
        <>
          <span className="kb-wave" aria-hidden="true"><span /><span /><span /></span>
          <Square className="w-3 h-3" />
        </>
      )}
      {state === "playing" ? t("stop") : t("listen")}
    </button>
  );
};
