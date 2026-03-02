'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiPhone, FiClock, FiMessageSquare, FiPhoneMissed, FiChevronRight } from 'react-icons/fi'

export interface CallRecord {
  id: string
  callerName: string
  phoneNumber: string
  dateTime: string
  duration: number
  purpose: string
  summary: string
  transcript: string
  actionItems: string[]
  callbackNumber: string
  status: string
}

interface DashboardSectionProps {
  calls: CallRecord[]
  onNavigateToLogs: () => void
  onSelectCall: (call: CallRecord) => void
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function formatTime(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
  } catch {
    return ''
  }
}

export default function DashboardSection({ calls, onNavigateToLogs, onSelectCall }: DashboardSectionProps) {
  const todayCalls = Array.isArray(calls) ? calls.filter(c => {
    try {
      const callDate = new Date(c.dateTime).toDateString()
      const today = new Date().toDateString()
      return callDate === today
    } catch {
      return false
    }
  }) : []

  const totalCalls = todayCalls.length
  const completedCalls = todayCalls.filter(c => c?.status === 'completed')
  const avgDuration = completedCalls.length > 0
    ? Math.round(completedCalls.reduce((sum, c) => sum + (c?.duration ?? 0), 0) / completedCalls.length)
    : 0
  const questionsAnswered = completedCalls.length
  const missedCalls = todayCalls.filter(c => c?.status === 'missed').length

  const recentCalls = Array.isArray(calls) ? calls.slice(0, 8) : []

  const stats = [
    {
      label: 'Calls Today',
      value: totalCalls,
      icon: FiPhone,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      label: 'Avg Duration',
      value: formatDuration(avgDuration),
      icon: FiClock,
      color: 'text-accent-foreground',
      bg: 'bg-accent/20',
    },
    {
      label: 'Answered',
      value: questionsAnswered,
      icon: FiMessageSquare,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      label: 'Missed',
      value: missedCalls,
      icon: FiPhoneMissed,
      color: 'text-destructive',
      bg: 'bg-destructive/10',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">Overview of your receptionist activity</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="shadow-md border-border/50">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
              <p className="text-2xl font-semibold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="shadow-md border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="font-serif text-lg">Recent Calls</CardTitle>
            <button
              onClick={onNavigateToLogs}
              className="text-sm text-primary hover:text-primary/80 flex items-center gap-1 transition-colors"
            >
              View All <FiChevronRight className="h-4 w-4" />
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {recentCalls.length === 0 ? (
            <div className="p-8 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <FiPhone className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-serif text-lg font-medium text-foreground mb-1">No calls yet</h3>
              <p className="text-sm text-muted-foreground">
                Your AI receptionist is ready. Use the call button to test it out.
              </p>
            </div>
          ) : (
            <ScrollArea className="max-h-[400px]">
              <div className="divide-y divide-border/50">
                {recentCalls.map((call) => (
                  <button
                    key={call.id}
                    onClick={() => {
                      onSelectCall(call)
                      onNavigateToLogs()
                    }}
                    className="w-full flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors text-left"
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <FiPhone className={`h-4 w-4 ${call.status === 'missed' ? 'text-destructive' : 'text-primary'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground truncate">{call?.callerName ?? 'Unknown Caller'}</p>
                        <Badge variant={call?.status === 'completed' ? 'default' : 'destructive'} className="text-[10px] px-1.5 py-0">
                          {call?.status ?? 'unknown'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{call?.purpose ?? ''}</p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-xs text-muted-foreground">{formatTime(call?.dateTime ?? '')}</p>
                      <p className="text-xs text-muted-foreground">{formatDuration(call?.duration ?? 0)}</p>
                    </div>
                    <FiChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
