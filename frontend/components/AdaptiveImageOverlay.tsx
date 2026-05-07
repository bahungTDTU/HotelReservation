"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

type TextTone = "light" | "dark";
type SampleRegion = "full" | "left" | "bottom" | "center";
type OverlayVariant = "hero" | "bottom" | "full" | "none";

export type AdaptiveImageTone = {
  textTone: TextTone;
  textClassName: string;
  mutedTextClassName: string;
  accentClassName: string;
  badgeClassName: string;
  overlayClassName: string;
};

type AdaptiveImageOverlayProps = {
  src: string;
  alt: string;
  className: string;
  imageClassName?: string;
  overlayVariant?: OverlayVariant;
  sampleRegion?: SampleRegion;
  forcedTextTone?: TextTone;
  children: (tone: AdaptiveImageTone) => ReactNode;
};

const contrastCache = new Map<string, TextTone>();

function getSourceRect(image: HTMLImageElement, sampleRegion: SampleRegion) {
  const width = image.naturalWidth;
  const height = image.naturalHeight;

  if (sampleRegion === "left") {
    return { sx: 0, sy: 0, sw: Math.max(1, Math.round(width * 0.5)), sh: height };
  }

  if (sampleRegion === "bottom") {
    return { sx: 0, sy: Math.round(height * 0.56), sw: width, sh: Math.max(1, Math.round(height * 0.42)) };
  }

  if (sampleRegion === "center") {
    return {
      sx: Math.round(width * 0.18),
      sy: Math.round(height * 0.18),
      sw: Math.max(1, Math.round(width * 0.64)),
      sh: Math.max(1, Math.round(height * 0.64))
    };
  }

  return { sx: 0, sy: 0, sw: width, sh: height };
}

function getTextToneFromImage(image: HTMLImageElement, sampleRegion: SampleRegion): TextTone {
  const sampleWidth = 36;
  const sampleHeight = 36;
  const canvas = document.createElement("canvas");
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return "light";
  }

  const { sx, sy, sw, sh } = getSourceRect(image, sampleRegion);
  context.drawImage(image, sx, sy, sw, sh, 0, 0, sampleWidth, sampleHeight);

  const data = context.getImageData(0, 0, sampleWidth, sampleHeight).data;
  let luminanceTotal = 0;
  let readablePixels = 0;

  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3];
    if (alpha < 128) {
      continue;
    }

    const red = data[index];
    const green = data[index + 1];
    const blue = data[index + 2];
    luminanceTotal += 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    readablePixels += 1;
  }

  if (readablePixels === 0) {
    return "light";
  }

  const averageLuminance = luminanceTotal / readablePixels;
  return averageLuminance > 150 ? "dark" : "light";
}

function getOverlayClassName(textTone: TextTone, overlayVariant: OverlayVariant) {
  if (overlayVariant === "none") {
    return "";
  }

  if (overlayVariant === "hero") {
    return textTone === "dark"
      ? "absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.9),rgba(255,255,255,0.56),rgba(255,255,255,0.22))]"
      : "absolute inset-0 bg-[linear-gradient(115deg,rgba(5,22,30,0.88),rgba(15,118,110,0.52),rgba(5,22,30,0.42))]";
  }

  if (overlayVariant === "full") {
    return textTone === "dark"
      ? "absolute inset-0 bg-white/[0.78] backdrop-blur-[1px]"
      : "absolute inset-0 bg-slate-950/[0.78] backdrop-blur-[1px]";
  }

  return textTone === "dark"
    ? "absolute inset-0 bg-gradient-to-t from-white/90 via-white/[0.34] to-transparent"
    : "absolute inset-0 bg-gradient-to-t from-slate-950/[0.76] via-slate-950/[0.22] to-transparent";
}

function buildTone(textTone: TextTone, overlayVariant: OverlayVariant): AdaptiveImageTone {
  const darkText = textTone === "dark";
  return {
    textTone,
    textClassName: darkText
      ? "text-slate-950 [text-shadow:_0_1px_18px_rgba(255,255,255,0.92)]"
      : "text-white [text-shadow:_0_2px_18px_rgba(0,0,0,0.62)]",
    mutedTextClassName: darkText
      ? "text-slate-700 [text-shadow:_0_1px_16px_rgba(255,255,255,0.9)]"
      : "text-white/90 [text-shadow:_0_2px_16px_rgba(0,0,0,0.56)]",
    accentClassName: darkText
      ? "text-teal-900 [text-shadow:_0_1px_14px_rgba(255,255,255,0.94)]"
      : "text-amber-200 [text-shadow:_0_2px_14px_rgba(0,0,0,0.58)]",
    badgeClassName: darkText
      ? "border-slate-900/10 bg-white/[0.92] text-slate-950 shadow-[0_12px_34px_rgba(15,23,42,0.14)]"
      : "border-white/25 bg-white/[0.16] text-white shadow-[0_20px_80px_rgba(0,0,0,0.22)]",
    overlayClassName: getOverlayClassName(textTone, overlayVariant)
  };
}

export function AdaptiveImageOverlay({
  src,
  alt,
  className,
  imageClassName = "absolute inset-0 h-full w-full object-cover",
  overlayVariant = "bottom",
  sampleRegion = "bottom",
  forcedTextTone,
  children
}: AdaptiveImageOverlayProps) {
  const cacheKey = `${src}::${sampleRegion}`;
  const [textTone, setTextTone] = useState<TextTone>(() => forcedTextTone ?? contrastCache.get(cacheKey) ?? "light");

  useEffect(() => {
    if (forcedTextTone) {
      setTextTone(forcedTextTone);
      return;
    }

    const cachedTone = contrastCache.get(cacheKey);
    if (cachedTone) {
      setTextTone(cachedTone);
      return;
    }

    let cancelled = false;
    const sampleImage = new Image();
    sampleImage.crossOrigin = "anonymous";
    sampleImage.onload = () => {
      if (cancelled) {
        return;
      }

      try {
        const nextTone = getTextToneFromImage(sampleImage, sampleRegion);
        contrastCache.set(cacheKey, nextTone);
        setTextTone(nextTone);
      } catch {
        contrastCache.set(cacheKey, "light");
        setTextTone("light");
      }
    };
    sampleImage.onerror = () => {
      if (!cancelled) {
        contrastCache.set(cacheKey, "light");
        setTextTone("light");
      }
    };
    sampleImage.src = src;

    return () => {
      cancelled = true;
    };
  }, [cacheKey, forcedTextTone, sampleRegion, src]);

  const tone = useMemo(() => buildTone(textTone, overlayVariant), [overlayVariant, textTone]);

  return (
    <div className={className} data-adaptive-image-overlay="true" data-text-tone={textTone}>
      <img src={src} alt={alt} className={imageClassName} />
      {tone.overlayClassName && <div aria-hidden="true" className={tone.overlayClassName} />}
      {children(tone)}
    </div>
  );
}
