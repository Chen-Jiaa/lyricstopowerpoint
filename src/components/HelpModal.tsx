import React from "react";
import { X, HelpCircle, Sliders } from "lucide-react";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPromptConfig: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, onOpenPromptConfig }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 text-slate-900 shadow-xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-orange-50 rounded-lg text-orange-600">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-slate-900">How LyricSlide AI Works</h3>
              <p className="text-xs text-slate-500">
                Team guide for generating PowerPoint presentation slides
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps */}
        <div className="mt-4 space-y-3 text-xs text-slate-600">
          <div className="flex items-start space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
              1
            </div>
            <div>
              <h4 className="font-semibold text-slate-800">Input Song Lyrics</h4>
              <p className="text-slate-600 mt-0.5">
                Paste any song lyrics into the input box or upload .txt/.docx files. Each line break
                represents 1 slide.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
              2
            </div>
            <div>
              <h4 className="font-semibold text-slate-800">AI Line-by-Line Formatting</h4>
              <p className="text-slate-600 mt-0.5">
                Gemini AI outputs clean slides on a black background with white text:
              </p>
              <ul className="mt-1 space-y-1 list-disc list-inside text-slate-700 pl-1">
                <li>
                  <strong className="text-orange-700">Chinese Lyrics:</strong> Automatically
                  includes tone-less Pinyin below the lyric text.
                </li>
                <li>
                  <strong className="text-slate-800">English Lyrics:</strong> Generates clean
                  centered single-text-box slides automatically.
                </li>
              </ul>
            </div>
          </div>

          <div className="flex items-start space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
              3
            </div>
            <div>
              <h4 className="font-semibold text-slate-800">Slide Line Editor</h4>
              <p className="text-slate-600 mt-0.5">
                Edit lyric text or Pinyin for any slide line before exporting, reorder slides, or
                add new slide lines.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
              4
            </div>
            <div>
              <h4 className="font-semibold text-slate-800">1-Click PPTX Export / Batch ZIP</h4>
              <p className="text-slate-600 mt-0.5">
                Download a clean `.pptx` PowerPoint presentation containing 1 blank slide at the
                start, lyric slides in the middle, and 1 blank slide at the end. Download multiple
                songs in a single ZIP file.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={() => {
              onClose();
              onOpenPromptConfig();
            }}
            className="text-xs text-orange-600 hover:underline flex items-center space-x-1"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Customize AI Prompt</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 transition shadow-xs"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
