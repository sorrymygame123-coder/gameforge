export interface GameForgePlayer {
  id: string;
  username: string;
}

export class GameForgeSDK {
  private portalOrigin: string;
  private pendingRequests = new Map<string, { resolve: (val: any) => void; reject: (err: any) => void }>();

  constructor(portalOrigin = "*") {
    this.portalOrigin = portalOrigin;
    window.addEventListener("message", this.handleMessage.bind(this));
  }

  private handleMessage(event: MessageEvent) {
    if (this.portalOrigin !== "*" && event.origin !== this.portalOrigin) return;
    const { requestId, payload, error } = event.data || {};
    if (!requestId || !this.pendingRequests.has(requestId)) return;

    const handler = this.pendingRequests.get(requestId)!;
    this.pendingRequests.delete(requestId);
    if (error) handler.reject(new Error(error));
    else handler.resolve(payload);
  }

  private sendRequest<T>(type: string, data?: Record<string, unknown>): Promise<T> {
    const requestId = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      this.pendingRequests.set(requestId, { resolve, reject });
      window.parent.postMessage({ source: "GAMEFORGE_GAME", requestId, type, data }, this.portalOrigin);
      setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId);
          reject(new Error(`GameForge SDK timeout for ${type}`));
        }
      }, 10000);
    });
  }

  /** Retrieve current logged-in player profile from parent portal */
  getPlayer(): Promise<GameForgePlayer | null> {
    return this.sendRequest<GameForgePlayer | null>("GET_PLAYER");
  }

  /** Save JSON progress blob to Supabase cloud saves */
  saveCloud(saveBlob: Record<string, unknown>): Promise<{ success: boolean }> {
    return this.sendRequest("SAVE_CLOUD", { saveBlob });
  }

  /** Load JSON progress blob from Supabase cloud saves */
  loadCloud<T = Record<string, unknown>>(): Promise<T | null> {
    return this.sendRequest<T | null>("LOAD_CLOUD");
  }

  /** Submit score to authoritative Supabase Edge Function */
  submitScore(score: number, metadata?: Record<string, unknown>): Promise<{ success: boolean }> {
    return this.sendRequest("SUBMIT_SCORE", { score, metadata });
  }
}
