"use client";

import { useState, useEffect } from "react";
import { AIProvider } from "@/types";
import { X, Loader2 } from "lucide-react";

interface AddModelModalProps {
  onClose: () => void;
  onSubmit: (data: any) => void;
  isLoading: boolean;
}

const PROVIDERS: { value: AIProvider; label: string; description: string; icon: string }[] = [
  {
    value: "anthropic",
    label: "Anthropic Claude",
    description: "Claude AI models from Anthropic (requires API key)",
    icon: "🤖",
  },
  {
    value: "openai",
    label: "OpenAI GPT",
    description: "GPT models from OpenAI (requires API key)",
    icon: "⚡",
  },
  {
    value: "groq",
    label: "Groq Llama",
    description: "Fast Llama models from Groq (free tier available)",
    icon: "🔥",
  },
  {
    value: "ollama",
    label: "Ollama (Local)",
    description: "Run models locally on your machine (free, no API key needed)",
    icon: "🦙",
  },
];

const MODEL_EXAMPLES: Record<AIProvider, { modelId: string; displayName: string }[]> = {
  anthropic: [
    { modelId: "claude-haiku-4-5-20251001", displayName: "Claude Haiku" },
    { modelId: "claude-3-5-sonnet-20241022", displayName: "Claude 3.5 Sonnet" },
    { modelId: "claude-3-opus-20240229", displayName: "Claude 3 Opus" },
  ],
  openai: [
    { modelId: "gpt-4o-mini", displayName: "GPT-4o Mini" },
    { modelId: "gpt-4-turbo", displayName: "GPT-4 Turbo" },
    { modelId: "gpt-3.5-turbo", displayName: "GPT-3.5 Turbo" },
  ],
  groq: [
    { modelId: "llama-3.1-8b-instant", displayName: "Llama 3.1 8B" },
    { modelId: "mixtral-8x7b-32768", displayName: "Mixtral 8x7B" },
  ],
  ollama: [
    // 💬 Chat Models (Fast & Reliable)
    { modelId: "qwen3:8b", displayName: "Qwen 3 8B (⭐ FASTEST)" },
    { modelId: "mistral-nemo:latest", displayName: "Mistral Nemo (Balanced)" },
    { modelId: "llama3.1:8b", displayName: "Llama 3.1 8B (Reliable)" },
    { modelId: "qwen2.5:14b", displayName: "Qwen 2.5 14B (Best Quality)" },
    { modelId: "llama2:13b", displayName: "Llama 2 13B (Stable)" },
    { modelId: "gemma3:4b", displayName: "Gemma 3 4B (Lightweight)" },
    { modelId: "gpt-oss:20b", displayName: "GPT-OSS 20B (Detailed)" },
    // 🔬 Reasoning & Coding
    { modelId: "deepseek-r1:14b", displayName: "DeepSeek R1 14B (Reasoning)" },
    { modelId: "qwen2.5-coder:14b", displayName: "Qwen 2.5 Coder 14B (Code)" },
    { modelId: "qwen2.5-coder:latest", displayName: "Qwen 2.5 Coder Latest (Code)" },
    { modelId: "ishumilin/deepseek-r1-coder-tools:14b", displayName: "DeepSeek R1 Coder Tools (Advanced)" },
    // 👁️ Vision Models
    { modelId: "llama3.2-vision:11b", displayName: "Llama 3.2 Vision 11B (Images)" },
    { modelId: "llama3.2-vision:latest", displayName: "Llama 3.2 Vision Latest (Images)" },
    { modelId: "qwen2.5vl:7b", displayName: "Qwen 2.5 Vision 7B (Light Vision)" },
    { modelId: "qwen2.5vl:latest", displayName: "Qwen 2.5 Vision Latest (Light Vision)" },
    { modelId: "llava:latest", displayName: "LLaVA (Vision Model)" },
    // 📊 OCR & Embeddings
    { modelId: "deepseek-ocr:latest", displayName: "DeepSeek OCR (Text Extraction)" },
    { modelId: "bge-m3:latest", displayName: "BGE-M3 (Embeddings/Search)" },
    { modelId: "imcurie/bge-large-en-v1.5:latest", displayName: "BGE Large EN (Embeddings)" },
    // 🔬 Advanced Models
    { modelId: "MHKetbi/DeepSeek-R1-Distill-Llama-8B-NexaQuant:latest", displayName: "DeepSeek R1 Distill Llama 8B" },
  ],
};

