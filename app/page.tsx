'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { FiPhone, FiGrid, FiList, FiSettings, FiActivity, FiCircle } from 'react-icons/fi'
import DashboardSection from './sections/DashboardSection'
import CallLogsSection from './sections/CallLogsSection'
import SettingsSection from './sections/SettingsSection'
import VoiceCallModal from './sections/VoiceCallModal'
import type { CallRecord } from './sections/DashboardSection'
import type { AppSettings } from './sections/SettingsSection'

const STORAGE_KEY_CALLS = 'voicefirst_calls'
const STORAGE_KEY_SETTINGS = 'voicefirst_settings'
const STORAGE_KEY_INITIALIZED = 'voicefirst_initialized'

const DEMO_CALLS: CallRecord[] = [
  {
    id: '1',
    callerName: 'Sarah Johnson',
    phoneNumber: '(555) 234-5678',
    dateTime: '2026-03-02T09:15:00',
    duration: 245,
    purpose: 'Service inquiry',
    summary: 'Called to ask about consulting service packages and pricing for small businesses. Interested in the growth tier.',
    transcript: 'Agent: Thank you for calling. How can I help you today?\nSarah Johnson: Hi, I was wondering about your consulting services and pricing.\nAgent: Of course! We offer three tiers of consulting packages. Our Growth tier is popular with small businesses. Would you like me to send you detailed pricing?\nSarah Johnson: Yes, please send it to my email.\nAgent: I will have that sent right over. Is there anything else I can help with?\nSarah Johnson: No, that is all. Thank you!',
    actionItems: ['Send pricing brochure via email', 'Schedule follow-up call for Friday'],
    callbackNumber: '(555) 234-5678',
    status: 'completed',
  },
  {
    id: '2',
    callerName: 'Michael Chen',
    phoneNumber: '(555) 345-6789',
    dateTime: '2026-03-02T10:30:00',
    duration: 182,
    purpose: 'Appointment scheduling',
    summary: 'Wanted to schedule a consultation meeting for next Tuesday afternoon. Confirmed 2:00 PM slot.',
    transcript: 'Agent: Good morning, thank you for calling. How may I assist you?\nMichael Chen: I would like to schedule a consultation meeting.\nAgent: Absolutely. We have availability next Tuesday. Would afternoon work for you?\nMichael Chen: 2 PM would be perfect.\nAgent: Great, I have you down for Tuesday at 2:00 PM. You will receive a confirmation email shortly.',
    actionItems: ['Confirm Tuesday 2 PM appointment', 'Send calendar invite'],
    callbackNumber: '(555) 345-6789',
    status: 'completed',
  },
  {
    id: '3',
    callerName: 'Emily Rodriguez',
    phoneNumber: '(555) 456-7890',
    dateTime: '2026-03-02T11:45:00',
    duration: 98,
    purpose: 'Account status check',
    summary: 'Called to check on the status of her account renewal. Informed that renewal is processing and should be complete by end of week.',
    transcript: 'Agent: Thank you for calling. How can I help?\nEmily Rodriguez: Hi, I wanted to check on my account renewal status.\nAgent: Let me look into that for you. Your renewal is currently processing and should be finalized by Friday.\nEmily Rodriguez: Perfect, thank you for the update.',
    actionItems: ['Follow up on renewal status by Friday'],
    callbackNumber: '(555) 456-7890',
    status: 'completed',
  },
  {
    id: '4',
    callerName: 'Unknown Caller',
    phoneNumber: '(555) 567-8901',
    dateTime: '2026-03-02T12:20:00',
    duration: 15,
    purpose: 'Missed call',
    summary: 'Caller disconnected before providing details.',
    transcript: 'Agent: Thank you for calling. How can I help you today?\n(Call disconnected)',
    actionItems: [],
    callbackNumber: '(555) 567-8901',
    status: 'missed',
  },
  {
    id: '5',
    callerName: 'David Park',
    phoneNumber: '(555) 678-9012',
    dateTime: '2026-03-02T13:00:00',
    duration: 310,
    purpose: 'Technical support',
    summary: 'Reported an issue with account access. Walked through troubleshooting steps and resolved the password reset process.',
    transcript: 'Agent: Good afternoon, how can I assist you today?\nDavid Park: I am having trouble logging into my account.\nAgent: I am sorry to hear that. Let me help you with that. Have you tried resetting your password?\nDavid Park: I tried but did not receive the reset email.\nAgent: Let me check your account. I see the email may have gone to spam. I will resend the reset link now.\nDavid Park: Got it, that worked. Thank you so much!\nAgent: You are welcome! Is there anything else?\nDavid Park: No, that is all. Have a great day!',
    actionItems: ['Monitor account for further access issues', 'Update email delivery settings'],
    callbackNumber: '(555) 678-9012',
    status: 'completed',
  },
  {
    id: '6',
    callerName: 'Lisa Thompson',
    phoneNumber: '(555) 789-0123',
    dateTime: '2026-03-02T14:30:00',
    duration: 156,
    purpose: 'Partnership inquiry',
    summary: 'Inquired about partnership opportunities. Directed to business development team for further discussion.',
    transcript: 'Agent: Thank you for calling. How may I help you?\nLisa Thompson: Hi, I represent a marketing firm and we are interested in exploring partnership opportunities.\nAgent: That sounds wonderful. I can connect you with our business development team. May I have your contact details?\nLisa Thompson: Sure, my email is lisa@marketingfirm.com.\nAgent: Thank you, Lisa. Someone from our team will reach out within 24 hours.',
    actionItems: ['Forward partnership inquiry to business development', 'Contact Lisa Thompson within 24 hours'],
    callbackNumber: '(555) 789-0123',
    status: 'completed',
  },
  {
    id: '7',
    callerName: 'Robert Kim',
    phoneNumber: '(555) 890-1234',
    dateTime: '2026-03-02T15:45:00',
    duration: 203,
    purpose: 'Billing question',
    summary: 'Had a question about an unexpected charge on his invoice. Clarified that it was a one-time setup fee included in the contract.',
    transcript: 'Agent: Good afternoon, thank you for calling.\nRobert Kim: Hi, I noticed an extra charge on my latest invoice. Can you explain what it is?\nAgent: Of course. Let me review your account. I see a one-time setup fee of $150, which was outlined in your service agreement from last month.\nRobert Kim: Oh I see, I must have overlooked that. Thanks for clarifying.\nAgent: Happy to help! Do you have any other questions?\nRobert Kim: No, that covers it. Thank you.',
    actionItems: ['Send itemized invoice copy via email'],
    callbackNumber: '(555) 890-1234',
    status: 'completed',
  },
]

