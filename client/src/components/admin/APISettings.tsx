import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Bot, CreditCard, Key, CheckCircle, XCircle, RefreshCw,
  Eye, EyeOff, Save, TestTube, Zap, Settings,
} from 'lucide-react';
import { adminAPI } from '@/lib/api';
import toast from 'react-hot-toast';

interface SettingsState {
  // IA
  aiProvider: string;
  aiModel: string;
  openrouterKey: string;
  openaiKey: string;
  anthropicKey: string;
  googleKey: string;
  // Paiement
  paymentProvider: string;
  stripeSecretKey: string;
  stripePublicKey: string;
  stripeWebhookSecret: string;
  paydunya: any;
  cinetpay: any;
  // Général
  appName: string;
  maintenanceMode: boolean;
  // Status clés
  hasOpenrouterKey?: boolean;
  hasOpenaiKey?: boolean;
  hasAnthropicKey?: boolean;
  hasGoogleKey?: boolean;
  hasStripeKey?: boolean;
}

const AI_PROVIDERS = [
  { id: 'openrouter', name: 'OpenRouter', desc: 'Accès à 200+ modèles', free: true, models: [
    'cognitivecomputations/dolphin-mistral-24b-venice-edition:free',
    'meta-llama/llama-3.3-70b-instruct:free',
    'google/gemma-3-27b-it:free',
    'deepseek/deepseek-r1:free',
    'mistralai/mistral-7b-instruct:free',
    'anthropic/claude-3-haiku',
    'openai/gpt-4o-mini',
    'openai/gpt-4o',
  ]},
  { id: 'openai', name: 'OpenAI', desc: 'GPT-4o, GPT-4o-mini', free: false, models: [
    'gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo',
  ]},
  { id: 'anthropic', name: 'Anthropic Claude', desc: 'Claude 3.5, Claude 3', free: false, models: [
    'claude-haiku-4-5-20251001', 'claude-sonnet-4-6', 'claude-opus-4-6',
  ]},
  { id: 'google', name: 'Google Gemini', desc: 'Gemini 1.5 Flash/Pro', free: false, models: [
    'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash',
  ]},
];

const PAYMENT_PROVIDERS = [
  { id: 'stripe', name: 'Stripe', desc: 'International - Cartes bancaires', icon: '💳' },
  { id: 'paydunya', name: 'PayDunya', desc: 'Afrique de l\'Ouest - Mobile Money', icon: '📱' },
  { id: 'cinetpay', name: 'CinetPay', desc: 'Côte d\'Ivoire, Sénégal, Bénin', icon: '🌍' },
];

