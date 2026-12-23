"use client";

import { useRef, useState, type FormEvent } from "react";

type Platform = "tiktok" | "instagram";
type PreviewData = {
  platform: Platform;
  canonicalUrl: string;
  embedUrl: string;
  title?: string;
  author?: string;
  thumbnailUrl?: string;
};
type StatusMessage = { kind: "error" | "success" | "info"; text: string };
type IconName =
  | "arrow"
  | "check"
  | "clipboard"
  | "download"
  | "external"
  | "link"
  | "lock"
  | "play"
  | "spark"
  | "upload"
  | "video";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "arrow":
      return <svg {...shared}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case "check":
      return <svg {...shared}><path d="m5 12 4 4L19 6" /></svg>;
    case "clipboard":
      return <svg {...shared}><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5h6M9 10h6M9 14h6" /></svg>;
    case "download":
      return <svg {...shared}><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 17v3h14v-3" /></svg>;
    case "external":
      return <svg {...shared}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></svg>;
    case "link":
      return <svg {...shared}><path d="M10 13a5 5 0 0 0 7.1 0l2-2A5 5 0 0 0 12 3.9l-1.1 1.1" /><path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20.1l1.1-1.1" /></svg>;
    case "lock":
      return <svg {...shared}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3" /></svg>;
    case "play":
      return <svg {...shared}><path d="m9 6 10 6-10 6z" fill="currentColor" stroke="none" /></svg>;
    case "spark":
      return <svg {...shared}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></svg>;
    case "upload":
      return <svg {...shared}><path d="M12 16V4m-5 5 5-5 5 5" /><path d="M5 14v5h14v-5" /></svg>;
    case "video":
      return <svg {...shared}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" /></svg>;
  }
}