const DEFAULT_SETTINGS: AppSettings = {
  businessName: 'VoiceFirst Business',
  greeting: 'Thank you for calling. How can I assist you today?',
  businessHours: 'Mon-Fri 9:00 AM - 5:00 PM',
  afterHoursMode: 'message',
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

type Tab = 'dashboard' | 'logs' | 'settings'

export default function Page() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard')
  const [calls, setCalls] = useState<CallRecord[]>([])
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null)
  const [showCallModal, setShowCallModal] = useState(false)
  const [agentActive, setAgentActive] = useState(true)
  const [useSampleData, setUseSampleData] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const initialized = localStorage.getItem(STORAGE_KEY_INITIALIZED)
      if (!initialized) {
        localStorage.setItem(STORAGE_KEY_CALLS, JSON.stringify(DEMO_CALLS))
        localStorage.setItem(STORAGE_KEY_INITIALIZED, 'true')
      }
      const storedCalls = localStorage.getItem(STORAGE_KEY_CALLS)
      if (storedCalls) {
        const parsed = JSON.parse(storedCalls)
        if (Array.isArray(parsed)) setCalls(parsed)
      }
      const storedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS)
      if (storedSettings) {
        const parsed = JSON.parse(storedSettings)
        if (parsed && typeof parsed === 'object') setSettings({ ...DEFAULT_SETTINGS, ...parsed })
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  const saveCalls = useCallback((newCalls: CallRecord[]) => {
    setCalls(newCalls)
    try {
      localStorage.setItem(STORAGE_KEY_CALLS, JSON.stringify(newCalls))
    } catch { /* ignore */ }
  }, [])

  const handleSaveSettings = useCallback((newSettings: AppSettings) => {
    setSettings(newSettings)
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(newSettings))
    } catch { /* ignore */ }
  }, [])

  const handleCallEnd = useCallback((call: CallRecord) => {
    setCalls(prev => {
      const updated = [call, ...prev]
      try {
        localStorage.setItem(STORAGE_KEY_CALLS, JSON.stringify(updated))
      } catch { /* ignore */ }
      return updated
    })
    setShowCallModal(false)
  }, [])

  const handleToggleSample = (checked: boolean) => {
    setUseSampleData(checked)
    if (checked) {
      saveCalls(DEMO_CALLS)
    } else {
      saveCalls([])
    }
  }

  const navItems: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: FiGrid },
    { key: 'logs', label: 'Call Logs', icon: FiList },
    { key: 'settings', label: 'Settings', icon: FiSettings },
  ]

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className="w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex-col flex-shrink-0 hidden md:flex">
          <div className="p-6">
            <h1 className="font-serif text-2xl font-bold text-sidebar-primary">VoiceFirst</h1>
            <p className="text-xs text-sidebar-foreground/60 mt-1">{settings?.businessName ?? 'AI Receptionist'}</p>
          </div>

          <Separator className="bg-sidebar-border" />

          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${activeTab === item.key ? 'bg-sidebar-primary text-sidebar-primary-foreground font-medium' : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'}`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="p-4 space-y-4">
            <Button
              onClick={() => setShowCallModal(true)}
              className="w-full gap-2 bg-green-600 hover:bg-green-700 text-white shadow-md"
              size="lg"
            >
              <FiPhone className="h-4 w-4" />
              Start Voice Call
            </Button>

            <div className="p-3 rounded-lg bg-sidebar-accent/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Agent Status</span>
                <div className="flex items-center gap-1.5">
                  <FiCircle className={`h-2.5 w-2.5 fill-current ${agentActive ? 'text-green-500' : 'text-muted-foreground'}`} />
                  <span className="text-xs">{agentActive ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-sidebar-foreground/60">Voice Receptionist</span>
                <Switch checked={agentActive} onCheckedChange={setAgentActive} />
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Header */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-sidebar border-b border-sidebar-border">
          <div className="flex items-center justify-between p-3">
            <h1 className="font-serif text-lg font-bold text-sidebar-primary">VoiceFirst</h1>
            <Button onClick={() => setShowCallModal(true)} size="sm" className="bg-green-600 hover:bg-green-700 text-white gap-1">
              <FiPhone className="h-3.5 w-3.5" />
              Call
            </Button>
          </div>
          <div className="flex border-t border-sidebar-border">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs transition-colors ${activeTab === item.key ? 'text-sidebar-primary font-medium border-b-2 border-sidebar-primary' : 'text-sidebar-foreground/60'}`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 min-h-screen md:overflow-y-auto">
          <div className="md:hidden h-[100px]" />
          <div className="p-6 md:p-8 max-w-5xl mx-auto">
            {/* Header Bar */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="gap-1.5 text-xs">
                  <FiActivity className="h-3 w-3" />
                  {agentActive ? 'Receptionist Active' : 'Receptionist Inactive'}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Sample Data</span>
                <Switch checked={useSampleData} onCheckedChange={handleToggleSample} />
              </div>
            </div>

            {/* Sections */}
            {activeTab === 'dashboard' && (
              <DashboardSection
                calls={calls}
                onNavigateToLogs={() => setActiveTab('logs')}
                onSelectCall={setSelectedCall}
              />
            )}
            {activeTab === 'logs' && (
              <CallLogsSection
                calls={calls}
                selectedCall={selectedCall}
                onSelectCall={setSelectedCall}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsSection
                settings={settings}
                onSaveSettings={handleSaveSettings}
              />
            )}

            {/* Agent Info Footer */}
            <div className="mt-8 p-4 rounded-lg bg-card border border-border/50 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <FiPhone className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Voice Receptionist Agent</p>
                    <p className="text-[10px] text-muted-foreground">Handles inbound calls, FAQs, and message taking</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <FiCircle className={`h-2 w-2 fill-current ${agentActive ? 'text-green-500' : 'text-muted-foreground'}`} />
                  <span className="text-xs text-muted-foreground">{agentActive ? 'Online' : 'Offline'}</span>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Voice Call Modal */}
        <VoiceCallModal
          open={showCallModal}
          onClose={() => setShowCallModal(false)}
          onCallEnd={handleCallEnd}
        />
      </div>
    </ErrorBoundary>
  )
}
