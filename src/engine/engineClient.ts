import type { BotPersonalityId, EngineLine } from '../types/chess.ts'
import type { WorkerRequest, WorkerResponse } from './chessWorker.ts'

export interface BestMoveResponse {
  bestMoveUci: string
  lines: EngineLine[]
  depth: number
  nodes: number
  fromBook?: boolean
}

export interface AnalyzeResponse {
  lines: EngineLine[]
  depth: number
  nodes: number
}

export interface ReviewStepResult {
  index: number
  total: number
  bestMoveUci: string
  line: EngineLine | null
}

class ChessEngineClient {
  private worker: Worker | null = null
  private nextId = 1
  private pending = new Map<
    number,
    {
      resolve: (val: unknown) => void
      reject: (err: Error) => void
      onProgress?: (step: ReviewStepResult) => void
    }
  >()

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./chessWorker.ts', import.meta.url), {
        type: 'module',
      })
      this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data
        const entry = this.pending.get(msg.id)
        if (!entry) return

        if (msg.type === 'error') {
          this.pending.delete(msg.id)
          entry.reject(new Error(msg.message))
        } else if (msg.type === 'bestMoveResult') {
          this.pending.delete(msg.id)
          entry.resolve({
            bestMoveUci: msg.bestMoveUci,
            lines: msg.lines,
            depth: msg.depth,
            nodes: msg.nodes,
            fromBook: msg.fromBook,
          })
        } else if (msg.type === 'analyzeResult') {
          this.pending.delete(msg.id)
          entry.resolve({
            lines: msg.lines,
            depth: msg.depth,
            nodes: msg.nodes,
          })
        } else if (msg.type === 'reviewProgress') {
          entry.onProgress?.({
            index: msg.index,
            total: msg.total,
            bestMoveUci: msg.bestMoveUci,
            line: msg.line,
          })
        } else if (msg.type === 'reviewComplete') {
          this.pending.delete(msg.id)
          entry.resolve(undefined)
        }
      }
    }
    return this.worker
  }

  private post<T>(
    payload: Omit<WorkerRequest, 'id'>,
    onProgress?: (step: ReviewStepResult) => void,
  ): Promise<T> {
    const worker = this.ensureWorker()
    const id = this.nextId++
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (val: unknown) => void,
        reject,
        onProgress,
      })
      worker.postMessage({ ...payload, id } as WorkerRequest)
    })
  }

  requestBestMove(
    fen: string,
    personality: BotPersonalityId,
    playerEvalCp?: number,
    useBook = true,
  ): Promise<BestMoveResponse> {
    return this.post<BestMoveResponse>({
      type: 'bestMove',
      fen,
      personality,
      playerEvalCp,
      useBook,
    } as Omit<WorkerRequest, 'id'>)
  }

  analyzePosition(
    fen: string,
    maxDepth = 4,
    timeLimitMs = 340,
    multiPv = 3,
  ): Promise<AnalyzeResponse> {
    return this.post<AnalyzeResponse>({
      type: 'analyze',
      fen,
      maxDepth,
      timeLimitMs,
      multiPv,
    } as Omit<WorkerRequest, 'id'>)
  }

  reviewGame(
    fens: string[],
    onProgress: (step: ReviewStepResult) => void,
    depth = 3,
    timePerPosMs = 110,
  ): Promise<void> {
    return this.post<void>(
      {
        type: 'reviewBatch',
        fens,
        depth,
        timePerPosMs,
      } as Omit<WorkerRequest, 'id'>,
      onProgress,
    )
  }

  clearCache(): void {
    const worker = this.ensureWorker()
    worker.postMessage({ id: this.nextId++, type: 'clearTT' } satisfies WorkerRequest)
  }
}

export const engineClient = new ChessEngineClient()
