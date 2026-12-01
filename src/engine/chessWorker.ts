import type { BotPersonalityId, EngineLine } from '../types/chess.ts'
import { BOT_PERSONALITIES, clearTranspositionTable, runEngineSearch } from './search.ts'

export type WorkerRequest =
  | {
      id: number
      type: 'bestMove'
      fen: string
      personality: BotPersonalityId
      playerEvalCp?: number
      useBook?: boolean
    }
  | {
      id: number
      type: 'analyze'
      fen: string
      maxDepth: number
      timeLimitMs: number
      multiPv: number
    }
  | {
      id: number
      type: 'reviewBatch'
      fens: string[]
      depth: number
      timePerPosMs: number
    }
  | {
      id: number
      type: 'clearTT'
    }

export type WorkerResponse =
  | {
      id: number
      type: 'bestMoveResult'
      bestMoveUci: string
      lines: EngineLine[]
      depth: number
      nodes: number
      fromBook?: boolean
    }
  | {
      id: number
      type: 'analyzeResult'
      lines: EngineLine[]
      depth: number
      nodes: number
    }
  | {
      id: number
      type: 'reviewProgress'
      index: number
      total: number
      bestMoveUci: string
      line: EngineLine | null
    }
  | {
      id: number
      type: 'reviewComplete'
    }
  | {
      id: number
      type: 'error'
      message: string
    }

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data
  try {
    if (msg.type === 'clearTT') {
      clearTranspositionTable()
      return
    }

    if (msg.type === 'bestMove') {
      const bot = BOT_PERSONALITIES[msg.personality] ?? BOT_PERSONALITIES.architect
      const result = runEngineSearch(msg.fen, {
        maxDepth: Math.max(2, bot.depth),
        timeLimitMs: Math.max(150, bot.moveTimeMs),
        multiPv: 1,
        aggression: bot.aggression,
        useBook: msg.useBook ?? true,
        personality: msg.personality,
        playerEvalCp: msg.playerEvalCp,
      })
      const response: WorkerResponse = {
        id: msg.id,
        type: 'bestMoveResult',
        bestMoveUci: result.bestMoveUci,
        lines: result.lines,
        depth: result.depth,
        nodes: result.nodes,
        fromBook: result.fromBook,
      }
      self.postMessage(response)
      return
    }

    if (msg.type === 'analyze') {
      const result = runEngineSearch(msg.fen, {
        maxDepth: msg.maxDepth,
        timeLimitMs: msg.timeLimitMs,
        multiPv: msg.multiPv,
        useBook: false,
      })
      const response: WorkerResponse = {
        id: msg.id,
        type: 'analyzeResult',
        lines: result.lines,
        depth: result.depth,
        nodes: result.nodes,
      }
      self.postMessage(response)
      return
    }

    if (msg.type === 'reviewBatch') {
      const total = msg.fens.length
      for (let i = 0; i < total; i++) {
        const res = runEngineSearch(msg.fens[i], {
          maxDepth: msg.depth,
          timeLimitMs: msg.timePerPosMs,
          multiPv: 1,
          useBook: false,
        })
        const prog: WorkerResponse = {
          id: msg.id,
          type: 'reviewProgress',
          index: i,
          total,
          bestMoveUci: res.bestMoveUci,
          line: res.lines[0] ?? null,
        }
        self.postMessage(prog)
      }
      const done: WorkerResponse = { id: msg.id, type: 'reviewComplete' }
      self.postMessage(done)
    }
  } catch (err) {
    const response: WorkerResponse = {
      id: msg.id,
      type: 'error',
      message: err instanceof Error ? err.message : 'Engine search failed',
    }
    self.postMessage(response)
  }
}
