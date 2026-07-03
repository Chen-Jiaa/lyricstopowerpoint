import React from "react";
import { Sliders, HelpCircle } from "lucide-react";

interface HeaderProps {
  onOpenPromptConfig: () => void;
  onOpenHelp: () => void;
  hasCustomPrompt: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenPromptConfig,
  onOpenHelp,
  hasCustomPrompt,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 text-slate-900 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Title */}
        <div className="flex items-center space-x-3">
          <h1 className="font-bold text-lg text-slate-900 tracking-tight">
            LyricstoSlide
          </h1>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Custom AI Prompt Button */}
          <button
            onClick={onOpenPromptConfig}
            className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              hasCustomPrompt
                ? "bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
            }`}
            title="Configure AI System Prompt"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden md:inline">AI Prompt Settings</span>
            <span className="md:hidden">Prompt</span>
            {hasCustomPrompt && (
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
            )}
          </button>

          {/* Quick Help */}
          <button
            onClick={onOpenHelp}
            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition"
            title="Format Guide & Help"
          >
            <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">How it works</span>
          </button>
        </div>
      </div>
    </header>
  );
};
