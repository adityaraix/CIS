"use client";

import { useState } from "react";
import { PlatformSettings } from "@/types";
import { Save, Loader2, Shield, Clock } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

interface PlatformSettingsPanelProps {
  initialSettings: PlatformSettings;
  onSave: (settings: PlatformSettings) => void;
  isLoading: boolean;
}

export default function PlatformSettingsPanel({
  initialSettings,
  onSave,
  isLoading,
}: PlatformSettingsPanelProps) {
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === "admin";

  const [settings, setSettings] = useState<PlatformSettings>(initialSettings);
  const [hasChanges, setHasChanges] = useState(false);

  const handleChange = (key: keyof PlatformSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    onSave(settings);
    setHasChanges(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-4xl font-black text-white flex items-center gap-3 mb-3">
          <Shield className="w-10 h-10 text-blue-400" />
          🔧 Platform Settings
        </h2>
        <p className="text-xl text-slate-300 font-bold mt-2">
          Configure global platform behavior, security, and policies.
        </p>
      </div>

      {/* PII Detection Card */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border-4 border-amber-500/40 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h3 className="text-4xl font-black text-amber-300 flex items-center gap-3 mb-2">
              🔒 PII Detection & Masking
            </h3>
            <p className="text-xl text-amber-100 mt-3 leading-relaxed font-black">
              Automatically detect and mask personally identifiable information in tickets and calls.
              This includes email addresses, phone numbers, credit card numbers, SSNs, and IBAN codes.
            </p>
          </div>

          {isAdmin ? (
            <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-slate-700 transition-colors flex-shrink-0">
              <input
                type="checkbox"
                checked={settings.pii_detection_enabled}
                onChange={(e) => handleChange("pii_detection_enabled", e.target.checked)}
                className="w-6 h-6 rounded cursor-pointer accent-blue-500"
              />
              <span
                className={`px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                  settings.pii_detection_enabled
                    ? "bg-green-900/40 text-green-200 border border-green-700/50"
                    : "bg-red-900/40 text-red-200 border border-red-700/50"
                }`}
              >
                {settings.pii_detection_enabled ? "✓ Enabled" : "✗ Disabled"}
              </span>
            </label>
          ) : (
            <div
              className={`px-4 py-2 rounded-full text-sm font-bold flex-shrink-0 ${
                settings.pii_detection_enabled
                  ? "bg-green-900/40 text-green-200 border border-green-700/50"
                  : "bg-red-900/40 text-red-200 border border-red-700/50"
              }`}
            >
              {settings.pii_detection_enabled ? "✓ Enabled" : "✗ Disabled"}
            </div>
          )}
        </div>
      </div>

      {/* SLA Settings Card */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border-4 border-blue-500/40 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
        <h3 className="text-4xl font-black text-blue-300 flex items-center gap-3 mb-8">
          <Clock className="w-10 h-10 text-blue-400" />
          ⏱️ SLA Configuration
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* SLA Warning */}
          <div className="bg-slate-700/50 border-4 border-yellow-500/40 rounded-xl p-6">
            <div>
              <label className="block text-2xl font-black text-yellow-300 mb-3">
                ⚠️ Warning Threshold
              </label>
              <p className="text-lg text-yellow-100 mb-4 font-black">
                Show yellow warning when ticket approaches this time limit.
              </p>
            </div>
            {isAdmin ? (
              <div className="relative">
                <input
                  type="number"
                  value={settings.sla_warning_hours}
                  onChange={(e) =>
                    handleChange("sla_warning_hours", parseInt(e.target.value))
                  }
                  min="1"
                  max="168"
                  className="w-full px-5 py-4 border-3 border-yellow-500/40 rounded-lg focus:ring-3 focus:ring-yellow-500 focus:border-transparent bg-slate-700 text-yellow-200 font-black text-2xl"
                />
                <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-lg font-black text-yellow-300">
                  hrs
                </span>
              </div>
            ) : (
              <div className="px-5 py-4 bg-slate-700 border-3 border-yellow-500/40 rounded-lg text-yellow-200 font-black text-2xl text-center">
                {settings.sla_warning_hours} hours
              </div>
            )}
          </div>

          {/* SLA Critical */}
          <div className="bg-slate-700/50 border-4 border-red-500/40 rounded-xl p-6">
            <div>
              <label className="block text-2xl font-black text-red-300 mb-3">
                🚨 Critical Threshold
              </label>
              <p className="text-lg text-red-100 mb-4 font-black">
                Show red critical alert when ticket exceeds this time limit.
              </p>
            </div>
            {isAdmin ? (
              <div className="relative">
                <input
                  type="number"
                  value={settings.sla_critical_hours}
                  onChange={(e) =>
                    handleChange("sla_critical_hours", parseInt(e.target.value))
                  }
                  min="1"
                  max="24"
                  className="w-full px-5 py-4 border-3 border-red-500/40 rounded-lg focus:ring-3 focus:ring-red-500 focus:border-transparent bg-slate-700 text-red-200 font-black text-2xl"
                />
                <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-lg font-black text-red-300">
                  hrs
                </span>
              </div>
            ) : (
              <div className="px-5 py-4 bg-slate-700 border-3 border-red-500/40 rounded-lg text-red-200 font-black text-2xl text-center">
                {settings.sla_critical_hours} hours
              </div>
            )}
          </div>
        </div>

        {/* SLA Info Box */}
        <div className="mt-6 p-5 rounded-xl bg-blue-900/30 border-4 border-blue-500/40">
          <p className="text-base text-blue-200 font-black leading-relaxed">
            💡 <strong>IMPORTANT TIP:</strong> Warning threshold should be HIGHER than critical threshold.
            <br/>
            <span className="block mt-2">Example: Warning = 20 hours | Critical = 4 hours</span>
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      {isAdmin && (
        <div className="flex flex-wrap gap-4 pt-6">
          <button
            onClick={handleSave}
            disabled={!hasChanges || isLoading}
            className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed font-black text-lg transition-all shadow-lg hover:shadow-xl"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Save Settings
              </>
            )}
          </button>

          {hasChanges && (
            <div className="flex items-center px-6 py-4 bg-amber-900/30 border-4 border-amber-500/40 rounded-xl">
              <p className="text-lg font-black text-amber-200">
                ⚠️ You have unsaved changes
              </p>
            </div>
          )}
        </div>
      )}

      {!isAdmin && (
        <div className="p-6 bg-blue-900/30 border-4 border-blue-500/40 rounded-xl">
          <p className="text-lg font-black text-blue-200">
            🔒 You are viewing settings in read-only mode. Only admins can modify these settings.
          </p>
        </div>
      )}
    </div>
  );
}
