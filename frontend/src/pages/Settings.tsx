import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import { toast } from 'sonner';
import EmailToast from '../components/EmailToast';

export default function Settings() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (token) {
      fetchSettings();
    }
  }, [token]);

  const fetchSettings = async () => {
    const activeToken = localStorage.getItem('token') || token;
    try {
      const res = await fetch('http://localhost:5000/api/settings', {
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (key: string) => {
    if (!settings) return;
    const newValue = !settings[key];
    
    // Dependency check for importantOnly
    if (key === 'importantOnly' && newValue === true) {
      if (!settings.inAppNotifications && !settings.desktopNotifications) {
        alert("Please turn on at least one notification type (In-App or Desktop) before enabling Important Emails Only.");
        return;
      }
    }

    let updatedSettings = { ...settings, [key]: newValue };

    // If we are turning off a notification, check if both are now off
    if (key === 'inAppNotifications' || key === 'desktopNotifications') {
      if (!updatedSettings.inAppNotifications && !updatedSettings.desktopNotifications) {
        // Both are off, so importantOnly must be turned off
        updatedSettings.importantOnly = false;
      }
    }

    setSettings(updatedSettings);

    if (key === 'desktopNotifications' && newValue === true) {
      if ('Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission();
      }
    }
  };

  const handleSelect = (key: string, value: string) => {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
  };

  const saveSettings = async () => {
    const activeToken = localStorage.getItem('token') || token;
    setSaving(true);
    try {
      const res = await fetch('http://localhost:5000/api/settings', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}` 
        },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        if (settings.darkMode) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        alert('Settings saved successfully!');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      <header className="flex justify-between items-center mb-4 shrink-0">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-brand-navy">Settings</h2>
          <p className="text-brand-navy/70 mt-1">Manage your MailMind AI preferences and application behavior.</p>
        </div>
        <button 
          onClick={saveSettings}
          disabled={saving || !settings}
          className="bg-brand-navy hover:bg-brand-navy/90 disabled:opacity-50 text-white font-medium py-2 px-6 rounded-lg transition-all shadow-sm"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </header>

      <div className="bg-white rounded-xl shadow-sm border border-brand-navy/10 flex-1 overflow-y-auto">
        {loading ? (
          <div className="h-full flex items-center justify-center text-brand-navy/50">
            Loading settings...
          </div>
        ) : (
          <div className="p-8 max-w-3xl space-y-10">
            
            <section>
              <h3 className="w-fit text-lg font-semibold text-brand-navy mb-6 p-2 px-4 bg-sky-50 border border-sky-100 rounded-lg shadow-sm">Notifications</h3>
              <div className="space-y-4">
                <ToggleRow 
                  title="In-App Notifications" 
                  description="Receive alerts inside the MailMind AI app for new summaries and account issues."
                  checked={settings?.inAppNotifications}
                  onChange={() => handleToggle('inAppNotifications')}
                />
                <ToggleRow 
                  title="Desktop Notifications" 
                  description="Show browser push notifications when MailMind AI is running in the background."
                  checked={settings?.desktopNotifications}
                  onChange={() => handleToggle('desktopNotifications')}
                />
                <ToggleRow 
                  title="Important Emails Only" 
                  description="Only alert me when an email arrives from a sender I have marked as Important."
                  checked={settings?.importantOnly}
                  onChange={() => handleToggle('importantOnly')}
                />
              </div>
            </section>

            <section>
              <h3 className="w-fit text-lg font-semibold text-brand-navy mb-6 p-2 px-4 bg-sky-50 border border-sky-100 rounded-lg shadow-sm">AI Summarization</h3>
              <div className="space-y-4">
                <ToggleRow 
                  title="Auto-Generate Summaries" 
                  description="Automatically summarize important emails as soon as they arrive."
                  checked={settings?.aiSummaries}
                  onChange={() => handleToggle('aiSummaries')}
                />
                
                <div className="flex justify-between items-center pt-2">
                  <div>
                    <h4 className="font-medium text-brand-navy">Summary Length</h4>
                    <p className="text-sm text-brand-navy/60">Choose how detailed you want your AI summaries to be.</p>
                  </div>
                  <CustomSelect 
                    value={settings?.summaryLength || 'short'}
                    onChange={(val) => handleSelect('summaryLength', val)}
                    options={[
                      { value: 'short', label: 'Short (Bullet points)' },
                      { value: 'medium', label: 'Medium (1 Paragraph)' },
                      { value: 'long', label: 'Detailed (Comprehensive)' }
                    ]}
                    className="w-56"
                  />
                </div>
              </div>
            </section>

            <section>
              <h3 className="w-fit text-lg font-semibold text-brand-navy mb-6 p-2 px-4 bg-sky-50 border border-sky-100 rounded-lg shadow-sm">Appearance</h3>
              <div className="space-y-4">
                <ToggleRow 
                  title="Dark Mode" 
                  description="Use the dark theme throughout the application interface."
                  checked={settings?.darkMode}
                  onChange={() => handleToggle('darkMode')}
                />
              </div>
            </section>

          </div>
        )}
      </div>
    </div>
  );
}

function ToggleRow({ title, description, checked, onChange }: any) {
  return (
    <div className="flex items-center justify-between group">
      <div className="pr-8">
        <h4 className="font-medium text-brand-navy">{title}</h4>
        <p className="text-sm text-brand-navy/60">{description}</p>
      </div>
      <button 
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${checked ? 'bg-brand-yellow' : 'bg-gray-200'}`}
      >
        <span 
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-5' : 'translate-x-0'}`} 
        />
      </button>
    </div>
  );
}
