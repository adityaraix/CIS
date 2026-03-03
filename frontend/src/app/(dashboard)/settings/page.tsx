"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/lib/api";
import { AIModelConfig, PlatformSettings } from "@/types";
import ModelsList from "./components/ModelsList";
import AddModelModal from "./components/AddModelModal";
import PlatformSettingsPanel from "./components/PlatformSettingsPanel";
import { AlertCircle, Loader2 } from "lucide-react";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);

  // Load all models
  const { data: models = [], isLoading: modelsLoading } = useQuery({
    queryKey: ["models"],
    queryFn: () =>
      settingsApi.listModels().then((res) => res.data as AIModelConfig[]),
  });

  // Load platform settings
  const { data: platformSettings } = useQuery({
    queryKey: ["platformSettings"],
    queryFn: () =>
      settingsApi.getPlatformSettings().then((res) => res.data as PlatformSettings),
  });

  // Create model mutation
  const createModelMutation = useMutation({
    mutationFn: (data: any) => settingsApi.createModel(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      setShowAddModal(false);
    },
  });

  // Update platform settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: (data: PlatformSettings) => settingsApi.updatePlatformSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platformSettings"] });
    },
  });

  if (modelsLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-2">
          Manage AI models, platform settings, and system configuration.
        </p>
      </div>

      {/* AI Models Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">AI Models</h2>
            <p className="text-sm text-gray-600 mt-1">
              Configure and manage AI model providers. Models are used in priority order with automatic failover.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            + Add Model
          </button>
        </div>

        {models.length === 0 ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-amber-900">No models configured</p>
              <p className="text-sm text-amber-800 mt-1">
                Add at least one AI model to enable AI features.
              </p>
            </div>
          </div>
        ) : (
          <ModelsList
            models={models}
            onModelsReordered={() =>
              queryClient.invalidateQueries({ queryKey: ["models"] })
            }
          />
        )}
      </div>

      {/* Platform Settings Section */}
      {platformSettings && (
        <PlatformSettingsPanel
          initialSettings={platformSettings}
          onSave={(settings) => updateSettingsMutation.mutate(settings)}
          isLoading={updateSettingsMutation.isPending}
        />
      )}

      {/* Add Model Modal */}
      {showAddModal && (
        <AddModelModal
          onClose={() => setShowAddModal(false)}
          onSubmit={(data) => createModelMutation.mutate(data)}
          isLoading={createModelMutation.isPending}
        />
      )}
    </div>
  );
}