export default function AddModelModal({ onClose, onSubmit, isLoading }: AddModelModalProps) {
  const [provider, setProvider] = useState<AIProvider>("anthropic");
  const [displayName, setDisplayName] = useState("");
  const [modelId, setModelId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [priority, setPriority] = useState(2);
  const [temperature, setTemperature] = useState(0.3);
  const [maxTokens, setMaxTokens] = useState(2000);
  const [timeoutSeconds, setTimeoutSeconds] = useState(30);

  // Update timeout based on provider (Ollama needs more time)
  useEffect(() => {
    if (provider === "ollama") {
      setTimeoutSeconds(60);
    } else {
      setTimeoutSeconds(30);
    }
  }, [provider]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName || !modelId) {
      alert("Please fill in all required fields");
      return;
    }

    // For Ollama, endpoint is required
    if (provider === "ollama" && !apiKey) {
      alert("⚠️ For Ollama models, you MUST provide the endpoint URL (e.g., http://10.5.0.15:11434).\n\nWithout it, the system will default to localhost:11434 and won't find your model.");
      return;
    }

    onSubmit({
      provider,
      display_name: displayName,
      model_id: modelId,
      api_key: apiKey || null,
      priority,
      temperature,
      max_tokens: maxTokens,
      timeout_seconds: timeoutSeconds,
      is_active: true,
    });
  };

  const examples = MODEL_EXAMPLES[provider];

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-700">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-slate-800 to-slate-900 border-b border-slate-700 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Add New AI Model</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-700 rounded transition-colors"
          >
            <X className="w-6 h-6 text-slate-400 hover:text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 bg-slate-800/50">
          {/* Provider Selection */}
          <div>
            <label className="block text-sm font-semibold text-slate-100 mb-3">
              AI Provider *
            </label>
            <div className="grid grid-cols-2 md:grid-cols-1 gap-3">
              {PROVIDERS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setProvider(p.value)}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    provider === p.value
                      ? "border-blue-500 bg-blue-900/30 shadow-lg shadow-blue-500/20"
                      : "border-slate-600 hover:border-blue-400 hover:bg-slate-700/50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl">{p.icon}</span>
                    <div className="flex-1">
                      <div className="font-semibold text-white">{p.label}</div>
                      <div className="text-xs text-slate-400 mt-1">{p.description}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-100 mb-1">
              Display Name *
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g., Claude Haiku"
              className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
          </div>

          {/* Model ID */}
          <div>
            <label className="block text-sm font-semibold text-slate-100 mb-1">
              Model ID *
            </label>
            <input
              type="text"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              placeholder="e.g., gpt-4o-mini"
              className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
            {examples.length > 0 && (
              <div className="mt-2 text-xs">
                <span className="text-slate-400">Examples: </span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {examples.map((ex) => (
                    <button
                      key={ex.modelId}
                      type="button"
                      onClick={() => {
                        setModelId(ex.modelId);
                        setDisplayName(ex.displayName);
                      }}
                      className="px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-slate-200 transition-colors border border-slate-600 hover:border-slate-500"
                    >
                      {ex.displayName}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* API Key / Endpoint */}
          <div>
            {provider === "ollama" && (
              <div className="mb-4 p-3 bg-amber-900/30 border border-amber-500/50 rounded-lg">
                <p className="text-xs text-amber-200">
                  <strong>⚠️ Important:</strong> Ollama endpoint is <strong>REQUIRED</strong>. If your Ollama server is on a different machine or port, you MUST provide the endpoint URL. Otherwise, it will default to localhost:11434 and fail to find your models.
                </p>
              </div>
            )}
            <label className="block text-sm font-semibold text-slate-100 mb-1">
              {provider === "ollama" ? "Endpoint *" : "API Key (optional)"}
            </label>
            <input
              type={provider === "ollama" ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                provider === "ollama"
                  ? "e.g., http://10.5.0.15:11434"
                  : "Leave empty to use environment variable"
              }
              className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
            <p className="text-xs text-slate-400 mt-1">
              {provider === "ollama"
                ? "Format: http://[HOST]:[PORT] (e.g., http://192.168.1.100:11434 or http://10.5.0.15:11434)"
                : "If left empty, the system will use the API key from environment variables."}
            </p>
          </div>

          {/* Model Parameters */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-100 mb-1">
                Priority
              </label>
              <input
                type="number"
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value))}
                min="1"
                max="10"
                className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              />
              <p className="text-xs text-slate-400 mt-1">1 = primary, higher = fallback</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-100 mb-1">
                Temperature
              </label>
              <input
                type="number"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                min="0"
                max="2"
                step="0.1"
                className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-100 mb-1">
                Max Tokens
              </label>
              <input
                type="number"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                min="100"
                max="32000"
                className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-100 mb-1">
                Timeout (seconds)
              </label>
              <input
                type="number"
                value={timeoutSeconds}
                onChange={(e) => setTimeoutSeconds(parseInt(e.target.value))}
                min="5"
                max="300"
                className="w-full px-4 py-2 border border-slate-600 rounded-lg bg-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-slate-600 rounded-lg hover:bg-slate-700 font-medium transition-colors text-slate-200 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 font-medium flex items-center justify-center gap-2 transition-colors"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Model"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
