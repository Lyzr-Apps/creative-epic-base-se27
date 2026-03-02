'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { crawlWebsite } from '@/lib/ragKnowledgeBase'
import { FiGlobe, FiLoader, FiCheck, FiBook, FiSettings } from 'react-icons/fi'

const RAG_ID = '69a544a4f572c99c0ffc06a5'

export interface AppSettings {
  businessName: string
  greeting: string
  businessHours: string
  afterHoursMode: 'message' | 'hours'
}

interface SettingsSectionProps {
  settings: AppSettings
  onSaveSettings: (settings: AppSettings) => void
}

export default function SettingsSection({ settings, onSaveSettings }: SettingsSectionProps) {
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings)
  const [crawlUrl, setCrawlUrl] = useState('')
  const [crawling, setCrawling] = useState(false)
  const [crawlStatus, setCrawlStatus] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  useEffect(() => {
    setLocalSettings(settings)
  }, [settings])

  const handleSaveSettings = () => {
    onSaveSettings(localSettings)
    setSaveStatus('Settings saved successfully')
    setTimeout(() => setSaveStatus(null), 3000)
  }

  const handleCrawl = async () => {
    if (!crawlUrl.trim()) return
    setCrawling(true)
    setCrawlStatus(null)
    try {
      const result = await crawlWebsite(RAG_ID, crawlUrl.trim())
      if (result.success) {
        setCrawlStatus('Website crawled and added to knowledge base')
        setCrawlUrl('')
      } else {
        setCrawlStatus(result?.error ?? 'Failed to crawl website')
      }
    } catch {
      setCrawlStatus('An error occurred while crawling')
    }
    setCrawling(false)
    setTimeout(() => setCrawlStatus(null), 5000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-foreground">Settings</h2>
        <p className="text-sm text-muted-foreground mt-1">Configure your AI receptionist</p>
      </div>

      <Card className="shadow-md border-border/50">
        <CardHeader>
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <FiBook className="h-5 w-5 text-primary" />
            Knowledge Base
          </CardTitle>
          <CardDescription>Upload documents or crawl websites to train your receptionist</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <KnowledgeBaseUpload ragId={RAG_ID} />

          <Separator />

          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <FiGlobe className="h-4 w-4" /> Crawl Website
            </Label>
            <div className="flex gap-2">
              <Input
                placeholder="https://example.com"
                value={crawlUrl}
                onChange={(e) => setCrawlUrl(e.target.value)}
                className="flex-1"
              />
              <Button
                onClick={handleCrawl}
                disabled={crawling || !crawlUrl.trim()}
                variant="default"
                className="min-w-[100px]"
              >
                {crawling ? (
                  <span className="flex items-center gap-1.5">
                    <FiLoader className="h-4 w-4 animate-spin" /> Crawling
                  </span>
                ) : (
                  'Crawl'
                )}
              </Button>
            </div>
            {crawlStatus && (
              <p className={`text-xs ${crawlStatus.includes('Failed') || crawlStatus.includes('error') ? 'text-destructive' : 'text-primary'}`}>
                {crawlStatus}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md border-border/50">
        <CardHeader>
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <FiSettings className="h-5 w-5 text-primary" />
            Greeting & Behavior
          </CardTitle>
          <CardDescription>Customize how your receptionist interacts with callers</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="businessName">Business Name</Label>
            <Input
              id="businessName"
              placeholder="Your Business Name"
              value={localSettings.businessName}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, businessName: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="greeting">Custom Greeting Message</Label>
            <Textarea
              id="greeting"
              placeholder="Thank you for calling [Business Name]. How can I assist you today?"
              value={localSettings.greeting}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, greeting: e.target.value }))}
              rows={3}
            />
            <p className="text-xs text-muted-foreground">This message will be spoken when a caller connects.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="hours">Business Hours</Label>
            <Input
              id="hours"
              placeholder="Mon-Fri 9:00 AM - 5:00 PM"
              value={localSettings.businessHours}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, businessHours: e.target.value }))}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="text-sm font-medium">After-Hours Behavior</Label>
              <p className="text-xs text-muted-foreground">
                {localSettings.afterHoursMode === 'message'
                  ? 'Take a message from the caller'
                  : 'Inform caller of business hours'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Hours</span>
              <Switch
                checked={localSettings.afterHoursMode === 'message'}
                onCheckedChange={(checked) =>
                  setLocalSettings(prev => ({ ...prev, afterHoursMode: checked ? 'message' : 'hours' }))
                }
              />
              <span className="text-xs text-muted-foreground">Message</span>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button onClick={handleSaveSettings} className="min-w-[140px]">
              {saveStatus ? (
                <span className="flex items-center gap-1.5">
                  <FiCheck className="h-4 w-4" /> Saved
                </span>
              ) : (
                'Save Settings'
              )}
            </Button>
            {saveStatus && !saveStatus.includes('Saved') && (
              <p className="text-xs text-primary">{saveStatus}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
