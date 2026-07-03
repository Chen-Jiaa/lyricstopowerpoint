import React, { useState } from "react";
import { X, RotateCcw, Check, Sparkles, AlertCircle } from "lucide-react";
import { DEFAULT_AI_PROMPT } from "../data/sampleSongs";

interface PromptConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  customPrompt: string;
  onSavePrompt: (prompt: string) => void;
}

export const PromptConfigModal: React.FC<PromptConfigModalProps> = ({
  isOpen,
  onClose,
  customPrompt,
  onSavePrompt,
}) => {
  const [promptText, setPromptText] = useState(customPrompt || DEFAULT_AI_PROMPT);
  const [isSaved, setIsSaved] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    onSavePrompt(promptText);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 600);
  };

  const handleReset = () => {
    setPromptText(DEFAULT_AI_PROMPT);
  };

  const presetTemplates = [
    {
      name: "Default Tone-Less Pinyin",
      desc: "Plain Pinyin without tone marks (ni wen wo)",
      text: DEFAULT_AI_PROMPT,
    },
    {
      name: "Force Simplified Chinese + Tone-Less Pinyin",
      desc: "Converts any Traditional characters to Simplified Chinese + Plain Pinyin",
      text: `You are an expert Chinese lyrics formatter for PowerPoint slides.
Task: Parse input song lyrics line by line into PowerPoint slide objects.
Special Instruction: Convert any Traditional Chinese characters into Simplified Chinese characters (简体字).

Output for each line:
- "chinese": Simplified Chinese characters only.
- "pinyin": Plain Pinyin WITHOUT ANY TONE MARKS or accents (e.g. "ni wen wo ai ni you duo shen").
- Keep exactly 1 line of lyrics per slide.`,
    },
    {
      name: "Preserve Traditional Chinese + Tone-Less Pinyin",
      desc: "Keeps Traditional characters (繁體字) + Plain Pinyin",
      text: `You are an expert Chinese lyrics formatter for PowerPoint slides.
Task: Parse input song lyrics line by line into PowerPoint slide objects.
Special Instruction: Keep Traditional Chinese characters (繁體字) exactly as provided in the input.

Output for each line:
- "chinese": Traditional Chinese words for the line.
- "pinyin": Plain Pinyin WITHOUT ANY TONE MARKS or accents (e.g. "ni wen wo ai ni you duo shen").
- Keep exactly 1 line of lyrics per slide.`,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 text-slate-900 shadow-xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-orange-50 rounded-lg text-orange-600">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-slate-900">AI System Prompt Settings</h3>
              <p className="text-xs text-slate-500">
                Customize how Gemini AI parses your team's song lyrics into Chinese & Pinyin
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

        {/* Content */}
        <div className="mt-4 space-y-4">
          {/* Quick Presets */}
          <div>
            <label className="text-xs font-medium text-slate-700 block mb-2">
              Quick Prompt Templates:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {presetTemplates.map((template, idx) => (
                <button
                  key={idx}
                  onClick={() => setPromptText(template.text)}
                  className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-orange-300 rounded-lg text-left transition text-xs group"
                >
                  <div className="font-medium text-slate-800 group-hover:text-orange-600">
                    {template.name}
                  </div>
                  <div className="text-[0.59rem] text-slate-500 mt-0.5 line-clamp-2">
                    {template.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700">
                AI System Prompt Instruction:
              </label>
              <button
                onClick={handleReset}
                className="text-[0.65rem] text-slate-500 hover:text-orange-600 flex items-center space-x-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset to Default</span>
              </button>
            </div>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              rows={6}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 leading-relaxed"
              placeholder="Enter custom AI prompt instructions..."
            />
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start space-x-2 text-xs text-amber-800">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-medium">Team Tip:</span> You can add rules like "Ignore verse
              headers", "Add traditional characters in brackets", or "Capitalize first pinyin
              letters".
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={handleReset}
            className="px-3 py-2 text-xs text-slate-500 hover:text-slate-900 transition"
          >
            Reset
          </button>
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition border border-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-md text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 transition flex items-center space-x-1.5 shadow-xs"
            >
              {isSaved ? (
                <>
                  <Check className="w-4 h-4 text-white" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Prompt</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
