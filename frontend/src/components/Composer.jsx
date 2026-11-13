import { useRef, useState } from "react";
import { ArrowRight, Loader2, Mic } from "lucide-react";
import { useApp } from "@/context/AppContext";

export const Composer = ({ onSubmit, placeholder, busy, testid = "chat", dark, rows = 3 }) => {
  const { t } = useApp();
  const [value, setValue] = useState("");
  const [hint, setHint] = useState(false);
  const ref = useRef(null);

  const submit = async () => {
    const v = value.trim();
    if (!v || busy) return;
    const ok = await onSubmit(v);
    if (ok !== false) setValue("");
  };

  const shell = dark ? "bg-[var(--kb-cream)] border-transparent" : "bg-white border-[#D6CBB5]";

  return (
    <div data-testid={`${testid}-composer`}>
      <div className={`rounded-[20px] border-2 ${shell} focus-within:border-[var(--kb-ochre)] transition-colors p-2`}>
        <textarea
          ref={ref}
          rows={rows}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          data-testid={`${testid}-input-textarea`}
          className="w-full resize-none bg-transparent px-3 pt-2 text-lg leading-relaxed text-[#1A241E] placeholder:text-[#708277] outline-none"
        />
        <div className="flex items-center justify-between gap-2 px-1 pb-1">
          <button
            type="button"
            onClick={() => {
              ref.current?.focus();
              setHint((h) => !h);
            }}
            data-testid={`${testid}-dictation-button`}
            aria-label={t("typeOrDictate")}
            className="kb-press grid place-items-center w-12 h-12 rounded-full bg-[var(--kb-sand)] text-[var(--kb-forest)] hover:bg-[#EFE8DA]"
          >
            <Mic className="w-5 h-5" />
          </button>
          <span className={`flex-1 text-sm leading-snug ${dark ? "text-[#4A5850]" : "text-[#4A5850]"}`}>{t("typeOrDictate")}</span>
          <button
            type="button"
            onClick={submit}
            disabled={!value.trim() || busy}
            data-testid={`${testid}-submit-button`}
            className="kb-press inline-flex items-center gap-2 rounded-full bg-[var(--kb-terracotta)] hover:bg-[#B24E2A] disabled:opacity-40 text-white px-6 h-12 text-lg font-semibold"
          >
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
            {t("send")}
          </button>
        </div>
      </div>
      {hint && (
        <p
          data-testid={`${testid}-dictation-hint`}
          className={`mt-2 rounded-2xl px-4 py-3 text-base leading-relaxed kb-rise ${
            dark ? "bg-white/10 text-[var(--kb-cream)]" : "bg-[#FBEFD9] text-[#6B3A0F]"
          }`}
        >
          <Mic className="inline w-4 h-4 mr-1 -mt-0.5" />
          {t("dictateHint")}
        </p>
      )}
    </div>
  );
};
