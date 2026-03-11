"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AIModelConfig } from "@/types";
import { settingsApi } from "@/lib/api";
import { CheckCircle2, AlertCircle, Loader2, Trash2 } from "lucide-react";

interface ModelCardProps {
  model: AIModelConfig;
  priority: number;
}

export default function ModelCard({ model, priority }: ModelCardProps) {
  const queryClient = useQueryClient();
  const [isTestRunning, setIsTestRunning] = useState(false);
  const [testResult, setTestResult] = useState<{ status: string; latency_ms?: number; error?: string } | null>(null);
  const [showTestResult, setShowTestResult] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteModelMutation = useMutation({
    mutationFn: () => settingsApi.deleteModel(model.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      window.location.reload();
    },
    onError: (error: any) => {
      const errorDetail = error.response?.data?.detail || error.message;
      const msg = errorDetail?.includes("last active model")
        ? "Cannot delete — this is the last active model. Add another model first."
        : `Delete failed: ${errorDetail}`;
      setDeleteError(msg);
      setTimeout(() => setDeleteError(null), 5000);
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: () =>
      settingsApi.updateModel(model.id, { is_active: !model.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
    },
  });

  const handleTest = async () => {
    setIsTestRunning(true);
    setShowTestResult(true);
    try {
      const res = await settingsApi.testModel(model.id);
      setTestResult(res.data);
    } catch (error: any) {
      setTestResult({
        status: "failed",
        error: error?.message || "Test failed",
      });
    } finally {
      setIsTestRunning(false);
    }
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 hover:shadow-lg hover:shadow-blue-500/10 transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          {/* Priority Badge */}
          <div className="flex items-center justify-center w-8 h-8 bg-blue-900/40 text-blue-300 rounded-full font-semibold text-sm border border-blue-700/50">
            {priority}
          </div>

          {/* Model Info */}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-white">{model.display_name}</h3>
              {priority === 1 && (
                <span className="text-xs bg-blue-900/50 text-blue-200 px-2 py-1 rounded border border-blue-700/50">
                  Primary
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {model.provider.charAt(0).toUpperCase() + model.provider.slice(1)} • {model.model_id}
            </p>
          </div>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center gap-2">
          {model.is_active ? (
            <div className="flex items-center gap-1 text-xs text-green-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Active</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <AlertCircle className="w-4 h-4" />
              <span>Inactive</span>
            </div>
          )}
        </div>
      </div>

      {/* Model Parameters */}
      <div className="grid grid-cols-2 gap-4 mb-4 text-xs text-slate-400">
        <div>
          <span className="text-slate-500">Temperature:</span>
          <span className="ml-2 font-medium text-slate-200">{model.temperature}</span>
        </div>
        <div>
          <span className="text-slate-500">Max Tokens:</span>
          <span className="ml-2 font-medium text-slate-200">{model.max_tokens}</span>
        </div>
        <div>
          <span className="text-slate-500">Timeout:</span>
          <span className="ml-2 font-medium text-slate-200">{model.timeout_seconds}s</span>
        </div>
        <div>
          <span className="text-slate-500">API Key:</span>
          <span className="ml-2 font-medium text-slate-200">
            {model.api_key ? "Configured" : "Using env var"}
          </span>
        </div>
      </div>

      {/* Test Result */}
      {showTestResult && testResult && (
        <div
          className={`mb-4 p-3 rounded-md text-xs ${
            testResult.status === "success"
              ? "bg-green-900/30 border border-green-700/50 text-green-300"
              : "bg-red-900/30 border border-red-700/50 text-red-300"
          }`}
        >
          {testResult.status === "success" ? (
            <p>✓ Connection successful ({testResult.latency_ms}ms)</p>
          ) : (
            <p>✗ Connection failed: {testResult.error}</p>
          )}
        </div>
      )}

      {/* Delete Error */}
      {deleteError && (
        <div className="mb-3 p-2.5 rounded-md text-xs bg-red-900/30 border border-red-700/50 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {deleteError}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleTest}
          disabled={isTestRunning}
          className="text-xs px-3 py-1.5 border border-slate-600 rounded hover:bg-slate-700 hover:border-slate-500 disabled:opacity-50 flex items-center gap-1 transition-colors text-slate-200 hover:text-white"
        >
          {isTestRunning ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              Testing
            </>
          ) : (
            "Test"
          )}
        </button>

        <button
          onClick={() => toggleActiveMutation.mutate()}
          disabled={toggleActiveMutation.isPending}
          className="text-xs px-3 py-1.5 border border-slate-600 rounded hover:bg-slate-700 hover:border-slate-500 disabled:opacity-50 transition-colors text-slate-200 hover:text-white"
        >
          {model.is_active ? "Disable" : "Enable"}
        </button>

        <button
          onClick={() => deleteModelMutation.mutate()}
          disabled={deleteModelMutation.isPending}
          className="text-xs px-3 py-1.5 border border-red-700/50 text-red-400 rounded hover:bg-red-900/30 hover:border-red-600 disabled:opacity-50 flex items-center gap-1 transition-colors"
        >
          {deleteModelMutation.isPending ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
            </>
          ) : (
            <>
              <Trash2 className="w-3 h-3" />
              Delete
            </>
          )}
        </button>
      </div>
    </div>
  );
}
