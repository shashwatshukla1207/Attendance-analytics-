import {
  AlertCircle,
  Download,
  Film,
  ImagePlus,
  Loader2,
  Play,
  Trash2,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';

type AspectRatio = '16:9' | '9:16';
type VideoDuration = '5s' | '6s' | '8s' | '10s';

export function PhotoToVideoView() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/png');
  const [fileName, setFileName] = useState<string>('');
  const [prompt, setPrompt] = useState<string>(
    'Slow architectural dolly-in with gentle ambient light sweep across the campus scene'
  );
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState<VideoDuration>('6s');
  const [generating, setGenerating] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [resultVideoSrc, setResultVideoSrc] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorBanner(null);

    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setErrorBanner('Please upload a PNG, JPEG, or WebP image.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorBanner('Image must be smaller than 10 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
        setImageMimeType(file.type === 'image/jpg' ? 'image/jpeg' : file.type);
        setFileName(file.name);
        setResultVideoSrc(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!imagePreview || !prompt.trim() || generating) return;

    setErrorBanner(null);
    setResultVideoSrc(null);
    setGenerating(true);

    try {
      const res = await fetch('/api/ai/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePreview,
          mimeType: imageMimeType,
          prompt: prompt.trim(),
          aspectRatio,
          duration,
        }),
      });

      const data = (await res.json()) as {
        videoBase64?: string;
        videoUri?: string;
        mimeType?: string;
        error?: string;
      };

      if (!res.ok) {
        setErrorBanner(data.error || 'Video generation failed.');
        return;
      }

      if (data.videoBase64) {
        const mime = data.mimeType || 'video/mp4';
        setResultVideoSrc(`data:${mime};base64,${data.videoBase64}`);
      } else if (data.videoUri) {
        setResultVideoSrc(data.videoUri);
      } else {
        setErrorBanner('No video payload returned by the generation service.');
      }
    } catch {
      setErrorBanner('Network error while requesting video generation.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-[#A1A1AA]">
              Gemini Omni 1.2 Flash · Interactions Video Engine
            </div>
            <h2 className="mt-1 font-heading text-2xl font-bold text-[#F8FAFC]">
              Photo-to-Video Motion Studio
            </h2>
          </div>
          <span className="text-xs text-[#A1A1AA]">
            720p MP4 · 16:9 Landscape or 9:16 Portrait
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Upload + Motion Parameters */}
        <form onSubmit={handleGenerate} className="lg:col-span-5 glass-card p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#F8FAFC] mb-2">
              1. Reference Photo (PNG, JPEG, or WebP)
            </label>

            {!imagePreview ? (
              <label className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.16] bg-[#101114] px-4 py-10 text-center cursor-pointer hover:border-[#3B82F6]/60 hover:bg-[#141519] transition-colors">
                <ImagePlus className="h-8 w-8 text-[#3B82F6]" />
                <span className="mt-3 text-xs font-semibold text-[#F8FAFC]">
                  Choose a photo to animate
                </span>
                <span className="mt-1 text-[11px] text-[#71717A]">
                  Campus scenes, lab equipment, portraits, or infographics (max 10 MB)
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-[#0B0C0F]">
                <img
                  src={imagePreview}
                  alt={fileName || 'Uploaded reference'}
                  className="w-full max-h-60 object-contain bg-[#09090B]"
                />
                <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#141519] px-3.5 py-2">
                  <span className="text-xs text-[#A1A1AA] truncate">{fileName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setFileName('');
                      setResultVideoSrc(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#F87171] hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="video-motion-prompt"
              className="block text-xs font-semibold text-[#F8FAFC] mb-2"
            >
              2. Camera &amp; Motion Prompt
            </label>
            <textarea
              id="video-motion-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe camera movement, lighting changes, and subject motion..."
              className="w-full rounded-xl border border-white/[0.1] bg-[#101114] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#71717A] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-semibold text-[#F8FAFC] mb-2">
                Aspect Ratio
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['16:9', '9:16'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      aspectRatio === ratio
                        ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#F8FAFC]'
                        : 'border-white/[0.08] bg-[#141519] text-[#A1A1AA] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="video-duration"
                className="block text-xs font-semibold text-[#F8FAFC] mb-2"
              >
                Duration
              </label>
              <select
                id="video-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value as VideoDuration)}
                className="h-[34px] w-full rounded-xl border border-white/[0.08] bg-[#141519] px-3 text-xs font-semibold text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="5s">5 seconds</option>
                <option value="6s">6 seconds</option>
                <option value="8s">8 seconds</option>
                <option value="10s">10 seconds</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!imagePreview || !prompt.trim() || generating}
            className="inline-flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-45 transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Rendering {duration} Video...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>Animate Photo into Video</span>
              </>
            )}
          </button>

          {errorBanner && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-xs text-[#FCA5A5]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#F87171] mt-0.5" />
              <span>{errorBanner}</span>
            </div>
          )}
        </form>

        {/* Right: Video Preview Output */}
        <div className="lg:col-span-7 glass-card p-6 flex flex-col justify-between min-h-[420px]">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
            <div className="text-sm font-heading font-bold text-[#F8FAFC]">
              Generated Video Output
            </div>
            {resultVideoSrc && (
              <a
                href={resultVideoSrc}
                download={`studentiq-motion-${aspectRatio.replace(':', 'x')}.mp4`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#141519] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#3B82F6]"
              >
                <Download className="h-3.5 w-3.5" />
                Download MP4
              </a>
            )}
          </div>

          <div className="flex-1 flex items-center justify-center py-6">
            {generating ? (
              <div className="text-center space-y-3">
                <Loader2 className="h-10 w-10 text-[#3B82F6] animate-spin mx-auto" />
                <div className="text-sm font-semibold text-[#F8FAFC]">
                  Synthesizing {aspectRatio} video motion...
                </div>
                <div className="text-xs text-[#A1A1AA]">
                  Gemini Omni 1.2 Flash is rendering frames at 720p.
                </div>
              </div>
            ) : resultVideoSrc ? (
              <video
                src={resultVideoSrc}
                controls
                autoPlay
                loop
                playsInline
                className={`rounded-2xl border border-white/[0.1] bg-black shadow-2xl ${
                  aspectRatio === '9:16'
                    ? 'max-h-[460px] w-auto'
                    : 'w-full max-h-[440px]'
                }`}
              />
            ) : (
              <div className="text-center max-w-md space-y-2">
                <Film className="h-10 w-10 text-[#71717A] mx-auto" />
                <div className="text-sm font-semibold text-[#F8FAFC]">
                  No video generated yet
                </div>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  Upload a still image, specify your desired camera trajectory and aspect ratio ({aspectRatio}), and click Animate Photo into Video.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
