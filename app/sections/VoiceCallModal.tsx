'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { FiPhone, FiPhoneOff, FiMic, FiMicOff } from 'react-icons/fi'
import type { CallRecord } from './DashboardSection'

const AGENT_ID = '69a544b5121d82a3e0624b02'
const VOICE_API_URL = 'https://voice-sip.studio.lyzr.ai/session/start'

interface VoiceCallModalProps {
  open: boolean
  onClose: () => void
  onCallEnd: (call: CallRecord) => void
}

interface TranscriptEntry {
  role: 'agent' | 'user'
  text: string
}

function floatTo16BitPCM(float32Array: Float32Array): Int16Array {
  const int16 = new Int16Array(float32Array.length)
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]))
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
  }
  return int16
}

function int16ToBase64(int16Array: Int16Array): string {
  const bytes = new Uint8Array(int16Array.buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToFloat32(base64: string, sampleRate: number): Float32Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  const int16 = new Int16Array(bytes.buffer)
  const float32 = new Float32Array(int16.length)
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768
  }
  return float32
}

export default function VoiceCallModal({ open, onClose, onCallEnd }: VoiceCallModalProps) {
  const [callState, setCallState] = useState<'idle' | 'connecting' | 'active' | 'ending'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [callDuration, setCallDuration] = useState(0)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const playbackContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const isMutedRef = useRef(false)
  const nextPlayTimeRef = useRef(0)
  const sampleRateRef = useRef(24000)
  const callStartRef = useRef<number>(0)
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const transcriptRef = useRef<TranscriptEntry[]>([])
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [transcript])

  useEffect(() => {
    return () => {
      cleanupCall()
    }
  }, [])

  const cleanupCall = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    if (playbackContextRef.current && playbackContextRef.current.state !== 'closed') {
      playbackContextRef.current.close()
      playbackContextRef.current = null
    }
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current)
      durationIntervalRef.current = null
    }
    nextPlayTimeRef.current = 0
  }, [])

  const startCall = async () => {
    setCallState('connecting')
    setError(null)
    setTranscript([])
    transcriptRef.current = []
    setCallDuration(0)

    try {
      const res = await fetch(VOICE_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error(`Failed to start session: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const serverSampleRate = data?.audioConfig?.sampleRate ?? 24000
      sampleRateRef.current = serverSampleRate

      if (!wsUrl) {
        throw new Error('No WebSocket URL received')
      }

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const captureCtx = new AudioContext({ sampleRate: serverSampleRate })
      audioContextRef.current = captureCtx

      const playCtx = new AudioContext({ sampleRate: serverSampleRate })
      playbackContextRef.current = playCtx

      const source = captureCtx.createMediaStreamSource(stream)
      const processor = captureCtx.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      const silentGain = captureCtx.createGain()
      silentGain.gain.value = 0
      silentGain.connect(captureCtx.destination)

      source.connect(processor)
      processor.connect(silentGain)

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return
        if (ws.readyState !== WebSocket.OPEN) return

        const inputData = e.inputBuffer.getChannelData(0)
        const pcm16 = floatTo16BitPCM(inputData)
        const base64 = int16ToBase64(pcm16)

        ws.send(JSON.stringify({
          type: 'audio',
          audio: base64,
          sampleRate: serverSampleRate,
        }))
      }

      ws.onopen = () => {
        setCallState('active')
        callStartRef.current = Date.now()
        durationIntervalRef.current = setInterval(() => {
          setCallDuration(Math.floor((Date.now() - callStartRef.current) / 1000))
        }, 1000)
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio && playbackContextRef.current) {
            const float32 = base64ToFloat32(msg.audio, serverSampleRate)
            const audioBuffer = playbackContextRef.current.createBuffer(1, float32.length, serverSampleRate)
            audioBuffer.getChannelData(0).set(float32)

            const sourceNode = playbackContextRef.current.createBufferSource()
            sourceNode.buffer = audioBuffer
            sourceNode.connect(playbackContextRef.current.destination)

            const now = playbackContextRef.current.currentTime
            const startTime = Math.max(now, nextPlayTimeRef.current)
            sourceNode.start(startTime)
            nextPlayTimeRef.current = startTime + audioBuffer.duration
          }

          if (msg.type === 'transcript') {
            setThinking(false)
            const role = msg.role === 'user' ? 'user' : 'agent'
            const text = msg.text ?? msg.content ?? ''
            if (text) {
              const entry: TranscriptEntry = { role, text }
              transcriptRef.current = [...transcriptRef.current, entry]
              setTranscript([...transcriptRef.current])
            }
          }

          if (msg.type === 'thinking') {
            setThinking(true)
          }

          if (msg.type === 'clear') {
            setThinking(false)
          }

          if (msg.type === 'error') {
            setError(msg.message ?? 'An error occurred during the call')
          }
        } catch {
          // ignore parse errors
        }
      }

      ws.onerror = () => {
        setError('Connection error occurred')
        endCall()
      }

      ws.onclose = () => {
        if (callState === 'active') {
          endCall()
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start call')
      setCallState('idle')
      cleanupCall()
    }
  }

  const endCall = useCallback(() => {
    setCallState('ending')
    const duration = callStartRef.current ? Math.floor((Date.now() - callStartRef.current) / 1000) : 0
    const currentTranscript = transcriptRef.current

    const transcriptText = currentTranscript.map(t =>
      `${t.role === 'agent' ? 'Agent' : 'Caller'}: ${t.text}`
    ).join('\n')

    const callerMessages = currentTranscript.filter(t => t.role === 'user')
    const firstCallerMsg = callerMessages[0]?.text ?? ''

    const callRecord: CallRecord = {
      id: Date.now().toString(),
      callerName: 'Test Call',
      phoneNumber: 'Browser',
      dateTime: new Date().toISOString(),
      duration,
      purpose: firstCallerMsg.slice(0, 100) || 'Voice call test',
      summary: `Browser test call lasting ${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')}. ${currentTranscript.length} messages exchanged.`,
      transcript: transcriptText,
      actionItems: [],
      callbackNumber: 'N/A',
      status: 'completed',
    }

    cleanupCall()
    onCallEnd(callRecord)
    setCallState('idle')
    setCallDuration(0)
    setThinking(false)
  }, [cleanupCall, onCallEnd])

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const handleClose = () => {
    if (callState === 'active') {
      endCall()
    }
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent className="max-w-lg">
        <div className="space-y-4 py-2">
          <div className="text-center space-y-2">
            <h3 className="font-serif text-xl font-semibold text-foreground">
              {callState === 'idle' && 'Start a Voice Call'}
              {callState === 'connecting' && 'Connecting...'}
              {callState === 'active' && 'Call in Progress'}
              {callState === 'ending' && 'Ending Call...'}
            </h3>

            {callState === 'active' && (
              <div className="flex items-center justify-center gap-3">
                <Badge variant="default" className="text-sm px-3 py-1 animate-pulse">LIVE</Badge>
                <span className="text-lg font-mono text-foreground">{formatTimer(callDuration)}</span>
              </div>
            )}

            {callState === 'connecting' && (
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Setting up voice session...</span>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-md bg-destructive/10 text-sm text-destructive text-center">
              {error}
            </div>
          )}

          {(callState === 'active' || transcript.length > 0) && (
            <div className="rounded-md border border-border/50 bg-muted/20">
              <div className="px-3 py-2 border-b border-border/50">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Live Transcript</p>
              </div>
              <ScrollArea className="h-[250px]">
                <div ref={scrollRef} className="p-3 space-y-2">
                  {transcript.length === 0 && !thinking && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Start speaking to begin the conversation...
                    </p>
                  )}
                  {transcript.map((entry, i) => (
                    <div
                      key={i}
                      className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${entry.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card text-card-foreground border border-border/50'}`}>
                        {entry.text}
                      </div>
                    </div>
                  ))}
                  {thinking && (
                    <div className="flex justify-start">
                      <div className="bg-card border border-border/50 px-3 py-2 rounded-lg text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <span className="inline-block w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" />
                          <span className="inline-block w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                          <span className="inline-block w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          )}

          <div className="flex items-center justify-center gap-4 pt-2">
            {callState === 'idle' && (
              <Button
                onClick={startCall}
                size="lg"
                className="rounded-full w-16 h-16 bg-green-600 hover:bg-green-700 text-white shadow-lg"
              >
                <FiPhone className="h-6 w-6" />
              </Button>
            )}

            {callState === 'active' && (
              <>
                <Button
                  onClick={() => setIsMuted(!isMuted)}
                  variant="outline"
                  size="lg"
                  className={`rounded-full w-14 h-14 ${isMuted ? 'bg-destructive/10 border-destructive text-destructive' : ''}`}
                >
                  {isMuted ? <FiMicOff className="h-5 w-5" /> : <FiMic className="h-5 w-5" />}
                </Button>
                <Button
                  onClick={endCall}
                  size="lg"
                  className="rounded-full w-16 h-16 bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-lg"
                >
                  <FiPhoneOff className="h-6 w-6" />
                </Button>
              </>
            )}

            {callState === 'connecting' && (
              <Button
                onClick={() => { cleanupCall(); setCallState('idle') }}
                variant="destructive"
                size="lg"
                className="rounded-full w-16 h-16 shadow-lg"
              >
                <FiPhoneOff className="h-6 w-6" />
              </Button>
            )}
          </div>

          {callState === 'idle' && (
            <p className="text-xs text-muted-foreground text-center">
              Press the call button to start a live voice conversation with your AI receptionist.
              Make sure your microphone is enabled.
            </p>
          )}

          {callState === 'active' && isMuted && (
            <p className="text-xs text-destructive text-center">Microphone is muted</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
