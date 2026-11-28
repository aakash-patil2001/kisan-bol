import { useState } from "react";
import { Beaker, Bug, Droplets, ExternalLink, FlaskConical, Info, Leaf, Play, Sprout, Tractor, Waves, Lightbulb, Cog } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";
import { pick } from "@/lib/i18n";

const ICONS = { droplets: Droplets, flask: FlaskConical, sprout: Sprout, leaf: Leaf, beaker: Beaker, bug: Bug, waves: Waves, tractor: Tractor };

const VideoCard = ({ v, onPlay }) => {
  const { t } = useApp();
  return (
    <article className="group kb-card overflow-hidden flex flex-col" data-testid={`video-card-${v.id}`}>
      <button onClick={() => onPlay(v)} className="relative aspect-video overflow-hidden bg-black" aria-label={t("playVideo")} data-testid={`video-thumb-${v.id}`}>
        <img src={v.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" />
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid place-items-center w-14 h-14 rounded-full bg-[var(--kb-wheat)] text-[var(--kb-forest)] shadow-lg group-hover:scale-110 transition-transform">
            <Play className="w-6 h-6 ml-0.5" fill="currentColor" />
          </span>
        </span>
        {v.duration && <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-xs font-semibold text-white" data-testid={`video-duration-${v.id}`}>{v.duration}</span>}
      </button>
      <div className="p-4 flex flex-col flex-1">
        <h4 className="text-lg font-bold leading-snug text-[var(--kb-forest)]">{v.title}</h4>
        <p className="mt-1 text-sm text-[#4A5850]">{v.source} · {t(`videoLang_${v.lang}`)}</p>
        <button onClick={() => onPlay(v)} data-testid={`video-play-${v.id}-button`}
          className="kb-press mt-auto pt-0 self-start inline-flex items-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-4 h-11 font-semibold mt-3">
          <Play className="w-4 h-4" fill="currentColor" /> {t("playVideo")}
        </button>
      </div>
    </article>
  );
};

const VideoModal = ({ video, onClose, openLabel }) => (
  <Dialog open={!!video} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="max-w-[96vw] sm:max-w-3xl p-0 overflow-hidden bg-black border-0 rounded-[18px] [&>button]:z-10 [&>button]:grid [&>button]:place-items-center [&>button]:w-11 [&>button]:h-11 [&>button]:rounded-full [&>button]:bg-white [&>button]:text-[var(--kb-forest)] [&>button]:opacity-100 [&>button]:right-3 [&>button]:top-3 [&>button_svg]:w-5 [&>button_svg]:h-5" data-testid="video-modal">
      <DialogTitle className="sr-only">{video?.title}</DialogTitle>
      {video && (
        <>
          <div className="aspect-video">
            <iframe title={video.title} className="w-full h-full" data-testid="video-iframe"
              src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0`}
              allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
          <div className="px-5 py-4 bg-[var(--kb-forest)] text-[var(--kb-cream)]">
            <p className="font-semibold leading-snug">{video.title}</p>
            <p className="text-sm text-[var(--kb-cream)]/70">{video.source}</p>
            <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer" data-testid="video-open-youtube-link"
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--kb-wheat)] underline underline-offset-4">
              {openLabel} <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </>
      )}
    </DialogContent>
  </Dialog>
);

const Block = ({ icon: Icon, label, text }) => (
  <div className="flex gap-3">
    <span className="grid place-items-center w-10 h-10 rounded-full bg-[var(--kb-sand)] text-[var(--kb-leaf)] shrink-0"><Icon className="w-5 h-5" /></span>
    <div>
      <p className="font-semibold text-[var(--kb-forest)]">{label}</p>
      <p className="text-base leading-relaxed text-[#4A5850]">{text}</p>
    </div>
  </div>
);

export const TechLibrary = () => {
  const { t, lang, content } = useApp();
  const [active, setActive] = useState(content.topics[0].id);
  const [video, setVideo] = useState(null);
  const topic = content.topics.find((x) => x.id === active);
  const title = pick(topic.title, lang);
  const speech = `${title}. ${pick(topic.summary, lang)} ${pick(topic.why, lang)} ${pick(topic.how, lang)}`;
  return (
    <div data-testid="tech-library">
      <p className="kb-eyebrow text-[#708277] mb-3">{t("topicsLabel")}</p>
      <div className="kb-scroll-x -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap" role="tablist">
        {content.topics.map((tp) => {
          const Icon = ICONS[tp.icon] || Leaf;
          const on = tp.id === active;
          return (
            <button key={tp.id} role="tab" aria-selected={on} onClick={() => setActive(tp.id)} data-testid={`topic-chip-${tp.id}`}
              className={`kb-press shrink-0 inline-flex items-center gap-2 rounded-full border px-4 h-12 text-base font-semibold ${on ? "bg-[var(--kb-forest)] border-[var(--kb-forest)] text-[var(--kb-cream)]" : "bg-white border-[#E0D7C6] text-[var(--kb-forest)] hover:border-[var(--kb-sage)]"}`}>
              <Icon className="w-4 h-4" /> {pick(tp.title, lang)}
            </button>
          );
        })}
      </div>
      <section key={topic.id} className="mt-6 grid lg:grid-cols-[1fr_1.4fr] gap-6 kb-fade" data-testid={`topic-section-${topic.id}`}>
        <div className="kb-card p-6 sm:p-7 h-fit">
          <h3 className="font-display text-3xl sm:text-4xl text-[var(--kb-forest)] leading-tight" data-testid="topic-title">{title}</h3>
          <p className="mt-3 text-xl leading-relaxed text-[#1A241E]">{pick(topic.summary, lang)}</p>
          <div className="mt-5 grid gap-4">
            <Block icon={Lightbulb} label={t("whyUseful")} text={pick(topic.why, lang)} />
            <Block icon={Cog} label={t("howWorks")} text={pick(topic.how, lang)} />
          </div>
          <div className="mt-5"><ListenButton text={speech} testid={`tts-listen-topic-${topic.id}`} /></div>
        </div>
        <div>
          <p className="kb-eyebrow text-[#708277] mb-3">{t("videosTitle")} · {topic.videos.length}</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {topic.videos.map((v) => <VideoCard key={v.id} v={v} onPlay={setVideo} />)}
          </div>
          <p className="mt-4 flex gap-2 text-sm text-[#708277] leading-relaxed"><Info className="w-4 h-4 shrink-0 mt-0.5" /> {t("videoNote")}</p>
        </div>
      </section>
      <VideoModal video={video} onClose={() => setVideo(null)} openLabel={t("openYoutube")} />
    </div>
  );
};