function PlatformMark({ platform, compact = false }: { platform: Platform; compact?: boolean }) {
  if (platform === "tiktok") {
    return (
      <span className={`platform-mark tiktok-mark${compact ? " compact" : ""}`} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.2 5.8a5.9 5.9 0 0 1-3.1-3.7V1h-4.2v14.1a2.7 2.7 0 1 1-2.7-2.7c.4 0 .8.1 1.1.2V8.3a7 7 0 1 0 5.8 6.9V8a10 10 0 0 0 5 1.4V5.2c-.7.1-1.3.1-1.9.6Z" />
        </svg>
      </span>
    );
  }

  return (
    <span className={`platform-mark instagram-mark${compact ? " compact" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3.1" y="3.1" width="17.8" height="17.8" rx="5" />
        <circle cx="12" cy="12" r="4.1" />
        <circle cx="17.7" cy="6.7" r=".9" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

function detectPlatform(value: string): Platform | null {
  try {
    const candidate = value.trim();
    if (!candidate) return null;
    const url = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    if (["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"].includes(hostname)) {
      return "tiktok";
    }
    if (["instagram.com", "www.instagram.com", "m.instagram.com", "instagr.am", "www.instagr.am"].includes(hostname)) {
      return "instagram";
    }
  } catch {
    return null;
  }
  return null;
}

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [message, setMessage] = useState<StatusMessage | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const platform = detectPlatform(url);

  async function handlePaste() {
    setMessage(null);
    try {
      if (!navigator.clipboard?.readText) throw new Error("clipboard unavailable");
      const clipboardText = await navigator.clipboard.readText();
      if (!clipboardText.trim()) {
        setMessage({ kind: "info", text: "الحافظة فارغة — انسخ رابط الفيديو أولاً." });
        inputRef.current?.focus();
        return;
      }
      setUrl(clipboardText.trim());
      setPreview(null);
      inputRef.current?.focus();
    } catch {
      inputRef.current?.focus();
      setMessage({ kind: "info", text: "ألصق الرابط في الحقل باستخدام Ctrl+V أو ⌘V." });
    }
  }

  async function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedUrl = url.trim();
    if (!submittedUrl) {
      setMessage({ kind: "error", text: "ألصق رابط الفيديو أولاً حتى نعاينه." });
      inputRef.current?.focus();
      return;
    }

    setIsResolving(true);
    setPreview(null);
    setMessage(null);
    try {
      const response = await fetch("/api/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: submittedUrl }),
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => ({}))) as PreviewData & { error?: string };
      if (!response.ok) {
        setMessage({ kind: "error", text: payload.error ?? "تعذر معاينة هذا الرابط. تحقق من الرابط وحاول مرة أخرى." });
        return;
      }

      setPreview(payload);
      setMessage({ kind: "success", text: "جاهز! عاين الفيديو هنا قبل تنزيله." });
      window.setTimeout(() => {
        previewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    } catch {
      setMessage({ kind: "error", text: "تعذر الاتصال بالخادم. تحقق من اتصالك ثم أعد المحاولة." });
    } finally {
      setIsResolving(false);
    }
  }

  async function handleDownload() {
    if (!preview) return;
    setIsDownloading(true);
    setMessage({ kind: "info", text: "نتحقق من جاهزية التنزيل ونجهّز أفضل جودة متاحة…" });

    try {
      const downloadUrl = `/api/download?url=${encodeURIComponent(preview.canonicalUrl)}`;
      const response = await fetch(downloadUrl, { method: "HEAD", cache: "no-store" });
      if (!response.ok) {
        const encodedMessage = response.headers.get("X-Download-Error");
        let errorText = "تعذر تجهيز التنزيل. حاول مرة أخرى بعد قليل.";
        if (encodedMessage) {
          try {
            errorText = decodeURIComponent(encodedMessage);
          } catch {
            errorText = "تعذر تجهيز التنزيل. حاول مرة أخرى بعد قليل.";
          }
        }
        setMessage({ kind: "error", text: errorText });
        return;
      }

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.rel = "noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setMessage({ kind: "success", text: "بدأ التنزيل — قد يستغرق تجهيز المقاطع الكبيرة لحظات." });
    } catch {
      setMessage({ kind: "error", text: "تعذر الاتصال بخادم التنزيل. حاول مرة أخرى." });
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="app-shell" dir="rtl">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="لقطة - إلى بداية الصفحة">
            <span className="brand-symbol"><Icon name="video" size={21} /></span>
            <span className="brand-name">لَقطة<span>حفظ الفيديو</span></span>
          </a>

          <nav className="main-nav" aria-label="التنقل الرئيسي">
            <a href="#how">كيف يعمل؟</a>
            <a href="#quality">الجودة</a>
            <a href="#faq">الأسئلة الشائعة</a>
          </nav>

          <a className="header-cta" href="#downloader">
            <span>ابدأ الآن</span>
            <Icon name="arrow" size={17} />
          </a>
        </div>
      </header>

      <main id="top">
        <section className="hero-section page-width">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> مقاطعك المفضّلة، محفوظة عندك</div>
            <h1>فيديوك،<br />بدقّته <span>الأصلية.</span></h1>
            <p className="hero-description">
              ألصق رابطاً من TikTok أو Instagram، عاينه أولاً، ثم نزّله بأعلى جودة يوفّرها المصدر.
            </p>

            <div className="download-panel" id="downloader">
              <div className="panel-heading">
                <label htmlFor="video-url">رابط الفيديو</label>
                <span className="public-only"><Icon name="lock" size={13} /> للمحتوى العام فقط</span>
              </div>

              <form onSubmit={handlePreview} className="url-form">
                <div className="url-field" dir="ltr">
                  <span className="url-field-icon"><Icon name="link" size={18} /></span>
                  <input
                    ref={inputRef}
                    id="video-url"
                    type="url"
                    value={url}
                    onChange={(event) => {
                      setUrl(event.target.value);
                      setPreview(null);
                      if (message) setMessage(null);
                    }}
                    placeholder="https://www.tiktok.com/@.../video/..."
                    autoComplete="url"
                    spellCheck={false}
                    aria-label="ألصق رابط فيديو TikTok أو Instagram"
                  />
                  <button className="paste-button" type="button" onClick={handlePaste}>
                    <Icon name="clipboard" size={15} /> لصق
                  </button>
                </div>

                <button className="primary-button" type="submit" disabled={isResolving || isDownloading}>
                  {isResolving ? <span className="spinner" /> : <Icon name="play" size={19} />}
                  <span>{isResolving ? "جارٍ تجهيز المعاينة…" : "معاينة الفيديو"}</span>
                  {!isResolving && <Icon name="arrow" size={17} />}
                </button>
              </form>

              {platform && (
                <div className="detected-platform" aria-live="polite">
                  <span className="detected-platform-label">تم اكتشاف</span>
                  <PlatformMark platform={platform} compact />
                  <span>{platform === "tiktok" ? "TikTok" : "Instagram"}</span>
                </div>
              )}

              {message && (
                <div className={`status-message status-${message.kind}`} role="status" aria-live="polite">
                  <span className="status-icon">
                    {message.kind === "success" ? <Icon name="check" size={16} /> : message.kind === "error" ? "!" : <Icon name="spark" size={15} />}
                  </span>
                  <span>{message.text}</span>
                </div>
              )}

              <div className="panel-footnote">
                <Icon name="lock" size={14} /> لا تسجيل دخول. لا نحفظ روابطك أو ملفاتك.
              </div>
            </div>

            <div className="hero-trust-row">
              <span><i className="trust-check"><Icon name="check" size={12} /></i> بدون إعادة ضغط متعمّدة</span>
              <span><i className="trust-check"><Icon name="check" size={12} /></i> تنزيل مباشر</span>
            </div>
          </div>

          <div className="hero-visual" aria-label="تصميم توضيحي لمعاينة فيديو عالية الجودة">
            <div className="visual-grid" />
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="visual-glow" />
            <div className="quality-float"><Icon name="spark" size={16} /><span>أعلى جودة<br /><b>من المصدر</b></span></div>
            <div className="format-float"><span className="format-dot" /> MP4 <span className="format-divider" /> HD</div>
            <div className="device-card">
              <div className="device-topbar"><span className="device-dots"><i /><i /><i /></span><span>معاينة الفيديو</span><span className="device-more">···</span></div>
              <div className="device-scene">
                <div className="scene-sun" />
                <div className="scene-hill hill-back" />
                <div className="scene-hill hill-front" />
                <div className="scene-glass" />
                <div className="scene-caption"><span className="caption-line" /><span className="caption-line short" /></div>
                <div className="scene-play"><Icon name="play" size={24} /></div>
                <div className="scene-side-icons"><span>♡</span><span>◌</span><span>↗</span></div>
              </div>
              <div className="device-controls"><span className="control-title"><i /> VIDEO READY</span><span className="control-time">00:18 <span>/</span> 00:42</span></div>
              <div className="device-progress"><i /></div>
            </div>
            <div className="visual-caption"><span className="caption-check"><Icon name="check" size={14} /></span> شاهد قبل ما تحفظ</div>
            <span className="visual-star star-one">✳</span>
            <span className="visual-star star-two">✳</span>
          </div>
        </section>

        {preview && (
          <section className="preview-section page-width" ref={previewRef} aria-label="معاينة الفيديو">
            <div className="preview-card">
              <div className="preview-details">
                <div className="preview-platform-label">
                  <PlatformMark platform={preview.platform} compact />
                  <span>{preview.platform === "tiktok" ? "TikTok" : "Instagram"}</span>
                  <span className="preview-live-dot" />
                  <span className="preview-live-text">معاينة مباشرة</span>
                </div>
                <p className="preview-eyebrow">قبل التنزيل</p>
                <h2>{preview.title || "المعاينة جاهزة"}</h2>
                {preview.author && <p className="preview-author">بواسطة <b>{preview.author}</b></p>}
                <p className="preview-description">تحقّق من المقطع في المشغّل الرسمي. إذا كان المقطع عاماً، يمكنك تنزيل أفضل جودة متاحة من المصدر.</p>
                <div className="preview-quality-row">
                  <span className="quality-chip"><Icon name="spark" size={14} /> أعلى جودة متاحة</span>
                  <span className="quality-note">دون إعادة ضغط متعمّدة</span>
                </div>
                <button className="download-button" type="button" onClick={handleDownload} disabled={isDownloading}>
                  {isDownloading ? <span className="spinner spinner-dark" /> : <Icon name="download" size={20} />}
                  <span>{isDownloading ? "جارٍ تجهيز الملف…" : "تنزيل بأعلى جودة"}</span>
                  {!isDownloading && <span className="download-button-arrow"><Icon name="arrow" size={16} /></span>}
                </button>
                <p className="download-disclaimer"><Icon name="lock" size={13} /> نزّل فقط المقاطع التي تملكها أو لديك إذن بحفظها.</p>
                <a className="open-source-link" href={preview.canonicalUrl} target="_blank" rel="noreferrer">
                  فتح المقطع على {preview.platform === "tiktok" ? "TikTok" : "Instagram"} <Icon name="external" size={14} />
                </a>
              </div>

              <div className={`preview-player preview-player-${preview.platform}`}>
                <div className="player-heading"><span><i /> مشغّل المنصة الرسمي</span><span>معاينة آمنة</span></div>
                <div className="player-embed" dir="ltr">
                  <iframe
                    src={preview.embedUrl}
                    title={preview.title || `معاينة فيديو ${preview.platform === "tiktok" ? "TikTok" : "Instagram"}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
                <p className="player-footnote"><Icon name="lock" size={13} /> لا يتم تشغيل المعاينة إلا من مشغّل المنصة نفسه.</p>
              </div>
            </div>
          </section>
        )}

        <section className="benefits-strip page-width" aria-label="مميزات الخدمة">
          <div className="benefit-item"><span className="benefit-icon"><Icon name="spark" size={19} /></span><div><strong>أفضل جودة من المصدر</strong><small>1080p أو أعلى إذا كانت متاحة</small></div></div>
          <span className="benefit-separator" />
          <div className="benefit-item"><span className="benefit-icon"><Icon name="play" size={17} /></span><div><strong>عاين قبل التنزيل</strong><small>تأكد أن هذا هو المقطع الصحيح</small></div></div>
          <span className="benefit-separator" />
          <div className="benefit-item"><span className="benefit-icon"><Icon name="lock" size={18} /></span><div><strong>خصوصيتك أولاً</strong><small>لا حساب ولا حفظ للروابط</small></div></div>
        </section>

        <section id="how" className="how-section page-width">
          <div className="section-heading">
            <span className="section-kicker">سهلة مثل ١، ٢، ٣</span>
            <h2>من الرابط إلى جهازك، <span>ببساطة.</span></h2>
            <p>ما تحتاج حساب، تطبيق إضافي، أو خطوات متعبة.</p>
          </div>
          <div className="steps-grid">
            <article className="step-card">
              <span className="step-number">١</span>
              <span className="step-icon step-icon-link"><Icon name="link" size={21} /></span>
              <h3>انسخ الرابط</h3>
              <p>افتح المقطع على TikTok أو Instagram واضغط «نسخ الرابط».</p>
            </article>
            <article className="step-card">
              <span className="step-number">٢</span>
              <span className="step-icon step-icon-play"><Icon name="play" size={19} /></span>
              <h3>عاين الفيديو</h3>
              <p>ألصق الرابط واضغط معاينة — شاهد المقطع هنا قبل الحفظ.</p>
            </article>
            <article className="step-card">
              <span className="step-number">٣</span>
              <span className="step-icon step-icon-download"><Icon name="download" size={20} /></span>
              <h3>نزّله بأفضل جودة</h3>
              <p>نختار أعلى مسار فيديو وصوت يوفّره المصدر ونجمعهما لك.</p>
            </article>
          </div>
        </section>

        <section id="quality" className="quality-section page-width">
          <div className="quality-card">
            <div className="quality-card-copy">
              <span className="quality-kicker"><Icon name="spark" size={15} /> الجودة الأصلية، مو نسخة مضغوطة</span>
              <h2>نحفظ الجودة.<br /><span>ما نختلقها.</span></h2>
              <p>نختار أفضل مسار فيديو وصوت يتيحه المصدر ونجمّعهما دون إعادة ضغط متعمّدة. إذا كان المقطع متاحاً بدقة أعلى، نطلبها — وإذا لم تكن، لن نرفع دقة نسخة أقل وندّعي غير ذلك.</p>
              <a className="quality-link" href="#downloader">جرّبها على رابطك <Icon name="arrow" size={16} /></a>
            </div>
            <div className="quality-visual" aria-hidden="true">
              <div className="quality-rings"><span /><span /><span /></div>
              <div className="quality-medallion"><Icon name="spark" size={36} /><b>MAX</b><small>AVAILABLE</small></div>
              <div className="quality-label quality-label-top"><span>VIDEO</span><b>BEST</b></div>
              <div className="quality-label quality-label-bottom"><span>AUDIO</span><b>BEST</b></div>
              <span className="quality-star quality-star-a">✳</span>
              <span className="quality-star quality-star-b">✦</span>
            </div>
          </div>
        </section>

        <section id="faq" className="faq-section page-width">
          <div className="faq-intro">
            <span className="section-kicker">معلومة صغيرة</span>
            <h2>عندك سؤال؟</h2>
            <p>إليك أجوبة سريعة قبل ما تبدأ.</p>
            <div className="faq-decoration"><Icon name="spark" size={27} /></div>
          </div>
          <div className="faq-list">
            <details className="faq-item">
              <summary>هل أقدر أحصل على 4K أو أعلى؟<span className="faq-toggle" /></summary>
              <p>إذا كان المصدر يوفّر هذا المستوى، يختار لَقطة أعلى جودة متاحة. لا يمكن إنشاء تفاصيل غير موجودة في الفيديو الأصلي أو رفع الدقة الحقيقية لمقطع أقل جودة.</p>
            </details>
            <details className="faq-item">
              <summary>ليش ما تشتغل روابط الحسابات الخاصة أو Stories؟<span className="faq-toggle" /></summary>
              <p>المعاينة والتنزيل مخصّصان للمقاطع العامة فقط. لا ندعم Stories أو المحتوى المحذوف أو المقيد، ولا نطلب تسجيل دخول أو ملفات تعريف ارتباط للوصول إليه.</p>
            </details>
            <details className="faq-item">
              <summary>هل تحفظون الفيديو أو الرابط؟<span className="faq-toggle" /></summary>
              <p>لا نحفظ الروابط في قاعدة بيانات ولا نحتفظ بنسخة بعد اكتمال التنزيل. يُجهّز الملف مؤقتاً على الخادم ويُحذف بعد إرساله.</p>
            </details>
            <details className="faq-item">
              <summary>هل يمكنني تنزيل أي فيديو؟<span className="faq-toggle" /></summary>
              <p>استخدم الخدمة فقط للمحتوى الذي تملكه أو لديك إذن من صاحبه لحفظه. تقع عليك مسؤولية احترام حقوق النشر وشروط TikTok وInstagram والقوانين المحلية.</p>
            </details>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner page-width">
          <a className="brand footer-brand" href="#top">
            <span className="brand-symbol"><Icon name="video" size={19} /></span>
            <span className="brand-name">لَقطة<span>حفظ الفيديو</span></span>
          </a>
          <p>مصمّم لحفظ ما تملك حق حفظه. <span>✳</span></p>
          <span className="footer-note">© {new Date().getFullYear()} لقطة</span>
        </div>
      </footer>
    </div>
  );
}
