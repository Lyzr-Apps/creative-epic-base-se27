'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FiSearch, FiPhone, FiX, FiUser, FiClock, FiFileText, FiCheckSquare } from 'react-icons/fi'
import type { CallRecord } from './DashboardSection'

interface CallLogsSectionProps {
  calls: CallRecord[]
  selectedCall: CallRecord | null
  onSelectCall: (call: CallRecord | null) => void
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function formatDateTime(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function CallLogsSection({ calls, selectedCall, onSelectCall }: CallLogsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredCalls = useMemo(() => {
    if (!Array.isArray(calls)) return []
    if (!searchQuery.trim()) return calls
    const q = searchQuery.toLowerCase()
    return calls.filter(c =>
      (c?.callerName ?? '').toLowerCase().includes(q) ||
      (c?.purpose ?? '').toLowerCase().includes(q) ||
      (c?.summary ?? '').toLowerCase().includes(q) ||
      (c?.phoneNumber ?? '').toLowerCase().includes(q)
    )
  }, [calls, searchQuery])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-foreground">Call Logs</h2>
        <p className="text-sm text-muted-foreground mt-1">Complete history of all incoming calls</p>
      </div>

      <Card className="shadow-md border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, purpose, or keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Badge variant="secondary" className="text-xs whitespace-nowrap">
              {filteredCalls.length} call{filteredCalls.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredCalls.length === 0 ? (
            <div className="p-8 text-center">
              <FiPhone className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                {searchQuery ? 'No calls match your search.' : 'No call history yet.'}
              </p>
            </div>
          ) : (
            <ScrollArea className="max-h-[600px]">
              <div className="divide-y divide-border/50">
                {filteredCalls.map((call) => (
                  <button
                    key={call.id}
                    onClick={() => onSelectCall(call)}
                    className="w-full flex items-center gap-4 px-5 py-4 hover:bg-muted/50 transition-colors text-left"
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <FiPhone className={`h-4 w-4 ${call?.status === 'missed' ? 'text-destructive' : 'text-primary'}`} />
                    </div>
                    <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-4 gap-1 md:gap-4 items-center">
                      <div className="truncate">
                        <p className="text-sm font-medium text-foreground truncate">{call?.callerName ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{call?.phoneNumber ?? ''}</p>
                      </div>
                      <div className="truncate hidden md:block">
                        <p className="text-xs text-muted-foreground">{formatDateTime(call?.dateTime ?? '')}</p>
                        <p className="text-xs text-muted-foreground">{formatDuration(call?.duration ?? 0)}</p>
                      </div>
                      <div className="truncate hidden md:block">
                        <p className="text-xs text-foreground truncate">{call?.purpose ?? ''}</p>
                      </div>
                      <div className="truncate hidden md:block">
                        <p className="text-xs text-muted-foreground truncate">{call?.summary ?? ''}</p>
                      </div>
                    </div>
                    <Badge variant={call?.status === 'completed' ? 'default' : 'destructive'} className="text-[10px] flex-shrink-0">
                      {call?.status ?? 'unknown'}
                    </Badge>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Dialog open={selectedCall !== null} onOpenChange={(open) => { if (!open) onSelectCall(null) }}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl flex items-center gap-2">
              <FiPhone className="h-5 w-5 text-primary" />
              Call Details
            </DialogTitle>
          </DialogHeader>
          {selectedCall && (
            <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4 overflow-y-auto pr-2">
                <div>
                  <h4 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
                    <FiFileText className="h-4 w-4" /> Transcript
                  </h4>
                  <ScrollArea className="h-[350px] rounded-md border border-border/50 p-3 bg-muted/30">
                    <div className="space-y-2 text-sm">
                      {(selectedCall?.transcript ?? '').split('\n').map((line, i) => {
                        const isAgent = line.startsWith('Agent:')
                        const isCaller = line.startsWith(selectedCall?.callerName ?? '---:')
                        return (
                          <div key={i} className={`p-2 rounded-md ${isAgent ? 'bg-primary/10 ml-2' : isCaller ? 'bg-muted mr-2' : ''}`}>
                            <p className="text-xs text-foreground whitespace-pre-wrap">{line}</p>
                          </div>
                        )
                      })}
                    </div>
                  </ScrollArea>
                </div>
              </div>

              <div className="space-y-4 overflow-y-auto pr-2">
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <FiUser className="h-4 w-4" /> Caller Details
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center p-2 rounded bg-muted/30">
                      <span className="text-muted-foreground">Name</span>
                      <span className="font-medium text-foreground">{selectedCall?.callerName ?? 'Unknown'}</span>
                    </div>
                    <div className="flex justify-between items-center p-2 rounded bg-muted/30">
                      <span className="text-muted-foreground">Phone</span>
                      <span className="font-medium text-foreground">{selectedCall?.phoneNumber ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center p-2 rounded bg-muted/30">
                      <span className="text-muted-foreground">Callback</span>
                      <span className="font-medium text-foreground">{selectedCall?.callbackNumber ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center p-2 rounded bg-muted/30">
                      <span className="text-muted-foreground">Duration</span>
                      <span className="font-medium text-foreground">{formatDuration(selectedCall?.duration ?? 0)}</span>
                    </div>
                    <div className="flex justify-between items-center p-2 rounded bg-muted/30">
                      <span className="text-muted-foreground">Date</span>
                      <span className="font-medium text-foreground">{formatDateTime(selectedCall?.dateTime ?? '')}</span>
                    </div>
                    <div className="flex justify-between items-center p-2 rounded bg-muted/30">
                      <span className="text-muted-foreground">Purpose</span>
                      <span className="font-medium text-foreground">{selectedCall?.purpose ?? 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-2">Summary</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{selectedCall?.summary ?? ''}</p>
                </div>

                <Separator />

                <div>
                  <h4 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
                    <FiCheckSquare className="h-4 w-4" /> Action Items
                  </h4>
                  {Array.isArray(selectedCall?.actionItems) && selectedCall.actionItems.length > 0 ? (
                    <ul className="space-y-1.5">
                      {selectedCall.actionItems.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-primary mt-0.5">--</span>
                          <span className="text-muted-foreground">{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No action items recorded.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