export default function APISettings() {
  const [settings, setSettings] = useState<SettingsState>({
    aiProvider: 'openrouter', aiModel: 'cognitivecomputations/dolphin-mistral-24b-venice-edition:free',
    openrouterKey: '', openaiKey: '', anthropicKey: '', googleKey: '',
    paymentProvider: 'stripe', stripeSecretKey: '', stripePublicKey: '', stripeWebhookSecret: '',
    paydunya: {}, cinetpay: {}, appName: 'ArchiVision AI', maintenanceMode: false,
  });
  const [tab, setTab] = useState<'ai' | 'payment' | 'general'>('ai');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({});
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    adminAPI.getSettings().then(r => {
      const d = r.data;
      setSettings(prev => ({ ...prev, ...d }));
    }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminAPI.updateSettings(settings);
      toast.success('Paramètres sauvegardés');
    } catch {
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (provider: string) => {
    const keyMap: Record<string, string> = {
      openrouter: settings.openrouterKey,
      openai: settings.openaiKey,
      anthropic: settings.anthropicKey,
      google: settings.googleKey,
    };
    const key = keyMap[provider];
    if (!key || key.includes('***')) {
      toast.error('Entrez une clé API valide avant de tester');
      return;
    }

    setTesting(provider);
    try {
      const r = await adminAPI.testAI({ provider, apiKey: key, model: settings.aiModel });
      setTestResults(prev => ({ ...prev, [provider]: r.data }));
      if (r.data.success) toast.success(`${provider}: connexion réussie ✓`);
      else toast.error(`${provider}: ${r.data.message}`);
    } catch {
      setTestResults(prev => ({ ...prev, [provider]: { success: false, message: 'Erreur réseau' } }));
    } finally {
      setTesting(null);
    }
  };

  const currentProvider = AI_PROVIDERS.find(p => p.id === settings.aiProvider);
  const hasKeyMap: Record<string, boolean> = {
    openrouter: !!settings.hasOpenrouterKey,
    openai: !!settings.hasOpenaiKey,
    anthropic: !!settings.hasAnthropicKey,
    google: !!settings.hasGoogleKey,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Settings size={20} className="text-brand-400" /> Paramètres API
        </h2>
        <button onClick={handleSave} disabled={saving}
          className="btn-primary flex items-center gap-2 text-sm">
          {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
          Sauvegarder
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-800 rounded-xl p-1 w-fit">
        {[
          { id: 'ai' as const, label: 'IA & Modèles', icon: Bot },
          { id: 'payment' as const, label: 'Paiement', icon: CreditCard },
          { id: 'general' as const, label: 'Général', icon: Settings },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === t.id ? 'bg-brand-500 text-white' : 'text-dark-300 hover:text-white'}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {/* ─── IA Settings ─── */}
      {tab === 'ai' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* Provider actif */}
          <div className="card">
            <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Zap size={14} className="text-brand-400" /> Provider IA actif
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {AI_PROVIDERS.map(p => (
                <button key={p.id} onClick={() => setSettings(s => ({ ...s, aiProvider: p.id, aiModel: p.models[0] }))}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    settings.aiProvider === p.id
                      ? 'border-brand-500 bg-brand-500/10'
                      : 'border-dark-500 hover:border-dark-400 bg-dark-800'
                  }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold">{p.name}</span>
                    {p.free && <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full">FREE</span>}
                  </div>
                  <p className="text-[11px] text-dark-300">{p.desc}</p>
                  {hasKeyMap[p.id] && (
                    <div className="flex items-center gap-1 mt-1">
                      <CheckCircle size={10} className="text-emerald-400" />
                      <span className="text-[10px] text-emerald-400">Clé configurée</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Modèle sélectionné */}
          {currentProvider && (
            <div className="card">
              <h3 className="text-sm font-semibold mb-3">Modèle - {currentProvider.name}</h3>
              <select value={settings.aiModel} onChange={e => setSettings(s => ({ ...s, aiModel: e.target.value }))}
                className="w-full input-field text-sm">
                {currentProvider.models.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <p className="text-xs text-dark-400 mt-1">Modèle utilisé pour la génération de plans et le chat IA</p>
            </div>
          )}

          {/* Clés API */}
          <div className="card space-y-4">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Key size={14} className="text-brand-400" /> Clés API
            </h3>

            {AI_PROVIDERS.map(p => (
              <div key={p.id} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-dark-200">{p.name} API Key</label>
                  <div className="flex items-center gap-2">
                    {testResults[p.id] && (
                      <span className={`text-[10px] flex items-center gap-1 ${testResults[p.id].success ? 'text-emerald-400' : 'text-red-400'}`}>
                        {testResults[p.id].success ? <CheckCircle size={10} /> : <XCircle size={10} />}
                        {testResults[p.id].message}
                      </span>
                    )}
                    <button onClick={() => handleTest(p.id)} disabled={testing === p.id}
                      className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
                      {testing === p.id ? <RefreshCw size={10} className="animate-spin" /> : <TestTube size={10} />}
                      Tester
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <input
                    type={showKeys[p.id] ? 'text' : 'password'}
                    placeholder={hasKeyMap[p.id] ? '••••••••••••••••' : `Clé ${p.name}...`}
                    value={(() => {
                      const keyMap: Record<string, string> = {
                        openrouter: settings.openrouterKey, openai: settings.openaiKey,
                        anthropic: settings.anthropicKey, google: settings.googleKey,
                      };
                      return keyMap[p.id] || '';
                    })()}
                    onChange={e => {
                      const field: Record<string, string> = {
                        openrouter: 'openrouterKey', openai: 'openaiKey',
                        anthropic: 'anthropicKey', google: 'googleKey',
                      };
                      setSettings(s => ({ ...s, [field[p.id]]: e.target.value }));
                    }}
                    className="w-full input-field text-sm pr-10 font-mono text-xs"
                  />
                  <button onClick={() => setShowKeys(k => ({ ...k, [p.id]: !k[p.id] }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-white">
                    {showKeys[p.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ─── Payment Settings ─── */}
      {tab === 'payment' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="card">
            <h3 className="text-sm font-semibold mb-4">Passerelle de paiement active</h3>
            <div className="grid grid-cols-3 gap-3">
              {PAYMENT_PROVIDERS.map(p => (
                <button key={p.id} onClick={() => setSettings(s => ({ ...s, paymentProvider: p.id }))}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    settings.paymentProvider === p.id
                      ? 'border-brand-500 bg-brand-500/10'
                      : 'border-dark-500 hover:border-dark-400 bg-dark-800'
                  }`}>
                  <div className="text-2xl mb-2">{p.icon}</div>
                  <div className="text-sm font-semibold">{p.name}</div>
                  <p className="text-[11px] text-dark-300 mt-0.5">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Stripe */}
          {settings.paymentProvider === 'stripe' && (
            <div className="card space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <CreditCard size={14} /> Configuration Stripe
              </h3>
              {[
                { key: 'stripePublicKey', label: 'Clé publique (pk_...)', type: 'text' },
                { key: 'stripeSecretKey', label: 'Clé secrète (sk_...)', type: 'password' },
                { key: 'stripeWebhookSecret', label: 'Webhook Secret (whsec_...)', type: 'password' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs font-medium text-dark-200 block mb-1">{f.label}</label>
                  <input type={f.type}
                    placeholder={settings.hasStripeKey && f.key === 'stripeSecretKey' ? '••••••••••••' : f.label}
                    value={(settings as any)[f.key] || ''}
                    onChange={e => setSettings(s => ({ ...s, [f.key]: e.target.value }))}
                    className="w-full input-field text-sm font-mono" />
                </div>
              ))}
            </div>
          )}

          {/* PayDunya */}
          {settings.paymentProvider === 'paydunya' && (
            <div className="card space-y-4">
              <h3 className="text-sm font-semibold">Configuration PayDunya</h3>
              {[
                { key: 'masterKey', label: 'Master Key', type: 'password' },
                { key: 'privateKey', label: 'Private Key', type: 'password' },
                { key: 'publicKey', label: 'Public Key', type: 'text' },
                { key: 'token', label: 'Token', type: 'password' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs font-medium text-dark-200 block mb-1">{f.label}</label>
                  <input type={f.type} placeholder={f.label}
                    value={(settings.paydunya || {})[f.key] || ''}
                    onChange={e => setSettings(s => ({ ...s, paydunya: { ...s.paydunya, [f.key]: e.target.value } }))}
                    className="w-full input-field text-sm font-mono" />
                </div>
              ))}
              <p className="text-xs text-dark-400">Mobile Money, Orange Money, Moov Money, Wave</p>
            </div>
          )}

          {/* CinetPay */}
          {settings.paymentProvider === 'cinetpay' && (
            <div className="card space-y-4">
              <h3 className="text-sm font-semibold">Configuration CinetPay</h3>
              {[
                { key: 'apiKey', label: 'API Key', type: 'password' },
                { key: 'siteId', label: 'Site ID', type: 'text' },
                { key: 'secretKey', label: 'Secret Key', type: 'password' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs font-medium text-dark-200 block mb-1">{f.label}</label>
                  <input type={f.type} placeholder={f.label}
                    value={(settings.cinetpay || {})[f.key] || ''}
                    onChange={e => setSettings(s => ({ ...s, cinetpay: { ...s.cinetpay, [f.key]: e.target.value } }))}
                    className="w-full input-field text-sm font-mono" />
                </div>
              ))}
              <p className="text-xs text-dark-400">CI, Sénégal, Bénin, Togo, Cameroun, Mali, Burkina</p>
            </div>
          )}
        </motion.div>
      )}

      {/* ─── General ─── */}
      {tab === 'general' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="card space-y-4">
            <h3 className="text-sm font-semibold">Paramètres généraux</h3>
            <div>
              <label className="text-xs font-medium text-dark-200 block mb-1">Nom de l'application</label>
              <input type="text" value={settings.appName}
                onChange={e => setSettings(s => ({ ...s, appName: e.target.value }))}
                className="input-field text-sm" />
            </div>
            <div className="flex items-center justify-between p-3 bg-dark-800 rounded-xl">
              <div>
                <p className="text-sm font-medium">Mode maintenance</p>
                <p className="text-xs text-dark-400">Bloque l'accès aux utilisateurs non-admin</p>
              </div>
              <button onClick={() => setSettings(s => ({ ...s, maintenanceMode: !s.maintenanceMode }))}
                className={`w-12 h-6 rounded-full transition-colors ${settings.maintenanceMode ? 'bg-red-500' : 'bg-dark-600'}`}>
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform mx-0.5 ${settings.maintenanceMode ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
