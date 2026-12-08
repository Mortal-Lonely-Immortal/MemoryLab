import React, { useEffect, useState } from 'react';
import { v1, docs, errorText } from '../api';
import { PageHead, Surface, Btn, ErrorBox, Loading, Field, TextInput } from '../components';

export default function ConfigPage() {
  const [tutor, setTutor] = useState(null);
  const [settings, setSettings] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [apiBase, setApiBase] = useState('');
  const [model, setModel] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [t, s] = await Promise.all([
        docs('/tutor/config').catch((e) => ({ error: errorText(e) })),
        v1('/settings').catch((e) => ({ error: errorText(e) })),
      ]);
      setTutor(t || {});
      setSettings(s || {});
      if (t && !t.error) {
        setApiBase(t.api_base || t.baseUrl || '');
        setModel(t.model || '');
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setSaving(true);
    setError('');
    setSaved('');
    try {
      await docs('/tutor/config', {
        method: 'POST',
        body: { api_key: apiKey, api_base: apiBase, model },
        timeout: 30000,
      });
      setApiKey('');
      setSaved('已保存。新配置会在下一次导师对话中生效。');
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHead kicker="CONFIG / MODEL" title="设置" sub="模型连接和当前账号设置。密钥不会在页面上显示明文。" >
        <Btn onClick={load} disabled={loading || saving}>重新读取</Btn>
      </PageHead>

      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {saved ? <div className="ml-chip" style={{ marginBottom: 12 }}>{saved}</div> : null}
      {loading ? <Loading text="正在读取配置" /> : null}

      {!loading ? (
        <div className="ml-grid ml-grid-2">
          <Surface className="ml-card-pad">
            <h2 className="ml-card-title">AI 模型</h2>
            {tutor && tutor.error ? <p className="ml-card-sub">读取失败：{tutor.error}</p> : null}
            <Field label="API Key">
              <TextInput
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="留空表示不修改"
                autoComplete="off"
              />
            </Field>
            <Field label="API Base">
              <TextInput value={apiBase} onChange={(e) => setApiBase(e.target.value)} placeholder="https://…/v1" />
            </Field>
            <Field label="Model">
              <TextInput value={model} onChange={(e) => setModel(e.target.value)} placeholder="模型名称" />
            </Field>
            <div className="ml-actions" style={{ marginTop: 12 }}>
              <Btn primary onClick={save} disabled={saving}>保存模型配置</Btn>
            </div>
          </Surface>

          <Surface className="ml-card-pad">
            <h2 className="ml-card-title">账号设置</h2>
            <div className="ml-rail-row"><span>昵称</span><b>{settings?.nickname || '—'}</b></div>
            <div className="ml-rail-row"><span>时区</span><b>{settings?.timezone || '—'}</b></div>
            <div className="ml-rail-row"><span>每日新卡上限</span><b>{settings?.dailyNewLimit ?? '—'}</b></div>
            <div className="ml-rail-row"><span>每日复习上限</span><b>{settings?.dailyReviewLimit ?? '—'}</b></div>
            <div className="ml-rail-row"><span>目标保持率</span><b>{settings?.desiredRetention != null ? `${Math.round(settings.desiredRetention * 100)}%` : '—'}</b></div>
            <p className="ml-card-sub" style={{ marginTop: 12 }}>
              经典界面还有完整设置页；这里先迁移模型连接和只读账号信息。
            </p>
          </Surface>
        </div>
      ) : null}
    </div>
  );
}
