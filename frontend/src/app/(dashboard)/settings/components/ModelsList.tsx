"use client";

import { useState } from "react";
import { AIModelConfig } from "@/types";
import ModelCard from "./ModelCard";
import { ArrowUp, ArrowDown } from "lucide-react";
import { settingsApi } from "@/lib/api";
import { useMutation } from "@tanstack/react-query";

interface ModelsListProps {
  models: AIModelConfig[];
  onModelsReordered: () => void;
}

export default function ModelsList({ models, onModelsReordered }: ModelsListProps) {
  const [localModels, setLocalModels] = useState<AIModelConfig[]>(models);

  const reorderMutation = useMutation({
    mutationFn: (data: Array<{ id: string; priority: number }>) =>
      settingsApi.reorderModels(data),
    onSuccess: () => {
      onModelsReordered();
    },
  });

  const moveUp = (index: number) => {
    if (index === 0) return;

    const newModels = [...localModels];
    const temp = newModels[index];
    newModels[index] = newModels[index - 1];
    newModels[index - 1] = temp;

    // Update priorities
    const priorityMap = newModels.map((model, idx) => ({
      id: model.id,
      priority: idx + 1,
    }));

    setLocalModels(newModels);
    reorderMutation.mutate(priorityMap);
  };

  const moveDown = (index: number) => {
    if (index === localModels.length - 1) return;

    const newModels = [...localModels];
    const temp = newModels[index];
    newModels[index] = newModels[index + 1];
    newModels[index + 1] = temp;

    // Update priorities
    const priorityMap = newModels.map((model, idx) => ({
      id: model.id,
      priority: idx + 1,
    }));

    setLocalModels(newModels);
    reorderMutation.mutate(priorityMap);
  };

  return (
    <div className="space-y-3">
      {localModels.map((model, index) => (
        <div key={model.id} className="flex items-start gap-3">
          {/* Reorder Controls */}
          <div className="flex flex-col gap-1 pt-1">
            <button
              onClick={() => moveUp(index)}
              disabled={index === 0 || reorderMutation.isPending}
              className="p-1 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
              title="Move up"
            >
              <ArrowUp className="w-4 h-4 text-gray-600" />
            </button>
            <button
              onClick={() => moveDown(index)}
              disabled={index === localModels.length - 1 || reorderMutation.isPending}
              className="p-1 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
              title="Move down"
            >
              <ArrowDown className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {/* Model Card */}
          <div className="flex-1">
            <ModelCard model={model} priority={index + 1} />
          </div>
        </div>
      ))}
    </div>
  );
}
